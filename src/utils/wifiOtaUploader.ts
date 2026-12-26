import { verifyEspBinSignature } from './espWebFlasher';
import { sanitizeSketchFilename, sanitizeSerialText } from './sketchSecurityGuard';

export interface OtaTargetCheck {
  valid: boolean;
  normalizedUrl: string;
  reason?: string;
}

export interface WebReplOtaOptions {
  wsUrl: string;
  password: string;
  filename: 'main.py' | 'boot.py';
  code: string;
  softReboot?: boolean;
  onLog: (line: string) => void;
  onProgress: (percent: number) => void;
}

export interface HttpBinOtaOptions {
  endpointUrl: string;
  file: File;
  addressHex?: string;
  username?: string;
  password?: string;
  onLog: (line: string) => void;
  onProgress: (percent: number) => void;
}

function isLocalLanHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return false;
  if (host === 'localhost' || host === '127.0.0.1' || host === '::1') return true;
  if (host.endsWith('.local') || host.endsWith('.lan')) return true;

  // Block link-local cloud metadata address explicitly
  if (host === '169.254.169.254') return false;

  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!ipv4) return false;

  const octets = [Number(ipv4[1]), Number(ipv4[2]), Number(ipv4[3]), Number(ipv4[4])];
  if (octets.some((n) => n < 0 || n > 255)) return false;

  const [a, b] = octets;
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 169 && b === 254 && octets[2] !== 169) return true; // link-local non-metadata

  return false;
}

/**
 * Ensures Wi-Fi OTA targets are strictly valid local LAN or `.local` mDNS endpoints.
 */
export function validateOtaTargetUrl(
  rawUrl: string,
  kind: 'ws' | 'http'
): OtaTargetCheck {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      valid: false,
      normalizedUrl: '',
      reason:
        kind === 'ws'
          ? 'Enter your board WebREPL address (for example: ws://192.168.4.1:8266/).'
          : 'Enter your board HTTP OTA address (for example: http://192.168.4.1/update).',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      normalizedUrl: '',
      reason: `Invalid ${kind === 'ws' ? 'WebSocket' : 'HTTP'} URL format.`,
    };
  }

  const allowedProtocols =
    kind === 'ws' ? ['ws:', 'wss:'] : ['http:', 'https:'];
  if (!allowedProtocols.includes(parsed.protocol)) {
    return {
      valid: false,
      normalizedUrl: '',
      reason:
        kind === 'ws'
          ? 'WebREPL URL must start with ws:// or wss://.'
          : 'Firmware OTA URL must start with http:// or https://.',
    };
  }

  if (!isLocalLanHost(parsed.hostname)) {
    return {
      valid: false,
      normalizedUrl: '',
      reason:
        'Cyber Shield blocked external host: Wi-Fi OTA only connects to local router/AP IP addresses (192.168.x.x, 10.x.x.x, 172.16–31.x.x) or *.local board names.',
    };
  }

  return {
    valid: true,
    normalizedUrl: parsed.toString(),
  };
}

export function isMixedContentBlockedRisk(targetUrl: string): boolean {
  if (typeof window === 'undefined') return false;
  const pageIsHttps = window.location.protocol === 'https:';
  const lower = targetUrl.trim().toLowerCase();
  return pageIsHttps && (lower.startsWith('http://') || lower.startsWith('ws://'));
}

/**
 * Builds the 82-byte MicroPython WebREPL WEBREPL_REQ_S binary put header (`<2sBBQLH64s`).
 */
function buildWebReplPutHeader(filename: string, fileSize: number): ArrayBuffer {
  const safeName = sanitizeSketchFilename(filename, '.py').slice(0, 63);
  const encoder = new TextEncoder();
  const nameBytes = encoder.encode(safeName);

  const buf = new ArrayBuffer(82);
  const view = new DataView(buf);
  const bytes = new Uint8Array(buf);

  // Magic 'WA'
  bytes[0] = 0x57; // W
  bytes[1] = 0x41; // A
  // op = 1 (WEBREPL_PUT_FILE), flags = 0
  view.setUint8(2, 1);
  view.setUint8(3, 0);
  // 8-byte unused offset/padding (bytes 4..11) left 0
  view.setUint32(4, 0, true);
  view.setUint32(8, 0, true);
  // uint32 little-endian file size
  view.setUint32(12, fileSize >>> 0, true);
  // uint16 little-endian filename length
  view.setUint16(16, nameBytes.length, true);
  // 64-byte null-padded filename starting at offset 18
  bytes.set(nameBytes, 18);

  return buf;
}

