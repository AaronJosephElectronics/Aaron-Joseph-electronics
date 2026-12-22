// Faithful TypeScript simulation of ST JOSEPH ESP V14 (default-app.cpp)
// Renders the exact 160x128 ST7735 TFT framebuffer + 4x4 keypad + KY-023 joystick + Sensing/Relay/BLE state.
import {
  createPortCityEngine,
  stepPortCityEngine,
  type PortCityState,
} from './portCityEngine';

export const TFT_WIDTH = 160;
export const TFT_HEIGHT = 128;

export const DESKTOP_APPS = [
  22, 10, 7, 9,
  1, 2, 3, 4,
  5, 6, 11, 8,
  12, 13, 14, 15,
  16, 17, 18, 19,
  20, 21,
] as const;

export const APP_NAMES: Record<number, string> = {
  1: 'KEYPAD',
  2: 'JOY',
  3: 'PONG',
  4: 'SNAKE',
  5: 'INFO',
  6: 'CALC',
  7: 'BLUETOOTH',
  8: 'NEWS',
  9: 'SETTINGS',
  10: 'RELAY',
  11: 'W CALC',
  12: 'MANUAL',
  13: 'CITY',
  14: 'TIMER',
  15: 'CONVERT',
  16: 'REFERENCE',
  17: 'GUIDE',
  18: 'BLOCKS',
  19: 'BRICKS',
  20: 'RACER',
  21: '3D PONG',
  22: 'V A W',
};

export const KEYPAD_ROWS = [
  ['1', '2', '3', 'A'],
  ['4', '5', '6', 'B'],
  ['7', '8', '9', 'C'],
  ['*', '0', '#', 'D'],
] as const;

const VIRTUAL_KEYS = '123A456B789C*0#D';

// Exact 5-column font from default-app.cpp (+ symbols used in user sketches)
const FONT_CHARS = 'AERONLCTISJPH0123456789BDKY*#UGMVFZ+-.=/eWQX:!,?&%<>_';
const FONT_5X7: number[][] = [
  [0x7e, 0x09, 0x09, 0x09, 0x7e], // A
  [0x7f, 0x49, 0x49, 0x49, 0x41], // E
  [0x7f, 0x09, 0x19, 0x29, 0x46], // R
  [0x3e, 0x41, 0x41, 0x41, 0x3e], // O
  [0x7f, 0x02, 0x04, 0x08, 0x7f], // N
  [0x7f, 0x40, 0x40, 0x40, 0x40], // L
  [0x3e, 0x41, 0x41, 0x41, 0x22], // C
  [0x01, 0x01, 0x7f, 0x01, 0x01], // T
  [0x00, 0x41, 0x7f, 0x41, 0x00], // I
  [0x46, 0x49, 0x49, 0x49, 0x31], // S
  [0x20, 0x40, 0x41, 0x3f, 0x01], // J
  [0x7f, 0x09, 0x09, 0x09, 0x06], // P
  [0x7f, 0x08, 0x08, 0x08, 0x7f], // H
  [0x3e, 0x51, 0x49, 0x45, 0x3e], // 0
  [0x00, 0x42, 0x7f, 0x40, 0x00], // 1
  [0x42, 0x61, 0x51, 0x49, 0x46], // 2
  [0x21, 0x41, 0x45, 0x4b, 0x31], // 3
  [0x18, 0x14, 0x12, 0x7f, 0x10], // 4
  [0x27, 0x45, 0x45, 0x45, 0x39], // 5
  [0x3c, 0x4a, 0x49, 0x49, 0x30], // 6
  [0x01, 0x71, 0x09, 0x05, 0x03], // 7
  [0x36, 0x49, 0x49, 0x49, 0x36], // 8
  [0x06, 0x49, 0x49, 0x29, 0x1e], // 9
  [0x7f, 0x49, 0x49, 0x49, 0x36], // B
  [0x7f, 0x41, 0x41, 0x22, 0x1c], // D
  [0x7f, 0x08, 0x14, 0x22, 0x41], // K
  [0x07, 0x08, 0x70, 0x08, 0x07], // Y
  [0x14, 0x08, 0x3e, 0x08, 0x14], // *
  [0x14, 0x7f, 0x14, 0x7f, 0x14], // #
  [0x3f, 0x40, 0x40, 0x40, 0x3f], // U
  [0x3e, 0x41, 0x49, 0x49, 0x7a], // G
  [0x7f, 0x02, 0x0c, 0x02, 0x7f], // M
  [0x1f, 0x20, 0x40, 0x20, 0x1f], // V
  [0x7f, 0x09, 0x09, 0x09, 0x01], // F
  [0x61, 0x51, 0x49, 0x45, 0x43], // Z
  [0x08, 0x08, 0x3e, 0x08, 0x08], // +
  [0x08, 0x08, 0x08, 0x08, 0x08], // -
  [0x00, 0x60, 0x60, 0x00, 0x00], // .
  [0x14, 0x14, 0x14, 0x14, 0x14], // =
  [0x20, 0x10, 0x08, 0x04, 0x02], // /
  [0x38, 0x54, 0x54, 0x54, 0x18], // e
  [0x3f, 0x40, 0x38, 0x40, 0x3f], // W
  [0x3e, 0x41, 0x51, 0x21, 0x5e], // Q
  [0x63, 0x14, 0x08, 0x14, 0x63], // X
  [0x00, 0x36, 0x36, 0x00, 0x00], // :
  [0x00, 0x00, 0x5f, 0x00, 0x00], // !
  [0x00, 0x50, 0x30, 0x00, 0x00], // ,
  [0x02, 0x01, 0x51, 0x09, 0x06], // ?
  [0x36, 0x49, 0x55, 0x22, 0x50], // &
  [0x23, 0x13, 0x08, 0x64, 0x62], // %
  [0x08, 0x14, 0x22, 0x41, 0x00], // <
  [0x00, 0x41, 0x22, 0x14, 0x08], // >
  [0x40, 0x40, 0x40, 0x40, 0x40], // _
];

const CHAR_INDEX = new Map<string, number>();
for (let i = 0; i < FONT_CHARS.length; i++) {
  CHAR_INDEX.set(FONT_CHARS[i], i);
}

// 3x5 font used by Racer / Port City
const GL = (a: number, b: number, c: number, d: number, e: number) =>
  ((a << 12) | (b << 9) | (c << 6) | (d << 3) | e) & 0xffff;

const FONT_3X5: number[] = [
  GL(0, 0, 0, 0, 0), GL(2, 2, 2, 0, 2), GL(5, 5, 0, 0, 0), GL(5, 7, 5, 7, 5),
  GL(3, 6, 2, 3, 6), GL(5, 1, 2, 4, 5), GL(2, 5, 2, 5, 3), GL(2, 2, 0, 0, 0),
  GL(1, 2, 2, 2, 1), GL(4, 2, 2, 2, 4), GL(5, 2, 7, 2, 5), GL(0, 2, 7, 2, 0),
  GL(0, 0, 0, 2, 4), GL(0, 0, 7, 0, 0), GL(0, 0, 0, 0, 2), GL(1, 1, 2, 4, 4),
  GL(7, 5, 5, 5, 7), GL(2, 6, 2, 2, 7), GL(7, 1, 7, 4, 7), GL(7, 1, 7, 1, 7),
  GL(5, 5, 7, 1, 1), GL(7, 4, 7, 1, 7), GL(7, 4, 7, 5, 7), GL(7, 1, 1, 1, 1),
  GL(7, 5, 7, 5, 7), GL(7, 5, 7, 1, 7), GL(0, 2, 0, 2, 0), GL(0, 2, 0, 2, 4),
  GL(1, 2, 4, 2, 1), GL(0, 7, 0, 7, 0), GL(4, 2, 1, 2, 4), GL(7, 1, 3, 0, 2),
  GL(2, 5, 7, 4, 3), GL(2, 5, 7, 5, 5), GL(6, 5, 6, 5, 6), GL(3, 4, 4, 4, 3),
  GL(6, 5, 5, 5, 6), GL(7, 4, 6, 4, 7), GL(7, 4, 6, 4, 4), GL(3, 4, 5, 5, 3),
  GL(5, 5, 7, 5, 5), GL(7, 2, 2, 2, 7), GL(1, 1, 1, 5, 2), GL(5, 5, 6, 5, 5),
  GL(4, 4, 4, 4, 7), GL(5, 7, 7, 5, 5), GL(6, 5, 5, 5, 5), GL(2, 5, 5, 5, 2),
  GL(6, 5, 6, 4, 4), GL(2, 5, 5, 7, 3), GL(6, 5, 6, 5, 5), GL(3, 4, 2, 1, 6),
  GL(7, 2, 2, 2, 2), GL(5, 5, 5, 5, 7), GL(5, 5, 5, 5, 2), GL(5, 5, 7, 7, 5),
  GL(5, 5, 2, 5, 5), GL(5, 5, 2, 2, 2), GL(7, 1, 2, 4, 7),
];

export function rgb565ToRgba(c: number): [number, number, number] {
  const r = (((c >> 11) & 0x1f) * 255) / 31;
  const g = (((c >> 5) & 0x3f) * 255) / 63;
  const b = ((c & 0x1f) * 255) / 31;
  return [Math.round(r), Math.round(g), Math.round(b)];
}

export function packRgb565(r: number, g: number, b: number): number {
  const cr = Math.max(0, Math.min(255, r | 0));
  const cg = Math.max(0, Math.min(255, g | 0));
  const cb = Math.max(0, Math.min(255, b | 0));
  return ((cr & 0xf8) << 8) | ((cg & 0xfc) << 3) | (cb >> 3);
}

export function textPixel(
  x: number,
  y: number,
  text: string,
  left: number,
  top: number,
  scale = 1
): boolean {
  const tx = x - left;
  const ty = y - top;
  if (tx < 0 || ty < 0 || ty >= 7 * scale) return false;
  const step = 6 * scale;
  const index = Math.floor(tx / step);
  const column = Math.floor((tx % step) / scale);
  if (index >= text.length || column >= 5) return false;
  const glyphIdx = CHAR_INDEX.get(text[index]);
  if (glyphIdx === undefined) return false;
  const rowBit = Math.floor(ty / scale);
  return (FONT_5X7[glyphIdx][column] & (1 << rowBit)) !== 0;
}

