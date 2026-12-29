import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { BLE_NORDIC_UART } from '../utils/firmwareGuideData';
import {
  describeUsbPickerError,
  isWebUsbSupported,
  requestWebUsbSerialPort,
} from '../utils/webUsbSerial';
import { sanitizeSerialText } from '../utils/sketchSecurityGuard';

export type HubTransport = 'usb' | 'ble' | 'wifi';
export type LineEnding = '\n' | '\r\n' | '';
export type UsbApiMode = 'webusb' | 'serial';

export interface SerialLogEntry {
  id: number;
  time: string;
  direction: 'tx' | 'rx' | 'sys';
  transport: HubTransport;
  text: string;
}

interface SerialPortLike {
  open: (options: { baudRate: number }) => Promise<void>;
  close: () => Promise<void>;
  setSignals?: (signals: {
    dataTerminalReady?: boolean;
    requestToSend?: boolean;
  }) => Promise<void>;
  getInfo?: () => { usbVendorId?: number; usbProductId?: number };
  driver?: string;
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
}

interface BluetoothCharacteristicLike {
  writeValue: (data: BufferSource) => Promise<void>;
  writeValueWithoutResponse?: (data: BufferSource) => Promise<void>;
  startNotifications: () => Promise<BluetoothCharacteristicLike>;
  addEventListener: (type: string, listener: (event: Event) => void) => void;
  value?: DataView | null;
}

interface BluetoothDeviceLike {
  name?: string;
  gatt?: {
    connected: boolean;
    connect: () => Promise<{
      getPrimaryService: (uuid: string) => Promise<{
        getCharacteristic: (uuid: string) => Promise<BluetoothCharacteristicLike>;
      }>;
    }>;
    disconnect: () => void;
  };
  addEventListener: (type: string, listener: () => void) => void;
}

export interface SerialHubContextValue {
  activeTransport: HubTransport;
  setActiveTransport: (t: HubTransport) => void;

  // USB
  usbSupported: boolean;
  webSerialSupported: boolean;
  webUsbSupported: boolean;
  usbApiMode: UsbApiMode;
  setUsbApiMode: (mode: UsbApiMode) => void;
  usbConnected: boolean;
  usbBaud: number;
  setUsbBaud: (baud: number) => void;
  usbStatus: string;
  connectUsb: (options?: { filterMode?: 'all' | 'serial-chips' }) => Promise<void>;
  disconnectUsb: () => Promise<void>;
  resetUsbBoard: () => Promise<void>;

  // BLE
  bleSupported: boolean;
  bleConnected: boolean;
  bleDeviceName: string;
  bleStatus: string;
  connectBle: () => Promise<void>;
  disconnectBle: () => Promise<void>;

  // Wi-Fi
  wifiConnected: boolean;
  wifiUrl: string;
  setWifiUrl: (url: string) => void;
  wifiMode: 'ws' | 'http';
  setWifiMode: (mode: 'ws' | 'http') => void;
  wifiStatus: string;
  connectWifi: () => Promise<void>;
  disconnectWifi: () => void;

  // Shared monitor
  anyConnected: boolean;
  connectedLabel: string;
  logs: SerialLogEntry[];
  clearLogs: () => void;
  sendMessage: (message: string, ending?: LineEnding, preferred?: HubTransport) => Promise<boolean>;
  addSystemLog: (text: string, transport?: HubTransport) => void;
}

const SerialHubContext = createContext<SerialHubContextValue | null>(null);