function parseWebReplAck(data: ArrayBuffer): { ok: boolean; code: number } {
  if (data.byteLength < 4) return { ok: false, code: -1 };
  const view = new DataView(data);
  const b0 = view.getUint8(0);
  const b1 = view.getUint8(1);
  const code = view.getUint16(2, true);
  return {
    ok: b0 === 0x57 && b1 === 0x42 && code === 0, // 'W', 'B', status == 0
    code,
  };
}

/**
 * Uploads MicroPython source code (`main.py` or `boot.py`) directly to an ESP32
 * over local Wi-Fi using MicroPython's official WebREPL binary WebSocket protocol.
 */
export async function uploadMicropythonViaWebReplOta(
  options: WebReplOtaOptions
): Promise<void> {
  const check = validateOtaTargetUrl(options.wsUrl, 'ws');
  if (!check.valid) {
    throw new Error(check.reason || 'Invalid WebREPL URL.');
  }
  if (!options.code.trim()) {
    throw new Error('Code buffer is empty — nothing to upload.');
  }

  const encoder = new TextEncoder();
  const payload = encoder.encode(options.code);
  const safeFilename = options.filename === 'boot.py' ? 'boot.py' : 'main.py';

  options.onProgress(5);
  options.onLog(`Connecting wirelessly to WebREPL at ${check.normalizedUrl}...`);

  await new Promise<void>((resolve, reject) => {
    let settled = false;
    let stage: 'auth_wait' | 'auth_sent' | 'put_hdr_ack' | 'streaming' | 'final_ack' | 'done' =
      'auth_wait';
    let textBuffer = '';

    let ws: WebSocket;
    try {
      ws = new WebSocket(check.normalizedUrl);
      ws.binaryType = 'arraybuffer';
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to open WebSocket.';
      if (isMixedContentBlockedRisk(check.normalizedUrl)) {
        reject(
          new Error(
            `Browser security blocked plain ws:// from this HTTPS page (${msg}). Use Chrome Site Settings -> Allow "Insecure content" for local board IP, or connect via USB OTG.`
          )
        );
      } else {
        reject(new Error(`WebREPL connection failed: ${msg}`));
      }
      return;
    }

    const timeoutId = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        try {
          ws.close();
        } catch {
          // ignore
        }
        reject(
          new Error(
            'Wi-Fi OTA connection timed out (12s). Check that your phone/PC is on the same Wi-Fi as the ESP32 and `webrepl.start()` is active.'
          )
        );
      }
    }, 12000);

    const fail = (message: string) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      try {
        ws.close();
      } catch {
        // ignore
      }
      reject(new Error(message));
    };

    const succeed = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      try {
        ws.close();
      } catch {
        // ignore
      }
      resolve();
    };

    ws.onerror = () => {
      if (isMixedContentBlockedRisk(check.normalizedUrl)) {
        fail(
          'Could not open ws:// from an HTTPS page (browser mixed-content policy). Enable "Insecure content" in Chrome Site Settings for your LAN board IP or flash via USB OTG.'
        );
      } else {
        fail(
          `Unable to reach ${check.normalizedUrl}. Verify board IP, port 8266, and Wi-Fi connection.`
        );
      }
    };

    ws.onclose = (ev) => {
      if (!settled && stage !== 'done') {
        fail(`WebREPL socket closed unexpectedly (code ${ev.code}).`);
      }
    };

    const streamFileChunks = () => {
      stage = 'streaming';
      const CHUNK = 1024;
      let offset = 0;

      const pumpNext = () => {
        if (settled) return;
        if (offset < payload.length) {
          const end = Math.min(payload.length, offset + CHUNK);
          ws.send(payload.slice(offset, end).buffer);
          offset = end;
          const pct = 25 + Math.round((offset / payload.length) * 65);
          options.onProgress(pct);
          window.setTimeout(pumpNext, 12);
        } else {
          stage = 'final_ack';
          options.onProgress(94);
          options.onLog('Waiting for ESP32 WebREPL write confirmation...');
        }
      };

      pumpNext();
    };

    ws.onmessage = (event) => {
      if (typeof event.data === 'string') {
        const cleanChunk = sanitizeSerialText(event.data);
        textBuffer += cleanChunk;

        if (stage === 'auth_wait' && textBuffer.includes('Password:')) {
          stage = 'auth_sent';
          textBuffer = '';
          options.onProgress(15);
          options.onLog('Authenticating WebREPL session...');
          ws.send(`${options.password}\r\n`);
          return;
        }

        if (stage === 'auth_sent') {
          if (/Access denied/i.test(textBuffer)) {
            fail('WebREPL rejected password ("Access denied"). Check your WebREPL password.');
            return;
          }
          if (textBuffer.includes('>>>') || /WebREPL connected/i.test(textBuffer)) {
            stage = 'put_hdr_ack';
            textBuffer = '';
            options.onProgress(22);
            options.onLog(`Sending ${safeFilename} (${payload.length} bytes) over Wi-Fi OTA...`);
            ws.send(buildWebReplPutHeader(safeFilename, payload.length));
            return;
          }
        }
        return;
      }

      if (event.data instanceof ArrayBuffer) {
        const ack = parseWebReplAck(event.data);
        if (stage === 'put_hdr_ack') {
          if (!ack.ok) {
            fail(`ESP32 refused file header (WebREPL error code ${ack.code}).`);
            return;
          }
          streamFileChunks();
          return;
        }
        if (stage === 'final_ack') {
          if (!ack.ok) {
            fail(`ESP32 write verification failed (WebREPL error code ${ack.code}).`);
            return;
          }
          if (options.softReboot) {
            options.onLog('Triggering soft reboot (Ctrl+D) over Wi-Fi...');
            ws.send('\x04');
          }
          options.onProgress(100);
          options.onLog(`Done! ${safeFilename} uploaded wirelessly via Wi-Fi OTA.`);
          stage = 'done';
          succeed();
        }
      }
    };
  });
}