const BOOT_STROKES: [number, number, number, number][] = [
  [25, 76, 46, 23],
  [46, 23, 65, 72],
  [33, 57, 58, 57],
  [65, 72, 69, 80],
  [69, 80, 75, 83],
  [75, 83, 82, 84],
  [82, 84, 89, 82],
  [89, 82, 95, 78],
  [95, 78, 98, 72],
  [98, 72, 98, 23],
  [98, 23, 136, 23],
  [98, 50, 128, 50],
  [97, 76, 136, 76],
];

const BOOT_LOGO_MASK = new Uint8Array(76 * 125);
for (let y = 16; y < 92; y++) {
  for (let x = 18; x < 143; x++) {
    for (const s of BOOT_STROKES) {
      const dx = s[2] - s[0];
      const dy = s[3] - s[1];
      let t = ((x - s[0]) * dx + (y - s[1]) * dy) / (dx * dx + dy * dy);
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = x - s[0] - t * dx;
      const ey = y - s[1] - t * dy;
      if (ex * ex + ey * ey <= 16) {
        BOOT_LOGO_MASK[(y - 16) * 125 + (x - 18)] = 1;
        break;
      }
    }
  }
}

function hsh(k: number): number {
  let v = k >>> 0;
  v ^= v << 13;
  v >>>= 0;
  v ^= v >>> 17;
  v ^= v << 5;
  v = Math.imul(v >>> 0, 2654435761) >>> 0;
  return (v ^ (v >>> 15)) >>> 0;
}

export interface EspJoystickInput {
  x: number; // -1 (left) to +1 (right)
  y: number; // -1 (up) to +1 (down)
  pressed: boolean;
}

export interface EspSimulatorState {
  page: number; // -1 boot, 0 desktop, 1..22 apps
  menuPage: number;
  cursorX: number;
  cursorY: number;
  cursorSpeed: number;
  calibrated: boolean;
  shownKey: string;
  dotX: number;
  dotY: number;
  stickPressed: boolean;
  // Pong / Snake
  score: number;
  over: boolean;
  paddle: number;
  ai: number;
  bx: number;
  by: number;
  vx: number;
  vy: number;
  sx: number[];
  sy: number[];
  snakeLen: number;
  dir: number;
  nextDir: number;
  foodX: number;
  foodY: number;
  // Calculator & VAW calculator
  calcEntry: string;
  calcResult: string;
  calcFirst: number;
  calcOp: string;
  calcNew: boolean;
  virtualKey: number;
  powerEntry: string;
  powerAnswer: string;
  powerFirst: number;
  powerMode: number;
  powerStage: number;
  // Sensing & Relay
  benchVoltage: number;
  benchCurrent: number;
  relayActive: boolean;
  zeroMv: number;
  zeroed: boolean;
  fault: boolean;
  expOn: number;
  expOff: number;
  expCycles: number;
  expCycle: number;
  expRunning: boolean;
  expPhaseOn: boolean;
  expPreviewReady: boolean;
  expDeadlineMs: number;
  expStartedMs: number;
  expElapsedSec: number;
  expReason: string;
  controlRow: number;
  // BLE & News
  bleConnected: boolean;
  bleCounter: number;
  phoneNumber: string;
  newsLines: string[];
  newsScroll: number;
  // Manual & Extra apps
  manualTopic: number;
  extraTopic: number;
  extraPoints: number;
  extraRunning: boolean;
  extraLost: boolean;
  extraStartedMs: number;
  extraElapsedMs: number;
  extraEntry: string;
  blocksGrid: number[][];
  pieceX: number;
  pieceY: number;
  brickPx: number;
  brickBallX: number;
  brickBallY: number;
  brickVx: number;
  brickVy: number;
  brickBlocks: number[][];
  pong3dPx: number;
  pong3dPy: number;
  pong3dEnemy: number;
  pong3dDepth: number;
  pong3dDz: number;
  pong3dBallX: number;
  pong3dBvx: number;
  // Nokia Racer
  racerState: number; // 0 title, 1 count, 2 race, 3 finish
  racerTrack: number;
  racerPos: number;
  racerSpeed: number;
  racerPlayerX: number;
  racerNitro: number;
  racerBgScroll: number;
  racerTime: number;
  racerCdT: number;
  racerRank: number;
  // Port City full raycast module (App 13)
  cityX: number;
  cityY: number;
  cityAngle: number;
  cityHealth: number;
  cityMoney: number;
  cityMission: number;
  portCity?: PortCityState;
  portCityFb?: Uint16Array;
  portCityPendingKey?: string | null;
  portCityStickClick?: boolean;
  // Boot animation & timing
  scene: number;
  phase: number;
  uptimeMs: number;
  // Timers
  lastNavMs: number;
  lastGameMs: number;
  lastExtraMs: number;
  lastSceneMs: number;
  lastFrameMs: number;
  lastBleMs: number;
  lastRelayMs: number;
  bleLog: string[];
}

function createEmptyGrid(rows: number, cols: number): number[][] {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => 0));
}

export function createInitialSimulatorState(): EspSimulatorState {
  return {
    page: -1,
    menuPage: 0,
    cursorX: 30,
    cursorY: 45,
    cursorSpeed: 3,
    calibrated: false,
    shownKey: '',
    dotX: 80,
    dotY: 64,
    stickPressed: false,
    score: 0,
    over: false,
    paddle: 64,
    ai: 64,
    bx: 80,
    by: 64,
    vx: 2,
    vy: 1,
    sx: [8, 7, 6],
    sy: [7, 7, 7],
    snakeLen: 3,
    dir: 1,
    nextDir: 1,
    foodX: 15,
    foodY: 10,
    calcEntry: '0',
    calcResult: '',
    calcFirst: 0,
    calcOp: '',
    calcNew: true,
    virtualKey: 0,
    powerEntry: '',
    powerAnswer: 'ENTER FIRST VALUE',
    powerFirst: 0,
    powerMode: 0,
    powerStage: 0,
    benchVoltage: 12.0,
    benchCurrent: 1.2,
    relayActive: false,
    zeroMv: 1650,
    zeroed: false,
    fault: false,
    expOn: 5,
    expOff: 5,
    expCycles: 3,
    expCycle: 0,
    expRunning: false,
    expPhaseOn: false,
    expPreviewReady: false,
    expDeadlineMs: 0,
    expStartedMs: 0,
    expElapsedSec: 0,
    expReason: 'READY - DEMO ONLY',
    controlRow: 0,
    bleConnected: true,
    bleCounter: 0,
    phoneNumber: 'NONE',
    newsLines: ['WAITING FOR NEWS', 'SEND NEWS:YOUR HEADLINE', 'FROM YOUR PHONE'],
    newsScroll: 0,
    manualTopic: 0,
    extraTopic: 0,
    extraPoints: 0,
    extraRunning: false,
    extraLost: false,
    extraStartedMs: 0,
    extraElapsedMs: 0,
    extraEntry: '0',
    blocksGrid: createEmptyGrid(18, 10),
    pieceX: 4,
    pieceY: 0,
    brickPx: 80,
    brickBallX: 80,
    brickBallY: 60,
    brickVx: 2,
    brickVy: -2,
    brickBlocks: createEmptyGrid(4, 10),
    pong3dPx: 80,
    pong3dPy: 90,
    pong3dEnemy: 80,
    pong3dDepth: 0.5,
    pong3dDz: 0.025,
    pong3dBallX: 80,
    pong3dBvx: 2,
    racerState: 0,
    racerTrack: 0,
    racerPos: 0,
    racerSpeed: 40,
    racerPlayerX: 0,
    racerNitro: 100,
    racerBgScroll: 0,
    racerTime: 0,
    racerCdT: 3.2,
    racerRank: 1,
    cityX: 1.5,
    cityY: 11.5,
    cityAngle: -Math.PI / 2,
    cityHealth: 100,
    cityMoney: 20,
    cityMission: 1,
    scene: 0,
    phase: 0,
    uptimeMs: 0,
    lastNavMs: 0,
    lastGameMs: 0,
    lastExtraMs: 0,
    lastSceneMs: 0,
    lastFrameMs: 0,
    lastBleMs: 0,
    lastRelayMs: 0,
    bleLog: ['ST JOSEPH ESP32 READY (30-PIN DEVKIT V1)'],
  };
}

export function desktopAppAt(slot: number): number {
  return slot >= 0 && slot < DESKTOP_APPS.length ? DESKTOP_APPS[slot] : 0;
}

export function selectedDesktopApp(state: EspSimulatorState): number {
  for (let i = 0; i < 4; i++) {
    const x = 18 + 76 * (i % 2);
    const y = 23 + 43 * Math.floor(i / 2);
    if (
      state.cursorX >= x - 4 &&
      state.cursorX <= x + 47 &&
      state.cursorY >= y - 3 &&
      state.cursorY <= y + 39
    ) {
      return desktopAppAt(state.menuPage * 4 + i);
    }
  }
  return 0;
}

function resetSnakeAndPong(state: EspSimulatorState) {
  state.over = false;
  state.score = 0;
  state.paddle = 64;
  state.ai = 64;
  state.bx = 80;
  state.by = 64;
  state.vx = 2;
  state.vy = 1;
  state.snakeLen = 3;
  state.dir = 1;
  state.nextDir = 1;
  state.sx = [8, 7, 6];
  state.sy = [7, 7, 7];
  state.foodX = 15;
  state.foodY = 10;
}

function resetExtra(state: EspSimulatorState) {
  state.extraTopic = 0;
  state.extraPoints = 0;
  state.extraRunning = false;
  state.extraLost = false;
  state.extraElapsedMs = 0;
  state.extraStartedMs = state.uptimeMs;
  state.extraEntry = '0';
  state.blocksGrid = createEmptyGrid(18, 10);
  state.pieceX = 4;
  state.pieceY = 0;
  state.brickPx = 80;
  state.brickBallX = 80;
  state.brickBallY = 60;
  state.brickVx = 2;
  state.brickVy = -2;
  state.brickBlocks = createEmptyGrid(4, 10);
  state.pong3dPx = 80;
  state.pong3dPy = 90;
  state.pong3dEnemy = 80;
  state.pong3dDepth = 0.5;
  state.pong3dDz = 0.025;
  state.pong3dBallX = 80;
  state.pong3dBvx = 2;
}

