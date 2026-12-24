/**
 * Real WebUSB-based OTG Serial bridge for Android Chrome and other browsers
 * where Web Serial (navigator.serial) is unavailable.
 *
 * Implements SerialPort + setBaudRate + setSignals + getInfo so it works both
 * with the Serial Monitor Hub AND with esptool-js / MicroPython Raw REPL.
 *
 * Supports:
 * - Silicon Labs CP210x (CP2102 / CP2104 / CP2108) — NodeMCU-32S, ESP32 DevKits
 * - WCH CH340 / CH341 / CH9102 — Arduino Nano clones, ESP8266, ESP32 boards
 * - FTDI FT232 / FT231X / FT2232 — FTDI adapters & classic boards
 * - Prolific PL2303
 * - USB CDC-ACM — Arduino Uno R3/R4, Raspberry Pi Pico, ESP32-S2/S3/C3/C6 native USB
 */

interface UsbEndpointLike {
  endpointNumber: number;
  direction: 'in' | 'out';
  type: 'bulk' | 'interrupt' | 'isochronous';
  packetSize: number;
}

interface UsbAlternateInterfaceLike {
  alternateSetting: number;
  interfaceClass: number;
  interfaceSubclass: number;
  interfaceProtocol: number;
  endpoints: UsbEndpointLike[];
}

interface UsbInterfaceLike {
  interfaceNumber: number;
  alternate?: UsbAlternateInterfaceLike | null;
  alternates: UsbAlternateInterfaceLike[];
}

interface UsbConfigurationLike {
  configurationValue: number;
  interfaces: UsbInterfaceLike[];
}

interface UsbControlTransferParams {
  requestType: 'standard' | 'class' | 'vendor';
  recipient: 'device' | 'interface' | 'endpoint' | 'other';
  request: number;
  value: number;
  index: number;
}

interface UsbInTransferResult {
  data?: DataView;
  status: 'ok' | 'stall' | 'babble';
}

interface UsbDeviceLike {
  vendorId: number;
  productId: number;
  opened?: boolean;
  productName?: string;
  manufacturerName?: string;
  configuration: UsbConfigurationLike | null;
  configurations: UsbConfigurationLike[];
  open: () => Promise<void>;
  close: () => Promise<void>;
  selectConfiguration: (configurationValue: number) => Promise<void>;
  claimInterface: (interfaceNumber: number) => Promise<void>;
  releaseInterface: (interfaceNumber: number) => Promise<void>;
  controlTransferOut: (
    setup: UsbControlTransferParams,
    data?: BufferSource
  ) => Promise<{ status: string }>;
  transferIn: (endpointNumber: number, length: number) => Promise<UsbInTransferResult>;
  transferOut: (endpointNumber: number, data: BufferSource) => Promise<{ status: string }>;
  clearHalt?: (direction: 'in' | 'out', endpointNumber: number) => Promise<void>;
}

interface UsbDeviceFilter {
  vendorId?: number;
  productId?: number;
  classCode?: number;
}

interface UsbNavigatorLike {
  getDevices?: () => Promise<UsbDeviceLike[]>;
  requestDevice: (options: {
    filters: UsbDeviceFilter[];
  }) => Promise<UsbDeviceLike>;
}

export const KNOWN_USB_SERIAL_FILTERS: UsbDeviceFilter[] = [
  { vendorId: 0x10c4 }, // Silicon Labs CP2102 / CP2104 / CP2108
  { vendorId: 0x1a86 }, // WCH CH340 / CH341 / CH9102 / CH343
  { vendorId: 0x0403 }, // FTDI FT232 / FT231X / FT2232
  { vendorId: 0x067b }, // Prolific PL2303
  { vendorId: 0x303a }, // Espressif native USB (ESP32-S2/S3/C3/C6/H2)
  { vendorId: 0x2341 }, // Arduino
  { vendorId: 0x2a03 }, // Arduino.org
  { vendorId: 0x2e8a }, // Raspberry Pi Pico / RP2040
  { vendorId: 0x239a }, // Adafruit
  { vendorId: 0x1b4f }, // SparkFun
  { classCode: 0x02 }, // USB CDC-ACM
  { classCode: 0x0a }, // USB CDC Data
  { classCode: 0xff }, // Vendor-specific USB-UART bridges
  { classCode: 0xef }, // Composite IAD (ESP32-S3 / C3 USB-JTAG/Serial)
];

export type UsbSerialDriverKind = 'cp210x' | 'ch34x' | 'ftdi' | 'pl2303' | 'cdc';

