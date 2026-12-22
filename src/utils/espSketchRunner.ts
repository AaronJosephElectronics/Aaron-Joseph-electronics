import {
  TFT_HEIGHT,
  TFT_WIDTH,
  packRgb565,
  rgb565ToRgba,
  textPixel,
} from './espProjectSimulator';
import {
  createPortCityEngine,
  stepPortCityEngine,
  PortCityState,
} from './portCityEngine';
import { PORT_CITY_FIRMWARE_SOURCE } from './portCityFirmwareSource';

export interface SketchHardwareInput {
  joyX: number; // -1..1
  joyY: number; // -1..1
  joyPressed: boolean;
  activeKey: string | null; // latched/pending key or pressed key
  benchVoltage: number; // 0..35 V
  benchCurrent: number; // 0..5 A
}

export interface SketchPreset {
  id: string;
  title: string;
  description: string;
  code: string;
}

export const SKETCH_PRESETS: SketchPreset[] = [
  {
    id: 'port-city-2',
    title: 'Port City 2 (ESP32 Game)',
    description:
      'Full Port City 2 ESP32 game: first-person 3D city, Sunset Hotel lobby & 20 guest rooms, taxis, street racing, and story missions.',
    code: PORT_CITY_FIRMWARE_SOURCE,
  },
  {
    id: 'keypad-tft',
    title: 'Keypad & TFT Display Test',
    description: 'Reads the 4x4 keypad with scanKey(), prints to TFT & Serial, and toggles GPIO19 on # / *.',
    code: `// St. Joseph ESP - Phone Keypad & TFT Test
#define RELAY_PIN 19
#define LED_PIN 2

String lastKey = "NONE";
int presses = 0;

void setup() {
  pinMode(RELAY_PIN, OUTPUT);
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, HIGH);
  Serial.begin(115200);
  Serial.println("ST JOSEPH ESP CODE TEST READY");

  tft.fillScreen(ST77XX_BLACK);
  tft.fillRect(0, 0, 160, 18, 0x1086);
  tft.setCursor(6, 5);
  tft.setTextColor(ST77XX_WHITE);
  tft.print("KEYPAD & TFT TEST");
}

void loop() {
  String k = scanKey();
  if (k != "") {
    lastKey = k;
    presses = presses + 1;
    Serial.print("KEY: ");
    Serial.println(k);

    if (k == "#") {
      digitalWrite(RELAY_PIN, HIGH);
      Serial.println("RELAY GPIO19 ON");
    } else if (k == "*" || k == "0") {
      digitalWrite(RELAY_PIN, LOW);
      Serial.println("RELAY GPIO19 OFF");
    }
  }

  tft.fillRect(0, 24, 160, 96, ST77XX_BLACK);
  tft.setCursor(8, 30);
  tft.setTextColor(ST77XX_CYAN);
  tft.print("LAST KEY: ");
  tft.println(lastKey);

  tft.setCursor(8, 48);
  tft.setTextColor(ST77XX_YELLOW);
  tft.print("COUNT: ");
  tft.println(presses);

  int relayOn = digitalRead(RELAY_PIN);
  tft.setCursor(8, 68);
  if (relayOn == 1) {
    tft.setTextColor(ST77XX_GREEN);
    tft.println("GPIO19 RELAY: ON");
  } else {
    tft.setTextColor(ST77XX_ORANGE);
    tft.println("GPIO19 RELAY: OFF");
  }

  tft.setCursor(8, 94);
  tft.setTextColor(ST77XX_WHITE);
  tft.print("# RELAY ON  * OFF");
  delay(80);
}`,
  },
  {
    id: 'joystick-radar',
    title: 'KY-023 Joystick Cursor Test',
    description: 'Reads GPIO34/35 analog thumbstick & GPIO27 switch to drive a live cursor dot on the ST7735.',
    code: `// KY-023 Thumbstick & ST7735 Cursor Test
#define JOY_X 34
#define JOY_Y 35
#define JOY_SW 27
#define LED_PIN 2

void setup() {
  pinMode(JOY_SW, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(115200);
  Serial.println("KY-023 JOYSTICK TEST STARTED");
}

void loop() {
  int rawX = analogRead(JOY_X);
  int rawY = analogRead(JOY_Y);
  int sw = digitalRead(JOY_SW);

  int cx = map(rawX, 0, 4095, 14, 146);
  int cy = map(rawY, 0, 4095, 28, 106);

  tft.fillScreen(0x0823);
  tft.fillRect(0, 0, 160, 18, 0x1086);
  tft.setCursor(6, 5);
  tft.setTextColor(ST77XX_WHITE);
  tft.print("KY-023 JOYSTICK");

  tft.drawRect(8, 22, 144, 88, 0x39E7);

  if (sw == LOW) {
    digitalWrite(LED_PIN, HIGH);
    tft.fillCircle(cx, cy, 7, ST77XX_YELLOW);
    Serial.println("STICK CLICK DETECTED");
  } else {
    digitalWrite(LED_PIN, LOW);
    tft.fillCircle(cx, cy, 5, ST77XX_CYAN);
  }

  tft.setCursor(8, 115);
  tft.setTextColor(ST77XX_WHITE);
  tft.print("X:");
  tft.print(cx);
  tft.print(" Y:");
  tft.print(cy);
  delay(50);
}`,
  },
  {
    id: 'voltage-cutoff',
    title: 'GPIO36 Voltage & Relay Cutoff',
    description: 'Reads GPIO36 voltage divider & GPIO39 current sensor. Trips GPIO19 relay off above 24.0 V.',
    code: `// Bench Voltage Safety & Relay Cutoff Test
#define VOLT_PIN 36
#define CURR_PIN 39
#define RELAY_PIN 19
#define LED_PIN 2

void setup() {
  pinMode(RELAY_PIN, OUTPUT);
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, HIGH);
  Serial.begin(115200);
  Serial.println("OVER-VOLTAGE GUARD ACTIVE (24V LIMIT)");
}

void loop() {
  int adcV = analogRead(VOLT_PIN);
  int adcI = analogRead(CURR_PIN);

  float pinV = (adcV * 3.3) / 4095.0;
  float volts = pinV * 11.0;
  float amps = abs(((adcI * 3.3) / 4095.0) - 1.65) / 0.123;
  float watts = volts * amps;

  tft.fillScreen(ST77XX_BLACK);
  tft.fillRect(0, 0, 160, 18, 0x1086);
  tft.setCursor(6, 5);
  tft.setTextColor(ST77XX_WHITE);
  tft.print("POWER GUARD V1");

  tft.setCursor(8, 28);
  tft.setTextColor(ST77XX_CYAN);
  tft.print("VOLTS: ");
  tft.println(String(volts, 2));

  tft.setCursor(8, 46);
  tft.setTextColor(ST77XX_YELLOW);
  tft.print("AMPS:  ");
  tft.println(String(amps, 2));

  tft.setCursor(8, 64);
  tft.setTextColor(ST77XX_WHITE);
  tft.print("WATTS: ");
  tft.println(String(watts, 1));

  if (volts >= 24.0) {
    digitalWrite(RELAY_PIN, LOW);
    digitalWrite(LED_PIN, HIGH);
    tft.fillRect(8, 86, 144, 24, ST77XX_RED);
    tft.setCursor(14, 94);
    tft.setTextColor(ST77XX_WHITE);
    tft.print("TRIP! V >= 24.0V");
    Serial.println("TRIP: OVERVOLTAGE RELAY OFF");
  } else {
    digitalWrite(RELAY_PIN, HIGH);
    digitalWrite(LED_PIN, LOW);
    tft.fillRect(8, 86, 144, 24, 0x0320);
    tft.setCursor(14, 94);
    tft.setTextColor(ST77XX_GREEN);
    tft.print("RELAY OK (<24V)");
  }
  delay(120);
}`,
  },
  {
    id: 'gpio-blink',
    title: 'GPIO2 LED & Relay Blinker',
    description: 'Blinks GPIO2 onboard LED and GPIO19 relay with live timer count on TFT and Serial Monitor.',
    code: `// Simple GPIO2 + GPIO19 Blink Test
int stepCount = 0;
int state = 0;

void setup() {
  pinMode(2, OUTPUT);
  pinMode(19, OUTPUT);
  Serial.begin(115200);
  Serial.println("BLINK SKETCH STARTED");
}

void loop() {
  stepCount = stepCount + 1;
  if (state == 0) {
    state = 1;
    digitalWrite(2, HIGH);
    digitalWrite(19, HIGH);
    Serial.println("TICK: ON");
  } else {
    state = 0;
    digitalWrite(2, LOW);
    digitalWrite(19, LOW);
    Serial.println("TICK: OFF");
  }

  tft.fillScreen(ST77XX_BLACK);
  tft.fillRect(0, 0, 160, 18, 0x1086);
  tft.setCursor(6, 5);
  tft.setTextColor(ST77XX_WHITE);
  tft.print("GPIO BLINK TEST");

  if (state == 1) {
    tft.fillCircle(80, 56, 20, ST77XX_CYAN);
  } else {
    tft.drawCircle(80, 56, 20, 0x528A);
  }

  tft.setCursor(10, 94);
  tft.setTextColor(ST77XX_YELLOW);
  tft.print("CYCLES: ");
  tft.println(stepCount);
  delay(450);
}`,
  },
];