/**
 * Flashes a verified `.bin` firmware image directly over local Wi-Fi to an ESP32
 * HTTP OTA endpoint (`/update` compatible with ESP32 WebServer, ElegantOTA, AsyncOTA).
 */
export async function uploadBinViaHttpOta(options: HttpBinOtaOptions): Promise<void> {
  const check = validateOtaTargetUrl(options.endpointUrl, 'http');
  if (!check.valid) {
    throw new Error(check.reason || 'Invalid OTA HTTP URL.');
  }

  const sig = await verifyEspBinSignature(options.file, options.addressHex || '0x10000');
  if (!sig.valid) {
    throw new Error(sig.reason || 'Blocked invalid .bin firmware image.');
  }

  options.onProgress(4);
  options.onLog(
    `Verified firmware signature (${sig.detectedKind}). Uploading ${options.file.name} (${options.file.size.toLocaleString()} bytes) to ${check.normalizedUrl}...`
  );

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', check.normalizedUrl, true);
    xhr.timeout = 90000;

    if (options.username || options.password) {
      const creds = `${options.username || 'admin'}:${options.password || ''}`;
      try {
        const bytes = new TextEncoder().encode(creds);
        let binary = '';
        for (const b of bytes) binary += String.fromCharCode(b);
        xhr.setRequestHeader('Authorization', `Basic ${btoa(binary)}`);
      } catch {
        // ignore encoding errors
      }
    }

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        const pct = Math.min(98, Math.max(5, Math.round((ev.loaded / ev.total) * 95)));
        options.onProgress(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        options.onProgress(100);
        const bodyPreview = sanitizeSerialText((xhr.responseText || '').trim().slice(0, 140));
        options.onLog(
          bodyPreview
            ? `ESP32 OTA response (${xhr.status}): ${bodyPreview}`
            : `ESP32 HTTP OTA complete (${xhr.status} OK) — board is rebooting into new firmware.`
        );
        resolve();
      } else {
        reject(
          new Error(
            `Board returned HTTP ${xhr.status}${xhr.statusText ? ` (${xhr.statusText})` : ''}. Check OTA endpoint path (/update) and credentials.`
          )
        );
      }
    };

    xhr.onerror = () => {
      if (isMixedContentBlockedRisk(check.normalizedUrl)) {
        reject(
          new Error(
            'Browser blocked plain http:// request from HTTPS page (Mixed Content) or board CORS headers are missing. Allow "Insecure content" for local LAN IP in Chrome Site Settings, include CORS header on ESP32 `/update`, or flash via USB OTG.'
          )
        );
      } else {
        reject(
          new Error(
            `Wi-Fi OTA network error reaching ${check.normalizedUrl}. Verify board Wi-Fi IP, '/update' route, and CORS header ('Access-Control-Allow-Origin').`
          )
        );
      }
    };

    xhr.ontimeout = () => {
      reject(new Error('Wi-Fi OTA upload timed out after 90s. Check board signal strength.'));
    };

    const formData = new FormData();
    formData.append('update', options.file, options.file.name);
    xhr.send(formData);
  });
}