export interface WebUsbSerialPort {
  chipLabel: string;
  deviceName: string;
  vendorId: number;
  productId: number;
  driver: UsbSerialDriverKind;
  open: (options: { baudRate: number }) => Promise<void>;
  close: () => Promise<void>;
  setBaudRate: (baudRate: number) => Promise<void>;
  setSignals: (signals: {
    dataTerminalReady?: boolean;
    requestToSend?: boolean;
  }) => Promise<void>;
  getInfo: () => { usbVendorId: number; usbProductId: number };
  readonly readable: ReadableStream<Uint8Array> | null;
  readonly writable: WritableStream<Uint8Array> | null;
}

export function isWebUsbSupported(): boolean {
  return typeof navigator !== 'undefined' && 'usb' in navigator;
}

function detectDriver(device: UsbDeviceLike): UsbSerialDriverKind {
  if (device.vendorId === 0x10c4) return 'cp210x';
  if (device.vendorId === 0x1a86) return 'ch34x';
  if (device.vendorId === 0x0403) return 'ftdi';
  if (device.vendorId === 0x067b) return 'pl2303';
  return 'cdc';
}

function driverLabel(driver: UsbSerialDriverKind): string {
  switch (driver) {
    case 'cp210x':
      return 'CP210x';
    case 'ch34x':
      return 'CH340/CH341/CH9102';
    case 'ftdi':
      return 'FTDI';
    case 'pl2303':
      return 'PL2303';
    case 'cdc':
      return 'CDC-ACM';
  }
}

function findEndpoints(
  device: UsbDeviceLike,
  driver: UsbSerialDriverKind
): { controlInterface: number; dataInterface: number; inEndpoint: number; outEndpoint: number; inPacketSize: number } {
  const config = device.configuration;
  if (!config) {
    throw new Error('USB device has no active configuration.');
  }

  let controlInterface = -1;
  let dataInterface = -1;
  let inEndpoint = -1;
  let outEndpoint = -1;
  let inPacketSize = 64;

  for (const iface of config.interfaces) {
    const alt = iface.alternate ?? iface.alternates[0];
    if (!alt) continue;
    if (alt.interfaceClass === 0x02 && controlInterface === -1) {
      controlInterface = iface.interfaceNumber;
    }
    const bulkIn = alt.endpoints.find((e) => e.type === 'bulk' && e.direction === 'in');
    const bulkOut = alt.endpoints.find((e) => e.type === 'bulk' && e.direction === 'out');
    if (bulkIn && bulkOut) {
      const preferThis =
        dataInterface === -1 || (driver === 'cdc' && alt.interfaceClass === 0x0a);
      if (preferThis) {
        dataInterface = iface.interfaceNumber;
        inEndpoint = bulkIn.endpointNumber;
        outEndpoint = bulkOut.endpointNumber;
        inPacketSize = Math.max(64, bulkIn.packetSize || 64);
      }
    }
  }

  if (dataInterface === -1 || inEndpoint === -1 || outEndpoint === -1) {
    throw new Error('Could not find USB serial bulk IN/OUT endpoints on this device.');
  }
  if (controlInterface === -1) {
    controlInterface = dataInterface;
  }

  return { controlInterface, dataInterface, inEndpoint, outEndpoint, inPacketSize };
}

function encodeCh34xBaud(baudRate: number): { a: number; b: number } {
  const CH341_BAUDBASE_FACTOR = 1532620800;
  const CH341_BAUDBASE_DIVMAX = 3;
  let factor = Math.floor(CH341_BAUDBASE_FACTOR / baudRate);
  let divisor = CH341_BAUDBASE_DIVMAX;

  while (factor > 0xfff0 && divisor > 0) {
    factor >>= 3;
    divisor -= 1;
  }
  factor = 0x10000 - factor;
  const a = (factor & 0xff00) | divisor | 0x80;
  const b = factor & 0xff;
  return { a, b };
}

function encodeFtdiBaud(baudRate: number): { value: number; index: number } {
  const baseClock = 3000000;
  const subDivisors = [0, 3, 2, 4, 1, 5, 6, 7];
  const raw = Math.max(1, Math.round((baseClock * 8) / baudRate));
  const intPart = raw >> 3;
  const fracPart = raw & 7;
  const encoded = intPart | (subDivisors[fracPart] << 14);
  return {
    value: encoded & 0xffff,
    index: (encoded >> 16) & 0xffff,
  };
}