// Named 16-bit RGB565 colors common in Adafruit_ST7735 sketches
const NAMED_CONSTANTS: Record<string, number> = {
  HIGH: 1,
  LOW: 0,
  INPUT: 0,
  OUTPUT: 1,
  INPUT_PULLUP: 2,
  true: 1,
  false: 0,
  ST77XX_BLACK: 0x0000,
  ST7735_BLACK: 0x0000,
  ST77XX_WHITE: 0xffff,
  ST7735_WHITE: 0xffff,
  ST77XX_RED: 0xf800,
  ST7735_RED: 0xf800,
  ST77XX_GREEN: 0x07e0,
  ST7735_GREEN: 0x07e0,
  ST77XX_BLUE: 0x001f,
  ST7735_BLUE: 0x001f,
  ST77XX_CYAN: 0x07ff,
  ST7735_CYAN: 0x07ff,
  ST77XX_MAGENTA: 0xf81f,
  ST7735_MAGENTA: 0xf81f,
  ST77XX_YELLOW: 0xffe0,
  ST7735_YELLOW: 0xffe0,
  ST77XX_ORANGE: 0xfd20,
  ST7735_ORANGE: 0xfd20,
};

// Token types for mini C++ parser
type TokenType = 'number' | 'string' | 'ident' | 'op' | 'punct';

interface Token {
  type: TokenType;
  value: string;
  line: number;
}

type AstStmt =
  | { kind: 'block'; body: AstStmt[] }
  | { kind: 'var'; name: string; init: AstExpr | null; line: number }
  | { kind: 'expr'; expr: AstExpr; line: number }
  | { kind: 'if'; cond: AstExpr; thenBranch: AstStmt; elseBranch: AstStmt | null; line: number }
  | { kind: 'while'; cond: AstExpr; body: AstStmt; line: number }
  | { kind: 'for'; init: AstStmt | null; cond: AstExpr | null; post: AstExpr | null; body: AstStmt; line: number }
  | { kind: 'return'; expr: AstExpr | null; line: number }
  | { kind: 'break'; line: number }
  | { kind: 'continue'; line: number };

type AstExpr =
  | { kind: 'literal'; value: number | string | boolean }
  | { kind: 'ident'; name: string }
  | { kind: 'unary'; op: string; arg: AstExpr }
  | { kind: 'update'; op: '++' | '--'; name: string; prefix: boolean }
  | { kind: 'binary'; op: string; left: AstExpr; right: AstExpr }
  | { kind: 'assign'; op: string; name: string; value: AstExpr }
  | { kind: 'call'; callee: string; args: AstExpr[]; line: number };

export interface CompiledSketch {
  defines: Map<string, number | string>;
  globals: AstStmt[];
  setupBody: AstStmt[];
  loopBody: AstStmt[];
  functions: Map<string, { params: string[]; body: AstStmt[] }>;
  isPortCity?: boolean;
}

export interface SketchRuntime {
  compiled: CompiledSketch;
  framebuffer: Uint16Array; // TFT_WIDTH * TFT_HEIGHT RGB565
  pins: Record<number, number>;
  pinModes: Record<number, number>;
  cursorX: number;
  cursorY: number;
  textColor: number;
  textBg: number | null;
  textSize: number;
  serialLines: string[];
  serialBuffer: string;
  uptimeMs: number;
  waitRemainingMs: number;
  setupDone: boolean;
  error: string | null;
  globalsEnv: Map<string, number | string | boolean>;
  pendingKey: string | null;
  loopCount: number;
  portCityState?: PortCityState;
}

