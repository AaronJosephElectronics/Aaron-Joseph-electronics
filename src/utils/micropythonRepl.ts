import {
  describeUsbPickerError,
  isWebUsbSupported,
  requestWebUsbSerialPort,
  WebUsbSerialPort,
} from './webUsbSerial';

interface ReplPortLike {
  open: (options: { baudRate: number }) => Promise<void>;
  close: () => Promise<void>;
  setSignals?: (signals: {
    dataTerminalReady?: boolean;
    requestToSend?: boolean;
  }) => Promise<void>;
  getInfo?: () => { usbVendorId?: number; usbProductId?: number };
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
  deviceName?: string;
  driver?: string;
}

export interface MicropythonUploadOptions {
  code: string;
  filename?: string;
  mode?: 'auto' | 'webusb' | 'serial';
  filterMode?: 'serial-chips' | 'all';
  onLog: (line: string) => void;
  onProgress: (pct: number) => void;
}

const UART_BRIDGE_VENDORS = new Set([0x10c4, 0x1a86, 0x0403, 0x067b]);

function isNativeUsbCdc(port: ReplPortLike): boolean {
  if (port.driver) {
    return port.driver === 'cdc';
  }
  const vid = port.getInfo?.()?.usbVendorId;
  if (vid === undefined) return true;
  if (UART_BRIDGE_VENDORS.has(vid)) return false;
  return true;
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function sleep(ms: number): Promise<void> {
  await new Promise((r) => setTimeout(r, ms));
}

async function safeSetSignals(
  port: ReplPortLike,
  signals: { dataTerminalReady?: boolean; requestToSend?: boolean }
): Promise<void> {
  if (!port.setSignals) return;
  try {
    await port.setSignals(signals);
  } catch {
    // Some adapters ignore optional modem signal controls
  }
}

async function openReplUsbPort(
  mode: 'auto' | 'webusb' | 'serial',
  filterMode: 'serial-chips' | 'all' = 'serial-chips'
): Promise<{
  port: ReplPortLike;
  label: string;
  nativeCdc: boolean;
}> {
  const inIframe = typeof window !== 'undefined' && window.self !== window.top;
  if (inIframe) {
    throw new Error('Open this website directly in a normal Chrome HTTPS tab to use USB OTG.');
  }

  const isAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);
  const hasSerial = typeof navigator !== 'undefined' && 'serial' in navigator;
  const hasUsb = isWebUsbSupported();

  const useWebUsb =
    (filterMode === 'all' && hasUsb) ||
    (mode === 'webusb' && hasUsb) ||
    (mode === 'serial' && !hasSerial && hasUsb) ||
    (mode === 'auto' && (isAndroid ? hasUsb : !hasSerial && hasUsb));

  let port: ReplPortLike;
  let label: string;

  if (useWebUsb) {
    if (!hasUsb) {
      throw new Error('WebUSB OTG is not available in this browser.');
    }
    try {
      const otg: WebUsbSerialPort = await requestWebUsbSerialPort(filterMode);
      await otg.open({ baudRate: 115200 });
      port = otg;
      label = otg.deviceName;
    } catch (err) {
      throw new Error(describeUsbPickerError(err, 'webusb', filterMode));
    }
  } else {
    if (!hasSerial) {
      throw new Error('Web Serial / WebUSB requires Chrome or Edge over HTTPS.');
    }
    const serialApi = (
      navigator as Navigator & { serial: { requestPort: () => Promise<ReplPortLike> } }
    ).serial;
    try {
      port = await serialApi.requestPort();
      await port.open({ baudRate: 115200 });
      label = 'USB Serial Port';
    } catch (err) {
      throw new Error(describeUsbPickerError(err, 'serial', filterMode));
    }
  }

  const nativeCdc = isNativeUsbCdc(port);
  // Critical polarity rule:
  // - Native USB CDC (ESP32-S3/C3/C6, Pico) needs DTR=true or MicroPython silently drops REPL output.
  // - Classic UART bridges (CP2102/CH340/FTDI) use DTR=false, RTS=false for normal RUN mode
  //   (setting DTR=true, RTS=false pulls IO0 LOW on ESP32 auto-reset circuits!).
  await safeSetSignals(port, {
    dataTerminalReady: nativeCdc,
    requestToSend: false,
  });

  return { port, label, nativeCdc };
}