export function stopExperiment(state: EspSimulatorState, reason: string) {
  state.expPreviewReady = false;
  if (state.expRunning) {
    state.expElapsedSec = Math.floor((state.uptimeMs - state.expStartedMs) / 1000);
  }
  state.expRunning = false;
  state.expPhaseOn = false;
  state.relayActive = false;
  state.expReason = reason;
}

export function startExperiment(state: EspSimulatorState) {
  if (state.fault) return;
  state.expPreviewReady = false;
  state.expCycle = 1;
  state.expRunning = true;
  state.expPhaseOn = true;
  state.relayActive = true;
  state.expStartedMs = state.uptimeMs;
  state.expElapsedSec = 0;
  state.expDeadlineMs = state.uptimeMs + state.expOn * 1000;
  state.expReason = 'RELAY ON';
}

export function openEspApp(state: EspSimulatorState, appNum: number) {
  if (appNum === 20) {
    state.racerState = 0;
    state.racerPos = 0;
    state.racerSpeed = 40;
    state.racerNitro = 100;
    state.racerPlayerX = 0;
  }
  if (appNum >= 14 && appNum <= 21) {
    resetExtra(state);
    stopExperiment(state, 'APP OPENED');
  }
  state.page = appNum;
  state.shownKey = '';
  if (appNum === 13) {
    stopExperiment(state, 'GAME OPENED');
    if (!state.portCity) {
      state.portCity = createPortCityEngine();
    }
    if (!state.portCityFb) {
      state.portCityFb = new Uint16Array(TFT_WIDTH * TFT_HEIGHT);
    }
  }
  if (appNum === 3 || appNum === 4) {
    resetSnakeAndPong(state);
  }
  if (appNum === 6) {
    calculatorKey(state, '*');
  }
}

export function receiveEspNews(state: EspSimulatorState, text: string) {
  const lines: string[] = [];
  const entries = text.split('|');
  let item = 0;
  for (const rawEntry of entries) {
    let entry = rawEntry.trim();
    const linkIdx = entry.toLowerCase().indexOf('read full article');
    if (linkIdx >= 0) entry = entry.slice(0, linkIdx).trim();
    entry = entry.replace(/^\d+\.\s*/, '').trim();
    if (!entry) continue;
    if (item > 0 && lines.length < 64) lines.push('');
    item++;
    const numbered = `${item}. ${entry}`;
    let pos = 0;
    while (pos < numbered.length && lines.length < 64) {
      while (pos < numbered.length && numbered[pos] === ' ') pos++;
      let stop = Math.min(pos + 25, numbered.length);
      if (stop < numbered.length && numbered[stop] !== ' ') {
        const space = numbered.lastIndexOf(' ', stop);
        if (space > pos) stop = space;
      }
      lines.push(numbered.slice(pos, stop).toUpperCase());
      pos = stop;
    }
  }
  state.newsLines = lines.length > 0 ? lines : ['NO NEWS TEXT'];
  state.newsScroll = 0;
}

export function processBleCommand(state: EspSimulatorState, rawCommand: string): string {
  const cmd = rawCommand.trim();
  if (!cmd) return 'ERROR: empty command';

  if (cmd === 'SENSE:RAW') {
    const vMv = Math.round((state.benchVoltage / 11.0) * 1000);
    const iMv = Math.round(state.zeroMv + (state.benchCurrent * 185) / 1.5);
    const reply = `ESTIMATES; 36:${(vMv / 1000).toFixed(2)} 39:${(iMv / 1000).toFixed(2)}V; V: ${state.benchVoltage.toFixed(2)} EST; ${state.zeroed ? `A: ${state.benchCurrent.toFixed(2)} EST` : 'A: ZERO REQUIRED'}`;
    state.bleLog = [...state.bleLog.slice(-14), `RX> ${cmd}`, `TX< ${reply}`];
    return reply;
  }

  if (cmd === 'EXP:PREVIEW') {
    state.expPreviewReady = !state.expRunning;
    const reply = `DEMO PREVIEW: ${state.expOn}s ON, ${state.expOff}s OFF, ${state.expCycles} cycles; REAL RELAY SWITCHES`;
    state.bleLog = [...state.bleLog.slice(-14), `RX> ${cmd}`, `TX< ${reply}`];
    return reply;
  }

  if (cmd === 'EXP:DEMO') {
    let reply = '';
    if (state.expRunning) reply = 'ERROR: demo already running';
    else if (!state.expPreviewReady) reply = 'ERROR: request Preview again before Start';
    else {
      startExperiment(state);
      reply = 'TIMER STARTED: REAL RELAY';
    }
    state.bleLog = [...state.bleLog.slice(-14), `RX> ${cmd}`, `TX< ${reply}`];
    return reply;
  }

  if (cmd === 'STOP') {
    stopExperiment(state, 'STOPPED BY PHONE');
    const reply = `DEMO ONLY; ${state.expReason}`;
    state.bleLog = [...state.bleLog.slice(-14), `RX> ${cmd}`, `TX< ${reply}`];
    return reply;
  }

  if (cmd === 'STATUS' || cmd === 'EXP:REPORT') {
    const reply = `DEMO ONLY; CYCLE=${state.expCycle}/${state.expCycles}; ${state.expReason}`;
    state.bleLog = [...state.bleLog.slice(-14), `RX> ${cmd}`, `TX< ${reply}`];
    return reply;
  }

  if (cmd.startsWith('NEWS:')) {
    receiveEspNews(state, cmd.slice(5));
    const reply = 'NEWS RECEIVED';
    state.bleLog = [...state.bleLog.slice(-14), `RX> NEWS:...`, `TX< ${reply}`];
    return reply;
  }

  if (/^\d{1,12}$/.test(cmd)) {
    state.phoneNumber = cmd;
    const reply = `ESP32 RECEIVED: ${cmd}`;
    state.bleLog = [...state.bleLog.slice(-14), `RX> ${cmd}`, `TX< ${reply}`];
    return reply;
  }

  const reply = 'ERROR: send 1-12 digits, NEWS:text, EXP:PREVIEW, EXP:DEMO, or STOP';
  state.bleLog = [...state.bleLog.slice(-14), `RX> ${cmd}`, `TX< ${reply}`];
  return reply;
}

function calculatorKey(state: EspSimulatorState, k: string) {
  if (k === '*') {
    state.calcEntry = '0';
    state.calcResult = '';
    state.calcOp = '';
    state.calcNew = true;
    return;
  }
  if (k >= '0' && k <= '9') {
    if (state.calcNew) {
      state.calcEntry = '';
      state.calcNew = false;
      state.calcResult = '';
    }
    if (state.calcEntry.length < 12) {
      if (state.calcEntry === '0') state.calcEntry = '';
      state.calcEntry += k;
    }
    return;
  }
  if (k === 'A' || k === 'B' || k === 'C' || k === 'D') {
    state.calcFirst = parseFloat(state.calcEntry || '0');
    state.calcOp = k;
    state.calcNew = true;
    state.calcResult = '';
    return;
  }
  if (k === '#' && state.calcOp) {
    const second = parseFloat(state.calcEntry || '0');
    if (state.calcOp === 'D' && second === 0) {
      state.calcResult = 'DIVIDE BY ZERO';
    } else {
      let res = 0;
      if (state.calcOp === 'A') res = state.calcFirst + second;
      if (state.calcOp === 'B') res = state.calcFirst - second;
      if (state.calcOp === 'C') res = state.calcFirst * second;
      if (state.calcOp === 'D') res = state.calcFirst / second;
      if (!Number.isFinite(res) || res < -1e12 || res > 1e12) {
        state.calcResult = 'OUT OF RANGE';
      } else {
        state.calcResult = Number(res.toPrecision(8)).toString();
        state.calcEntry = state.calcResult.slice(0, 19);
      }
    }
    state.calcOp = '';
    state.calcNew = true;
  }
}

function powerKey(state: EspSimulatorState, k: string) {
  if (k === 'A' || k === 'B' || k === 'C') {
    state.powerMode = k.charCodeAt(0) - 'A'.charCodeAt(0);
    state.powerStage = 0;
    state.powerEntry = '';
    state.powerAnswer = 'ENTER FIRST VALUE';
    return;
  }
  if (k === '*') {
    state.powerEntry = '';
    return;
  }
  if ((k >= '0' && k <= '9') || k === 'D') {
    if (k === 'D' && state.powerEntry.includes('.')) return;
    if (state.powerEntry.length < 12) {
      state.powerEntry += k === 'D' ? '.' : k;
    }
    return;
  }
  if (k === '#') {
    const v = parseFloat(state.powerEntry);
    if (!state.powerEntry || !Number.isFinite(v) || v <= 0) {
      state.powerAnswer = 'ENTER VALUE ABOVE ZERO';
      return;
    }
    if (state.powerStage === 0) {
      state.powerFirst = v;
      state.powerStage = 1;
      state.powerAnswer = 'ENTER SECOND VALUE';
    } else {
      const answer = state.powerMode === 0 ? state.powerFirst * v : state.powerFirst / v;
      if (!Number.isFinite(answer) || answer > 1e12) {
        state.powerAnswer = 'OUT OF RANGE';
      } else {
        const unit = state.powerMode === 0 ? 'W' : state.powerMode === 1 ? 'A' : 'V';
        state.powerAnswer = `${Number(answer.toPrecision(7))} ${unit}`;
      }
      state.powerStage = 0;
    }
    state.powerEntry = '';
  }
}

