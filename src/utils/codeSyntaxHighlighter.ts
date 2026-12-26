export type SyntaxLanguage = 'cpp' | 'python';

export type SyntaxTokenKind =
  | 'plain'
  | 'comment'
  | 'preprocessor'
  | 'string'
  | 'number'
  | 'keyword'
  | 'type'
  | 'constant'
  | 'builtin'
  | 'fnCall'
  | 'operator';

export interface SyntaxToken {
  text: string;
  kind: SyntaxTokenKind;
}

const CPP_TYPES = new Set([
  'void',
  'int',
  'long',
  'short',
  'float',
  'double',
  'bool',
  'boolean',
  'char',
  'byte',
  'word',
  'String',
  'const',
  'unsigned',
  'signed',
  'static',
  'volatile',
  'uint8_t',
  'uint16_t',
  'uint32_t',
  'int8_t',
  'int16_t',
  'int32_t',
  'size_t',
  'Servo',
  'HardwareSerial',
  'Adafruit_ST7735',
  'TFT_eSPI',
]);

const CPP_KEYWORDS = new Set([
  'if',
  'else',
  'for',
  'while',
  'do',
  'switch',
  'case',
  'default',
  'break',
  'continue',
  'return',
  'true',
  'false',
  'TRUE',
  'FALSE',
  'NULL',
  'nullptr',
  'sizeof',
  'struct',
  'class',
  'public',
  'private',
  'typedef',
  'enum',
  'auto',
  'using',
  'namespace',
]);

const PYTHON_KEYWORDS = new Set([
  'def',
  'class',
  'import',
  'from',
  'as',
  'if',
  'elif',
  'else',
  'for',
  'while',
  'break',
  'continue',
  'return',
  'pass',
  'try',
  'except',
  'finally',
  'with',
  'in',
  'is',
  'and',
  'or',
  'not',
  'lambda',
  'yield',
  'global',
  'nonlocal',
  'True',
  'False',
  'None',
]);

const PYTHON_TYPES = new Set([
  'int',
  'float',
  'str',
  'bool',
  'list',
  'dict',
  'tuple',
  'set',
  'bytes',
  'bytearray',
  'self',
]);

const HARDWARE_CONSTANTS = new Set([
  'HIGH',
  'LOW',
  'OUTPUT',
  'INPUT',
  'INPUT_PULLUP',
  'INPUT_PULLDOWN',
  'LED_BUILTIN',
  'RISING',
  'FALLING',
  'CHANGE',
  'MSBFIRST',
  'LSBFIRST',
  'A0',
  'A1',
  'A2',
  'A3',
  'A4',
  'A5',
  'OUT',
  'IN',
  'PULL_UP',
  'PULL_DOWN',
  'SPI_MODE0',
]);

const BUILTIN_APIS = new Set([
  'setup',
  'loop',
  'pinMode',
  'digitalWrite',
  'digitalRead',
  'analogWrite',
  'analogRead',
  'analogSetAttenuation',
  'pulseIn',
  'tone',
  'noTone',
  'delay',
  'delayMicroseconds',
  'millis',
  'micros',
  'map',
  'constrain',
  'min',
  'max',
  'abs',
  'Serial',
  'Serial1',
  'Serial2',
  'Wire',
  'SPI',
  'WiFi',
  'begin',
  'available',
  'read',
  'readString',
  'write',
  'print',
  'println',
  'printf',
  'attach',
  'detach',
  'Pin',
  'PWM',
  'ADC',
  'UART',
  'I2C',
  'Timer',
  'RTC',
  'machine',
  'time',
  'utime',
  'sleep',
  'sleep_ms',
  'sleep_us',
  'ticks_ms',
  'ticks_diff',
  'value',
  'on',
  'off',
  'duty',
  'duty_u16',
  'freq',
  'init',
  'initR',
  'fillScreen',
  'drawRect',
  'fillRect',
  'setCursor',
  'setTextColor',
  'len',
  'range',
  'enumerate',
]);

const IDENT_RE = /^[A-Za-z_][A-Za-z0-9_]*/;
const NUMBER_RE = /^(?:0x[0-9A-Fa-f]+|0b[01]+|\d+(?:\.\d+)?(?:UL|L|U|f)?)/;