function sanitizePreview(raw: string, maxLen = 180): string {
  const cleaned = raw
    .replace(/\x1b\[[0-9;]*[A-Za-z]/g, '')
    .replace(/[^\x20-\x7E\r\n]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length <= maxLen) return cleaned;
  return cleaned.slice(cleaned.length - maxLen);
}

function buildHandshakeFailureMessage(preview: string): string {
  const lower = preview.toLowerCase();

  if (lower.includes('waiting for download') || lower.includes('download mode')) {
    return `Your ESP32 is still stuck in bootloader download mode (it replied: "${preview}"). Tap the EN/RST button on the board ONCE (or unplug/replug USB), wait 2 seconds, then tap Upload OTG again.`;
  }

  if (
    lower.includes('invalid header') ||
    lower.includes('flash read err') ||
    lower.includes('csum err') ||
    lower.includes('rst:0x10') ||
    lower.includes('rst:0x3') ||
    lower.includes('invalid image')
  ) {
    return `Your ESP32 is boot-looping instead of starting MicroPython (it replied: "${preview}"). Open the .bin Flasher, check "Erase entire flash", double-check the offset (0x1000 for classic ESP32, 0x0 for ESP32-S3 / C3), and re-flash the MicroPython .bin.`;
  }

  if (lower.includes('>>>') || lower.includes('micropython')) {
    return `MicroPython IS running on your ESP32 (it replied: "${preview}"), but Raw REPL did not finish opening. Unplug and replug the USB cable once (or press EN/RST), wait 2 seconds, and tap Upload OTG again.`;
  }

  if (preview) {
    return `Your ESP32 sent data, but did not enter MicroPython Raw REPL (it replied: "${preview}"). Try pressing EN/RST once and uploading again, or open the .bin Flasher with "Erase entire flash" checked (0x1000 for classic ESP32, 0x0 for ESP32-S3 / C3).`;
  }

  return 'Your ESP32 sent no MicroPython reply at 115200 baud. Press the EN/RST button once and retry Upload OTG. If it still fails, re-flash the MicroPython .bin with "Erase entire flash" checked (offset 0x1000 for classic ESP32, or 0x0 for ESP32-S3 / C3), or tap "Save .ino" for ArduinoDroid / Arduino IDE.';
}

class ReplTransportHelper {
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private decoder = new TextDecoder();
  private encoder = new TextEncoder();
  private buffer = '';
  private transcript = '';
  private stopped = false;

  constructor(private port: ReplPortLike) {
    if (port.readable) {
      this.reader = port.readable.getReader();
      void this.pump();
    }
  }

  private async pump() {
    if (!this.reader) return;
    try {
      while (!this.stopped) {
        const { value, done } = await this.reader.read();
        if (done) break;
        if (value) {
          const text = this.decoder.decode(value, { stream: true });
          this.buffer += text;
          this.transcript += text;
          if (this.transcript.length > 1200) {
            this.transcript = this.transcript.slice(this.transcript.length - 1200);
          }
        }
      }
    } catch {
      // ignore stream stop
    }
  }

  clearBuffer() {
    this.buffer = '';
  }

  getBuffer(): string {
    return this.buffer;
  }

  getTranscriptPreview(): string {
    return sanitizePreview(this.transcript);
  }

  async writeBytes(bytes: Uint8Array) {
    const writer = this.port.writable?.getWriter();
    if (!writer) throw new Error('USB port is not writable.');
    try {
      await writer.write(bytes);
    } finally {
      writer.releaseLock();
    }
  }

  async writeText(text: string) {
    await this.writeBytes(this.encoder.encode(text));
  }

  async waitFor(pattern: string | RegExp, timeoutMs = 3000): Promise<string> {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (typeof pattern === 'string') {
        if (this.buffer.includes(pattern)) {
          return this.buffer;
        }
      } else if (pattern.test(this.buffer)) {
        return this.buffer;
      }
      await sleep(20);
    }
    throw new Error('Timed out waiting for MicroPython REPL response.');
  }

  async enterRawRepl(timeoutMs: number): Promise<boolean> {
    const deadline = Date.now() + timeoutMs;
    let resentRawCtrlA = false;
    const rawReplPattern = /raw repl|ctrl-b to exit/i;

    while (Date.now() < deadline) {
      if (rawReplPattern.test(this.buffer)) {
        // Give the trailing '>' prompt a brief moment to arrive so execRaw starts cleanly
        await sleep(80);
        return true;
      }
      // If friendly REPL prompt appeared, poke Ctrl+A once more in case the first byte arrived mid-boot
      if (!resentRawCtrlA && this.buffer.includes('>>>')) {
        resentRawCtrlA = true;
        await this.writeText('\r\x01');
      }
      await sleep(25);
    }
    return false;
  }

  async execRaw(command: string, timeoutMs = 4500): Promise<string> {
    this.clearBuffer();
    await this.writeText(command + '\x04');
    const full = await this.waitFor(/\x04[\s\S]*\x04>/, timeoutMs);
    const firstEof = full.indexOf('\x04');
    const secondEof = full.indexOf('\x04', firstEof + 1);
    const okPart = full.slice(0, firstEof);
    const errPart = full.slice(firstEof + 1, secondEof >= 0 ? secondEof : full.length).trim();
    if (errPart) {
      throw new Error(`MicroPython error: ${errPart}`);
    }
    return okPart.replace(/^OK/, '').trim();
  }

  async stop() {
    this.stopped = true;
    try {
      if (this.reader) {
        await this.reader.cancel();
        this.reader = null;
      }
    } catch {
      // ignore cancel error
    }
  }
}