async function applyBaudRateRaw(
  device: UsbDeviceLike,
  driver: UsbSerialDriverKind,
  controlInterface: number,
  baudRate: number
): Promise<void> {
  if (driver === 'cp210x') {
    const baudBuf = new Uint8Array(4);
    new DataView(baudBuf.buffer).setUint32(0, baudRate, true);
    try {
      await device.controlTransferOut(
        {
          requestType: 'vendor',
          recipient: 'interface',
          request: 0x1e, // SET_BAUDRATE
          value: 0,
          index: controlInterface,
        },
        baudBuf
      );
    } catch {
      const div = Math.max(1, Math.round(3686400 / baudRate));
      await device.controlTransferOut({
        requestType: 'vendor',
        recipient: 'interface',
        request: 0x01, // Legacy CP2101/CP2102 SET_BAUDDIV
        value: div,
        index: controlInterface,
      });
    }
    return;
  }

  if (driver === 'ch34x') {
    const { a, b } = encodeCh34xBaud(baudRate);
    await device.controlTransferOut({
      requestType: 'vendor',
      recipient: 'device',
      request: 0x9a,
      value: 0x1312,
      index: a,
    });
    await device.controlTransferOut({
      requestType: 'vendor',
      recipient: 'device',
      request: 0x9a,
      value: 0x0f2c,
      index: b,
    });
    return;
  }

  if (driver === 'ftdi') {
    const { value, index } = encodeFtdiBaud(baudRate);
    await device.controlTransferOut({
      requestType: 'vendor',
      recipient: 'device',
      request: 0x03,
      value,
      index: (index << 8) | (controlInterface + 1),
    });
    return;
  }

  const lineCoding = new Uint8Array(7);
  new DataView(lineCoding.buffer).setUint32(0, baudRate, true);
  lineCoding[4] = 0;
  lineCoding[5] = 0;
  lineCoding[6] = 8;
  await device
    .controlTransferOut(
      {
        requestType: 'class',
        recipient: 'interface',
        request: 0x20,
        value: 0,
        index: controlInterface,
      },
      lineCoding
    )
    .catch(() => undefined);
}

async function applySignalsRaw(
  device: UsbDeviceLike,
  driver: UsbSerialDriverKind,
  controlInterface: number,
  dtr: boolean,
  rts: boolean
): Promise<void> {
  if (driver === 'cp210x') {
    const val = 0x0300 | (dtr ? 0x0001 : 0) | (rts ? 0x0002 : 0);
    await device.controlTransferOut({
      requestType: 'vendor',
      recipient: 'interface',
      request: 0x07, // SET_MHS
      value: val,
      index: controlInterface,
    });
    return;
  }

  if (driver === 'ch34x') {
    const ctrl = (dtr ? 0x20 : 0) | (rts ? 0x40 : 0);
    await device.controlTransferOut({
      requestType: 'vendor',
      recipient: 'device',
      request: 0xa4,
      value: (~ctrl) & 0xff,
      index: 0,
    });
    return;
  }

  if (driver === 'ftdi') {
    const val = 0x0300 | (dtr ? 0x0001 : 0) | (rts ? 0x0002 : 0);
    await device.controlTransferOut({
      requestType: 'vendor',
      recipient: 'device',
      request: 0x01,
      value: val,
      index: controlInterface + 1,
    });
    return;
  }

  const val = (dtr ? 0x0001 : 0) | (rts ? 0x0002 : 0);
  await device
    .controlTransferOut({
      requestType: 'class',
      recipient: 'interface',
      request: 0x22,
      value: val,
      index: controlInterface,
    })
    .catch(() => undefined);
}

async function configureSerialChip(
  device: UsbDeviceLike,
  driver: UsbSerialDriverKind,
  controlInterface: number,
  baudRate: number
): Promise<void> {
  if (driver === 'cp210x') {
    await device.controlTransferOut({
      requestType: 'vendor',
      recipient: 'interface',
      request: 0x00, // IFC_ENABLE
      value: 0x0001,
      index: controlInterface,
    });
    await device.controlTransferOut({
      requestType: 'vendor',
      recipient: 'interface',
      request: 0x03, // SET_LINE_CTL: 8N1
      value: 0x0800,
      index: controlInterface,
    });
    await applyBaudRateRaw(device, driver, controlInterface, baudRate);
    await applySignalsRaw(device, driver, controlInterface, false, false).catch(() => undefined);
    return;
  }

  if (driver === 'ch34x') {
    await device.controlTransferOut({
      requestType: 'vendor',
      recipient: 'device',
      request: 0xa1,
      value: 0,
      index: 0,
    });
    await device.controlTransferOut({
      requestType: 'vendor',
      recipient: 'device',
      request: 0x9a,
      value: 0x2518,
      index: 0x00c3, // 8N1
    });
    await applyBaudRateRaw(device, driver, controlInterface, baudRate);
    await applySignalsRaw(device, driver, controlInterface, false, false).catch(() => undefined);
    return;
  }

  if (driver === 'ftdi') {
    await device.controlTransferOut({
      requestType: 'vendor',
      recipient: 'device',
      request: 0x00,
      value: 0,
      index: controlInterface + 1,
    });
    await device.controlTransferOut({
      requestType: 'vendor',
      recipient: 'device',
      request: 0x04,
      value: 0x0008,
      index: controlInterface + 1,
    });
    await applyBaudRateRaw(device, driver, controlInterface, baudRate);
    await applySignalsRaw(device, driver, controlInterface, false, false).catch(() => undefined);
    return;
  }

  await applyBaudRateRaw(device, driver, controlInterface, baudRate);
  await applySignalsRaw(device, driver, controlInterface, true, false).catch(() => undefined);
}

