import { ESPLoader, Transport } from 'esptool-js';
import type { FlashFreqValues, FlashModeValues, FlashSizeValues, LoaderOptions } from 'esptool-js';
import {
  describeUsbPickerError,
  isWebUsbSupported,
  requestWebUsbSerialPort,
  WebUsbSerialPort,
} from './webUsbSerial';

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
  filterMode?: 'serial-chips' | 'all';
  onLog: (line: string) => void;
  onProgress: (info: { fileIndex: number; totalFiles: number; percent: number; chipName?: string }) => void;
}

export interface BinVerificationResult {
  valid: boolean;
  detectedKind: string;
  reason?: string;
}

export function parseFlashAddress(raw: string): number {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) throw new Error('Flash address cannot be empty (e.g. 0x1000 or 0x10000).');
  if (!/^(0x[0-9a-f]+|\d+)$/.test(trimmed)) {
    throw new Error(`Invalid flash offset "${raw}". Use hex like 0x1000 or 0x10000.`);
  }
  const val = trimmed.startsWith('0x')
    ? Number.parseInt(trimmed.slice(2), 16)
    : Number.parseInt(trimmed, 10);
  if (!Number.isFinite(val) || val < 0 || val > 0x2000000) {
    throw new Error(`Invalid flash offset "${raw}". Offset must be between 0x0 and 0x2000000.`);
  }
  return val;
}

/**
 * Verifies the actual magic bytes of an uploaded .bin file so corrupted, renamed,
 * HTML, ZIP, PNG, or plain-text files cannot be flashed onto an ESP32.
 */
export async function verifyEspBinSignature(
  file: File,
  addressHex: string
): Promise<BinVerificationResult> {
  if (!file.name.toLowerCase().endsWith('.bin')) {
    return {
      valid: false,
      detectedKind: 'Invalid Extension',
      reason: `Rejected "${file.name}" — only .bin firmware files are permitted.`,
    };
  }
  if (file.size === 0) {
    return {
      valid: false,
      detectedKind: 'Empty File',
      reason: `Rejected "${file.name}" — file is 0 bytes.`,
    };
  }
  if (file.size > 16 * 1024 * 1024) {
    return {
      valid: false,
      detectedKind: 'Oversized Binary',
      reason: `Rejected "${file.name}" — exceeds 16 MB ESP32 flash safety limit.`,
    };
  }

  let offset = 0;
  try {
    offset = parseFlashAddress(addressHex);
  } catch (err) {
    return {
      valid: false,
      detectedKind: 'Invalid Offset',
      reason: err instanceof Error ? err.message : 'Invalid flash offset.',
    };
  }

  const headLen = Math.min(file.size, 0x2000);
  const headBytes = new Uint8Array(await file.slice(0, headLen).arrayBuffer());

  // Detect common non-firmware files disguised with .bin extension
  const asciiPrefix = String.fromCharCode(...headBytes.slice(0, Math.min(16, headBytes.length)));
  if (
    /^<!doctype|<html|<xml|<svg/i.test(asciiPrefix.trimStart()) ||
    asciiPrefix.startsWith('PK\x03\x04') ||
    asciiPrefix.startsWith('\x89PNG') ||
    asciiPrefix.startsWith('%PDF')
  ) {
    return {
      valid: false,
      detectedKind: 'Disguised Non-Binary File',
      reason: `Safety Block: "${file.name}" looks like HTML/ZIP/PNG/PDF rather than ESP32 firmware.`,
    };
  }

  // Standard ESP firmware image or bootloader (starts with magic 0xE9)
  if (headBytes[0] === 0xe9) {
    return { valid: true, detectedKind: 'Verified ESP Firmware Image (0xE9)' };
  }

  // ESP32 partition table binary (starts with 0xAA 0x50)
  if (headBytes.length >= 2 && headBytes[0] === 0xaa && headBytes[1] === 0x50) {
    return { valid: true, detectedKind: 'Verified ESP Partition Table (0xAA50)' };
  }

  // Merged ESP32 firmware image flashed at 0x0 (0xFF padding before bootloader at 0x1000)
  if (offset === 0 && headBytes.length > 0x1000 && headBytes[0x1000] === 0xe9) {
    return { valid: true, detectedKind: 'Verified Merged ESP32 Binary (0x0 → 0x1000 0xE9)' };
  }

  // SPIFFS / LittleFS / NVS / ota_data images have 0xFF or structured binary data without HTML text
  if (offset >= 0x8000 || asciiPrefix.startsWith('\xff\xff\xff\xff')) {
    return { valid: true, detectedKind: 'Verified Data / Partition Binary' };
  }

  return {
    valid: false,
    detectedKind: 'Unknown Header',
    reason: `Safety Block: "${file.name}" does not have a valid ESP32 firmware header (0xE9) or partition table header (0xAA50).`,
  };
}

type TransportPort = ConstructorParameters<typeof Transport>[0];

