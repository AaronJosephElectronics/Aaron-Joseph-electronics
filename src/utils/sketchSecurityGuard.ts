export interface CodeSecurityFinding {
  id: string;
  severity: 'warn' | 'block';
  title: string;
  detail: string;
}

export interface CodeSecurityReport {
  riskLevel: 'safe' | 'caution' | 'warning';
  hasSecrets: boolean;
  hasBidiChars: boolean;
  findings: CodeSecurityFinding[];
}

const BIDI_CONTROL_REGEX = /[\u202A-\u202E\u2066-\u2069\u200E\u200F]/g;
const ANSI_ESCAPE_REGEX = /\x1B(?:[@-Z\\-_]|\[[0-?]*[ -/]*[@-~]|\][^\x07\x1B]*(?:\x07|\x1B\\))/g;
const UNSAFE_CTRL_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;

const PLACEHOLDER_SECRETS = new Set([
  '',
  'your_wifi_password',
  'your-password',
  'password',
  'your_ssid',
  'your_api_key',
  'redacted',
  '***redacted***',
  'changeme',
  'xxxx',
]);

function isPlaceholderSecret(val: string): boolean {
  const lower = val.trim().toLowerCase();
  if (!lower || PLACEHOLDER_SECRETS.has(lower)) return true;
  if (/^(your[_-]|example|placeholder|xxx+|\*+)/i.test(lower)) return true;
  return false;
}

/**
 * Sanitizes uploaded/pasted sketch names against path traversal and unsafe characters.
 */
export function sanitizeSketchFilename(rawName: string, fallbackExt = '.ino'): string {
  const base = rawName
    .split(/[\\/]/)
    .pop()
    ?.replace(/\.\./g, '')
    .replace(/[^\w.-]/g, '_')
    .replace(/^_+/, '')
    .slice(0, 64) ?? '';
  if (!base) return `sketch${fallbackExt}`;
  return base;
}

/**
 * Inspects untrusted imported/pasted code for null bytes (binary file spoofing) and
 * strips hidden Trojan Source bidirectional override characters.
 */
export function inspectTextPayloadSecurity(raw: string): {
  cleanText: string;
  blockedReason?: string;
  bidiStrippedCount: number;
  controlStrippedCount: number;
} {
  if (raw.includes('\u0000')) {
    return {
      cleanText: '',
      blockedReason:
        'Blocked non-text binary file (null bytes detected). Only plain text .ino / .py / .txt source files are allowed.',
      bidiStrippedCount: 0,
      controlStrippedCount: 0,
    };
  }

  let bidiStrippedCount = 0;
  let cleanText = raw.replace(BIDI_CONTROL_REGEX, () => {
    bidiStrippedCount += 1;
    return '';
  });

  let controlStrippedCount = 0;
  cleanText = cleanText.replace(UNSAFE_CTRL_REGEX, () => {
    controlStrippedCount += 1;
    return '';
  });

  return {
    cleanText,
    bidiStrippedCount,
    controlStrippedCount,
  };
}

/**
 * Scans sketch code for exposed credentials (Wi-Fi passwords, API keys, private keys),
 * hidden Unicode directional spoofing, or risky remote code execution patterns.
 */
export function scanCodeForSecretsAndHazards(code: string): CodeSecurityReport {
  const findings: CodeSecurityFinding[] = [];
  let hasSecrets = false;
  const hasBidiChars = BIDI_CONTROL_REGEX.test(code);
  BIDI_CONTROL_REGEX.lastIndex = 0;

  if (hasBidiChars) {
    findings.push({
      id: 'bidi-trojan',
      severity: 'block',
      title: 'Hidden bidirectional characters detected',
      detail:
        'Invisible text-direction control characters can disguise malicious code inside pasted snippets.',
    });
  }

  // Hardcoded WiFi.begin(ssid, password)
  for (const m of code.matchAll(/WiFi\.begin\s*\(\s*"([^"]*)"\s*,\s*"([^"]*)"\s*\)/g)) {
    const pass = m[2];
    if (!isPlaceholderSecret(pass)) {
      hasSecrets = true;
      findings.push({
        id: 'wifi-password',
        severity: 'warn',
        title: 'Hardcoded Wi-Fi password in sketch',
        detail:
          'Avoid sharing or exporting your sketch with your real Wi-Fi password inside. Use "Redact Secrets" before exporting.',
      });
      break;
    }
  }

  // Common API keys & private keys
  if (
    /\bAIza[0-9A-Za-z_-]{20,}\b/.test(code) ||
    /\bsk-[A-Za-z0-9]{16,}\b/.test(code) ||
    /\bghp_[A-Za-z0-9]{20,}\b/.test(code) ||
    /\bAKIA[0-9A-Z]{16}\b/.test(code) ||
    /-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(code)
  ) {
    hasSecrets = true;
    findings.push({
      id: 'api-key',
      severity: 'block',
      title: 'Exposed API token or private key detected',
      detail:
        'A real API key or private key pattern appears in the editor. Redact it before sharing or backing up sketches.',
    });
  }

  // Insecure plain HTTP endpoint carrying auth/token/password
  if (/http:\/\/[^\s"']*(token|auth|key|pass|secret)=/i.test(code)) {
    findings.push({
      id: 'plain-http-auth',
      severity: 'warn',
      title: 'Credentials sent over unencrypted http://',
      detail:
        'Use https:// instead of plain http:// when sending tokens or passwords over Wi-Fi.',
    });
  }

  // Dangerous Python dynamic eval/exec
  if (/\b(?:eval|exec)\s*\(/.test(code) && !/digitalWrite|pinMode/.test(code)) {
    findings.push({
      id: 'python-eval',
      severity: 'warn',
      title: 'Dynamic eval()/exec() call in Python code',
      detail:
        'Make sure eval() or exec() never runs untrusted text received over serial or Wi-Fi.',
    });
  }

  const riskLevel: CodeSecurityReport['riskLevel'] = findings.some((f) => f.severity === 'block')
    ? 'warning'
    : findings.length > 0
      ? 'caution'
      : 'safe';

  return {
    riskLevel,
    hasSecrets,
    hasBidiChars,
    findings,
  };
}

/**
 * Replaces hardcoded Wi-Fi passwords and common API key tokens with safe placeholders.
 */
export function redactSecretsInCode(code: string): string {
  let out = code.replace(BIDI_CONTROL_REGEX, '');
  out = out.replace(
    /(WiFi\.begin\s*\(\s*"[^"]*"\s*,\s*")([^"]*)("\s*\))/g,
    (_full, prefix, pass, suffix) =>
      isPlaceholderSecret(pass) ? _full : `${prefix}YOUR_WIFI_PASSWORD${suffix}`
  );
  out = out.replace(/\bAIza[0-9A-Za-z_-]{20,}\b/g, 'YOUR_API_KEY');
  out = out.replace(/\bsk-[A-Za-z0-9]{16,}\b/g, 'YOUR_API_KEY');
  out = out.replace(/\bghp_[A-Za-z0-9]{20,}\b/g, 'YOUR_GITHUB_TOKEN');
  out = out.replace(/\bAKIA[0-9A-Z]{16}\b/g, 'YOUR_ACCESS_KEY');
  return out;
}

/**
 * Strips ANSI escape sequences and non-printable control bytes from serial/device output.
 */
export function sanitizeSerialText(text: string): string {
  if (!text) return '';
  return text
    .replace(/\r/g, '')
    .replace(ANSI_ESCAPE_REGEX, '')
    .replace(UNSAFE_CTRL_REGEX, '')
    .slice(0, 2000);
}