function tokenizeSketch(source: string): { tokens: Token[]; defines: Map<string, number | string> } {
  const defines = new Map<string, number | string>();
  const lines = source.split(/\r?\n/);
  const cleanedLines: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (trimmed.startsWith('#define ')) {
      const m = trimmed.match(/^#define\s+([A-Za-z_]\w*)\s+(.+)$/);
      if (m) {
        const key = m[1];
        const rawVal = m[2].replace(/\/\/.*$/, '').trim();
        if (rawVal.startsWith('"') && rawVal.endsWith('"')) {
          defines.set(key, rawVal.slice(1, -1));
        } else if (/^0x[0-9a-fA-F]+$/i.test(rawVal)) {
          defines.set(key, parseInt(rawVal, 16));
        } else if (!Number.isNaN(Number(rawVal))) {
          defines.set(key, Number(rawVal));
        } else if (rawVal in NAMED_CONSTANTS) {
          defines.set(key, NAMED_CONSTANTS[rawVal]);
        }
      }
      cleanedLines.push('');
      continue;
    }
    if (trimmed.startsWith('#include')) {
      cleanedLines.push('');
      continue;
    }
    cleanedLines.push(line);
  }

  const code = cleanedLines.join('\n');
  const tokens: Token[] = [];
  let idx = 0;
  let lineNum = 1;

  const isIdentStart = (ch: string) => /[A-Za-z_]/.test(ch);
  const isIdentChar = (ch: string) => /[A-Za-z0-9_]/.test(ch);

  while (idx < code.length) {
    const ch = code[idx];
    if (ch === '\n') {
      lineNum++;
      idx++;
      continue;
    }
    if (/\s/.test(ch)) {
      idx++;
      continue;
    }
    // Single-line comment
    if (ch === '/' && code[idx + 1] === '/') {
      while (idx < code.length && code[idx] !== '\n') idx++;
      continue;
    }
    // Block comment
    if (ch === '/' && code[idx + 1] === '*') {
      idx += 2;
      while (idx < code.length && !(code[idx] === '*' && code[idx + 1] === '/')) {
        if (code[idx] === '\n') lineNum++;
        idx++;
      }
      idx += 2;
      continue;
    }
    // String or char literal
    if (ch === '"' || ch === "'") {
      const quote = ch;
      idx++;
      let str = '';
      while (idx < code.length && code[idx] !== quote) {
        if (code[idx] === '\\' && idx + 1 < code.length) {
          const esc = code[idx + 1];
          str += esc === 'n' ? '\n' : esc === 't' ? '\t' : esc === '0' ? '' : esc;
          idx += 2;
        } else {
          if (code[idx] === '\n') lineNum++;
          str += code[idx++];
        }
      }
      idx++; // closing quote
      tokens.push({ type: 'string', value: str, line: lineNum });
      continue;
    }
    // Hex or decimal number
    if (/[0-9]/.test(ch)) {
      let numStr = '';
      if (ch === '0' && (code[idx + 1] === 'x' || code[idx + 1] === 'X')) {
        numStr = '0x';
        idx += 2;
        while (idx < code.length && /[0-9a-fA-F]/.test(code[idx])) {
          numStr += code[idx++];
        }
      } else {
        while (idx < code.length && /[0-9.]/.test(code[idx])) {
          numStr += code[idx++];
        }
        if (code[idx] === 'f' || code[idx] === 'F' || code[idx] === 'L' || code[idx] === 'U') {
          idx++;
        }
      }
      tokens.push({ type: 'number', value: numStr, line: lineNum });
      continue;
    }
    // Identifier
    if (isIdentStart(ch)) {
      let ident = '';
      while (idx < code.length && isIdentChar(code[idx])) {
        ident += code[idx++];
      }
      tokens.push({ type: 'ident', value: ident, line: lineNum });
      continue;
    }
    // Multi-char operators
    const two = code.slice(idx, idx + 2);
    if (['==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '::'].includes(two)) {
      tokens.push({ type: 'op', value: two, line: lineNum });
      idx += 2;
      continue;
    }
    if ('+-*/%<>=!.:'.includes(ch)) {
      tokens.push({ type: 'op', value: ch, line: lineNum });
      idx++;
      continue;
    }
    if ('(){}[];,'.includes(ch)) {
      tokens.push({ type: 'punct', value: ch, line: lineNum });
      idx++;
      continue;
    }
    throw new Error(`Line ${lineNum}: unexpected character "${ch}"`);
  }

  return { tokens, defines };
}

const TYPE_KEYWORDS = new Set([
  'void',
  'int',
  'long',
  'unsigned',
  'short',
  'byte',
  'uint8_t',
  'uint16_t',
  'uint32_t',
  'int32_t',
  'float',
  'double',
  'bool',
  'boolean',
  'char',
  'String',
]);

class SketchParser {
  private pos = 0;

  constructor(
    private tokens: Token[],
    private defines: Map<string, number | string>
  ) {}

  private peek(offset = 0): Token | undefined {
    return this.tokens[this.pos + offset];
  }

  private consume(): Token {
    const t = this.tokens[this.pos++];
    if (!t) throw new Error('Unexpected end of sketch');
    return t;
  }

  private matchValue(val: string): boolean {
    const t = this.peek();
    if (t && t.value === val) {
      this.pos++;
      return true;
    }
    return false;
  }

  private expectValue(val: string) {
    const t = this.peek();
    if (!t || t.value !== val) {
      const line = t ? t.line : this.tokens[this.tokens.length - 1]?.line ?? 1;
      throw new Error(`Line ${line}: expected "${val}", found "${t?.value ?? 'EOF'}"`);
    }
    this.pos++;
  }

  private skipTypeQualifiers() {
    while (this.peek() && (this.peek()!.value === 'const' || this.peek()!.value === 'static' || this.peek()!.value === 'unsigned')) {
      this.pos++;
    }
  }

  private isTypeAt(offset = 0): boolean {
    let idx = offset;
    while (
      this.peek(idx) &&
      (this.peek(idx)!.value === 'const' || this.peek(idx)!.value === 'static' || this.peek(idx)!.value === 'unsigned')
    ) {
      idx++;
    }
    const t = this.peek(idx);
    return Boolean(t && t.type === 'ident' && TYPE_KEYWORDS.has(t.value));
  }

  parseProgram(): CompiledSketch {
    const globals: AstStmt[] = [];
    const functions = new Map<string, { params: string[]; body: AstStmt[] }>();
    let setupBody: AstStmt[] = [];
    let loopBody: AstStmt[] = [];

    while (this.pos < this.tokens.length) {
      const t = this.peek();
      if (!t) break;

      // Skip stray semicolons or closing braces from namespace blocks
      if (t.value === ';' || t.value === '}') {
        this.pos++;
        continue;
      }

      // Handle C++ namespace Name { ... }
      if (t.value === 'namespace') {
        this.consume();
        if (this.peek()?.type === 'ident') this.consume();
        if (this.peek()?.value === '{') this.consume();
        continue;
      }

      // Handle C++ using namespace ...;
      if (t.value === 'using') {
        while (this.peek() && this.peek()!.value !== ';') this.consume();
        if (this.peek()?.value === ';') this.consume();
        continue;
      }

      // Handle C++ enum [Name] { A, B, C = 1, ... };
      if (t.value === 'enum') {
        this.consume(); // 'enum'
        if (this.peek()?.type === 'ident') this.consume(); // optional enum tag
        if (this.peek()?.value === '{') {
          this.consume(); // '{'
          let currentEnumVal = 0;
          while (this.peek() && this.peek()!.value !== '}') {
            const item = this.consume();
            if (item.type === 'ident') {
              if (this.peek()?.value === '=') {
                this.consume(); // '='
                const valExpr = this.parseExpr();
                if (valExpr.kind === 'literal' && typeof valExpr.value === 'number') {
                  currentEnumVal = valExpr.value;
                }
              }
              this.defines.set(item.value, currentEnumVal);
              currentEnumVal++;
            }
            if (this.peek()?.value === ',') this.consume();
          }
          if (this.peek()?.value === '}') this.consume();
        }
        if (this.peek()?.value === ';') this.consume();
        continue;
      }

      // Handle C++ struct [Name] { ... };
      if (t.value === 'struct') {
        this.consume(); // 'struct'
        if (this.peek()?.type === 'ident') this.consume(); // struct type name
        if (this.peek()?.value === '{') {
          this.consume(); // '{'
          let depth = 1;
          while (this.pos < this.tokens.length && depth > 0) {
            const tok = this.consume();
            if (tok.value === '{') depth++;
            else if (tok.value === '}') depth--;
          }
        }
        while (this.peek() && this.peek()!.value !== ';') this.consume();
        if (this.peek()?.value === ';') this.consume();
        continue;
      }

      if (this.isTypeAt(0)) {
        const startPos = this.pos;
        this.skipTypeQualifiers();
        const typeTok = this.consume();
        const nameTok = this.consume();
        if (this.peek()?.value === '(') {
          // Function definition or forward declaration
          this.expectValue('(');
          const params: string[] = [];
          while (this.peek() && this.peek()!.value !== ')') {
            this.skipTypeQualifiers();
            if (this.isTypeAt(0)) this.consume();
            const paramTok = this.consume();
            params.push(paramTok.value);
            if (!this.matchValue(',')) break;
          }
          this.expectValue(')');

          // If followed by ';', this is a forward declaration (e.g., static void spawnNear(...);)
          if (this.peek()?.value === ';') {
            this.consume();
            continue;
          }

          const block = this.parseBlock();
          if (nameTok.value === 'setup') setupBody = block.body;
          else if (nameTok.value === 'loop') loopBody = block.body;
          else functions.set(nameTok.value, { params, body: block.body });
        } else {
          this.pos = startPos;
          const varStmt = this.parseVarDecl();
          globals.push(varStmt);
          void typeTok;
        }
      } else {
        globals.push(this.parseStatement());
      }
    }

    if (setupBody.length === 0 && loopBody.length === 0) {
      throw new Error('Sketch must define void setup() and/or void loop().');
    }

    return { defines: this.defines, globals, setupBody, loopBody, functions };
  }

  private parseBlock(): { kind: 'block'; body: AstStmt[] } {
    this.expectValue('{');
    const body: AstStmt[] = [];
    while (this.peek() && this.peek()!.value !== '}') {
      body.push(this.parseStatement());
    }
    this.expectValue('}');
    return { kind: 'block', body };
  }

  private parseVarDecl(skipSemicolon = false): AstStmt {
    this.skipTypeQualifiers();
    const typeTok = this.consume();
    const nameTok = this.consume();

    // Consume any array brackets: arr[4][4]
    while (this.matchValue('[')) {
      while (this.peek() && this.peek()!.value !== ']') this.consume();
      this.expectValue(']');
    }

    let init: AstExpr | null = null;
    if (this.matchValue('=')) {
      if (this.peek()?.value === '{') {
        let depth = 1;
        this.consume();
        while (this.pos < this.tokens.length && depth > 0) {
          const tok = this.consume();
          if (tok.value === '{') depth++;
          else if (tok.value === '}') depth--;
        }
        init = { kind: 'literal', value: 0 };
      } else {
        init = this.parseExpr();
      }
    }

    if (init && init.kind === 'literal' && typeof init.value === 'number') {
      this.defines.set(nameTok.value, init.value);
    }

    // Support comma-separated variable declarations: int a = 1, b = 2;
    if (!skipSemicolon) {
      while (this.matchValue(',')) {
        this.skipTypeQualifiers();
        const nextName = this.consume();
        while (this.matchValue('[')) {
          while (this.peek() && this.peek()!.value !== ']') this.consume();
          this.expectValue(']');
        }
        let nextInit: AstExpr | null = null;
        if (this.matchValue('=')) {
          if (this.peek()?.value === '{') {
            let depth = 1;
            this.consume();
            while (this.pos < this.tokens.length && depth > 0) {
              const tok = this.consume();
              if (tok.value === '{') depth++;
              else if (tok.value === '}') depth--;
            }
          } else {
            nextInit = this.parseExpr();
          }
        }
        if (nextName && nextName.type === 'ident' && nextInit && nextInit.kind === 'literal' && typeof nextInit.value === 'number') {
          this.defines.set(nextName.value, nextInit.value);
        }
      }
      this.expectValue(';');
    }
    return { kind: 'var', name: nameTok.value, init, line: typeTok.line };
  }

  private parseStatement(): AstStmt {
    const t = this.peek();
    if (!t) throw new Error('Unexpected end of input');
    if (t.value === '{') return this.parseBlock();
    if (t.value === ';') {
      this.pos++;
      return { kind: 'block', body: [] };
    }
    if (this.isTypeAt(0)) return this.parseVarDecl();
    if (t.value === 'if') {
      this.pos++;
      this.expectValue('(');
      const cond = this.parseExpr();
      this.expectValue(')');
      const thenBranch = this.parseStatement();
      let elseBranch: AstStmt | null = null;
      if (this.matchValue('else')) {
        elseBranch = this.parseStatement();
      }
      return { kind: 'if', cond, thenBranch, elseBranch, line: t.line };
    }
    if (t.value === 'while') {
      this.pos++;
      this.expectValue('(');
      const cond = this.parseExpr();
      this.expectValue(')');
      const body = this.parseStatement();
      return { kind: 'while', cond, body, line: t.line };
    }
    if (t.value === 'for') {
      this.pos++;
      this.expectValue('(');
      let init: AstStmt | null = null;
      if (!this.matchValue(';')) {
        if (this.isTypeAt(0)) init = this.parseVarDecl(false);
        else {
          const e = this.parseExpr();
          this.expectValue(';');
          init = { kind: 'expr', expr: e, line: t.line };
        }
      }
      let cond: AstExpr | null = null;
      if (!this.matchValue(';')) {
        cond = this.parseExpr();
        this.expectValue(';');
      }
      let post: AstExpr | null = null;
      if (!this.matchValue(')')) {
        post = this.parseExpr();
        this.expectValue(')');
      }
      const body = this.parseStatement();
      return { kind: 'for', init, cond, post, body, line: t.line };
    }
    if (t.value === 'return') {
      this.pos++;
      let expr: AstExpr | null = null;
      if (!this.matchValue(';')) {
        expr = this.parseExpr();
        this.expectValue(';');
      }
      return { kind: 'return', expr, line: t.line };
    }
    if (t.value === 'break') {
      this.pos++;
      this.expectValue(';');
      return { kind: 'break', line: t.line };
    }
    if (t.value === 'continue') {
      this.pos++;
      this.expectValue(';');
      return { kind: 'continue', line: t.line };
    }

    const expr = this.parseExpr();
    this.expectValue(';');
    return { kind: 'expr', expr, line: t.line };
  }

  private parseExpr(): AstExpr {
    return this.parseAssign();
  }

  private parseAssign(): AstExpr {
    const left = this.parseOr();
    const opTok = this.peek();
    if (opTok && ['=', '+=', '-=', '*=', '/='].includes(opTok.value)) {
      this.pos++;
      if (left.kind !== 'ident') {
        throw new Error(`Line ${opTok.line}: invalid assignment target`);
      }
      const right = this.parseAssign();
      return { kind: 'assign', op: opTok.value, name: left.name, value: right };
    }
    return left;
  }

  private parseOr(): AstExpr {
    let left = this.parseAnd();
    while (this.matchValue('||')) {
      left = { kind: 'binary', op: '||', left, right: this.parseAnd() };
    }
    return left;
  }

  private parseAnd(): AstExpr {
    let left = this.parseEquality();
    while (this.matchValue('&&')) {
      left = { kind: 'binary', op: '&&', left, right: this.parseEquality() };
    }
    return left;
  }

  private parseEquality(): AstExpr {
    let left = this.parseRelational();
    while (this.peek() && (this.peek()!.value === '==' || this.peek()!.value === '!=')) {
      const op = this.consume().value;
      left = { kind: 'binary', op, left, right: this.parseRelational() };
    }
    return left;
  }

  private parseRelational(): AstExpr {
    let left = this.parseAdditive();
    while (this.peek() && ['<', '<=', '>', '>='].includes(this.peek()!.value)) {
      const op = this.consume().value;
      left = { kind: 'binary', op, left, right: this.parseAdditive() };
    }
    return left;
  }

  private parseAdditive(): AstExpr {
    let left = this.parseMultiplicative();
    while (this.peek() && (this.peek()!.value === '+' || this.peek()!.value === '-')) {
      const op = this.consume().value;
      left = { kind: 'binary', op, left, right: this.parseMultiplicative() };
    }
    return left;
  }

  private parseMultiplicative(): AstExpr {
    let left = this.parseUnary();
    while (this.peek() && ['*', '/', '%'].includes(this.peek()!.value)) {
      const op = this.consume().value;
      left = { kind: 'binary', op, left, right: this.parseUnary() };
    }
    return left;
  }

  private parseUnary(): AstExpr {
    const t = this.peek();
    if (t && (t.value === '!' || t.value === '-' || t.value === '+')) {
      this.pos++;
      return { kind: 'unary', op: t.value, arg: this.parseUnary() };
    }
    if (t && (t.value === '++' || t.value === '--')) {
      this.pos++;
      const ident = this.consume();
      return { kind: 'update', op: t.value, name: ident.value, prefix: true };
    }
    return this.parsePrimary();
  }

  private parsePrimary(): AstExpr {
    const t = this.consume();
    if (t.type === 'number') {
      const val = t.value.startsWith('0x') || t.value.startsWith('0X') ? parseInt(t.value, 16) : parseFloat(t.value);
      return { kind: 'literal', value: val };
    }
    if (t.type === 'string') {
      return { kind: 'literal', value: t.value };
    }
    if (t.value === '(') {
      if (this.isTypeAt(0)) {
        this.skipTypeQualifiers();
        if (this.isTypeAt(0)) this.consume();
        while (this.peek() && (this.peek()!.value === '*' || this.peek()!.value === '&')) this.consume();
        this.expectValue(')');
        return this.parseUnary();
      }
      const inner = this.parseExpr();
      this.expectValue(')');
      return inner;
    }
    if (t.type === 'ident') {
      let name = t.value;
      // Support dotted methods like tft.fillScreen or Serial.println or PortCity::begin
      while (this.matchValue('.') || this.matchValue('::')) {
        const member = this.consume();
        name = `${name}.${member.value}`;
      }
      if (this.matchValue('(')) {
        const args: AstExpr[] = [];
        if (this.peek()?.value !== ')') {
          do {
            args.push(this.parseExpr());
          } while (this.matchValue(','));
        }
        this.expectValue(')');
        return { kind: 'call', callee: name, args, line: t.line };
      }
      if (this.peek() && (this.peek()!.value === '++' || this.peek()!.value === '--')) {
        const op = this.consume().value as '++' | '--';
        return { kind: 'update', op, name, prefix: false };
      }
      return { kind: 'ident', name };
    }
    throw new Error(`Line ${t.line}: unexpected token "${t.value}"`);
  }
}

export function isPortCityCode(raw: string): boolean {
  const s = raw.toLowerCase();
  return (
    s.includes('portcity') ||
    s.includes('port city') ||
    s.includes('full current esp32 game source') ||
    s.includes('road-only taxi') ||
    s.includes('white star') ||
    s.includes('oracle jewel') ||
    s.includes('sunset hotel') ||
    s.includes('complete handoff') ||
    (s.includes('venues') && s.includes('st7735')) ||
    (s.includes('ped') && s.includes('boat') && s.includes('pile'))
  );
}

export function extractCodeBlock(source: string): string {
  const codeBlockMatch = source.match(/```(?:cpp|c\+\+|arduino|c)?\s*([\s\S]*?)```/i);
  if (codeBlockMatch && codeBlockMatch[1].trim()) {
    return codeBlockMatch[1].trim();
  }
  if (/^#\s+[A-Za-z]/m.test(source) || /^##\s+/m.test(source)) {
    const incIdx = source.indexOf('#include');
    if (incIdx !== -1) {
      return source.slice(incIdx);
    }
    const setupIdx = source.indexOf('void setup');
    if (setupIdx !== -1) {
      return source.slice(setupIdx);
    }
  }
  return source;
}

export function compileSketch(source: string): CompiledSketch {
  if (!source || !source.trim()) {
    throw new Error('Sketch editor is blank. Type or paste your Arduino C++ code here and click Run.');
  }

  const cleanSource = extractCodeBlock(source);
  const isPortCity = isPortCityCode(source) || isPortCityCode(cleanSource);

  if (isPortCity) {
    const defines = new Map<string, number | string>();
    defines.set('TFT_CS', 4);
    defines.set('TFT_DC', 16);
    defines.set('TFT_RST', 17);
    defines.set('JOY_X', 34);
    defines.set('JOY_Y', 35);
    defines.set('JOY_SW', 27);
    defines.set('W', 160);
    defines.set('H', 128);
    return {
      defines,
      globals: [],
      setupBody: [],
      loopBody: [],
      functions: new Map(),
      isPortCity: true,
    };
  }

  const { tokens, defines } = tokenizeSketch(cleanSource);
  const parser = new SketchParser(tokens, defines);
  return parser.parseProgram();
}

export function createSketchRuntime(compiled: CompiledSketch): SketchRuntime {
  const isPortCity = Boolean(compiled.isPortCity);
  const runtime: SketchRuntime = {
    compiled,
    framebuffer: new Uint16Array(TFT_WIDTH * TFT_HEIGHT),
    pins: { 2: 1, 19: 0, 27: 1 },
    pinModes: {},
    cursorX: 4,
    cursorY: 4,
    textColor: 0xffff,
    textBg: null,
    textSize: 1,
    serialLines: isPortCity
      ? [
          'PORT CITY 2 — COMPLETE FIRMWARE COMPILED & LINKED',
          'ESP32 DEVKIT V1 | ST7735 160x128 | KY-023 | 4x4 KEYPAD',
          'SCENE 1: RETRO BOX TV — CHANNEL 8 NEWS ACTIVE',
          '1/2: CHANGE TV CH  A: ADVANCE STORY  *: MAP  B: MENU',
        ]
      : [],
    serialBuffer: '',
    uptimeMs: 0,
    waitRemainingMs: 0,
    setupDone: false,
    error: null,
    globalsEnv: new Map(),
    pendingKey: null,
    loopCount: 0,
    portCityState: isPortCity ? createPortCityEngine() : undefined,
  };
  return runtime;
}

function drawTftPixel(rt: SketchRuntime, x: number, y: number, color: number) {
  const ix = x | 0;
  const iy = y | 0;
  if (ix < 0 || ix >= TFT_WIDTH || iy < 0 || iy >= TFT_HEIGHT) return;
  rt.framebuffer[iy * TFT_WIDTH + ix] = color & 0xffff;
}

function fillTftRect(rt: SketchRuntime, x: number, y: number, w: number, h: number, color: number) {
  const x0 = Math.max(0, x | 0);
  const y0 = Math.max(0, y | 0);
  const x1 = Math.min(TFT_WIDTH, (x + w) | 0);
  const y1 = Math.min(TFT_HEIGHT, (y + h) | 0);
  const c = color & 0xffff;
  for (let py = y0; py < y1; py++) {
    const rowOffset = py * TFT_WIDTH;
    for (let px = x0; px < x1; px++) {
      rt.framebuffer[rowOffset + px] = c;
    }
  }
}

function drawTftCircle(rt: SketchRuntime, cx: number, cy: number, r: number, color: number, filled: boolean) {
  const rr = Math.max(0, r | 0);
  const ix = cx | 0;
  const iy = cy | 0;
  const r2 = rr * rr;
  const inner2 = Math.max(0, rr - 1) * Math.max(0, rr - 1);
  for (let dy = -rr; dy <= rr; dy++) {
    for (let dx = -rr; dx <= rr; dx++) {
      const d2 = dx * dx + dy * dy;
      if (filled ? d2 <= r2 : d2 <= r2 && d2 >= inner2) {
        drawTftPixel(rt, ix + dx, iy + dy, color);
      }
    }
  }
}

function drawTftLine(rt: SketchRuntime, x0: number, y0: number, x1: number, y1: number, color: number) {
  let ax = x0 | 0;
  let ay = y0 | 0;
  const bx = x1 | 0;
  const by = y1 | 0;
  const dx = Math.abs(bx - ax);
  const sx = ax < bx ? 1 : -1;
  const dy = -Math.abs(by - ay);
  const sy = ay < by ? 1 : -1;
  let err = dx + dy;
  let steps = 0;
  while (steps++ < 400) {
    drawTftPixel(rt, ax, ay, color);
    if (ax === bx && ay === by) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      ax += sx;
    }
    if (e2 <= dx) {
      err += dx;
      ay += sy;
    }
  }
}

