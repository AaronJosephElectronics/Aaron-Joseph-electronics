/**
 * Real WebUSB-based OTG Serial bridge for Android Chrome and other browsers
 * where Web Serial (navigator.serial) is unavailable.
 *
 * Supports:
 * - Silicon Labs CP210x (CP2102 / CP2104 / CP2108) — NodeMCU-32S, ESP32 DevKits
 * - WCH CH340 / CH341 / CH9102 — Arduino Nano clones, ESP8266, ESP32 boards
 * - FTDI FT232 / FT231X / FT2232 — FTDI adapters & classic boards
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

  // Prefer CDC data interface (class 0x0A) for CDC-ACM devices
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
  // Exact WCH CH340/CH341 divisor calculation based on Linux ch341.c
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
    await device.controlTransferOut({
      requestType: 'vendor',
      recipient: 'interface',
      request: 0x03, // SET_LINE_CTL: 8N1
      value: 0x0800,
      index: controlInterface,
    });
    await device.controlTransferOut({
      requestType: 'vendor',
      recipient: 'interface',
      request: 0x07, // SET_MHS: deassert DTR/RTS so ESP32 runs normally
      value: 0x0300,
      index: controlInterface,
    }).catch(() => undefined);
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
    await device.controlTransferOut({
      requestType: 'vendor',
      recipient: 'device',
      request: 0x9a,
      value: 0x2518,
      index: 0x00c3, // 8N1
    });
    await device.controlTransferOut({
      requestType: 'vendor',
      recipient: 'device',
      request: 0xa4,
      value: 0x00ff, // Deassert DTR/RTS so ESP32 does not stay in reset
      index: 0,
    }).catch(() => undefined);
    return;
  }

  if (driver === 'ftdi') {
    await device.controlTransferOut({
      requestType: 'vendor',
      recipient: 'device',
      request: 0x00, // RESET
      value: 0,
      index: controlInterface + 1,
    });
    await device.controlTransferOut({
      requestType: 'vendor',
      recipient: 'device',
      request: 0x04, // SET_DATA: 8N1
      value: 0x0008,
      index: controlInterface + 1,
    });
    const { value, index } = encodeFtdiBaud(baudRate);
    await device.controlTransferOut({
      requestType: 'vendor',
      recipient: 'device',
      request: 0x03, // SET_BAUD_RATE
      value,
      index: index | (controlInterface + 1),
    });
    await device.controlTransferOut({
      requestType: 'vendor',
      recipient: 'device',
      request: 0x01, // MODEM_CTRL: deassert DTR/RTS
      value: 0x0300,
      index: controlInterface + 1,
    }).catch(() => undefined);
    return;
  }

  if (driver === 'pl2303') {
    try {
      const lineCoding = new Uint8Array(7);
      new DataView(lineCoding.buffer).setUint32(0, baudRate, true);
      lineCoding[4] = 0;
      lineCoding[5] = 0;
      lineCoding[6] = 8;
      await device.controlTransferOut(
        {
          requestType: 'class',
          recipient: 'interface',
          request: 0x20,
          value: 0,
          index: controlInterface,
        },
        lineCoding
      );
    } catch {
      // Some PL2303 clones ignore standard CDC line coding
    }
    return;
  }

  // USB CDC-ACM
  const lineCoding = new Uint8Array(7);
  new DataView(lineCoding.buffer).setUint32(0, baudRate, true);
  lineCoding[4] = 0; // 1 stop bit
  lineCoding[5] = 0; // no parity
  lineCoding[6] = 8; // 8 data bits
  await device.controlTransferOut(
    {
      requestType: 'class',
      recipient: 'interface',
      request: 0x20, // SET_LINE_CODING
      value: 0,
      index: controlInterface,
    },
    lineCoding
  );
  await device.controlTransferOut({
    requestType: 'class',
    recipient: 'interface',
    request: 0x22, // SET_CONTROL_LINE_STATE (DTR=1, RTS=0)
    value: 0x0001,
    index: controlInterface,
  }).catch(() => undefined);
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

  let closed = true;
  let claimedControl = -1;
  let claimedData = -1;
  let outEndpoint = -1;
  let inEndpoint = -1;
  let inPacketSize = 64;
  let readableStream: ReadableStream<Uint8Array> | null = null;
  let writableStream: WritableStream<Uint8Array> | null = null;

  return {
    chipLabel,
    deviceName,
    vendorId: device.vendorId,
    productId: device.productId,
    driver,
    get readable() {
      return readableStream;
    },
    get writable() {
      return writableStream;
    },
    async open({ baudRate }: { baudRate: number }) {
      closed = false;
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

      inEndpoint = endpoints.inEndpoint;
      outEndpoint = endpoints.outEndpoint;
      inPacketSize = endpoints.inPacketSize;
      await configureSerialChip(device, driver, endpoints.controlInterface, baudRate);

      // Create streams ONLY after interfaces are claimed and endpoint numbers are set,
      // because ReadableStream.start() runs immediately upon construction.
      readableStream = new ReadableStream<Uint8Array>({
        async start(controller) {
          let consecutiveErrors = 0;
          while (!closed) {
            try {
              const result = await device.transferIn(inEndpoint, inPacketSize);
              consecutiveErrors = 0;
              if (closed) break;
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
                if (driver === 'ftdi') {
                  // FTDI prepends 2 modem/line status bytes to every bulk IN packet
                  if (raw.byteLength > 2) {
                    controller.enqueue(raw.slice(2));
                  }
                } else {
                  controller.enqueue(raw.slice());
                }
              }
            } catch (err) {
              if (closed) break;
              consecutiveErrors += 1;
              if (consecutiveErrors < 3 && device.opened !== false) {
                await new Promise((r) => setTimeout(r, 25));
                continue;
              }
              closed = true;
              try {
                controller.error(err);
              } catch {
                try {
                  controller.close();
                } catch {
                  // ignore
                }
              }
              break;
            }
          }
          if (closed) {
            try {
              controller.close();
            } catch {
              // ignore already closed/errored stream
            }
          }
        },
        cancel() {
          closed = true;
        },
      });

      writableStream = new WritableStream<Uint8Array>({
        async write(chunk) {
          if (closed) return;
          const copy = new Uint8Array(chunk.byteLength);
          copy.set(chunk);
          const res = await device.transferOut(outEndpoint, copy);
          if (res.status === 'stall' && device.clearHalt) {
            await device.clearHalt('out', outEndpoint).catch(() => undefined);
            await device.transferOut(outEndpoint, copy);
          }
        },
      });
    },
    async close() {
      closed = true;
      readableStream = null;
      writableStream = null;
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
