export type IdeBoardId = 'esp32' | 'esp32s3' | 'esp32c3' | 'uno' | 'pico';

export interface IdeBoardMeta {
  id: IdeBoardId;
  label: string;
  shortNote: string;
  logicVoltage: '3.3V' | '5V';
  directWebUpload: boolean;
}

export const IDE_BOARDS: IdeBoardMeta[] = [
  {
    id: 'esp32',
    label: 'ESP32 DevKit V1 / NodeMCU-32S',
    shortNote: 'USB OTG / Web Serial upload ready (MicroPython runtime)',
    logicVoltage: '3.3V',
    directWebUpload: true,
  },
  {
    id: 'esp32s3',
    label: 'ESP32-S3 DevKitC',
    shortNote: 'USB OTG / Web Serial upload ready (MicroPython runtime)',
    logicVoltage: '3.3V',
    directWebUpload: true,
  },
  {
    id: 'esp32c3',
    label: 'ESP32-C3 SuperMini / DevKit',
    shortNote: 'USB OTG / Web Serial upload ready (MicroPython runtime)',
    logicVoltage: '3.3V',
    directWebUpload: true,
  },
  {
    id: 'uno',
    label: 'Arduino Uno / Nano (ATmega328P)',
    shortNote: 'Browser verifies syntax — flash `.ino` via Arduino IDE / ArduinoDroid',
    logicVoltage: '5V',
    directWebUpload: false,
  },
  {
    id: 'pico',
    label: 'Raspberry Pi Pico (RP2040)',
    shortNote: 'Browser verifies syntax — flash via Arduino IDE or BOOTSEL `.uf2`',
    logicVoltage: '3.3V',
    directWebUpload: false,
  },
];

export interface SketchDiagnostic {
  level: 'error' | 'warn' | 'info';
  line?: number;
  message: string;
}

export interface SketchVerifyReport {
  passed: boolean;
  errorCount: number;
  warningCount: number;
  lineCount: number;
  charCount: number;
  diagnostics: SketchDiagnostic[];
  summary: string;
}

function stripCommentsAndStringsForBalance(code: string): {
  stripped: string;
  unclosedStringLine?: number;
} {
  let out = '';
  let inLineComment = false;
  let inBlockComment = false;
  let inString: '"' | "'" | null = null;
  let line = 1;
  let stringStartLine = 1;

  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    const next = code[i + 1];

    if (ch === '\n') {
      line += 1;
      inLineComment = false;
      if (inString) {
        return { stripped: out, unclosedStringLine: stringStartLine };
      }
      out += '\n';
      continue;
    }

    if (inLineComment) continue;
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i += 1;
      }
      continue;
    }

    if (inString) {
      if (ch === '\\') {
        i += 1;
        continue;
      }
      if (ch === inString) {
        inString = null;
      }
      continue;
    }

    if (ch === '/' && next === '/') {
      inLineComment = true;
      i += 1;
      continue;
    }
    if (ch === '/' && next === '*') {
      inBlockComment = true;
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inString = ch;
      stringStartLine = line;
      continue;
    }

    out += ch;
  }

  return { stripped: out, unclosedStringLine: inString ? stringStartLine : undefined };
}

