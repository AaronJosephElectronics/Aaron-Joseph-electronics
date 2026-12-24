import { isWebUsbSupported, requestWebUsbSerialPort, WebUsbSerialPort } from './webUsbSerial';

interface ReplPortLike {
  open: (options: { baudRate: number }) => Promise<void>;
  close: () => Promise<void>;
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
  deviceName?: string;
}

export interface MicropythonUploadOptions {
  code: string;
  filename?: string;
  mode?: 'auto' | 'webusb' | 'serial';
  onLog: (line: string) => void;
  onProgress: (pct: number) => void;
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function openReplUsbPort(mode: 'auto' | 'webusb' | 'serial'): Promise<{
  port: ReplPortLike;
  label: string;
}> {
  const inIframe = typeof window !== 'undefined' && window.self !== window.top;
  if (inIframe) {
    throw new Error('Open this website directly in a normal Chrome HTTPS tab to use USB OTG.');
  }

  const isAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);
  const hasSerial = typeof navigator !== 'undefined' && 'serial' in navigator;
  const hasUsb = isWebUsbSupported();

  const useWebUsb =
    mode === 'webusb' ||
    (mode === 'auto' && (isAndroid ? hasUsb : !hasSerial && hasUsb));

  if (useWebUsb) {
    if (!hasUsb) {
      throw new Error('WebUSB OTG is not available in this browser.');
    }
    const otg: WebUsbSerialPort = await requestWebUsbSerialPort('serial-chips');
    await otg.open({ baudRate: 115200 });
    return { port: otg, label: otg.deviceName };
  }

  if (!hasSerial) {
    throw new Error('Web Serial / WebUSB requires Chrome or Edge over HTTPS.');
  }
  const serialApi = (
    navigator as Navigator & { serial: { requestPort: () => Promise<ReplPortLike> } }
  ).serial;
  const port = await serialApi.requestPort();
  await port.open({ baudRate: 115200 });
  return { port, label: 'USB Serial Port' };
}

class ReplTransportHelper {
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private decoder = new TextDecoder();
  private encoder = new TextEncoder();
  private buffer = '';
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
          this.buffer += this.decoder.decode(value, { stream: true });
        }
      }
    } catch {
      // ignore stream stop
    }
  }

  clearBuffer() {
    this.buffer = '';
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
      await new Promise((r) => setTimeout(r, 20));
    }
    throw new Error('Timed out waiting for MicroPython REPL response.');
  }

  async execRaw(command: string, timeoutMs = 4000): Promise<string> {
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

  const { port, label } = await openReplUsbPort(options.mode || 'auto');
  const helper = new ReplTransportHelper(port);

  try {
    options.onLog(`Connected to ${label} at 115200 baud`);
    options.onProgress(15);

    // Interrupt any running user loop (Ctrl+C twice) and enter Raw REPL (Ctrl+A)
    helper.clearBuffer();
    await helper.writeText('\r\x03\x03');
    await new Promise((r) => setTimeout(r, 150));
    helper.clearBuffer();
    await helper.writeText('\r\x01');

    try {
      await helper.waitFor('raw REPL; CTRL-B to exit', 2800);
    } catch {
      throw new Error(
        'ESP32 did not answer in MicroPython REPL mode. If this board currently has Arduino C++ firmware, flash a MicroPython .bin once using the ESP32 Web Flasher tab first.'
      );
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
    await new Promise((r) => setTimeout(r, 80));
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
  mode: 'auto' | 'webusb' | 'serial' = 'auto'
): Promise<string> {
  const { port, label } = await openReplUsbPort(mode);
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
