import { ESPLoader, Transport } from 'esptool-js';
import type { FlashFreqValues, FlashModeValues, FlashSizeValues, LoaderOptions } from 'esptool-js';
import { isWebUsbSupported, requestWebUsbSerialPort, WebUsbSerialPort } from './webUsbSerial';

export interface FlashFileEntry {
  id: string;
  file: File;
  addressHex: string;
}

export interface EspFlashOptions {
  files: FlashFileEntry[];
  baudRate: number;
  eraseAll: boolean;
  flashMode?: FlashModeValues;
  flashFreq?: FlashFreqValues;
  flashSize?: FlashSizeValues;
  usbMode?: 'auto' | 'webusb' | 'serial';
  onLog: (line: string) => void;
  onProgress: (info: { fileIndex: number; totalFiles: number; percent: number; chipName?: string }) => void;
}

export function parseFlashAddress(raw: string): number {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) throw new Error('Flash address cannot be empty (e.g. 0x1000 or 0x10000).');
  const val = trimmed.startsWith('0x')
    ? Number.parseInt(trimmed.slice(2), 16)
    : Number.parseInt(trimmed, 10);
  if (!Number.isFinite(val) || val < 0) {
    throw new Error(`Invalid flash offset "${raw}". Use hex like 0x1000 or 0x10000.`);
  }
  return val;
}

type TransportPort = ConstructorParameters<typeof Transport>[0];

async function selectFlasherPort(usbMode: 'auto' | 'webusb' | 'serial'): Promise<{
  serialPortLike: TransportPort;
  label: string;
  isWebUsb: boolean;
}> {
  const inIframe = typeof window !== 'undefined' && window.self !== window.top;
  if (inIframe) {
    throw new Error('Open this website directly in a normal Chrome HTTPS tab to flash over USB.');
  }

  const isAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);
  const hasSerial = typeof navigator !== 'undefined' && 'serial' in navigator;
  const hasUsb = isWebUsbSupported();

  const useWebUsb =
    usbMode === 'webusb' ||
    (usbMode === 'auto' && (isAndroid ? hasUsb : !hasSerial && hasUsb));

  if (useWebUsb) {
    if (!hasUsb) {
      throw new Error('WebUSB OTG is not available in this browser.');
    }
    const usbPort: WebUsbSerialPort = await requestWebUsbSerialPort('serial-chips');
    return {
      serialPortLike: usbPort as unknown as TransportPort,
      label: usbPort.deviceName,
      isWebUsb: true,
    };
  }

  if (!hasSerial) {
    throw new Error('Web Serial / WebUSB needs Chrome or Edge over HTTPS.');
  }
  const serialApi = (
    navigator as Navigator & { serial: { requestPort: () => Promise<TransportPort> } }
  ).serial;
  const port = await serialApi.requestPort();
  return { serialPortLike: port, label: 'Web Serial Port', isWebUsb: false };
}

export async function flashEsp32FirmwareBins(options: EspFlashOptions): Promise<string> {
  if (options.files.length === 0) {
    throw new Error('Please choose at least one .bin firmware file first.');
  }

  const parsedEntries: Array<{ data: Uint8Array; address: number; name: string }> = [];
  for (const item of options.files) {
    const address = parseFlashAddress(item.addressHex);
    const buffer = await item.file.arrayBuffer();
    parsedEntries.push({
      data: new Uint8Array(buffer),
      address,
      name: item.file.name,
    });
  }

  options.onLog('Select your ESP32 board from the USB prompt...');
  const { serialPortLike, label, isWebUsb } = await selectFlasherPort(options.usbMode || 'auto');
  options.onLog(`Selected ${label} (${isWebUsb ? 'WebUSB OTG' : 'Web Serial'})`);

  const transport = new Transport(serialPortLike, false);
  let chipName = 'ESP32';

  try {
    const terminal = {
      clean() {
        // handled by UI
      },
      writeLine(data: string) {
        if (data.trim()) options.onLog(data.trim());
      },
      write(data: string) {
        const clean = data.replace(/\r/g, '').trim();
        if (clean) options.onLog(clean);
      },
    };

    const loaderOptions: LoaderOptions = {
      transport,
      baudrate: options.baudRate,
      romBaudrate: 115200,
      terminal,
    };

    const loader = new ESPLoader(loaderOptions);
    options.onLog('Syncing with ESP32 bootloader (if stuck on Connecting..., hold the BOOT button for 2 seconds)...');
    chipName = await loader.main();
    options.onLog(`Detected chip: ${chipName}`);
    options.onProgress({ fileIndex: 0, totalFiles: parsedEntries.length, percent: 2, chipName });

    if (options.eraseAll) {
      options.onLog('Erasing entire flash memory (this takes a few seconds)...');
    }

    await loader.writeFlash({
      fileArray: parsedEntries.map((entry) => ({
        data: entry.data,
        address: entry.address,
      })),
      flashMode: options.flashMode || 'keep',
      flashFreq: options.flashFreq || 'keep',
      flashSize: options.flashSize || 'detect',
      eraseAll: options.eraseAll,
      compress: true,
      reportProgress: (fileIndex: number, written: number, total: number) => {
        const pct = total > 0 ? Math.min(100, Math.round((written / total) * 100)) : 0;
        options.onProgress({
          fileIndex,
          totalFiles: parsedEntries.length,
          percent: pct,
          chipName,
        });
      },
    });

    options.onLog('Flash verified! Resetting board...');
    await loader.after('hard_reset');
    options.onLog(`Successfully flashed ${parsedEntries.length} file(s) onto ${chipName}!`);
    return chipName;
  } finally {
    try {
      await transport.disconnect();
    } catch {
      // ignore transport disconnect errors
    }
  }
}