function collectPinAliases(stripped: string): Map<string, number> {
  const aliases = new Map<string, number>();
  for (const m of stripped.matchAll(/#define\s+([A-Za-z_]\w*)\s+(\d+)\b/g)) {
    aliases.set(m[1], Number(m[2]));
  }
  for (const m of stripped.matchAll(/\b(?:const\s+)?(?:int|uint8_t|byte|constexpr\s+int)\s+([A-Za-z_]\w*)\s*=\s*(\d+)\s*;/g)) {
    aliases.set(m[1], Number(m[2]));
  }
  return aliases;
}

function resolvePinToken(token: string, aliases: Map<string, number>): number | null {
  const trimmed = token.trim();
  if (/^\d+$/.test(trimmed)) return Number(trimmed);
  if (aliases.has(trimmed)) return aliases.get(trimmed) ?? null;
  return null;
}

export function verifyArduinoSketch(
  code: string,
  board: IdeBoardId
): SketchVerifyReport {
  const diagnostics: SketchDiagnostic[] = [];
  const rawLines = code.split(/\r?\n/);

  if (!code.trim()) {
    return {
      passed: false,
      errorCount: 1,
      warningCount: 0,
      lineCount: 0,
      charCount: 0,
      diagnostics: [{ level: 'error', message: 'Editor is empty. Load a starter sketch or type code to verify.' }],
      summary: 'Empty sketch — nothing to verify.',
    };
  }

  const { stripped, unclosedStringLine } = stripCommentsAndStringsForBalance(code);
  if (unclosedStringLine !== undefined) {
    diagnostics.push({
      level: 'error',
      line: unclosedStringLine,
      message: `Line ${unclosedStringLine}: Unclosed text quote (" or ').`,
    });
  }

  // Bracket balance check
  let curly = 0;
  let paren = 0;
  let square = 0;
  const strippedLines = stripped.split('\n');
  for (let idx = 0; idx < strippedLines.length; idx++) {
    const ln = strippedLines[idx];
    for (const ch of ln) {
      if (ch === '{') curly += 1;
      else if (ch === '}') curly -= 1;
      else if (ch === '(') paren += 1;
      else if (ch === ')') paren -= 1;
      else if (ch === '[') square += 1;
      else if (ch === ']') square -= 1;
      if (curly < 0) {
        diagnostics.push({
          level: 'error',
          line: idx + 1,
          message: `Line ${idx + 1}: Unexpected closing '}' brace.`,
        });
        curly = 0;
      }
      if (paren < 0) {
        diagnostics.push({
          level: 'error',
          line: idx + 1,
          message: `Line ${idx + 1}: Unexpected closing ')' parenthesis.`,
        });
        paren = 0;
      }
    }
  }
  if (curly > 0) {
    diagnostics.push({
      level: 'error',
      message: `Missing ${curly} closing '}' brace(s) before end of file.`,
    });
  }
  if (paren > 0) {
    diagnostics.push({
      level: 'error',
      message: `Missing ${paren} closing ')' parenthesis before end of file.`,
    });
  }
  if (square !== 0) {
    diagnostics.push({
      level: 'error',
      message: 'Unmatched square brackets [ ] in array or index expression.',
    });
  }

  // setup() and loop() presence
  if (!/\bvoid\s+setup\s*\(/.test(stripped)) {
    diagnostics.push({
      level: 'error',
      message: 'Missing required `void setup()` function.',
    });
  }
  if (!/\bvoid\s+loop\s*\(/.test(stripped)) {
    diagnostics.push({
      level: 'error',
      message: 'Missing required `void loop()` function.',
    });
  }

  const usesSerial = /\bSerial\.(print|println|write|read|available)/.test(stripped);
  const hasSerialBegin = /\bSerial\.begin\s*\(/.test(stripped);
  if (usesSerial && !hasSerialBegin) {
    diagnostics.push({
      level: 'warn',
      message: '`Serial.print()` is used without `Serial.begin(115200);` inside setup().',
    });
  }

  // Missing semicolon check on simple top-body statements (multi-line aware)
  let depth = 0;
  let stmtParen = 0;
  let stmtSquare = 0;
  for (let i = 0; i < strippedLines.length; i++) {
    const t = strippedLines[i].trim();
    const opens = (t.match(/\{/g) || []).length;
    const closes = (t.match(/\}/g) || []).length;
    const opensP = (t.match(/\(/g) || []).length;
    const closesP = (t.match(/\)/g) || []).length;
    const opensS = (t.match(/\[/g) || []).length;
    const closesS = (t.match(/\]/g) || []).length;
    const wasInFunction = depth >= 1;
    const wasInMultilineExpr = stmtParen > 0 || stmtSquare > 0;
    depth = Math.max(0, depth + opens - closes);
    stmtParen = Math.max(0, stmtParen + opensP - closesP);
    stmtSquare = Math.max(0, stmtSquare + opensS - closesS);

    if (!wasInFunction || !t) continue;
    if (wasInMultilineExpr || stmtParen > 0 || stmtSquare > 0) continue;
    if (
      t.startsWith('#') ||
      t.endsWith(';') ||
      t.endsWith('{') ||
      t.endsWith('}') ||
      t.endsWith(',') ||
      t.endsWith(':') ||
      t.endsWith('\\') ||
      t.endsWith('=') ||
      t.endsWith('+') ||
      t.endsWith('-') ||
      t.endsWith('*') ||
      t.endsWith('/') ||
      t.endsWith('&&') ||
      t.endsWith('||') ||
      t.endsWith('?') ||
      t.endsWith('.') ||
      /^(if|else|for|while|switch|case|default|do|try|catch|return|int|long|unsigned|signed|short|float|double|bool|char|byte|String|const|static|auto|struct|class|template)\s*$/.test(t) ||
      /^(if|else|for|while|switch|case|default|do|try|catch)\b/.test(t)
    ) {
      continue;
    }
    // Skip lines cleanly continued by the next non-empty line starting with an operator or '(' / ')' / '.'
    let nextNonEmpty = '';
    for (let j = i + 1; j < strippedLines.length; j++) {
      const nt = strippedLines[j].trim();
      if (nt) {
        nextNonEmpty = nt;
        break;
      }
    }
    if (/^([=+*/&|?:.,(){}[\]-]|<<|>>)/.test(nextNonEmpty)) {
      continue;
    }
    if (/\b(digitalWrite|pinMode|analogWrite|delay|delayMicroseconds|Serial\.\w+|return|int|float|bool|String|byte|unsigned|long)\b/.test(t)) {
      diagnostics.push({
        level: 'error',
        line: i + 1,
        message: `Line ${i + 1}: Looks like a statement missing a semicolon ';' at the end.`,
      });
    }
  }

  // Collect pin usages (direct numbers AND const/define aliases)
  const aliases = collectPinAliases(stripped);
  const usedPins: Array<{ pin: number; op: string; modeArg?: string }> = [];

  for (const m of stripped.matchAll(/\bpinMode\s*\(\s*([A-Za-z0-9_]+)\s*,\s*([A-Za-z0-9_]+)\s*\)/g)) {
    const pin = resolvePinToken(m[1], aliases);
    if (pin !== null) usedPins.push({ pin, op: 'pinMode', modeArg: m[2].trim() });
  }
  for (const m of stripped.matchAll(/\b(digitalWrite|analogWrite|analogRead|digitalRead|tone)\s*\(\s*([A-Za-z0-9_]+)/g)) {
    const pin = resolvePinToken(m[2], aliases);
    if (pin !== null) usedPins.push({ pin, op: m[1] });
  }
  for (const m of stripped.matchAll(/\.\s*attach\s*\(\s*([A-Za-z0-9_]+)/g)) {
    const pin = resolvePinToken(m[1], aliases);
    if (pin !== null) usedPins.push({ pin, op: 'attach' });
  }

  const seenRules = new Set<string>();
  const addUnique = (level: 'error' | 'warn' | 'info', key: string, message: string) => {
    if (seenRules.has(key)) return;
    seenRules.add(key);
    diagnostics.push({ level, message });
  };

  // Board-specific physical & electrical safety checks
  if (board === 'esp32') {
    const usesWifi = /\bWiFi\s*\./.test(stripped);
    const adc2Pins = new Set([0, 2, 4, 12, 13, 14, 15, 25, 26, 27]);

    for (const usage of usedPins) {
      const { pin, op, modeArg } = usage;
      if (pin >= 6 && pin <= 11) {
        addUnique(
          'error',
          `esp32-flash-${pin}`,
          `Physical Safety Block: ESP32 GPIO ${pin} is wired to internal SPI Flash memory — driving it crashes or bricks runtime execution.`
        );
      }
      if (pin >= 34 && pin <= 39) {
        if (
          modeArg === 'OUTPUT' ||
          modeArg === 'INPUT_PULLUP' ||
          modeArg === 'INPUT_PULLDOWN' ||
          op === 'digitalWrite' ||
          op === 'analogWrite' ||
          op === 'tone' ||
          op === 'attach'
        ) {
          addUnique(
            'error',
            `esp32-inputonly-${pin}`,
            `Physical Safety Block: ESP32 GPIO ${pin} is strictly input-only (no output driver or internal pull resistor). Use GPIO 2, 4, or 13–33 instead.`
          );
        }
      }
      if (pin === 12) {
        addUnique(
          'warn',
          'esp32-gpio12',
          'ESP32 GPIO 12 is a boot-strapping pin: holding it HIGH at power-on switches flash to 1.8V and prevents booting.'
        );
      }
      if ((pin === 1 || pin === 3) && hasSerialBegin) {
        addUnique(
          'warn',
          `esp32-uart0-${pin}`,
          `ESP32 GPIO ${pin} is UART0 Serial (${pin === 1 ? 'TX' : 'RX'}) — avoid wiring external parts here while using Serial Monitor.`
        );
      }
      if (usesWifi && op === 'analogRead' && adc2Pins.has(pin)) {
        addUnique(
          'warn',
          `esp32-adc2-${pin}`,
          `ESP32 GPIO ${pin} belongs to ADC2, which is disabled whenever Wi-Fi is on. Move analog sensors to ADC1 (GPIO 32–39).`
        );
      }
    }
  } else if (board === 'esp32s3') {
    for (const usage of usedPins) {
      const { pin } = usage;
      if (pin >= 26 && pin <= 32) {
        addUnique(
          'error',
          `esp32s3-flash-${pin}`,
          `Physical Safety Block: ESP32-S3 GPIO ${pin} is reserved for SPI Flash / Octal PSRAM.`
        );
      }
      if ((pin === 19 || pin === 20) && hasSerialBegin) {
        addUnique(
          'warn',
          `esp32s3-usb-${pin}`,
          `ESP32-S3 GPIO ${pin} carries Native USB D-/D+ — using it disrupts USB Serial communication.`
        );
      }
    }
  } else if (board === 'esp32c3') {
    for (const usage of usedPins) {
      const { pin } = usage;
      if (pin >= 11 && pin <= 17) {
        addUnique(
          'error',
          `esp32c3-flash-${pin}`,
          `Physical Safety Block: ESP32-C3 GPIO ${pin} is connected to internal SPI Flash.`
        );
      }
      if ((pin === 18 || pin === 19) && hasSerialBegin) {
        addUnique(
          'warn',
          `esp32c3-usb-${pin}`,
          `ESP32-C3 GPIO ${pin} carries Native USB D-/D+ — keep clear when using USB Serial.`
        );
      }
    }
  } else if (board === 'uno') {
    for (const usage of usedPins) {
      if ((usage.pin === 0 || usage.pin === 1) && usesSerial) {
        addUnique(
          'warn',
          'uno-uart0',
          `Arduino Uno Pin ${usage.pin} shares USB Serial (TX/RX) — avoid wiring D0/D1 while debugging.`
        );
      }
    }
  } else if (board === 'pico') {
    for (const usage of usedPins) {
      if (usage.pin === 23 || usage.pin === 24 || usage.pin === 29) {
        addUnique(
          'error',
          `pico-internal-${usage.pin}`,
          `Physical Safety Block: Raspberry Pi Pico GPIO ${usage.pin} is tied to internal power/VBUS circuitry and must not be driven externally.`
        );
      }
    }
  }

  // Motor / Servo / Relay physical power safety reminder
  if (/\b(Servo|Stepper)\b/.test(stripped) || /relay/i.test(code)) {
    addUnique(
      'warn',
      'power-external-load',
      'Hardware Power Guard: Motors, servos, and relays draw high peak current — power them from an external 5V supply with Common GND + flyback diode, never straight from MCU GPIO/3.3V.'
    );
  }

  const errorCount = diagnostics.filter((d) => d.level === 'error').length;
  const warningCount = diagnostics.filter((d) => d.level === 'warn').length;
  const passed = errorCount === 0;

  if (passed && warningCount === 0) {
    diagnostics.push({
      level: 'info',
      message: `Sketch verified cleanly (${rawLines.length} lines · ${code.length.toLocaleString()} bytes source). Hardware pins safe.`,
    });
  }

  const summary = passed
    ? warningCount > 0
      ? `Verified with ${warningCount} safety note(s) — review before power-on.`
      : 'Done checking sketch — 0 errors, hardware pins safe.'
    : `Verify blocked — found ${errorCount} error(s)${warningCount ? ` and ${warningCount} warning(s)` : ''}.`;

  return {
    passed,
    errorCount,
    warningCount,
    lineCount: rawLines.length,
    charCount: code.length,
    diagnostics,
    summary,
  };
}