function extraKey(state: EspSimulatorState, app: number, k: string) {
  if (k === '#' && app !== 14) {
    resetExtra(state);
    return;
  }
  if (app === 14) {
    if (k === 'A') {
      if (state.extraRunning) {
        state.extraElapsedMs += state.uptimeMs - state.extraStartedMs;
        state.extraRunning = false;
      } else {
        state.extraStartedMs = state.uptimeMs;
        state.extraRunning = true;
      }
    }
    if (k === 'B') {
      const total = state.extraElapsedMs + (state.extraRunning ? state.uptimeMs - state.extraStartedMs : 0);
      state.extraTopic = Math.floor(total / 100);
    }
    if (k === '#') {
      state.extraElapsedMs = 0;
      state.extraStartedMs = state.uptimeMs;
      state.extraTopic = 0;
    }
  } else if (app === 15) {
    if (k === 'A') state.extraTopic = (state.extraTopic + 1) % 4;
    if (k === '*') state.extraEntry = '0';
    if (k === 'B' && !state.extraEntry.includes('.') && state.extraEntry.length < 12) {
      state.extraEntry += '.';
    }
    if (k >= '0' && k <= '9' && state.extraEntry.length < 12) {
      state.extraEntry = state.extraEntry === '0' ? k : state.extraEntry + k;
    }
  } else if (app === 16 || app === 17) {
    if (k === '6') state.extraTopic = (state.extraTopic + 1) % 5;
    if (k === '4') state.extraTopic = (state.extraTopic + 4) % 5;
  } else if (app === 18) {
    if (k === '4') state.pieceX = Math.max(0, state.pieceX - 1);
    if (k === '6') state.pieceX = Math.min(8, state.pieceX + 1);
    if (k === '8') state.lastExtraMs = 0;
  } else if (app === 20) {
    if (state.racerState === 0) {
      if (k === '4') state.racerTrack = (state.racerTrack + 2) % 3;
      if (k === '6') state.racerTrack = (state.racerTrack + 1) % 3;
      if (k === 'A' || k === '5') {
        state.racerState = 1;
        state.racerCdT = 2.4;
        state.racerPos = 0;
        state.racerTime = 0;
        state.racerNitro = 100;
      }
    } else if (state.racerState === 3 && (k === 'A' || k === '5')) {
      state.racerState = 0;
    }
  }
}

function setSnakeDir(state: EspSimulatorState, d: number) {
  if (d !== (state.dir + 2) % 4) {
    state.nextDir = d;
  }
}

export function handleEspKeyPress(state: EspSimulatorState, k: string) {
  // Global stop takes priority over every app
  if (k === '0') {
    stopExperiment(state, 'STOPPED BY KEY 0');
    state.bleLog = [
      ...state.bleLog.slice(-14),
      'KEY 0> STOP: TIMER STOPPED; RELAY OFF',
    ];
    return;
  }
  if (state.page >= 14 && state.page <= 21) {
    if (k === 'D') state.page = 0;
    else extraKey(state, state.page, k);
    return;
  }
  if (state.page === -1) {
    if (k === 'A' || k === '*' || k === '#') state.page = 0;
    return;
  }
  if (state.page === 6 || state.page === 11) {
    if (k === '2') state.virtualKey = (state.virtualKey + 12) % 16;
    else if (k === '8') state.virtualKey = (state.virtualKey + 4) % 16;
    else if (k === '4') state.virtualKey = (state.virtualKey + 15) % 16;
    else if (k === '6') state.virtualKey = (state.virtualKey + 1) % 16;
    else if (k === '5') {
      const vk = VIRTUAL_KEYS[state.virtualKey];
      if (state.page === 6) calculatorKey(state, vk);
      else powerKey(state, vk);
    } else if (k === 'D') state.page = 0;
    return;
  }
  if (k === 'D') {
    if (state.page === 10) stopExperiment(state, 'STOPPED LOCALLY');
    state.page = state.page === 0 ? -1 : 0;
    return;
  }
  if (state.page === 22) {
    if (k === 'A') {
      stopExperiment(state, 'ZERO CURRENT');
      state.zeroed = true;
      return;
    }
    if (k === '5' || k === '#') {
      openEspApp(state, 10);
    }
    return;
  }
  if (state.page === 10) {
    if (k === '2') state.controlRow = (state.controlRow + 5) % 6;
    if (k === '8') state.controlRow = (state.controlRow + 1) % 6;
    if (!state.expRunning && (k === '4' || k === '6') && state.controlRow < 3) {
      state.expPreviewReady = false;
      const delta = k === '6' ? 1 : -1;
      if (state.controlRow === 0) state.expOn = Math.max(1, Math.min(3600, state.expOn + delta));
      if (state.controlRow === 1) state.expOff = Math.max(1, Math.min(3600, state.expOff + delta));
      if (state.controlRow === 2) state.expCycles = Math.max(0, Math.min(100, state.expCycles + delta));
    }
    if (k === '5' || k === '#') {
      if (state.controlRow === 3) {
        if (state.expRunning) stopExperiment(state, 'STOPPED LOCALLY');
        else startExperiment(state);
      }
      if (state.controlRow === 5) {
        stopExperiment(state, 'STOPPED LOCALLY');
        state.page = 0;
      }
    }
    if (k === '*') stopExperiment(state, 'STOPPED LOCALLY');
    return;
  }
  if (state.page === 12) {
    if (k === '4') state.manualTopic = (state.manualTopic + 11) % 12;
    if (k === '6') state.manualTopic = (state.manualTopic + 1) % 12;
    return;
  }
  if (state.page === 9) {
    if (k === '4' || k === '6') {
      state.cursorSpeed = Math.max(1, Math.min(5, state.cursorSpeed + (k === '6' ? 1 : -1)));
    }
    if (k === '#') state.calibrated = true;
    return;
  }
  if (state.page === 8) {
    const maxScroll = Math.max(0, state.newsLines.length - 8);
    if (k === '2') state.newsScroll = Math.max(0, state.newsScroll - 1);
    if (k === '8') state.newsScroll = Math.min(maxScroll, state.newsScroll + 1);
    return;
  }
  if (state.page === 1) {
    state.shownKey = k;
    return;
  }
  if (state.page === 0) {
    if (k === '*') {
      state.menuPage = (state.menuPage + 1) % 6;
      state.cursorX = 30;
      state.cursorY = 45;
    } else if (k === '9' && state.menuPage === 1) openEspApp(state, 8);
    else if (k === '7') openEspApp(state, 9);
    else if (k === 'C') openEspApp(state, 10);
    else if (k === '5' || k === '#') {
      const n = selectedDesktopApp(state);
      if (n) openEspApp(state, n);
    } else if (k === '0') openEspApp(state, 6);
    else if (k === 'A' || k === 'B') {
      const n = desktopAppAt(state.menuPage * 4 + (k.charCodeAt(0) - 'A'.charCodeAt(0)));
      if (n) openEspApp(state, n);
    } else {
      if (k === '4') state.cursorX = 30;
      if (k === '6') state.cursorX = 106;
      if (k === '2') state.cursorY = 35;
      if (k === '8') state.cursorY = 78;
    }
    return;
  }
  if ((state.page === 3 || state.page === 4) && k === '#') {
    resetSnakeAndPong(state);
    return;
  }
  if (state.page === 3) {
    if (k === '2') state.paddle = Math.max(29, state.paddle - 10);
    if (k === '8') state.paddle = Math.min(97, state.paddle + 10);
  }
  if (state.page === 4) {
    if (k === '2') setSnakeDir(state, 0);
    if (k === '6') setSnakeDir(state, 1);
    if (k === '8') setSnakeDir(state, 2);
    if (k === '4') setSnakeDir(state, 3);
  }
  if (state.page === 13) {
    state.portCityPendingKey = k;
  }
}

export function handleEspStickClick(state: EspSimulatorState) {
  if (state.page === -1) {
    state.page = 0;
  } else if (state.page === 0) {
    const n = selectedDesktopApp(state);
    if (n) openEspApp(state, n);
  } else if (state.page === 13) {
    state.portCityStickClick = true;
  } else if (state.page === 6 || state.page === 11) {
    handleEspKeyPress(state, '5');
  } else if (state.page === 9 || state.page === 10 || state.page === 12 || state.page === 22) {
    handleEspKeyPress(state, state.page === 9 ? '#' : '5');
  } else if (state.page === 20) {
    extraKey(state, 20, 'A');
  } else if (state.page === 2) {
    state.stickPressed = !state.stickPressed;
  }
}