export function tokenizeCode(code: string, language: SyntaxLanguage): SyntaxToken[] {
  const tokens: SyntaxToken[] = [];
  let i = 0;
  const len = code.length;

  const pushToken = (text: string, kind: SyntaxTokenKind) => {
    if (!text) return;
    const prev = tokens[tokens.length - 1];
    if (prev && prev.kind === kind && kind === 'plain') {
      prev.text += text;
    } else {
      tokens.push({ text, kind });
    }
  };

  while (i < len) {
    const ch = code[i];

    // 1. Whitespace preserves layout verbatim
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      let end = i + 1;
      while (end < len && (code[end] === ' ' || code[end] === '\t' || code[end] === '\r' || code[end] === '\n')) {
        end++;
      }
      pushToken(code.slice(i, end), 'plain');
      i = end;
      continue;
    }

    // 2. Comments
    if (language === 'cpp' && ch === '/' && code[i + 1] === '/') {
      const nl = code.indexOf('\n', i);
      const end = nl === -1 ? len : nl;
      pushToken(code.slice(i, end), 'comment');
      i = end;
      continue;
    }

    if (language === 'cpp' && ch === '/' && code[i + 1] === '*') {
      const closeIdx = code.indexOf('*/', i + 2);
      const end = closeIdx === -1 ? len : closeIdx + 2;
      pushToken(code.slice(i, end), 'comment');
      i = end;
      continue;
    }

    if (language === 'python' && ch === '#') {
      const nl = code.indexOf('\n', i);
      const end = nl === -1 ? len : nl;
      pushToken(code.slice(i, end), 'comment');
      i = end;
      continue;
    }

    // 3. C++ Preprocessor (#include, #define, etc.) & <Header.h>
    if (language === 'cpp' && ch === '#') {
      const match = /^#[A-Za-z_][A-Za-z0-9_]*/.exec(code.slice(i));
      if (match) {
        pushToken(match[0], 'preprocessor');
        i += match[0].length;
        // Highlight <Header.h> directly following #include if present
        if (match[0] === '#include') {
          const rest = code.slice(i);
          const incMatch = /^([ \t]+)(<[^>\r\n]+>)/.exec(rest);
          if (incMatch) {
            pushToken(incMatch[1], 'plain');
            pushToken(incMatch[2], 'string');
            i += incMatch[0].length;
          }
        }
        continue;
      }
    }

    // Python decorator @...
    if (language === 'python' && ch === '@') {
      const match = /^@[A-Za-z_][A-Za-z0-9_.]*/.exec(code.slice(i));
      if (match) {
        pushToken(match[0], 'preprocessor');
        i += match[0].length;
        continue;
      }
    }

    // 4. Python triple-quoted strings
    if (
      language === 'python' &&
      (code.startsWith('"""', i) || code.startsWith("'''", i))
    ) {
      const quote3 = code.slice(i, i + 3);
      const closeIdx = code.indexOf(quote3, i + 3);
      const end = closeIdx === -1 ? len : closeIdx + 3;
      pushToken(code.slice(i, end), 'string');
      i = end;
      continue;
    }

    // 5. Quoted strings & char literals
    if (ch === '"' || ch === "'") {
      let end = i + 1;
      while (end < len) {
        if (code[end] === '\\') {
          end += 2;
          continue;
        }
        if (code[end] === ch) {
          end++;
          break;
        }
        if (code[end] === '\n') {
          break;
        }
        end++;
      }
      pushToken(code.slice(i, end), 'string');
      i = end;
      continue;
    }

    // 6. Numbers (hex, binary, float, int)
    if ((ch >= '0' && ch <= '9')) {
      const numMatch = NUMBER_RE.exec(code.slice(i));
      if (numMatch) {
        pushToken(numMatch[0], 'number');
        i += numMatch[0].length;
        continue;
      }
    }

    // 7. Identifiers & Keywords
    if ((ch >= 'A' && ch <= 'Z') || (ch >= 'a' && ch <= 'z') || ch === '_') {
      const idMatch = IDENT_RE.exec(code.slice(i));
      if (idMatch) {
        const word = idMatch[0];
        const nextIdx = i + word.length;
        const followedByParen = /^\s*\(/.test(code.slice(nextIdx, nextIdx + 8));

        let kind: SyntaxTokenKind = 'plain';
        if (HARDWARE_CONSTANTS.has(word)) {
          kind = 'constant';
        } else if (language === 'cpp' ? CPP_TYPES.has(word) : PYTHON_TYPES.has(word)) {
          kind = 'type';
        } else if (language === 'cpp' ? CPP_KEYWORDS.has(word) : PYTHON_KEYWORDS.has(word)) {
          kind = 'keyword';
        } else if (BUILTIN_APIS.has(word)) {
          kind = 'builtin';
        } else if (followedByParen) {
          kind = 'fnCall';
        }

        pushToken(word, kind);
        i = nextIdx;
        continue;
      }
    }

    // 8. Punctuation & operators
    if ('{}()[];,.:+-*/%=!<>&|^~?'.includes(ch)) {
      pushToken(ch, 'operator');
      i++;
      continue;
    }

    pushToken(ch, 'plain');
    i++;
  }

  return tokens;
}

export const TOKEN_LIGHT_CLASS: Record<SyntaxTokenKind, string> = {
  plain: 'text-[#1F2328]',
  comment: 'text-[#6A737D]',
  preprocessor: 'text-[#9333EA]',
  string: 'text-[#B91C1C]',
  number: 'text-[#047857]',
  keyword: 'text-[#7C3AED]',
  type: 'text-[#0F766E]',
  constant: 'text-[#B45309]',
  builtin: 'text-[#0284C7]',
  fnCall: 'text-[#0369A1]',
  operator: 'text-[#475569]',
};