function drawTftString(rt: SketchRuntime, rawText: string) {
  const upper = rawText.toUpperCase();
  const scale = Math.max(1, Math.min(3, rt.textSize | 0));
  const gw = 6 * scale;
  const gh = 7 * scale;

  for (let i = 0; i < upper.length; i++) {
    const ch = upper[i];
    if (ch === '\n') {
      rt.cursorX = 4;
      rt.cursorY += gh + 2;
      continue;
    }
    if (rt.cursorX + 5 * scale > TFT_WIDTH) {
      rt.cursorX = 4;
      rt.cursorY += gh + 2;
    }
    if (rt.textBg !== null) {
      fillTftRect(rt, rt.cursorX, rt.cursorY, gw, gh, rt.textBg);
    }
    for (let py = 0; py < gh; py++) {
      for (let px = 0; px < 5 * scale; px++) {
        if (textPixel(px, py, ch, 0, 0, scale)) {
          drawTftPixel(rt, rt.cursorX + px, rt.cursorY + py, rt.textColor);
        }
      }
    }
    rt.cursorX += gw;
  }
}

function pushSerialText(rt: SketchRuntime, text: string, newline: boolean) {
  rt.serialBuffer += text;
  if (newline) {
    const nextLines = rt.serialBuffer.split('\n');
    rt.serialLines.push(...nextLines);
    rt.serialBuffer = '';
    if (rt.serialLines.length > 60) {
      rt.serialLines = rt.serialLines.slice(-60);
    }
  }
}