export function stepEspSimulator(
  state: EspSimulatorState,
  dtMs: number,
  joy: EspJoystickInput,
  heldKey: string | null = null
) {
  const clampedDt = Math.max(1, Math.min(50, dtMs));
  state.uptimeMs += clampedDt;
  const now = state.uptimeMs;

  // Sensing fault safety check (GPIO36 >= 3.0 V -> 33 V input fault)
  const vPinMv = (state.benchVoltage / 11.0) * 1000;
  const iPinMv = state.zeroMv + (state.benchCurrent * 185) / 1.5;
  state.fault = vPinMv >= 3000 || iPinMv >= 3000;
  if (state.fault && state.expRunning) {
    stopExperiment(state, 'ADC FAULT');
  }

  // Relay timer stepping
  if (state.expRunning && now >= state.expDeadlineMs) {
    if (state.expPhaseOn) {
      state.expPhaseOn = false;
      state.relayActive = false;
      state.expDeadlineMs = now + state.expOff * 1000;
      state.expReason = 'SIMULATED OFF';
    } else if (state.expCycles !== 0 && state.expCycle >= state.expCycles) {
      stopExperiment(state, 'DEMO COMPLETE');
    } else {
      state.expCycle++;
      state.expPhaseOn = true;
      state.relayActive = true;
      state.expDeadlineMs = now + state.expOn * 1000;
      state.expReason = 'RELAY ON';
    }
  }

  // Boot animation
  if (state.page === -1) {
    if (now - state.lastSceneMs >= 400) {
      state.scene = (state.scene + 1) % 4;
      state.lastSceneMs = now;
    }
    if (now - state.lastFrameMs >= 100) {
      state.phase = (state.phase + 1) % 16;
      state.lastFrameMs = now;
    }
  }

  // BLE Counter
  if (state.bleConnected && state.page === 7 && now - state.lastBleMs >= 1000) {
    state.lastBleMs = now;
    state.bleCounter++;
  }

  // Joystick continuous cursor / navigation
  const dx = Math.abs(joy.x) > 0.14 ? joy.x : 0;
  const dy = Math.abs(joy.y) > 0.14 ? joy.y : 0;

  if (state.page === 0 && (dx !== 0 || dy !== 0)) {
    const step = (clampedDt / 1000) * (42 + state.cursorSpeed * 18);
    state.cursorX = Math.max(0, Math.min(153, Math.round(state.cursorX + dx * step)));
    state.cursorY = Math.max(18, Math.min(107, Math.round(state.cursorY + dy * step)));
  }

  if (
    (state.page === 6 || state.page === 11 || state.page === 9 || state.page === 10 || state.page === 12) &&
    (Math.abs(dx) > 0.45 || Math.abs(dy) > 0.45) &&
    now - state.lastNavMs >= 210
  ) {
    state.lastNavMs = now;
    const navKey = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? '6' : '4') : dy > 0 ? '8' : '2';
    handleEspKeyPress(state, navKey);
  }

  if (state.page === 8 && Math.abs(dy) > 0.45 && now - state.lastNavMs >= 200) {
    state.lastNavMs = now;
    handleEspKeyPress(state, dy > 0 ? '8' : '2');
  }

  if (state.page === 2) {
    state.dotX = Math.round(80 + joy.x * 65);
    state.dotY = Math.round(64 + joy.y * 34);
    state.stickPressed = joy.pressed;
  }

  // Pong (App 3)
  if (state.page === 3 && !state.over) {
    if (Math.abs(dy) > 0.15) {
      state.paddle = Math.max(29, Math.min(97, Math.round(state.paddle + dy * 4)));
    }
    if (now - state.lastGameMs >= 30) {
      state.lastGameMs = now;
      state.bx += state.vx;
      state.by += state.vy;
      if (state.by <= 19 || state.by >= 107) {
        state.by = Math.max(19, Math.min(107, state.by));
        state.vy = -state.vy;
      }
      state.ai = Math.max(
        29,
        Math.min(97, state.ai + (state.by > state.ai ? 1 : state.by < state.ai ? -1 : 0))
      );
      if (state.vx < 0 && state.bx <= 11 && state.bx >= 5 && Math.abs(state.by - state.paddle) <= 14) {
        state.bx = 11;
        state.vx = 2;
        state.score++;
      }
      if (state.vx > 0 && state.bx >= 148 && Math.abs(state.by - state.ai) <= 14) {
        state.bx = 148;
        state.vx = -2;
      }
      if (state.bx < 2) state.over = true;
      if (state.bx > 158) {
        state.score += 3;
        state.bx = 80;
        state.by = 64;
        state.vx = -2;
      }
    }
  }

  // Snake (App 4)
  if (state.page === 4 && !state.over) {
    if (Math.abs(dx) > 0.45 || Math.abs(dy) > 0.45) {
      if (Math.abs(dx) > Math.abs(dy)) setSnakeDir(state, dx > 0 ? 1 : 3);
      else setSnakeDir(state, dy > 0 ? 2 : 0);
    }
    const tickMs = Math.max(85, 220 - state.score * 5);
    if (now - state.lastGameMs >= tickMs) {
      state.lastGameMs = now;
      state.dir = state.nextDir;
      const nx = state.sx[0] + (state.dir === 1 ? 1 : 0) - (state.dir === 3 ? 1 : 0);
      const ny = state.sy[0] + (state.dir === 2 ? 1 : 0) - (state.dir === 0 ? 1 : 0);
      const eat = nx === state.foodX && ny === state.foodY;
      if (nx < 0 || nx >= 26 || ny < 0 || ny >= 15) state.over = true;
      for (let i = 0; i < state.snakeLen - (eat ? 0 : 1); i++) {
        if (nx === state.sx[i] && ny === state.sy[i]) state.over = true;
      }
      if (!state.over) {
        if (eat && state.snakeLen < 250) {
          state.snakeLen++;
          state.score++;
        }
        for (let i = state.snakeLen - 1; i > 0; i--) {
          state.sx[i] = state.sx[i - 1];
          state.sy[i] = state.sy[i - 1];
        }
        state.sx[0] = nx;
        state.sy[0] = ny;
        if (eat) {
          state.foodX = (nx * 7 + 11) % 26;
          state.foodY = (ny * 5 + 7) % 15;
        }
      }
    }
  }

  // Extra Apps 18, 19, 20, 21
  if (state.page >= 18 && state.page <= 21) {
    const dtSec = clampedDt / 1000;
    if (state.page === 20) {
      const steer = Math.abs(dx) > 0.18 ? dx : heldKey === '4' ? -1 : heldKey === '6' ? 1 : 0;
      const nitKey = joy.pressed || heldKey === 'A' || heldKey === '5';
      const brake = dy > 0.5 || heldKey === '8';
      if (state.racerState === 0) {
        state.racerPos += 40 * dtSec;
        state.racerBgScroll += 10 * dtSec;
      } else if (state.racerState === 1) {
        state.racerCdT -= dtSec;
        if (state.racerCdT <= 0) state.racerState = 2;
      } else if (state.racerState === 2) {
        state.racerTime += dtSec;
        const vmax = nitKey && state.racerNitro > 0 ? 110 : 74;
        if (brake) state.racerSpeed = Math.max(0, state.racerSpeed - 70 * dtSec);
        else state.racerSpeed = Math.min(vmax, state.racerSpeed + (nitKey ? 55 : 28) * dtSec);
        if (nitKey) state.racerNitro = Math.max(0, state.racerNitro - 35 * dtSec);
        else state.racerNitro = Math.min(100, state.racerNitro + 4 * dtSec);
        state.racerPlayerX = Math.max(-1.8, Math.min(1.8, state.racerPlayerX + steer * dtSec * 2.0));
        state.racerPos += state.racerSpeed * dtSec;
        if (state.racerPos >= 9000) state.racerState = 3;
      }
    } else if (!state.extraLost) {
      const interval = state.page === 18 ? 450 : 45;
      if (now - state.lastExtraMs >= interval) {
        state.lastExtraMs = now;
        if (state.page === 18) {
          if (Math.abs(dx) > 0.45) {
            state.pieceX = Math.max(0, Math.min(8, state.pieceX + (dx > 0 ? 1 : -1)));
          }
          const nextY = state.pieceY + 2;
          const colA = state.pieceX;
          const colB = state.pieceX + 1;
          if (nextY >= 18 || state.blocksGrid[nextY][colA] || state.blocksGrid[nextY][colB]) {
            for (let a = 0; a < 2; a++) {
              for (let b = 0; b < 2; b++) {
                if (state.pieceY + a < 18) state.blocksGrid[state.pieceY + a][state.pieceX + b] = 1;
              }
            }
            for (let r = 17; r >= 0; r--) {
              if (state.blocksGrid[r].every((cell) => cell === 1)) {
                state.extraPoints++;
                state.blocksGrid.splice(r, 1);
                state.blocksGrid.unshift(Array.from({ length: 10 }, () => 0));
                r++;
              }
            }
            state.pieceY = 0;
            if (state.blocksGrid[0][colA] || state.blocksGrid[0][colB]) state.extraLost = true;
          } else {
            state.pieceY++;
          }
        } else if (state.page === 19) {
          state.brickPx = Math.max(13, Math.min(147, state.brickPx + dx * 4.2));
          state.brickBallX += state.brickVx;
          state.brickBallY += state.brickVy;
          if (state.brickBallX < 3 || state.brickBallX > 156) state.brickVx = -state.brickVx;
          if (state.brickBallY < 20) state.brickVy = Math.abs(state.brickVy);
          if (state.brickBallY > 101 && state.brickBallY < 109 && Math.abs(state.brickBallX - state.brickPx) < 17) {
            state.brickVy = -Math.abs(state.brickVy);
          }
          if (state.brickBallY > 115) state.extraLost = true;
          const c = Math.floor(state.brickBallX / 16);
          const r = Math.floor((state.brickBallY - 23) / 9);
          if (c >= 0 && c < 10 && r >= 0 && r < 4 && !state.brickBlocks[r][c]) {
            state.brickBlocks[r][c] = 1;
            state.extraPoints++;
            state.brickVy = -state.brickVy;
          }
        } else if (state.page === 21) {
          state.pong3dPx = Math.max(12, Math.min(148, state.pong3dPx + dx * 4.5));
          state.pong3dEnemy += Math.max(-1.8, Math.min(1.8, state.pong3dBallX - state.pong3dEnemy));
          state.pong3dDepth += state.pong3dDz;
          state.pong3dBallX += state.pong3dBvx * 0.4;
          if (state.pong3dBallX < 15 || state.pong3dBallX > 145) state.pong3dBvx = -state.pong3dBvx;
          if (state.pong3dDepth >= 1) {
            state.pong3dDepth = 1;
            state.pong3dDz = -Math.abs(state.pong3dDz);
            if (Math.abs(state.pong3dBallX - state.pong3dEnemy) > 22) {
              state.extraPoints++;
              state.pong3dBallX = 80;
            }
          }
          if (state.pong3dDepth <= 0) {
            state.pong3dDepth = 0;
            if (Math.abs(state.pong3dBallX - state.pong3dPx) < 23) {
              state.pong3dDz = Math.abs(state.pong3dDz);
              state.pong3dBvx = (state.pong3dBallX - state.pong3dPx) * 0.15;
            } else {
              state.extraLost = true;
            }
          }
        }
      }
    }
  }

  // Port City 2 full module (App 13)
  if (state.page === 13) {
    if (!state.portCity) state.portCity = createPortCityEngine();
    if (!state.portCityFb) state.portCityFb = new Uint16Array(TFT_WIDTH * TFT_HEIGHT);
    const activeKey = state.portCityPendingKey ?? heldKey;
    state.portCityPendingKey = null;
    const stickClick = Boolean(state.portCityStickClick || joy.pressed);
    state.portCityStickClick = false;
    stepPortCityEngine(state.portCity, state.portCityFb, clampedDt, {
      joyX: joy.x,
      joyY: joy.y,
      joyPressed: stickClick,
      activeKey,
      benchVoltage: state.benchVoltage,
      benchCurrent: state.benchCurrent,
    });
  }
}