export async function requestWebUsbSerialPort(
  filterMode: 'serial-chips' | 'all' = 'serial-chips'
): Promise<WebUsbSerialPort> {
  if (!isWebUsbSupported()) {
    throw new Error('WebUSB is not supported in this browser.');
  }

  const usb = (navigator as Navigator & { usb: UsbNavigatorLike }).usb;
  const filters = filterMode === 'serial-chips' ? KNOWN_USB_SERIAL_FILTERS : [];
  const device = await usb.requestDevice({ filters });
  const driver = detectDriver(device);
  const chipLabel = driverLabel(driver);
  const vidHex = device.vendorId.toString(16).padStart(4, '0').toUpperCase();
  const pidHex = device.productId.toString(16).padStart(4, '0').toUpperCase();
  const deviceName = device.productName || `${chipLabel} (${vidHex}:${pidHex})`;

  let isOpen = false;
  let closing = false;
  let claimedControl = -1;
  let claimedData = -1;
  let controlInterface = -1;
  let outEndpoint = -1;
  let inEndpoint = -1;
  let inPacketSize = 64;
  let currentDtr = false;
  let currentRts = false;
  let ctrlChain: Promise<unknown> = Promise.resolve();
  let rxQueue: Uint8Array[] = [];
  let rxNotify: (() => void) | null = null;
  let rxError: unknown = null;
  let readableStream: ReadableStream<Uint8Array> | null = null;
  let writableStream: WritableStream<Uint8Array> | null = null;

  const enqueueControl = <T>(fn: () => Promise<T>): Promise<T> => {
    const next = ctrlChain.then(fn, fn);
    ctrlChain = next.catch(() => undefined);
    return next;
  };

  const wakeReader = () => {
    if (rxNotify) {
      const fn = rxNotify;
      rxNotify = null;
      fn();
    }
  };

  // Persistent readable factory: reader.cancel() returns a fresh stream without dropping USB!
  // This matches how esptool-js Transport.flushInput() & baud-rate changes expect ports to work.
  const makeReadableStream = (): ReadableStream<Uint8Array> => {
    let cancelled = false;
    return new ReadableStream<Uint8Array>({
      async pull(controller) {
        while (isOpen && !closing && !cancelled) {
          if (rxQueue.length > 0) {
            const next = rxQueue.shift();
            if (next) controller.enqueue(next);
            return;
          }
          if (rxError) {
            controller.error(rxError);
            return;
          }
          await new Promise<void>((resolve) => {
            rxNotify = resolve;
          });
        }
        if (!cancelled) {
          try {
            controller.close();
          } catch {
            // ignore already closed
          }
        }
      },
      cancel() {
        cancelled = true;
        wakeReader();
        if (isOpen && !closing) {
          readableStream = makeReadableStream();
        }
      },
    });
  };

  const makeWritableStream = (): WritableStream<Uint8Array> =>
    new WritableStream<Uint8Array>({
      async write(chunk) {
        if (!isOpen || closing) {
          throw new Error('USB serial port is closed.');
        }
        const copy = new Uint8Array(chunk.byteLength);
        copy.set(chunk);
        const maxChunk = 512;
        for (let off = 0; off < copy.byteLength; off += maxChunk) {
          const slice = copy.subarray(off, Math.min(off + maxChunk, copy.byteLength));
          const res = await device.transferOut(outEndpoint, slice);
          if (res.status === 'stall' && device.clearHalt) {
            await device.clearHalt('out', outEndpoint).catch(() => undefined);
            await device.transferOut(outEndpoint, slice);
          }
        }
      },
      abort() {
        if (isOpen && !closing) {
          writableStream = makeWritableStream();
        }
      },
    });

  const startReadPump = () => {
    void (async () => {
      let consecutiveErrors = 0;
      while (isOpen && !closing) {
        try {
          const result = await device.transferIn(inEndpoint, inPacketSize);
          consecutiveErrors = 0;
          if (!isOpen || closing) break;
          if (result.status === 'stall') {
            if (device.clearHalt) {
              await device.clearHalt('in', inEndpoint).catch(() => undefined);
            }
            continue;
          }
          if (result.status === 'ok' && result.data && result.data.byteLength > 0) {
            const raw = new Uint8Array(
              result.data.buffer,
              result.data.byteOffset,
              result.data.byteLength
            );
            let cleaned: Uint8Array | null = null;
            if (driver === 'ftdi') {
              if (raw.byteLength > 2) {
                cleaned = raw.slice(2);
              }
            } else {
              cleaned = raw.slice();
            }
            if (cleaned && cleaned.byteLength > 0) {
              if (rxQueue.length > 512) rxQueue.shift();
              rxQueue.push(cleaned);
              wakeReader();
            }
          }
        } catch (err) {
          if (!isOpen || closing) break;
          consecutiveErrors += 1;
          if (consecutiveErrors < 4 && device.opened !== false) {
            await new Promise((r) => setTimeout(r, 20));
            continue;
          }
          rxError = err;
          isOpen = false;
          wakeReader();
          break;
        }
      }
      wakeReader();
    })();
  };

  return {
    chipLabel,
    deviceName,
    vendorId: device.vendorId,
    productId: device.productId,
    driver,
    get readable() {
      return isOpen ? readableStream : null;
    },
    get writable() {
      return isOpen ? writableStream : null;
    },
    getInfo() {
      return {
        usbVendorId: device.vendorId,
        usbProductId: device.productId,
      };
    },
    async setBaudRate(baudRate: number) {
      if (!isOpen || controlInterface === -1) return;
      await enqueueControl(() => applyBaudRateRaw(device, driver, controlInterface, baudRate));
    },
    async setSignals(signals: { dataTerminalReady?: boolean; requestToSend?: boolean }) {
      if (!isOpen || controlInterface === -1) return;
      const nextDtr = signals.dataTerminalReady !== undefined ? Boolean(signals.dataTerminalReady) : currentDtr;
      const nextRts = signals.requestToSend !== undefined ? Boolean(signals.requestToSend) : currentRts;
      currentDtr = nextDtr;
      currentRts = nextRts;
      await enqueueControl(() =>
        applySignalsRaw(device, driver, controlInterface, nextDtr, nextRts)
      );
    },
    async open({ baudRate }: { baudRate: number }) {
      closing = false;
      rxQueue = [];
      rxError = null;
      if (!device.opened) {
        await device.open();
      }
      if (!device.configuration) {
        await device.selectConfiguration(device.configurations[0]?.configurationValue ?? 1);
      }
      const endpoints = findEndpoints(device, driver);

      try {
        if (endpoints.controlInterface !== endpoints.dataInterface) {
          await device.claimInterface(endpoints.controlInterface);
          claimedControl = endpoints.controlInterface;
        }
        await device.claimInterface(endpoints.dataInterface);
        claimedData = endpoints.dataInterface;
      } catch (claimErr) {
        const msg = claimErr instanceof Error ? claimErr.message : String(claimErr);
        throw new Error(
          `Android/OS refused USB interface (${msg}). Force-stop any other Serial Monitor app and replug the OTG cable.`
        );
      }

      controlInterface = endpoints.controlInterface;
      inEndpoint = endpoints.inEndpoint;
      outEndpoint = endpoints.outEndpoint;
      inPacketSize = endpoints.inPacketSize;
      isOpen = true;
      currentDtr = driver === 'cdc';
      currentRts = false;

      await enqueueControl(() => configureSerialChip(device, driver, controlInterface, baudRate));

      readableStream = makeReadableStream();
      writableStream = makeWritableStream();
      startReadPump();
    },
    async close() {
      closing = true;
      isOpen = false;
      readableStream = null;
      writableStream = null;
      wakeReader();
      try {
        if (claimedData !== -1) {
          await device.releaseInterface(claimedData);
          claimedData = -1;
        }
        if (claimedControl !== -1 && claimedControl !== claimedData) {
          await device.releaseInterface(claimedControl);
          claimedControl = -1;
        }
      } catch {
        // ignore release errors
      }
      try {
        await device.close();
      } catch {
        // ignore close errors
      }
    },
  };
}