export async function uploadMicropythonMainPy(options: MicropythonUploadOptions): Promise<void> {
  const filename = options.filename || 'main.py';
  options.onProgress(5);
  options.onLog('Select your ESP32 running MicroPython...');

  const { port, label, nativeCdc } = await openReplUsbPort(
    options.mode || 'auto',
    options.filterMode || 'serial-chips'
  );
  const helper = new ReplTransportHelper(port);

  try {
    options.onLog(
      `Connected to ${label} at 115200 baud (${nativeCdc ? 'USB CDC' : 'UART bridge'})`
    );
    options.onProgress(15);

    let replReady = false;

    for (let attempt = 1; attempt <= 3; attempt++) {
      if (attempt === 1) {
        options.onLog('Waiting for MicroPython REPL prompt (Ctrl+C, Ctrl+A)...');
        await sleep(nativeCdc ? 500 : 750);
      } else if (attempt === 2 && !nativeCdc && port.setSignals) {
        options.onLog('No REPL yet — sending clean EN/RST reset pulse to boot MicroPython...');
        await safeSetSignals(port, { dataTerminalReady: false, requestToSend: true });
        await sleep(140);
        await safeSetSignals(port, { dataTerminalReady: false, requestToSend: false });
        // Classic ESP32 MicroPython cold boot takes ~1.2–2.0s after EN release
        await sleep(1900);
      } else {
        options.onLog(`Retrying MicroPython handshake (${attempt}/3)...`);
        await sleep(700);
      }

      // Interrupt any running main.py loop (Ctrl+C twice) and exit stuck Raw/paste mode (Ctrl+B)
      helper.clearBuffer();
      await helper.writeText('\r\x03\x03');
      await sleep(320);

      // If board booted in download mode, fail fast after checking once post-reset
      const interruptText = sanitizePreview(helper.getBuffer());
      if (
        interruptText.toLowerCase().includes('waiting for download') &&
        (attempt >= 2 || nativeCdc || !port.setSignals)
      ) {
        break;
      }

      await helper.writeText('\x02');
      await sleep(120);

      helper.clearBuffer();
      await helper.writeText('\r\x01');

      const waitMs = attempt === 1 ? 2600 : attempt === 2 ? 3200 : 2500;
      if (await helper.enterRawRepl(waitMs)) {
        replReady = true;
        break;
      }
    }

    if (!replReady) {
      const preview = helper.getTranscriptPreview();
      if (preview) {
        options.onLog(`Board replied with: "${preview}"`);
      } else {
        options.onLog('Board sent 0 bytes at 115200 baud (no MicroPython prompt detected).');
      }
      throw new Error(buildHandshakeFailureMessage(preview));
    }

    options.onLog(`Entered MicroPython Raw REPL. Writing ${filename}...`);
    options.onProgress(30);

    const bytes = new TextEncoder().encode(options.code);
    await helper.execRaw(`import ubinascii\n_f = open('${filename}', 'wb')`);

    const rawChunkBytes = 384; // Encodes cleanly to base64 without overflowing ESP32 REPL input buffer
    const totalChunks = Math.max(1, Math.ceil(bytes.length / rawChunkBytes));

    for (let i = 0; i < totalChunks; i++) {
      const slice = bytes.subarray(i * rawChunkBytes, Math.min(bytes.length, (i + 1) * rawChunkBytes));
      const b64 = uint8ToBase64(slice);
      await helper.execRaw(`_f.write(ubinascii.a2b_base64('${b64}'))`);
      const pct = 30 + Math.round(((i + 1) / totalChunks) * 58);
      options.onProgress(pct);
    }

    await helper.execRaw('_f.close()\ndel _f');
    options.onLog(`Saved ${filename} (${bytes.length} bytes) cleanly to ESP32 flash.`);
    options.onProgress(94);

    // Exit Raw REPL (Ctrl+B) and soft-reboot (Ctrl+D) so main.py runs immediately
    await helper.writeText('\x02');
    await sleep(80);
    await helper.writeText('\x04');
    options.onProgress(100);
    options.onLog(`Soft-rebooted ESP32 — ${filename} is now running! Open the Serial Monitor above to see live output.`);
  } finally {
    await helper.stop();
    try {
      await port.close();
    } catch {
      // ignore close errors
    }
  }
}

export async function sendMicropythonControlCommand(
  action: 'stop' | 'reboot',
  mode: 'auto' | 'webusb' | 'serial' = 'auto',
  filterMode: 'serial-chips' | 'all' = 'serial-chips'
): Promise<string> {
  const { port, label } = await openReplUsbPort(mode, filterMode);
  const writer = port.writable?.getWriter();
  try {
    if (!writer) throw new Error('USB port is not writable.');
    const encoder = new TextEncoder();
    const seq = action === 'stop' ? '\r\x03\x03' : '\r\x03\x04';
    await writer.write(encoder.encode(seq));
    return action === 'stop'
      ? `Sent Ctrl+C stop signal to ${label}.`
      : `Sent Ctrl+D soft reboot to ${label}.`;
  } finally {
    try {
      writer?.releaseLock();
    } catch {
      // ignore
    }
    try {
      await port.close();
    } catch {
      // ignore
    }
  }
}