function appIconPixel(x: number, y: number, n: number): boolean {
  const a = x - 7;
  const b = y - 3;
  if (a < 0 || a > 22 || b < 0 || b > 19) return false;
  switch (n) {
    case 1:
      return a >= 3 && a <= 19 && b >= 1 && b <= 18 && (a - 3) % 6 < 3 && (b - 1) % 6 < 3;
    case 2:
      return b >= 15 || (a >= 10 && a <= 12 && b >= 5) || (a - 11) ** 2 + (b - 4) ** 2 < 16;
    case 3:
      return (a <= 2 && b > 3 && b < 17) || (a >= 20 && b > 3 && b < 17) || (a - 11) ** 2 + (b - 8) ** 2 < 9;
    case 4:
      return (b < 4 && a > 2 && a < 18) || (a > 14 && a < 18 && b < 13) || (b > 10 && b < 14 && a > 6 && a < 18) || (a > 6 && a < 10 && b > 10);
    case 5:
      return textPixel(x, y, 'I', 13, 5, 2);
    case 6:
      return a === 2 || a === 20 || b === 0 || b === 19 || (b >= 3 && b <= 6 && a > 5 && a < 17) || (b > 9 && a > 4 && a < 19 && a % 5 < 2 && b % 5 < 2);
    case 7: {
      const ends = [
        [18, 3, 18, 22],
        [18, 3, 25, 9],
        [25, 9, 11, 19],
        [11, 6, 25, 16],
        [25, 16, 18, 22],
      ];
      for (const [x1, y1, x2, y2] of ends) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const px = x - x1;
        const py = y - y1;
        const dot = px * dx + py * dy;
        const len = dx * dx + dy * dy;
        const cross = px * dy - py * dx;
        if (dot >= 0 && dot <= len && cross * cross <= len) return true;
      }
      return false;
    }
    case 8:
      return a === 1 || a === 21 || b === 1 || b === 18 || (a > 4 && a < 18 && (b === 5 || b === 9 || b === 13));
    case 9: {
      const d2 = (a - 11) ** 2 + (b - 10) ** 2;
      return d2 < 60 && d2 > 15;
    }
    case 10: {
      const d2 = (a - 11) ** 2 + (b - 10) ** 2;
      return (d2 < 81 && d2 > 55) || (a === 11 && b >= 4 && b <= 10) || (b === 10 && a >= 11 && a <= 16);
    }
    case 13:
      return (b > 4 && b < 17 && (a === 3 || a === 19)) || (b === 10 && a > 3 && a < 19);
    case 12:
      return a === 2 || a === 20 || a === 11 || b === 2 || b === 17;
    case 22:
    case 11:
      return textPixel(x, y, 'W', 13, 5, 2);
    case 14: {
      const r = (a - 11) ** 2 + (b - 11) ** 2;
      return (r >= 42 && r <= 67) || (b <= 2 && a >= 8 && a <= 14) || (a === 11 && b >= 5 && b <= 11) || (b === 11 && a >= 11 && a <= 15);
    }
    case 15:
      return (b === 5 && a >= 2 && a <= 20) || (a >= 16 && Math.abs(b - 5) === 20 - a) || (b === 14 && a >= 2 && a <= 20) || (a <= 6 && Math.abs(b - 14) === a - 2);
    case 16:
      return (b === 10 && (a < 5 || a > 17)) || (a >= 5 && a <= 17 && (b === 6 || b === 14)) || ((a === 5 || a === 17) && b >= 6 && b <= 14) || ((a === 9 || a === 13) && b >= 7 && b <= 13);
    case 17:
      return a === 11 || a === 1 || a === 21 || b === 2 || b === 18 || ((b === 6 || b === 10 || b === 14) && ((a >= 4 && a <= 8) || (a >= 14 && a <= 18)));
    case 18:
      return (a >= 3 && a <= 8 && b >= 1 && b <= 6) || (a >= 3 && a <= 8 && b >= 8 && b <= 13) || (a >= 10 && a <= 15 && b >= 8 && b <= 13) || (a >= 10 && a <= 15 && b >= 15 && b <= 19);
    case 19:
      return (b <= 8 && a >= 1 && a <= 21 && a % 8 < 6 && b % 5 < 3) || (b >= 17 && b <= 19 && a >= 6 && a <= 17) || (a - 13) ** 2 + (b - 12) ** 2 <= 4;
    case 20:
      return ((a === 2 || a === 20) && b % 7 < 5) || (a >= 8 && a <= 14 && b >= 3 && b <= 17) || ((a === 6 || a === 16) && ((b >= 5 && b <= 8) || (b >= 12 && b <= 15))) || (b === 1 && a >= 9 && a <= 13);
    case 21:
      return (b === 2 && a >= 7 && a <= 15) || (b === 18 && a >= 1 && a <= 21) || a === 7 - Math.floor(b / 3) || a === 15 + Math.floor(b / 3) || (b === 16 && a >= 7 && a <= 14) || (a - 12) ** 2 + (b - 10) ** 2 <= 4;
    default:
      return false;
  }
}

function appColour(n: number): number {
  const colours = [0x0410, 0x780f, 0xb300, 0x0250, 0x4012, 0xa145, 0xa800, 0x0190];
  return colours[Math.max(0, Math.min(7, n - 14))];
}

function backgroundPixel(state: EspSimulatorState, x: number, y: number): number {
  for (let row = y - (y % 12) - 4; row <= y; row++) {
    if (row < 8 || row >= 104 || (row - 8) % 12 !== 0) continue;
    const first = 5 + ((state.phase * 2 + Math.floor(row / 12) * 4) % 16);
    if (x < first) continue;
    const left = x - ((x - first) % 16);
    if (left >= 155) continue;
    const dx = x - left;
    const dy = y - row;
    if (state.scene === 0 && dx < 8 && dy < 2) return 0xff54;
    if (state.scene === 1 && dx < 2 && dy < 2) return 0xae7d;
  }
  if (state.scene >= 2) {
    for (let row = y - 6; row <= y; row++) {
      if (row < 8 || row >= 104 || (row - 8) % 12 !== 0) continue;
      const first = 5 + ((state.phase * 2 + Math.floor(row / 12) * 4) % 16);
      if (x < first) continue;
      const left = x - ((x - first) % 16);
      if (left < 155 && textPixel(x, y, state.scene === 2 ? '*' : '@', left, row, 1)) {
        return state.scene === 2 ? 0xed75 : 0xa5fa;
      }
    }
  }
  return 0xffff;
}