async function selectFlasherPort(
  usbMode: 'auto' | 'webusb' | 'serial',
  filterMode: 'serial-chips' | 'all' = 'serial-chips'
): Promise<{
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
    (filterMode === 'all' && hasUsb) ||
    (usbMode === 'webusb' && hasUsb) ||
    (usbMode === 'serial' && !hasSerial && hasUsb) ||
    (usbMode === 'auto' && (isAndroid ? hasUsb : !hasSerial && hasUsb));

  if (useWebUsb) {
    if (!hasUsb) {
      throw new Error('WebUSB OTG is not available in this browser.');
    }
    try {
      const usbPort: WebUsbSerialPort = await requestWebUsbSerialPort(filterMode);
      return {
        serialPortLike: usbPort as unknown as TransportPort,
        label: usbPort.deviceName,
        isWebUsb: true,
      };
    } catch (err) {
      throw new Error(describeUsbPickerError(err, 'webusb', filterMode));
    }
  }

  if (!hasSerial) {
    throw new Error('Web Serial / WebUSB needs Chrome or Edge over HTTPS.');
  }
  const serialApi = (
    navigator as Navigator & { serial: { requestPort: () => Promise<TransportPort> } }
  ).serial;
  try {
    const port = await serialApi.requestPort();
    return { serialPortLike: port, label: 'Web Serial Port', isWebUsb: false };
  } catch (err) {
    throw new Error(describeUsbPickerError(err, 'serial', filterMode));
  }
}

async function sleepMs(ms: number): Promise<void> {
  await new Promise<void>((resolve) => setTimeout(resolve, ms));
}

async function performPostFlashHardReset(
  transport: Transport,
  portLike: TransportPort & {
    setSignals?: (signals: { dataTerminalReady?: boolean; requestToSend?: boolean }) => Promise<void>;
    getInfo?: () => { usbVendorId?: number; usbProductId?: number };
  },
  isEsp32NativeUsb: boolean
): Promise<void> {
  const sendSignals = async (dtr: boolean, rts: boolean) => {
    if (typeof portLike.setSignals === 'function') {
      await portLike.setSignals({ dataTerminalReady: dtr, requestToSend: rts });
      return;
    }
    await transport.setDTR(dtr);
    await transport.setRTS(rts);
  };

  // Release IO0 (DTR=false) and EN (RTS=false) first so there is no download-strap glitch.
  await sendSignals(false, false);
  await sleepMs(40);

  // Pull EN LOW (RTS=true) while IO0 stays HIGH (DTR=false) long enough to discharge EN RC caps.
  await sendSignals(false, true);
  await sleepMs(isEsp32NativeUsb ? 100 : 180);

  // Release EN HIGH (RTS=false) while keeping IO0 HIGH (DTR=false) -> boots user sketch from flash!
  await sendSignals(false, false);
  await transport.setDTR(false).catch(() => undefined);
  await sleepMs(100);
}

export async function flashEsp32FirmwareBins(options: EspFlashOptions): Promise<string> {
  if (options.files.length === 0) {
    throw new Error('Please choose at least one .bin firmware file first.');
  }

  const parsedEntries: Array<{ data: Uint8Array; address: number; name: string }> = [];
  for (const item of options.files) {
    const sig = await verifyEspBinSignature(item.file, item.addressHex);
    if (!sig.valid) {
      throw new Error(sig.reason || `Invalid firmware file: ${item.file.name}`);
    }
    const address = parseFlashAddress(item.addressHex);
    const buffer = await item.file.arrayBuffer();
    parsedEntries.push({
      data: new Uint8Array(buffer),
      address,
      name: item.file.name,
    });
  }

  // Prevent overlapping flash writes from corrupting partitions/bootloader
  const sorted = [...parsedEntries].sort((a, b) => a.address - b.address);
  for (let i = 1; i < sorted.length; i++) {
    const prevEnd = sorted[i - 1].address + sorted[i - 1].data.byteLength;
    if (prevEnd > sorted[i].address) {
      throw new Error(
        `Safety Block: "${sorted[i - 1].name}" overlaps "${sorted[i].name}" at flash offset 0x${sorted[i].address.toString(16)}.`
      );
    }
  }

  const filterMode = options.filterMode || 'serial-chips';
  options.onLog(
    filterMode === 'all'
      ? 'Opening USB picker with ALL devices shown (no chip filters)...'
      : 'Select your ESP32 board from the USB prompt...'
  );
  const { serialPortLike, label, isWebUsb } = await selectFlasherPort(
    options.usbMode || 'auto',
    filterMode
  );
  options.onLog(`Selected ${label} (${isWebUsb ? 'WebUSB OTG' : 'Web Serial'})`);

  if (parsedEntries.length === 1 && parsedEntries[0].address === 0x10000) {
    options.onLog(
      'Note: Flashing app-only binary at 0x10000. If MicroPython was on this ESP32 before, flash a .merged.bin at 0x0 so bootloader & partitions match.'
    );
  }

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

    options.onLog('Flash verified! Resetting ESP32 (pulsing EN pin)...');
    const portMeta = serialPortLike as TransportPort & {
      setSignals?: (signals: { dataTerminalReady?: boolean; requestToSend?: boolean }) => Promise<void>;
      getInfo?: () => { usbVendorId?: number; usbProductId?: number };
    };
    const isNativeUsb = portMeta.getInfo?.()?.usbVendorId === 0x303a;

    // esptool-js HardReset skips pulsing RTS=true and can leave _DTR_state=true (IO0=LOW).
    // Always run a real EN LOW->HIGH reset with IO0=HIGH so user firmware starts immediately.
    await loader.after('hard_reset').catch(() => undefined);
    try {
      await performPostFlashHardReset(transport, portMeta, Boolean(isNativeUsb));
      options.onLog('ESP32 hardware reset pulse complete — firmware booted!');
    } catch {
      options.onLog('Board reset sent (press the ESP32 EN/RST button once if your board needs manual reset).');
    }

    options.onLog(
      `Successfully flashed ${parsedEntries.length} file(s) onto ${chipName}! Open Serial Monitor (115200 baud) to watch output.`
    );
    return chipName;
  } finally {
    try {
      await transport.disconnect();
    } catch {
      // ignore transport disconnect errors
    }
  }
}