function nowStamp(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

function isValidHttpOrWsUrl(raw: string, mode: 'ws' | 'http'): boolean {
  try {
    const parsed = new URL(raw.trim());
    if (mode === 'ws') return parsed.protocol === 'ws:' || parsed.protocol === 'wss:';
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const SerialHubProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeTransport, setActiveTransport] = useState<HubTransport>('usb');

  const isAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);
  const webSerialSupported = typeof navigator !== 'undefined' && 'serial' in navigator;
  const webUsbSupported = isWebUsbSupported();
  const usbSupported = webSerialSupported || webUsbSupported;
  const bleSupported = typeof navigator !== 'undefined' && 'bluetooth' in navigator;

  const defaultUsbApiMode: UsbApiMode = isAndroid
    ? webUsbSupported
      ? 'webusb'
      : 'serial'
    : webSerialSupported
      ? 'serial'
      : 'webusb';
  const [usbApiMode, setUsbApiMode] = useState<UsbApiMode>(defaultUsbApiMode);

  const [usbConnected, setUsbConnected] = useState(false);
  const [usbBaud, setUsbBaud] = useState(115200);
  const [usbStatus, setUsbStatus] = useState(
    !usbSupported
      ? 'USB Serial / WebUSB needs Chrome or Edge over HTTPS'
      : defaultUsbApiMode === 'webusb'
        ? 'Ready for Android OTG via WebUSB (CP210x, CH340, FTDI, CDC)'
        : 'Ready to connect over USB (Web Serial)'
  );

  const [bleConnected, setBleConnected] = useState(false);
  const [bleDeviceName, setBleDeviceName] = useState('');
  const [bleStatus, setBleStatus] = useState(
    bleSupported ? 'Ready to scan BLE UART devices' : 'Web Bluetooth needs Chrome or Edge over HTTPS'
  );

  const [wifiConnected, setWifiConnected] = useState(false);
  const [wifiMode, setWifiMode] = useState<'ws' | 'http'>('ws');
  const [wifiUrl, setWifiUrl] = useState('ws://192.168.4.1:81/');
  const [wifiStatus, setWifiStatus] = useState('Enter your board WebSocket or HTTP address');

  const [logs, setLogs] = useState<SerialLogEntry[]>([]);
  const nextLogId = useRef(1);

  const usbPortRef = useRef<SerialPortLike | null>(null);
  const usbReaderRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);
  const usbNativeCdcRef = useRef(false);
  const bleDeviceRef = useRef<BluetoothDeviceLike | null>(null);
  const bleRxRef = useRef<BluetoothCharacteristicLike | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const decoderRef = useRef(new TextDecoder('utf-8', { fatal: false }));
  const encoderRef = useRef(new TextEncoder());
  const usbLineBufRef = useRef('');
  const bleLineBufRef = useRef('');

  const pushLog = useCallback((direction: 'tx' | 'rx' | 'sys', transport: HubTransport, text: string) => {
    const clean = sanitizeSerialText(text);
    if (!clean.length) return;
    setLogs((prev) => {
      const entry: SerialLogEntry = {
        id: nextLogId.current++,
        time: nowStamp(),
        direction,
        transport,
        text: clean,
      };
      const next = [...prev, entry];
      return next.length > 250 ? next.slice(next.length - 250) : next;
    });
  }, []);

  const addSystemLog = useCallback(
    (text: string, transport: HubTransport = 'usb') => {
      pushLog('sys', transport, text);
    },
    [pushLog]
  );

  const clearLogs = useCallback(() => {
    setLogs([]);
  }, []);

  // ===================== USB SERIAL =====================
  const disconnectUsb = useCallback(async () => {
    try {
      if (usbReaderRef.current) {
        await usbReaderRef.current.cancel();
        usbReaderRef.current = null;
      }
      if (usbPortRef.current) {
        await usbPortRef.current.close();
        usbPortRef.current = null;
      }
    } catch {
      // ignore close errors
    } finally {
      if (usbLineBufRef.current.trim()) {
        pushLog('rx', 'usb', usbLineBufRef.current.trim());
      }
      usbLineBufRef.current = '';
      usbNativeCdcRef.current = false;
      setUsbConnected(false);
      setUsbStatus('Disconnected');
      pushLog('sys', 'usb', 'USB serial disconnected');
    }
  }, [pushLog]);

  const resetUsbBoard = useCallback(async () => {
    const port = usbPortRef.current;
    if (!port || !port.setSignals) {
      pushLog('sys', 'usb', 'Board reset signal unavailable on this USB port (press EN/RST button on the board).');
      return;
    }
    const nativeCdc = usbNativeCdcRef.current;
    try {
      pushLog('sys', 'usb', 'Pulsing ESP32 EN reset pin...');
      await port.setSignals({ dataTerminalReady: false, requestToSend: false });
      await new Promise((r) => setTimeout(r, 30));
      await port.setSignals({ dataTerminalReady: false, requestToSend: true });
      await new Promise((r) => setTimeout(r, 160));
      await port.setSignals({ dataTerminalReady: nativeCdc, requestToSend: false });
      pushLog('sys', 'usb', 'Board reset sent.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Reset signal failed';
      pushLog('sys', 'usb', `Reset error: ${msg}`);
    }
  }, [pushLog]);

  const connectUsb = useCallback(
    async (options?: { filterMode?: 'all' | 'serial-chips' }) => {
      if (!usbSupported) {
        setUsbStatus('USB Serial / WebUSB is not supported in this browser.');
        return;
      }

      const inIframe = typeof window !== 'undefined' && window.self !== window.top;
      if (inIframe) {
        const msg = 'Open this website directly in a normal Chrome HTTPS tab (USB is blocked inside preview frames).';
        setUsbStatus(msg);
        pushLog('sys', 'usb', msg);
        return;
      }

      const filterMode = options?.filterMode ?? 'serial-chips';
      const useWebUsb =
        (filterMode === 'all' && webUsbSupported) ||
        (usbApiMode === 'webusb' && webUsbSupported) ||
        (!webSerialSupported && webUsbSupported);

      try {
        let port: SerialPortLike;
        let label: string;
        let isNativeCdc = false;

        if (useWebUsb) {
          pushLog(
            'sys',
            'usb',
            `Opening WebUSB picker (${filterMode === 'serial-chips' ? 'ESP32/Arduino chip filters' : 'all USB devices'})...`
          );
          const otgPort = await requestWebUsbSerialPort(filterMode);
          await otgPort.open({ baudRate: usbBaud });
          port = otgPort;
          isNativeCdc = otgPort.driver === 'cdc';
          label = `OTG WebUSB (${otgPort.deviceName})`;
        } else {
          pushLog('sys', 'usb', 'Opening Web Serial picker...');
          const serialApi = (
            navigator as Navigator & { serial: { requestPort: () => Promise<SerialPortLike> } }
          ).serial;
          port = await serialApi.requestPort();
          await port.open({ baudRate: usbBaud });
          const vid = port.getInfo?.()?.usbVendorId;
          isNativeCdc = vid === 0x303a;
          if (port.setSignals) {
            await port
              .setSignals({ dataTerminalReady: isNativeCdc, requestToSend: false })
              .catch(() => undefined);
          }
          label = 'USB serial';
        }

        usbLineBufRef.current = '';
        usbPortRef.current = port;
        usbNativeCdcRef.current = isNativeCdc;
        setUsbConnected(true);
        setActiveTransport('usb');
        setUsbStatus(`Connected via ${label} at ${usbBaud} baud`);
        pushLog('sys', 'usb', `${label} opened at ${usbBaud} baud`);

        if (port.readable) {
          const reader = port.readable.getReader();
          usbReaderRef.current = reader;
          (async () => {
            try {
              while (true) {
                const { value, done } = await reader.read();
                if (done) break;
                if (value) {
                  usbLineBufRef.current += decoderRef.current.decode(value, { stream: true });
                  const parts = usbLineBufRef.current.split(/\r?\n/);
                  usbLineBufRef.current = parts.pop() || '';
                  for (const line of parts) {
                    if (line.trim()) pushLog('rx', 'usb', line.trim());
                  }
                }
              }
            } catch (readErr) {
              const readMsg = readErr instanceof Error ? readErr.message : '';
              if (readMsg) {
                pushLog('sys', 'usb', `USB read stopped: ${readMsg}`);
              }
            } finally {
              if (usbLineBufRef.current.trim()) {
                pushLog('rx', 'usb', usbLineBufRef.current.trim());
                usbLineBufRef.current = '';
              }
              setUsbConnected(false);
              setUsbStatus('Disconnected');
              usbReaderRef.current = null;
            }
          })();
        }
      } catch (err) {
        const rawMsg = err instanceof Error ? err.message : 'USB connection cancelled';
        const modeLabel = useWebUsb ? 'WebUSB' : 'Web Serial';
        const hint = describeUsbPickerError(err, useWebUsb ? 'webusb' : 'serial', filterMode);
        setUsbStatus(hint);
        pushLog('sys', 'usb', `USB error (${modeLabel}): ${rawMsg}`);
      }
    },
    [pushLog, usbApiMode, usbBaud, usbSupported, webSerialSupported, webUsbSupported]
  );

  // ===================== BLE SERIAL (NORDIC UART) =====================
  const disconnectBle = useCallback(async () => {
    try {
      bleDeviceRef.current?.gatt?.disconnect();
    } catch {
      // ignore
    } finally {
      bleDeviceRef.current = null;
      bleRxRef.current = null;
      setBleConnected(false);
      setBleDeviceName('');
      setBleStatus('Disconnected');
      pushLog('sys', 'ble', 'BLE UART disconnected');
    }
  }, [pushLog]);

  const connectBle = useCallback(async () => {
    if (!bleSupported) {
      setBleStatus('Web Bluetooth is not supported in this browser.');
      return;
    }
    try {
      setBleStatus('Scanning for BLE devices...');
      const bt = (
        navigator as Navigator & {
          bluetooth: {
            requestDevice: (opts: {
              acceptAllDevices?: boolean;
              filters?: Array<{ services?: string[] }>;
              optionalServices: string[];
            }) => Promise<BluetoothDeviceLike>;
          };
        }
      ).bluetooth;
      const device = await bt.requestDevice({
        filters: [{ services: [BLE_NORDIC_UART.serviceUuid] }],
        optionalServices: [BLE_NORDIC_UART.serviceUuid],
      });
      if (!device.gatt) throw new Error('Selected device has no GATT server');

      const server = await device.gatt.connect();
      const service = await server.getPrimaryService(BLE_NORDIC_UART.serviceUuid);
      const rxChar = await service.getCharacteristic(BLE_NORDIC_UART.rxCharacteristicUuid);
      const txChar = await service.getCharacteristic(BLE_NORDIC_UART.txCharacteristicUuid);

      await txChar.startNotifications();
      txChar.addEventListener('characteristicvaluechanged', (event: Event) => {
        const target = event.target as unknown as BluetoothCharacteristicLike | null;
        if (!target?.value) return;
        bleLineBufRef.current += decoderRef.current.decode(target.value, { stream: true });
        const parts = bleLineBufRef.current.split('\n');
        bleLineBufRef.current = parts.pop() || '';
        for (const line of parts) {
          if (line.trim()) pushLog('rx', 'ble', line.trim());
        }
      });

      device.addEventListener('gattserverdisconnected', () => {
        bleDeviceRef.current = null;
        bleRxRef.current = null;
        setBleConnected(false);
        setBleDeviceName('');
        setBleStatus('Device disconnected');
        pushLog('sys', 'ble', 'BLE device disconnected');
      });

      bleDeviceRef.current = device;
      bleRxRef.current = rxChar;
      const name = device.name || 'BLE UART Device';
      setBleDeviceName(name);
      setBleConnected(true);
      setActiveTransport('ble');
      setBleStatus(`Connected to ${name}`);
      pushLog('sys', 'ble', `Connected to ${name}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'BLE connection cancelled';
      setBleStatus(msg);
      pushLog('sys', 'ble', `BLE error: ${msg}`);
    }
  }, [bleSupported, pushLog]);

  // ===================== WI-FI SERIAL (WS / HTTP) =====================
  const disconnectWifi = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setWifiConnected(false);
    setWifiStatus('Disconnected');
    pushLog('sys', 'wifi', 'Wi-Fi link closed');
  }, [pushLog]);

  const connectWifi = useCallback(async () => {
    const trimmed = wifiUrl.trim();
    if (!isValidHttpOrWsUrl(trimmed, wifiMode)) {
      setWifiStatus(
        wifiMode === 'ws'
          ? 'Enter a valid ws:// or wss:// URL (e.g. ws://192.168.4.1:81/)'
          : 'Enter a valid http:// or https:// URL (e.g. http://192.168.4.1/cmd)'
      );
      return;
    }

    if (wifiMode === 'http') {
      setWifiConnected(true);
      setActiveTransport('wifi');
      setWifiStatus(`HTTP endpoint ready: ${trimmed}`);
      pushLog('sys', 'wifi', `HTTP endpoint configured (${trimmed})`);
      return;
    }

    try {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setWifiStatus('Connecting WebSocket...');
      const ws = new WebSocket(trimmed);
      wsRef.current = ws;

      ws.onopen = () => {
        setWifiConnected(true);
        setActiveTransport('wifi');
        setWifiStatus(`Connected to ${trimmed}`);
        pushLog('sys', 'wifi', `WebSocket connected to ${trimmed}`);
      };
      ws.onmessage = (evt) => {
        const text = typeof evt.data === 'string' ? evt.data : '[binary message]';
        pushLog('rx', 'wifi', text);
      };
      ws.onerror = () => {
        setWifiStatus('Connection error (check board IP, port, or HTTPS/ws rules)');
        pushLog('sys', 'wifi', 'Wi-Fi WebSocket error');
      };
      ws.onclose = () => {
        setWifiConnected(false);
        wsRef.current = null;
        setWifiStatus('Disconnected');
        pushLog('sys', 'wifi', 'Wi-Fi WebSocket closed');
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Wi-Fi connection failed';
      setWifiStatus(msg);
      pushLog('sys', 'wifi', `Wi-Fi error: ${msg}`);
    }
  }, [pushLog, wifiMode, wifiUrl]);

  // ===================== UNIFIED SEND =====================
  const sendMessage = useCallback(
    async (message: string, ending: LineEnding = '\n', preferred?: HubTransport): Promise<boolean> => {
      const clean = message;
      if (!clean.length) return false;
      const target: HubTransport = preferred
        ? preferred
        : activeTransport === 'usb' && usbConnected
          ? 'usb'
          : activeTransport === 'ble' && bleConnected
            ? 'ble'
            : activeTransport === 'wifi' && wifiConnected
              ? 'wifi'
              : usbConnected
                ? 'usb'
                : bleConnected
                  ? 'ble'
                  : wifiConnected
                    ? 'wifi'
                    : activeTransport;

      const payload = `${clean}${ending}`;
      const bytes = encoderRef.current.encode(payload);

      try {
        if (target === 'usb') {
          const writer = usbPortRef.current?.writable?.getWriter();
          if (!writer) {
            pushLog('sys', 'usb', 'Not connected to a USB serial device.');
            return false;
          }
          try {
            await writer.write(bytes);
          } finally {
            writer.releaseLock();
          }
          pushLog('tx', 'usb', clean);
          return true;
        }

        if (target === 'ble') {
          const char = bleRxRef.current;
          if (!char) {
            pushLog('sys', 'ble', 'Not connected to a BLE UART device.');
            return false;
          }
          const chunkSize = 20;
          for (let i = 0; i < bytes.length; i += chunkSize) {
            const chunk = bytes.slice(i, i + chunkSize);
            if (char.writeValueWithoutResponse) {
              await char.writeValueWithoutResponse(chunk);
            } else {
              await char.writeValue(chunk);
            }
          }
          pushLog('tx', 'ble', clean);
          return true;
        }

        if (wifiMode === 'ws') {
          if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
            pushLog('sys', 'wifi', 'Wi-Fi WebSocket is not connected.');
            return false;
          }
          wsRef.current.send(payload);
          pushLog('tx', 'wifi', clean);
          return true;
        }

        if (!wifiConnected || !isValidHttpOrWsUrl(wifiUrl, 'http')) {
          pushLog('sys', 'wifi', 'Wi-Fi HTTP endpoint is not configured.');
          return false;
        }
        const res = await fetch(wifiUrl.trim(), {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain' },
          body: payload,
        });
        pushLog('tx', 'wifi', clean);
        const reply = await res.text().catch(() => '');
        if (reply.trim()) pushLog('rx', 'wifi', reply.trim());
        else pushLog('sys', 'wifi', `HTTP ${res.status}`);
        return res.ok;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Send failed';
        pushLog('sys', target, `Send error: ${msg}`);
        return false;
      }
    },
    [activeTransport, bleConnected, pushLog, usbConnected, wifiConnected, wifiMode, wifiUrl]
  );

  const anyConnected = usbConnected || bleConnected || wifiConnected;
  const connectedLabel = usbConnected
    ? `USB (${usbBaud})`
    : bleConnected
      ? bleDeviceName || 'BLE UART'
      : wifiConnected
        ? wifiMode === 'ws'
          ? 'Wi-Fi WS'
          : 'Wi-Fi HTTP'
        : 'Not connected';

  return (
    <SerialHubContext.Provider
      value={{
        activeTransport,
        setActiveTransport,
        usbSupported,
        webSerialSupported,
        webUsbSupported,
        usbApiMode,
        setUsbApiMode,
        usbConnected,
        usbBaud,
        setUsbBaud,
        usbStatus,
        connectUsb,
        disconnectUsb,
        resetUsbBoard,
        bleSupported,
        bleConnected,
        bleDeviceName,
        bleStatus,
        connectBle,
        disconnectBle,
        wifiConnected,
        wifiUrl,
        setWifiUrl,
        wifiMode,
        setWifiMode,
        wifiStatus,
        connectWifi,
        disconnectWifi,
        anyConnected,
        connectedLabel,
        logs,
        clearLogs,
        sendMessage,
        addSystemLog,
      }}
    >
      {children}
    </SerialHubContext.Provider>
  );
};

export function useSerialHub(): SerialHubContextValue {
  const ctx = useContext(SerialHubContext);
  if (!ctx) {
    throw new Error('useSerialHub must be used within SerialHubProvider');
  }
  return ctx;
}