function renderPixel(state: EspSimulatorState, x: number, y: number): number {
  const p = state.page;

  // Boot / Opening Screen (-1)
  if (p === -1) {
    const navy = 0x08a5;
    if (x >= 18 && x < 143 && y >= 16 && y < 92 && BOOT_LOGO_MASK[(y - 16) * 125 + (x - 18)]) {
      return navy;
    }
    if (textPixel(x, y, 'AARON JOSEPH ELECTRONICS', 8, 103, 1)) {
      return navy;
    }
    if (y >= 112) {
      return textPixel(x, y, 'A TO CONTINUE', 44, 117, 1) ? navy : 0xffff;
    }
    return backgroundPixel(state, x, y);
  }

  // Desktop (0)
  if (p === 0) {
    let c = ((4 + Math.floor(y / 12)) << 11) | ((12 + Math.floor(y / 5)) << 5) | (24 - Math.floor(y / 16));
    if (y > 96 + (Math.floor(x / 12) % 4)) c = 0x18ca;
    if (y < 16 || y >= 111) c = 0x1086;
    if (textPixel(x, y, 'ST JOSEPH ESP V14', 4, 4, 1) || textPixel(x, y, '* PAGE 5 OK D HOME', 4, 118, 1)) {
      c = 0xffff;
    }
    const sel = selectedDesktopApp(state);
    for (let i = 0; i < 4; i++) {
      const l = 18 + 76 * (i % 2);
      const t = 23 + 43 * Math.floor(i / 2);
      const n = desktopAppAt(state.menuPage * 4 + i);
      if (sel === n && n > 0 && x >= l - 2 && x <= l + 38 && y >= t - 2 && y <= t + 27) {
        c = 0xffff;
      }
      if (x >= l && x <= l + 36 && y >= t && y <= t + 25) {
        c = n === 0 ? 0x4208 : n === 5 ? 0x0320 : n === 6 ? 0x780f : n >= 14 ? appColour(n) : 0x049f;
        if (n > 0 && appIconPixel(x - l, y - t, n)) c = 0xffff;
      }
      if (n > 0 && textPixel(x, y, APP_NAMES[n] || '', l, t + 29, 1)) {
        c = 0xffff;
      }
    }
    const cdx = x - state.cursorX;
    const cdy = y - state.cursorY;
    if (cdx * cdx + cdy * cdy <= 25) c = 0x001f;
    return c;
  }

  // App 1: Keypad tester
  if (p === 1) {
    const k = state.shownKey || ' ';
    return textPixel(x, y, 'KEYPAD', 44, 8, 2) ||
      textPixel(x, y, k, 65, 40, 5) ||
      textPixel(x, y, 'D HOME', 62, 118, 1)
      ? 0x001f
      : 0xffff;
  }

  // App 2: Joystick tester
  if (p === 2) {
    if (
      textPixel(x, y, 'JOYSTICK', 32, 5, 2) ||
      textPixel(x, y, state.stickPressed ? 'PRESSED' : 'RELEASED', 56, 108, 1) ||
      textPixel(x, y, 'D HOME', 62, 118, 1)
    ) {
      return 0x001f;
    }
    if ((x === 80 && y > 27 && y < 101) || (y === 64 && x > 9 && x < 150)) return 0xc618;
    return (x - state.dotX) ** 2 + (y - state.dotY) ** 2 < 26
      ? state.stickPressed
        ? 0xf800
        : 0x001f
      : 0xffff;
  }

  // App 3 & 4: Pong / Snake
  if (p === 3 || p === 4) {
    const label = `SCORE ${state.score}`;
    if (y < 16 || y >= 111) {
      return textPixel(x, y, label, 4, 4, 1) || textPixel(x, y, 'D HOME # RESTART', 32, 118, 1)
        ? 0xffff
        : 0x1086;
    }
    if (state.over && y >= 44 && y <= 80) {
      return textPixel(x, y, 'GAME OVER', 26, 48, 2) || textPixel(x, y, '# RESTART', 53, 72, 1)
        ? 0xffff
        : 0x9800;
    }
    if (p === 3) {
      if ((x >= 5 && x <= 8 && Math.abs(y - state.paddle) <= 12) || (x >= 151 && x <= 154 && Math.abs(y - state.ai) <= 12)) {
        return 0x07e0;
      }
      if (Math.abs(x - state.bx) <= 2 && Math.abs(y - state.by) <= 2) return 0xffe0;
      return x === 80 && y % 8 < 4 ? 0xc618 : 0;
    }
    const gx = Math.floor(x / 6);
    const gy = Math.floor((y - 18) / 6);
    if (y >= 18 && y < 108 && gx < 26) {
      if (gx === state.foodX && gy === state.foodY) return 0xf800;
      for (let i = 0; i < state.snakeLen; i++) {
        if (gx === state.sx[i] && gy === state.sy[i]) return i ? 0x07e0 : 0xffe0;
      }
    }
    return 0;
  }

  // App 5: ESP32 Info
  if (p === 5) {
    if (y < 17 || y >= 111) {
      return textPixel(x, y, 'ESP32 INFO', 20, 5, 1) || textPixel(x, y, 'D HOME', 62, 118, 1) ? 0xffff : 0x1086;
    }
    const infoLines = [
      'CHIP ESP32 WROOM 30P',
      'REV 3',
      'CPU 240 MHZ',
      'FLASH 4096 KB',
      'CODE 842 KB',
      'FREE RAM 218 KB',
      'MIN RAM 196 KB',
      `UP ${Math.floor(state.uptimeMs / 1000)} S`,
    ];
    for (let i = 0; i < 8; i++) {
      if (textPixel(x, y, infoLines[i], 4, 20 + i * 11, 1)) return 0xffff;
    }
    return 0;
  }

  // App 6 & 11: Virtual grid calculators
  if (p === 6 || p === 11) {
    const title = p === 6 ? 'CALCULATOR' : 'V A W CALCULATOR';
    const line1 = p === 6 ? state.calcEntry : state.powerEntry;
    const line2 = p === 6 ? state.calcResult : state.powerAnswer;
    if (textPixel(x, y, title, 4, 4, 1) || textPixel(x, y, line1, 4, 19, 1) || textPixel(x, y, line2, 4, 32, 1)) {
      return 0xffff;
    }
    for (let i = 0; i < 16; i++) {
      const l = 8 + (i % 4) * 38;
      const t = 49 + Math.floor(i / 4) * 14;
      if (textPixel(x, y, VIRTUAL_KEYS[i], l + 8, t, 1)) return 0xffff;
      if (i === state.virtualKey && x >= l && x < l + 28 && y >= t - 2 && y < t + 10) return 0x041f;
    }
    if (
      textPixel(x, y, '5 OK D HOME 0 STOP', 4, 108, 1) ||
      textPixel(x, y, p === 11 ? 'A W B A C V D DOT' : 'A+ B- C* D/ #=', 4, 119, 1)
    ) {
      return 0xffff;
    }
    return y < 16 ? 0x1086 : 0;
  }

  // App 7: Bluetooth
  if (p === 7) {
    if (
      textPixel(x, y, 'BLUETOOTH', 8, 8, 1) ||
      textPixel(x, y, 'ST JOSEPH ESP32', 8, 28, 1) ||
      textPixel(x, y, state.bleConnected ? 'CONNECTED' : 'WAITING', 8, 48, 1) ||
      textPixel(x, y, `NUMBER ${state.bleCounter}`, 8, 68, 1) ||
      textPixel(x, y, 'PHONE NUMBER', 8, 86, 1) ||
      textPixel(x, y, state.phoneNumber, 8, 100, 1) ||
      textPixel(x, y, 'D HOME', 8, 118, 1)
    ) {
      return 0xffff;
    }
    return 0x1086;
  }

  // App 8: News
  if (p === 8) {
    if (y < 18 || y >= 109) {
      if (
        textPixel(x, y, 'NEWS', 4, 4, 1) ||
        textPixel(x, y, state.bleConnected ? 'PHONE CONNECTED' : 'PHONE OFFLINE', 40, 4, 1) ||
        textPixel(x, y, '2/8 SCROLL D HOME', 4, 116, 1)
      ) {
        return 0xffff;
      }
      return 0x1086;
    }
    for (let i = 0; i < 8 && state.newsScroll + i < state.newsLines.length; i++) {
      if (textPixel(x, y, state.newsLines[state.newsScroll + i], 4, 21 + i * 11, 1)) return 0xffff;
    }
    return 0;
  }

  // App 9: Settings
  if (p === 9) {
    if (
      textPixel(x, y, 'SETTINGS', 8, 6, 2) ||
      textPixel(x, y, `CURSOR SPEED ${state.cursorSpeed}/5`, 8, 35, 1) ||
      textPixel(x, y, '4 SLOWER 6 FASTER', 8, 51, 1) ||
      textPixel(x, y, 'RELEASE JOYSTICK', 8, 72, 1) ||
      textPixel(x, y, '# CALIBRATE', 8, 85, 1) ||
      textPixel(x, y, state.calibrated ? 'CENTER UPDATED' : 'SPEED SAVED', 8, 100, 1) ||
      textPixel(x, y, 'D HOME', 8, 117, 1)
    ) {
      return 0xffff;
    }
    return y < 27 || y >= 111 ? 0x1086 : 0;
  }

  // App 10: Relay Cycle Timer
  if (p === 10) {
    const rows = [
      `ON TIME: ${state.expOn} S`,
      `OFF TIME: ${state.expOff} S`,
      state.expCycles ? `CYCLES: ${state.expCycles}` : 'CYCLES: INFINITE',
      state.expRunning ? 'STOP TIMER' : 'START PREVIEW',
      'REAL OUTPUT LOCKED',
      'HOME / STOP',
    ];
    if (textPixel(x, y, 'RELAY CYCLE TIMER', 4, 4, 1)) return 0xffff;
    for (let i = 0; i < 6; i++) {
      if (textPixel(x, y, rows[i], 14, 22 + i * 13, 1)) return 0xffff;
      if (i === state.controlRow && textPixel(x, y, '>', 3, 22 + i * 13, 1)) return 0x07ff;
    }
    const left =
      state.expRunning && state.expDeadlineMs > state.uptimeMs
        ? Math.ceil((state.expDeadlineMs - state.uptimeMs) / 1000)
        : 0;
    const status = `${state.expRunning ? (state.expPhaseOn ? 'RELAY ON' : 'RELAY OFF') : 'STOPPED'} ${left}S C${state.expCycle}`;
    if (textPixel(x, y, status, 4, 103, 1) || textPixel(x, y, '0 STOP  5 OK  4/6 EDIT', 4, 117, 1)) {
      return 0xffff;
    }
    return y < 16 || y >= 115 ? 0x1086 : 0;
  }

  // App 12: Manual
  if (p === 12) {
    const titles = [
      'HOME', 'KEYPAD', 'JOYSTICK', 'PONG', 'SNAKE', 'INFO',
      'CALCULATOR', 'BLUETOOTH', 'NEWS', 'SETTINGS', 'RELAY', 'V A W',
    ];
    const help = [
      ['JOY MOVES CURSOR', 'PRESS JOY TO OPEN', '* NEXT HOME PAGE', '# OPEN SELECTED', 'D LOGO'],
      ['PRESS ANY KEY', 'SCREEN SHOWS THE KEY', 'D RETURNS HOME', '', ''],
      ['MOVE JOYSTICK', 'PRESS TO TEST SWITCH', 'D RETURNS HOME', '', ''],
      ['JOY OR 2/8 MOVE', 'KEEP THE BALL IN PLAY', '# RESTART', 'D HOME', ''],
      ['JOY OR 2/4/6/8 TURN', 'EAT FOOD TO GROW', 'AVOID WALLS AND SELF', '# RESTART  D HOME', ''],
      ['ESP32 SYSTEM DETAILS', 'UPDATES WHEN CHANGED', 'D HOME', '', ''],
      ['TYPE NUMBERS', 'A + B - C * D /', '# EQUALS  * CLEAR', 'JOY PRESS HOME', ''],
      ['CONNECT FROM PHONE', 'CHROME AND HTTPS', 'SHOWS LINK AND NUMBER', 'D HOME', ''],
      ['PHONE SENDS NEWS', 'EACH POINT SEPARATE', '2/8 OR JOY SCROLL', 'LINKS STAY ON PHONE', 'D HOME'],
      ['4/6 CURSOR SPEED', 'RELEASE JOYSTICK', '# CENTER CALIBRATION', 'D HOME', ''],
      ['TIMER DEMO ONLY', '# START  * STOP', 'D STOP AND HOME', 'NO REAL OUTPUT', 'PHONE EDITS TIMING'],
      ['ENTERED VALUES ONLY', 'A FIND W  B FIND A', 'C FIND V  D DECIMAL', '# ENTER  * CLEAR', 'JOY PRESS HOME'],
    ];
    if (
      textPixel(x, y, 'MANUAL', 4, 4, 1) ||
      textPixel(x, y, titles[state.manualTopic] || 'HOME', 4, 20, 1) ||
      textPixel(x, y, '4/6 TOPIC  D HOME', 4, 116, 1)
    ) {
      return 0xffff;
    }
    const rows = help[state.manualTopic] || help[0];
    for (let i = 0; i < 5; i++) {
      if (textPixel(x, y, rows[i], 4, 38 + i * 14, 1)) return 0xffff;
    }
    return y < 16 || y >= 111 ? 0x1086 : 0;
  }

  // App 13: Port City Interactive Minimap + Raycast View
  if (p === 13) {
    if (y < 14) {
      return textPixel(x, y, 'PORT CITY', 4, 3, 1) || textPixel(x, y, `$${state.cityMoney}`, 124, 3, 1) ? 0xffe0 : 0x1086;
    }
    if (y >= 114) {
      return textPixel(x, y, 'JOY MOVE  * EXIT', 4, 117, 1) ? 0xffff : 0x0000;
    }
    if (y < 64) {
      const rayAngle = state.cityAngle + ((x / 160) - 0.5) * 1.05;
      const dist = 3.2 + Math.abs(Math.sin(rayAngle * 3 + state.cityX * 0.4)) * 3.5;
      const wallTop = 64 - Math.floor(24 / dist);
      if (y >= wallTop) {
        return Math.floor(x / 12) % 2 === 0 ? 0x52aa : 0x39e7;
      }
      return 0x4399;
    }
    return (x > 68 && x < 92) ? 0x4208 : 0x24c5;
  }

  // Apps 14..21 (Extra)
  if (p >= 14 && p <= 21) {
    const headerNames: Record<number, string> = {
      14: 'STOPWATCH',
      15: 'UNIT CONVERTER',
      16: 'ELECTRONICS',
      17: 'DEMO GUIDE',
      18: 'BLOCK PUZZLE',
      19: 'BRICK BREAKER',
      20: 'NOKIA RACER',
      21: 'PERSPECTIVE PONG',
    };
    if (p === 20) {
      if (y < 50) {
        if (state.racerState === 0 && textPixel(x, y, 'ASPHALT ESP32', 26, 12, 1)) return 0xf800;
        if (state.racerState === 1 && textPixel(x, y, Math.ceil(state.racerCdT).toString(), 74, 20, 2)) return 0xffe0;
        return 0x441c;
      }
      const roadHalf = (y - 50) * 1.05;
      const cx = 80 - state.racerPlayerX * roadHalf * 0.55;
      const inRoad = Math.abs(x - cx) <= roadHalf;
      if (y >= 110 && y <= 122 && Math.abs(x - 80) <= 16) return 0xc145;
      if (y >= 116 && textPixel(x, y, `${Math.round(state.racerSpeed * 3)} KMH`, 108, 118, 1)) return 0xffff;
      if (state.racerState === 0 && textPixel(x, y, 'A START  4/6 TRACK', 16, 95, 1)) return 0xffe0;
      return inRoad ? (Math.floor((y + state.racerPos) / 6) % 2 ? 0x528a : 0x630c) : 0x3446;
    }

    if (y < 16) return textPixel(x, y, headerNames[p] || '', 4, 4, 1) ? 0xffff : 0x1086;
    if (y >= 113) {
      const foot = p === 14 ? 'A RUN B LAP # ZERO D HOME' : p < 18 ? 'D HOME' : '# RESET D HOME';
      return textPixel(x, y, foot, 4, 118, 1) ? 0xffff : 0x1086;
    }
    if (p === 14) {
      const total = state.extraElapsedMs + (state.extraRunning ? state.uptimeMs - state.extraStartedMs : 0);
      const tenths = Math.floor(total / 100);
      const tStr = `${Math.floor(tenths / 10)}.${tenths % 10} SECONDS`;
      const lapStr = `LAP ${Math.floor(state.extraTopic / 10)}.${state.extraTopic % 10} S`;
      return textPixel(x, y, tStr, 4, 35, 1) ||
        textPixel(x, y, lapStr, 4, 58, 1) ||
        textPixel(x, y, state.extraRunning ? 'RUNNING' : 'STOPPED', 4, 82, 1)
        ? state.extraRunning
          ? 0x07e0
          : 0xffe0
        : 0x0823;
    }
    if (p === 15) {
      const labels = ['V TO MILLIVOLTS', 'A TO MILLIAMPS', 'MINUTES TO SECONDS', 'CELSIUS TO FAHRENHEIT'];
      const v = parseFloat(state.extraEntry || '0');
      const out = state.extraTopic < 2 ? v * 1000 : state.extraTopic === 2 ? v * 60 : v * 1.8 + 32;
      return textPixel(x, y, labels[state.extraTopic], 4, 23, 1) ||
        textPixel(x, y, state.extraEntry, 4, 42, 1) ||
        textPixel(x, y, `RESULT ${out.toFixed(2)}`, 4, 61, 1) ||
        textPixel(x, y, 'A MODE B DOT * CLEAR', 4, 83, 1)
        ? 0x07ff
        : 0x1003;
    }
    if (p === 16 || p === 17) {
      const refs = [
        ["OHM'S LAW", 'V = A * OHMS', 'W = V * A', 'ENTERED VALUES ONLY'],
        ['RESISTOR COLOURS', 'BLACK 0 BROWN 1 RED 2', 'ORANGE 3 YELLOW 4', 'GREEN 5 BLUE 6'],
        ['RESISTOR VALUES', 'WHITE 9 GOLD +/-5%', 'FIRST TWO: DIGITS', 'THIRD: POWER OF 10'],
        ['GPIO SAFETY', 'ESP32 SIGNALS: 3.3 V', 'NEVER APPLY 5 V GPIO', 'USE DIVIDER'],
        ['MEASUREMENTS', 'VOLTS: TEST MODE', 'AMPS: ZERO FIRST', 'VERIFY SENSING'],
      ];
      const guide = [
        ['PROJECT DEMO', 'TIMER DEMO ONLY', 'REAL OUTPUT LOCKED', 'TEST ON PHONE'],
        ['LOCAL CONTROLS', 'JOY MOVES CURSOR', 'PRESS TO OPEN APP', '* NEXT DESKTOP'],
        ['PHONE CONTROLS', '4X4 MEMBRANE KEYPAD', 'KY-023 THUMBSTICK', 'TOUCH READY'],
        ['BEFORE TESTING', 'CHECK ST7735 SCREEN', 'LEAVE STICK CENTERED', 'USB POWER ONLY'],
        ['SAFETY FIRST', 'KEY 0 STOPS RELAY', 'STOP BEFORE GAMES', 'CHECK DIVIDER'],
      ];
      const rows = p === 16 ? refs[state.extraTopic] : guide[state.extraTopic];
      for (let i = 0; i < 4; i++) {
        if (textPixel(x, y, rows[i], 4, 24 + i * 18, 1)) return i === 0 ? 0xffe0 : 0xffff;
      }
      return textPixel(x, y, '4/6 CHANGE PAGE', 4, 100, 1) ? 0x07ff : 0;
    }
    if (state.extraLost) {
      return textPixel(x, y, 'ROUND FINISHED', 4, 45, 1) ||
        textPixel(x, y, `SCORE ${state.extraPoints}`, 4, 65, 1)
        ? 0xffff
        : 0x3000;
    }
    if (p === 18) {
      const c = Math.floor((x - 48) / 6);
      const r = Math.floor((y - 18) / 5);
      if (x >= 48 && x < 108 && r >= 0 && r < 18) {
        const activePiece =
          c >= state.pieceX && c < state.pieceX + 2 && r >= state.pieceY && r < state.pieceY + 2;
        return state.blocksGrid[r][c] || activePiece ? 0x07ff : 0x0841;
      }
      return textPixel(x, y, '4/6 MOVE', 4, 22, 1) || textPixel(x, y, '8 DROP', 4, 34, 1) ? 0xffff : 0;
    }
    if (p === 19) {
      if (y >= 103 && y <= 107 && Math.abs(x - state.brickPx) < 15) return 0x07ff;
      if ((x - state.brickBallX) ** 2 + (y - state.brickBallY) ** 2 < 9) return 0xffff;
      const c = Math.floor(x / 16);
      const r = Math.floor((y - 23) / 9);
      if (y >= 23 && y < 59 && c < 10 && r < 4 && !state.brickBlocks[r][c]) {
        return x % 16 < 14 && (y - 23) % 9 < 7 ? 0xf800 + r * 0x180 : 0;
      }
      return 0;
    }
    if (p === 21) {
      const scale = 0.3 + (0.7 * (y - 25)) / 85.0;
      const left = 80 - Math.floor(65 * scale);
      const right = 80 + Math.floor(65 * scale);
      const ex = 80 + (state.pong3dEnemy - 80) * 0.3;
      if ((x - ex) ** 2 + (y - 27) ** 2 < 16) return 0xffe0;
      const s = 1 - 0.7 * state.pong3dDepth;
      const bsx = 80 + (state.pong3dBallX - 80) * s;
      const bsy = 100 - state.pong3dDepth * 65;
      const rad = 2 + 3 * s;
      if ((x - bsx) ** 2 + (y - bsy) ** 2 < rad * rad) return 0xffff;
      if (y > 104 && Math.abs(x - state.pong3dPx) < 16) return 0x07ff;
      if (y > 40 && (Math.abs(x - left) < 2 || Math.abs(x - right) < 2)) return 0xffff;
      return x > left && x < right && y > 40 ? 0x032f : 0x0841;
    }
  }

  // App 22: V A W Sensing
  if (p === 22) {
    const vPin = state.benchVoltage / 11.0;
    const iPin = 1.65 + (state.benchCurrent * 0.185) / 1.5;
    const watts = state.benchVoltage * state.benchCurrent;
    const vText = state.fault ? 'FAULT GPIO36 HIGH' : `V: ${state.benchVoltage.toFixed(2)} EST`;
    const aText = state.fault
      ? 'A: UNAVAILABLE'
      : state.zeroed
        ? `A: ${state.benchCurrent.toFixed(2)} EST`
        : 'A: ZERO REQUIRED';
    const wText = state.fault || !state.zeroed ? 'W: UNAVAILABLE' : `W: ${watts.toFixed(2)} EST`;
    const pText = `36:${vPin.toFixed(2)} 39:${iPin.toFixed(2)}V`;
    if (
      textPixel(x, y, 'VOLT AMP WATT', 4, 4, 1) ||
      textPixel(x, y, vText, 8, 28, 1) ||
      textPixel(x, y, aText, 8, 48, 1) ||
      textPixel(x, y, wText, 8, 68, 1) ||
      textPixel(x, y, pText, 4, 84, 1) ||
      textPixel(x, y, 'EST A=ZERO NO LOAD', 4, 94, 1) ||
      textPixel(x, y, '> 5 RELAY TIMER', 4, 105, 1) ||
      textPixel(x, y, 'D HOME   0 STOP', 4, 119, 1)
    ) {
      return 0xffff;
    }
    return y < 16 || y >= 115 ? 0x1086 : 0;
  }

  return 0;
}

export function renderEspFramebufferToRgba(state: EspSimulatorState, out: Uint8ClampedArray) {
  if (state.page === 13 && state.portCityFb) {
    let offset = 0;
    for (let i = 0; i < TFT_WIDTH * TFT_HEIGHT; i++) {
      const [r, g, b] = rgb565ToRgba(state.portCityFb[i]);
      out[offset++] = r;
      out[offset++] = g;
      out[offset++] = b;
      out[offset++] = 255;
    }
    return;
  }
  let offset = 0;
  for (let y = 0; y < TFT_HEIGHT; y++) {
    for (let x = 0; x < TFT_WIDTH; x++) {
      const c = renderPixel(state, x, y);
      const [r, g, b] = rgb565ToRgba(c);
      out[offset++] = r;
      out[offset++] = g;
      out[offset++] = b;
      out[offset++] = 255;
    }
  }
}

export function getFont3x5DebugCount(): number {
  return FONT_3X5.length;
}