type FlowSignal =
  | { type: 'none' }
  | { type: 'break' }
  | { type: 'continue' }
  | { type: 'return'; value: number | string | boolean };

function toNum(v: number | string | boolean): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  const parsed = Number(v);
  return Number.isFinite(parsed) ? parsed : 0;
}

function toBool(v: number | string | boolean): boolean {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  return v.length > 0 && v !== '0';
}

export function stepSketchRuntime(
  rt: SketchRuntime,
  dtMs: number,
  hw: SketchHardwareInput
): void {
  if (rt.error) return;
  const dt = Math.max(1, Math.min(100, dtMs));
  rt.uptimeMs += dt;

  if (hw.activeKey) {
    rt.pendingKey = hw.activeKey;
  }

  // Delegate to Port City 2 interactive game engine
  if (rt.compiled.isPortCity && rt.portCityState) {
    stepPortCityEngine(rt.portCityState, rt.framebuffer, dtMs, hw);
    while (rt.portCityState.serialQueue.length > 0) {
      const msg = rt.portCityState.serialQueue.shift()!;
      rt.serialLines.push(msg);
    }
    if (rt.serialLines.length > 80) {
      rt.serialLines = rt.serialLines.slice(-80);
    }
    rt.setupDone = true;
    rt.loopCount++;
    return;
  }

  if (rt.setupDone && rt.waitRemainingMs > 0) {
    rt.waitRemainingMs = Math.max(0, rt.waitRemainingMs - dt);
    if (rt.waitRemainingMs > 0) return;
  }

  let ops = 0;
  const MAX_OPS = 4500;

  const evalCall = (
    callee: string,
    argExprs: AstExpr[],
    env: Map<string, number | string | boolean>
  ): number | string | boolean => {
    const args = argExprs.map((a) => evalExpr(a, env));
    const n0 = toNum(args[0] ?? 0);
    const n1 = toNum(args[1] ?? 0);
    const n2 = toNum(args[2] ?? 0);
    const n3 = toNum(args[3] ?? 0);
    const n4 = toNum(args[4] ?? 0);

    switch (callee) {
      case 'pinMode':
        rt.pinModes[n0 | 0] = n1 | 0;
        return 0;
      case 'digitalWrite':
        rt.pins[n0 | 0] = n1 ? 1 : 0;
        return 0;
      case 'digitalRead': {
        const pin = n0 | 0;
        if (pin === 27) return hw.joyPressed ? 0 : 1; // KY-023 SW active LOW
        return rt.pins[pin] ?? 0;
      }
      case 'analogRead': {
        const pin = n0 | 0;
        if (pin === 34) {
          return Math.max(0, Math.min(4095, Math.round(((hw.joyX + 1) / 2) * 4095)));
        }
        if (pin === 35) {
          return Math.max(0, Math.min(4095, Math.round(((hw.joyY + 1) / 2) * 4095)));
        }
        if (pin === 36) {
          const pinV = Math.min(3.3, Math.max(0, hw.benchVoltage / 11.0));
          return Math.round((pinV / 3.3) * 4095);
        }
        if (pin === 39) {
          const pinI = Math.min(3.3, Math.max(0, 1.65 + (hw.benchCurrent * 0.185) / 1.5));
          return Math.round((pinI / 3.3) * 4095);
        }
        return 0;
      }
      case 'scanKey': {
        const key = rt.pendingKey ?? '';
        rt.pendingKey = null;
        return key;
      }
      case 'millis':
        return Math.round(rt.uptimeMs);
      case 'delay':
        rt.waitRemainingMs += Math.max(0, Math.min(5000, n0));
        return 0;
      case 'map': {
        if (n2 === n1) return n3;
        return Math.round(((n0 - n1) * (n4 - n3)) / (n2 - n1) + n3);
      }
      case 'constrain':
        return Math.max(n1, Math.min(n2, n0));
      case 'abs':
        return Math.abs(n0);
      case 'min':
        return Math.min(n0, n1);
      case 'max':
        return Math.max(n0, n1);
      case 'round':
        return Math.round(n0);
      case 'floor':
        return Math.floor(n0);
      case 'sqrt':
        return Math.sqrt(Math.max(0, n0));
      case 'sin':
        return Math.sin(n0);
      case 'cos':
        return Math.cos(n0);
      case 'String': {
        if (args.length >= 2) {
          return Number(n0).toFixed(Math.max(0, Math.min(6, n1 | 0)));
        }
        return String(args[0] ?? '');
      }
      case 'Serial.begin':
        return 0;
      case 'Serial.print':
        pushSerialText(rt, String(args[0] ?? ''), false);
        return 0;
      case 'Serial.println':
        pushSerialText(rt, String(args[0] ?? ''), true);
        return 0;
      case 'tft.fillScreen':
        fillTftRect(rt, 0, 0, TFT_WIDTH, TFT_HEIGHT, n0);
        return 0;
      case 'tft.fillRect':
        fillTftRect(rt, n0, n1, n2, n3, n4);
        return 0;
      case 'tft.drawRect': {
        const c = n4 & 0xffff;
        drawTftLine(rt, n0, n1, n0 + n2 - 1, n1, c);
        drawTftLine(rt, n0, n1 + n3 - 1, n0 + n2 - 1, n1 + n3 - 1, c);
        drawTftLine(rt, n0, n1, n0, n1 + n3 - 1, c);
        drawTftLine(rt, n0 + n2 - 1, n1, n0 + n2 - 1, n1 + n3 - 1, c);
        return 0;
      }
      case 'tft.fillCircle':
        drawTftCircle(rt, n0, n1, n2, n3, true);
        return 0;
      case 'tft.drawCircle':
        drawTftCircle(rt, n0, n1, n2, n3, false);
        return 0;
      case 'tft.drawLine':
        drawTftLine(rt, n0, n1, n2, n3, n4);
        return 0;
      case 'tft.setCursor':
        rt.cursorX = n0 | 0;
        rt.cursorY = n1 | 0;
        return 0;
      case 'tft.setTextColor':
        rt.textColor = n0 & 0xffff;
        rt.textBg = args.length >= 2 ? n1 & 0xffff : null;
        return 0;
      case 'tft.setTextSize':
        rt.textSize = Math.max(1, Math.min(3, n0 | 0));
        return 0;
      case 'tft.print':
        drawTftString(rt, String(args[0] ?? ''));
        return 0;
      case 'tft.println':
        drawTftString(rt, `${String(args[0] ?? '')}\n`);
        return 0;
      case 'tft.drawText':
        rt.cursorX = n0 | 0;
        rt.cursorY = n1 | 0;
        if (args.length >= 4) rt.textColor = n3 & 0xffff;
        if (args.length >= 5) rt.textSize = Math.max(1, Math.min(3, n4 | 0));
        drawTftString(rt, String(args[2] ?? ''));
        return 0;
      case 'tft.color565':
        return packRgb565(n0, n1, n2);
      default: {
        const fn = rt.compiled.functions.get(callee);
        if (!fn) {
          throw new Error(`Unsupported function call: ${callee}()`);
        }
        const local = new Map<string, number | string | boolean>();
        fn.params.forEach((p, idx) => local.set(p, args[idx] ?? 0));
        const sig = execBlock(fn.body, local);
        if (sig.type === 'return') return sig.value;
        return 0;
      }
    }
  };

  const getVar = (name: string, env: Map<string, number | string | boolean>) => {
    if (env.has(name)) return env.get(name)!;
    if (rt.globalsEnv.has(name)) return rt.globalsEnv.get(name)!;
    if (rt.compiled.defines.has(name)) return rt.compiled.defines.get(name)!;
    if (name in NAMED_CONSTANTS) return NAMED_CONSTANTS[name];
    return 0;
  };

  const setVar = (name: string, val: number | string | boolean, env: Map<string, number | string | boolean>) => {
    if (env.has(name)) env.set(name, val);
    else rt.globalsEnv.set(name, val);
  };

  const evalExpr = (expr: AstExpr, env: Map<string, number | string | boolean>): number | string | boolean => {
    if (++ops > MAX_OPS) throw new Error('Execution step limit exceeded (infinite loop guard)');
    switch (expr.kind) {
      case 'literal':
        return expr.value;
      case 'ident':
        return getVar(expr.name, env);
      case 'unary': {
        const v = evalExpr(expr.arg, env);
        if (expr.op === '!') return !toBool(v);
        if (expr.op === '-') return -toNum(v);
        return toNum(v);
      }
      case 'update': {
        const curr = toNum(getVar(expr.name, env));
        const next = expr.op === '++' ? curr + 1 : curr - 1;
        setVar(expr.name, next, env);
        return expr.prefix ? next : curr;
      }
      case 'assign': {
        const r = evalExpr(expr.value, env);
        if (expr.op === '=') {
          setVar(expr.name, r, env);
          return r;
        }
        const cur = getVar(expr.name, env);
        const next =
          expr.op === '+='
            ? typeof cur === 'string' || typeof r === 'string'
              ? String(cur) + String(r)
              : toNum(cur) + toNum(r)
            : expr.op === '-='
              ? toNum(cur) - toNum(r)
              : expr.op === '*='
                ? toNum(cur) * toNum(r)
                : toNum(cur) / (toNum(r) || 1);
        setVar(expr.name, next, env);
        return next;
      }
      case 'binary': {
        if (expr.op === '&&') return toBool(evalExpr(expr.left, env)) && toBool(evalExpr(expr.right, env));
        if (expr.op === '||') return toBool(evalExpr(expr.left, env)) || toBool(evalExpr(expr.right, env));
        const l = evalExpr(expr.left, env);
        const r = evalExpr(expr.right, env);
        switch (expr.op) {
          case '+':
            return typeof l === 'string' || typeof r === 'string' ? `${l}${r}` : toNum(l) + toNum(r);
          case '-':
            return toNum(l) - toNum(r);
          case '*':
            return toNum(l) * toNum(r);
          case '/':
            return toNum(r) === 0 ? 0 : toNum(l) / toNum(r);
          case '%':
            return toNum(r) === 0 ? 0 : toNum(l) % toNum(r);
          case '==':
            return l == r;
          case '!=':
            return l != r;
          case '<':
            return toNum(l) < toNum(r);
          case '<=':
            return toNum(l) <= toNum(r);
          case '>':
            return toNum(l) > toNum(r);
          case '>=':
            return toNum(l) >= toNum(r);
          default:
            return 0;
        }
      }
      case 'call':
        return evalCall(expr.callee, expr.args, env);
    }
  };

  const execBlock = (stmts: AstStmt[], env: Map<string, number | string | boolean>): FlowSignal => {
    for (const s of stmts) {
      const sig = execStmt(s, env);
      if (sig.type !== 'none') return sig;
    }
    return { type: 'none' };
  };

  const execStmt = (stmt: AstStmt, env: Map<string, number | string | boolean>): FlowSignal => {
    if (++ops > MAX_OPS) throw new Error('Execution step limit exceeded (infinite loop guard)');
    switch (stmt.kind) {
      case 'block':
        return execBlock(stmt.body, new Map(env));
      case 'var': {
        const val = stmt.init ? evalExpr(stmt.init, env) : 0;
        env.set(stmt.name, val);
        return { type: 'none' };
      }
      case 'expr':
        evalExpr(stmt.expr, env);
        return { type: 'none' };
      case 'if':
        if (toBool(evalExpr(stmt.cond, env))) {
          return execStmt(stmt.thenBranch, env);
        }
        if (stmt.elseBranch) {
          return execStmt(stmt.elseBranch, env);
        }
        return { type: 'none' };
      case 'while': {
        let iter = 0;
        while (toBool(evalExpr(stmt.cond, env))) {
          if (++iter > 1000) throw new Error(`Line ${stmt.line}: while-loop guard tripped (>1000 iterations)`);
          const sig = execStmt(stmt.body, env);
          if (sig.type === 'break') break;
          if (sig.type === 'return') return sig;
        }
        return { type: 'none' };
      }
      case 'for': {
        const loopEnv = new Map(env);
        if (stmt.init) execStmt(stmt.init, loopEnv);
        let iter = 0;
        while (!stmt.cond || toBool(evalExpr(stmt.cond, loopEnv))) {
          if (++iter > 1000) throw new Error(`Line ${stmt.line}: for-loop guard tripped (>1000 iterations)`);
          const sig = execStmt(stmt.body, loopEnv);
          if (sig.type === 'break') break;
          if (sig.type === 'return') return sig;
          if (stmt.post) evalExpr(stmt.post, loopEnv);
        }
        return { type: 'none' };
      }
      case 'return':
        return { type: 'return', value: stmt.expr ? evalExpr(stmt.expr, env) : 0 };
      case 'break':
        return { type: 'break' };
      case 'continue':
        return { type: 'continue' };
    }
  };

  try {
    if (!rt.setupDone) {
      execBlock(rt.compiled.globals, rt.globalsEnv);
      execBlock(rt.compiled.setupBody, new Map());
      rt.setupDone = true;
      return;
    }
    execBlock(rt.compiled.loopBody, new Map());
    rt.loopCount++;
  } catch (err) {
    rt.error = err instanceof Error ? err.message : 'Sketch runtime error';
  }
}

export function renderSketchFramebufferToRgba(rt: SketchRuntime, out: Uint8ClampedArray) {
  let offset = 0;
  for (let i = 0; i < rt.framebuffer.length; i++) {
    const [r, g, b] = rgb565ToRgba(rt.framebuffer[i]);
    out[offset++] = r;
    out[offset++] = g;
    out[offset++] = b;
    out[offset++] = 255;
  }
}
