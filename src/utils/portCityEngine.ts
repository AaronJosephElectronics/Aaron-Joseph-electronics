// Port City 2 — Exact 1:1 TypeScript implementation of port-city-2-full-updated.cpp
// Renders the authentic 160x128 ST7735 raycast 3D world, interiors, vehicles, NPCs, CRT TV, boat/taxi cutscenes,
// Sunset Hotel (Lobby + 20 rooms + Room 15 bath/phone/bed/5-ch TV), Street Racer, and AJ startup animation.

import type { SketchHardwareInput } from './espSketchRunner';

const W = 160;
const H = 128;
const COLW = 2;
const NC = W / COLW; // 80
const CITY_ZOOM = 1.2;
const FOV = 0.96 / CITY_ZOOM;
const CITY_PROJECTION = H * CITY_ZOOM;
const MAXD = 22.0;
const FOGR = 177;
const FOGG = 211;
const FOGB = 235;
const CITY_SIZE = 256;

const PED = 0;
const CAR = 1;
const COP = 2;
const MARK = 3;
const SEATED = 4;
const BOAT = 5;
const PILE = 6;

const ST_PLAY = 0;
const ST_DIALOG = 1;
const ST_WASTED = 2;

function pack(r: number, g: number, b: number): number {
  const cr = Math.max(0, Math.min(255, r | 0));
  const cg = Math.max(0, Math.min(255, g | 0));
  const cb = Math.max(0, Math.min(255, b | 0));
  return ((cr & 0xf8) << 8) | ((cg & 0xfc) << 3) | (cb >> 3);
}

// Tiny 3x5 font, ASCII 32..90 (identical to main.cpp)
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

interface Venue {
  bx: number;
  by: number;
  name: string;
  style: number;
}

const VENUES: Venue[] = [
  { bx: 1, by: 1, name: 'PORT DINER', style: 0 },
  { bx: 3, by: 2, name: 'AUTO GARAGE', style: 1 },
  { bx: 5, by: 4, name: 'CITY BANK', style: 2 },
  { bx: 2, by: 5, name: 'POLICE STATION', style: 3 },
  { bx: 6, by: 6, name: 'DOCK WAREHOUSE', style: 4 },
  { bx: 9, by: 2, name: 'CIVIC PALACE', style: 2 },
  { bx: 12, by: 4, name: 'SKYLINE OFFICES', style: 2 },
  { bx: 9, by: 7, name: 'SUNSET HOTEL', style: 5 },
  { bx: 13, by: 8, name: 'PORT TERMINAL', style: 4 },
  { bx: 2, by: 1, name: 'CORNER CAFE', style: 0 },
  { bx: 18, by: 15, name: 'EASTSIDE CAFE', style: 0 },
  { bx: 19, by: 14, name: 'RIVER WATCH', style: 3 },
  { bx: 20, by: 13, name: 'EASTSIDE MOTOR CLUB', style: 1 },
  { bx: 21, by: 12, name: 'EASTSIDE OFFICES', style: 2 },
  { bx: 22, by: 11, name: 'RIVERSIDE HOTEL', style: 5 },
];

const FLOOR_NAMES: (string | null)[][] = [
  ['DINING', 'PRIVATE DINING', null],
  ['SERVICE DESK', 'WORKSHOP', null],
  ['TELLERS', 'BANK OFFICES', null],
  ['FRONT DESK', 'BRIEFING', null],
  ['DISPATCH', 'STORAGE', null],
  ['RECEPTION', 'COUNCIL', null],
  ['RECEPTION', 'OFFICES', 'MEETINGS'],
  ['CHECK IN', 'GUEST ROOMS', 'LOUNGE'],
  ['TICKETS', 'WAITING ROOM', null],
  ['COUNTER', 'UPSTAIRS CAFE', null],
  ['COUNTER', 'UPSTAIRS CAFE', null],
  ['FRONT DESK', 'BRIEFING', null],
  ['CLUB DESK', 'WORKSHOP', null],
  ['RECEPTION', 'OFFICES', 'MEETINGS'],
  ['CHECK IN', 'GUEST ROOMS', 'LOUNGE'],
];

const PIER_ROWS = [64, 66, 68, 73, 75, 77, 79, 82, 85];
const PIER_COUNT = PIER_ROWS.length;

const PAL: [number, number, number][] = [
  [200, 40, 40],
  [40, 90, 200],
  [230, 200, 40],
  [40, 160, 80],
  [240, 240, 240],
  [35, 35, 40],
  [220, 120, 30],
  [130, 60, 180],
];
const DX4 = [1, 0, -1, 0];
const DY4 = [0, 1, 0, -1];

interface Ent {
  x: number;
  y: number;
  a: number;
  spd: number;
  t: number;
  kind: number;
  col: number;
  dir: number;
  alive: boolean;
  parked: boolean;
  lastTx: number;
  lastTy: number;
}

interface Resident {
  x: number;
  y: number;
  outfit: number;
  speech: string;
}

const BANK_RES: Resident[] = [
  { x: 5.5, y: 1.5, outfit: 8, speech: 'TELLER: WELCOME TO CITY BANK.|PLEASE WAIT IN LINE.' },
  { x: 5.5, y: 3.7, outfit: 5, speech: 'I AM NEXT IN LINE.' },
  { x: 5.5, y: 5.2, outfit: 2, speech: 'I AM HERE TO MAKE A DEPOSIT.' },
  { x: 5.5, y: 6.7, outfit: 6, speech: 'THE LINE MOVES QUICKLY.' },
];

const LOBBY_RES: Resident[] = [
  { x: 5.5, y: 1.5, outfit: 8, speech: 'RECEPTION: GOOD EVENING.|TAKE THE LIFT ON YOUR RIGHT.' },
  { x: 3.5, y: 5.5, outfit: 2, speech: 'I AM WAITING FOR A MEETING.' },
  { x: 7.5, y: 6.5, outfit: 4, speech: 'THE OFFICES ARE UPSTAIRS.' },
];

const UPPER_RES: Resident[] = [
  { x: 3.5, y: 3.2, outfit: 9, speech: 'THIS ROOM IS IN USE TODAY.' },
  { x: 7.5, y: 5.5, outfit: 7, speech: 'THE LIFT TAKES YOU DOWN.' },
];

const GUESTS_RES: Resident[][] = [
  [
    { x: 5.5, y: 1.5, outfit: 8, speech: 'SERVER: WELCOME TO PORT DINER.|UPSTAIRS IS PRIVATE DINING.' },
    { x: 4.5, y: 6.5, outfit: 2, speech: 'I ORDERED THE SPECIAL.' },
    { x: 6.5, y: 8.5, outfit: 4, speech: 'I AM WAITING FOR A TABLE.' },
  ],
  [
    { x: 5.5, y: 1.5, outfit: 8, speech: 'MECHANIC: CHECK IN HERE.|THE WORKSHOP IS UPSTAIRS.' },
    { x: 4.5, y: 6.5, outfit: 3, speech: 'MY VAN NEEDS NEW TIRES.' },
    { x: 6.5, y: 8.5, outfit: 6, speech: 'I AM HERE TO PICK UP MY CAR.' },
  ],
  [],
  [
    { x: 5.5, y: 1.5, outfit: 8, speech: 'OFFICER: THIS IS THE FRONT DESK.|BRIEFING IS UPSTAIRS.' },
    { x: 4.5, y: 6.5, outfit: 5, speech: 'I CAME TO REPORT A LOST BAG.' },
    { x: 6.5, y: 8.5, outfit: 4, speech: 'I AM WAITING FOR AN OFFICER.' },
  ],
  [
    { x: 5.5, y: 1.5, outfit: 8, speech: 'DISPATCH: SHOW YOUR PICKUP SLIP.|STORAGE IS UPSTAIRS.' },
    { x: 4.5, y: 6.5, outfit: 6, speech: 'MY TRUCK IS AT THE DOCK.' },
    { x: 6.5, y: 8.5, outfit: 2, speech: 'I AM WAITING FOR A DELIVERY.' },
  ],
  [
    { x: 5.5, y: 1.5, outfit: 8, speech: 'CLERK: WELCOME TO CIVIC PALACE.|COUNCIL MEETS UPSTAIRS.' },
    { x: 4.5, y: 6.5, outfit: 3, speech: 'I NEED A CITY PERMIT.' },
    { x: 6.5, y: 8.5, outfit: 6, speech: 'THE MEETING STARTS SOON.' },
  ],
  [],
  [
    { x: 5.5, y: 3.45, outfit: 8, speech: 'RECEPTION: WELCOME TO SUNSET.|GUEST ROOMS ARE ON FLOOR 2.' },
    { x: 4.5, y: 6.5, outfit: 5, speech: 'I AM HERE TO CHECK IN.' },
    { x: 6.5, y: 8.5, outfit: 3, speech: 'THE LOUNGE IS ON FLOOR 3.' },
  ],
  [
    { x: 5.5, y: 1.5, outfit: 8, speech: 'AGENT: TICKETS ARE SOLD HERE.|WAIT UPSTAIRS FOR THE FERRY.' },
    { x: 4.5, y: 6.5, outfit: 2, speech: 'I AM TAKING THE NEXT FERRY.' },
    { x: 6.5, y: 8.5, outfit: 5, speech: 'I HAVE MY TICKET READY.' },
  ],
  [
    { x: 5.5, y: 1.5, outfit: 8, speech: 'BARISTA: WHAT CAN I GET YOU?|THERE IS SEATING UPSTAIRS.' },
    { x: 4.5, y: 6.5, outfit: 4, speech: 'I JUST ORDERED A COFFEE.' },
    { x: 6.5, y: 8.5, outfit: 6, speech: 'I LIKE THE UPSTAIRS SEATS.' },
  ],
];

const OFFICE_WORKERS: Resident[] = [
  { x: 2.5, y: 2.5, outfit: 8, speech: 'I AM FINISHING A REPORT.' },
  { x: 5.5, y: 2.5, outfit: 12, speech: 'THE NEXT MEETING IS AT TWO.' },
  { x: 2.6, y: 7.6, outfit: 11, speech: 'WANT SOME WATER?' },
  { x: 3.5, y: 8.1, outfit: 6, speech: 'WE ARE ON A BREAK.' },
];

const ROOM_GUESTS: Resident[] = [
  { x: 3.4, y: 7.5, outfit: 13, speech: 'ROOM 202 IS YOURS.|THE MIDDLE DOOR IS OPEN.' },
  { x: 7.5, y: 7.5, outfit: 2, speech: 'THE LOUNGE IS UPSTAIRS.' },
];

const DINING_GUESTS: Resident[] = [
  { x: 5.5, y: 1.5, outfit: 8, speech: 'TAKE A SEAT TO SEE THE MENU.' },
  { x: 5.5, y: 6.5, outfit: 13, speech: 'THE SPECIAL IS GOOD TODAY.' },
];

const EAST_CONTACTS: Resident[] = [
  { x: 5.5, y: 3.45, outfit: 8, speech: 'MAYA: THE MAFIA RULED THE PORT|BEFORE YOU CAME BACK. RICH, TOO.|REED CAN TELL YOU WHO TO TRUST.' },
  { x: 5.5, y: 3.45, outfit: 9, speech: "REED: I CAN'T BACK YOU OPENLY.|TELL THE MOTOR CLUB I SENT YOU.|THEY DON'T ANSWER TO THE MAFIA." },
  { x: 5.5, y: 3.45, outfit: 6, speech: 'MOTOR CLUB: YOU KEPT YOUR WORD.|ASK OUR CLERK WHEN THE MAFIA|FIRST TOOK OVER THE DOCKS.' },
  { x: 5.5, y: 3.45, outfit: 12, speech: 'CLERK: THEY BOUGHT THE DOCKS|BEFORE ANYONE NOTICED. SHARE|THAT WITH THE RIVERSIDE CREW.' },
  { x: 5.5, y: 3.45, outfit: 13, speech: 'RIVERSIDE CREW: WE TRUST YOU.|NOW YOU KNOW WHO WE ARE.|THE ORACLE JEWEL IS STILL OUT|THERE. END OF CHAPTER ONE.' },
];

const EAST_GUESTS: Resident[][] = [
  [eastContacts(0), { x: 5.5, y: 6.5, outfit: 3, speech: 'THE COFFEE IS GOOD HERE.' }, { x: 5.5, y: 8.5, outfit: 5, speech: 'PRESS A AT A TABLE TO SIT.' }],
  [eastContacts(1), { x: 4.5, y: 6.5, outfit: 4, speech: 'I AM WAITING FOR THE OFFICER.' }, { x: 6.5, y: 8.5, outfit: 7, speech: 'THE BRIEFING ROOM IS UPSTAIRS.' }],
  [eastContacts(2), { x: 4.5, y: 6.5, outfit: 5, speech: 'OUR CREW MEETS UPSTAIRS.' }, { x: 6.5, y: 8.5, outfit: 2, speech: 'MY TRUCK IS OUTSIDE.' }],
  [eastContacts(3), { x: 4.5, y: 6.5, outfit: 11, speech: 'THE MEETING IS ON FLOOR 3.' }, { x: 6.5, y: 8.5, outfit: 4, speech: 'I AM HERE TO FILE A REPORT.' }],
  [eastContacts(4), { x: 4.5, y: 6.5, outfit: 2, speech: 'I HAVE A ROOM ON FLOOR 2.' }, { x: 6.5, y: 8.5, outfit: 6, speech: 'THE LOUNGE IS ON FLOOR 3.' }],
];

function eastContacts(i: number): Resident {
  return EAST_CONTACTS[i];
}

const OPENING_LINES = [
  'CH 2: LATE NIGHT WEATHER.|CH 5: PORT CITY TRAFFIC.|A: SWITCH CHANNEL',
  'BREAKING NEWS: ORACLE JEWEL|STOLEN. AUTHORITIES SUSPECT|THE RED HAND MAFIA.',
  "JACK. FORMER NICORAN SOLDIER.|NOW WITH WHITE STAR,|NICORA'S SECRET SERVICE.|THE DESK PHONE RINGS.",
  'CARLO: JACK? THE REAL JEWEL|NEVER LEFT NICORA. THEY TOOK|A DUPLICATE IN A MIX-UP.',
  "CARLO: THERE'S A HARD DRIVE|INSIDE. WHITE STAR FILES AND|SECRET PROJECTS. IF THEY OPEN|IT, WHITE STAR IS DOOMED.",
  'CARLO: TRY PORT CITY. THE RED|HAND TOOK IT AFTER YOU LEFT.|GET THE DUPLICATE BACK FAST.',
  "BOAT CAPTAIN: PORT CITY AHEAD.|I'LL BRING US INTO THE PIER.",
  'TAXI DRIVER: SUNSET HOTEL?|I KNOW THE WAY. SIT BACK.',
];

const NPED = 22;
const NCAR = 10;
const NCOP = 3;
const NE = NPED + NCAR + NCOP;

const GATES: [number, number][] = [
  [14.5, 3.5],
  [27.5, 9.5],
  [26.5, 25.5],
  [15.5, 27.5],
  [3.5, 22.5],
  [3.5, 3.5],
];

export interface PortCityState {
  bootTimerMs: number;
  bootDone: boolean;

  indoors: number;
  level: number;
  hotelKey: boolean;
  tvOpen: boolean;
  room15Open: boolean;
  prologue: number;
  channel: number;
  taxiWaiting: boolean;
  phoneOpen: boolean;
  bedSeated: boolean;
  bathOpen: boolean;

  seated: boolean;
  foodMenu: boolean;
  orderItem: number;
  standX: number;
  standY: number;
  standA: number;
  waiterAt: number;
  storyMode: boolean;

  outsideX: number;
  outsideY: number;
  outsideA: number;

  menuOpen: boolean;
  liftOpen: boolean;
  menuPage: number;
  menuSelection: number;
  startingMenu: boolean;
  menuStickReady: boolean;
  menuClickReady: boolean;

  px: number;
  py: number;
  pa: number;
  speed: number;
  inCar: boolean;
  carCol: number;
  health: number;
  money: number;
  wanted: number;
  mission: number;
  hurtT: number;
  wantedCool: number;
  loseT: number;
  regenAcc: number;
  state: number;
  stateT: number;
  dlg: string;
  showMap: boolean;

  ents: Ent[];
  sceneStart: number;

  // Racer state
  offroad: boolean;
  ox: number;
  oy: number;
  oa: number;
  ov: number;
  courseTime: number;
  checkpoint: number;
  offroadTilt: number;
  raceLap: number;
  nitro: number;
  raceFinished: boolean;

  // Input edges
  prevAct: boolean;
  prevMap: boolean;
  prevMenu: boolean;
  prevSkip: boolean;
  prevKeyMask: number;
  joyFiltered: [number, number];

  uptimeMs: number;
  serialQueue: string[];

  // Reusable scratch buffers
  lowTop: Int32Array;
  lowBottom: Int32Array;
  backDepth: Float32Array;
  zbuf: Float32Array;
  rdx: Float32Array;
  rdy: Float32Array;
  rcs: Float32Array;
  logoMask: Uint8Array | null;
}

function fr(v: number): number {
  return v - Math.floor(v);
}

function rnd(): number {
  return Math.random();
}

function constrain(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function createPortCityEngine(): PortCityState {
  const ents: Ent[] = [];
  for (let i = 0; i < NE; i++) {
    const kind = i < NPED ? PED : i < NPED + NCAR ? CAR : COP;
    ents.push({
      x: 0,
      y: 0,
      a: 0,
      spd: 0,
      t: 0,
      kind,
      col: Math.floor(Math.random() * 8) + (kind === CAR ? 8 * (i % 4) : 0),
      dir: 0,
      alive: false,
      parked: false,
      lastTx: -1,
      lastTy: -1,
    });
  }

  const s: PortCityState = {
    bootTimerMs: 0,
    bootDone: false,
    indoors: -1,
    level: 0,
    hotelKey: false,
    tvOpen: false,
    room15Open: false,
    prologue: 0,
    channel: 0,
    taxiWaiting: false,
    phoneOpen: false,
    bedSeated: false,
    bathOpen: false,
    seated: false,
    foodMenu: false,
    orderItem: -1,
    standX: 0,
    standY: 0,
    standA: 0,
    waiterAt: 0,
    storyMode: true,
    outsideX: 0,
    outsideY: 0,
    outsideA: 0,
    menuOpen: true,
    liftOpen: false,
    menuPage: 0,
    menuSelection: 0,
    startingMenu: true,
    menuStickReady: true,
    menuClickReady: true,
    px: 1.5,
    py: 11.5,
    pa: -Math.PI / 2,
    speed: 0,
    inCar: false,
    carCol: 0,
    health: 100,
    money: 20,
    wanted: 0,
    mission: 20,
    hurtT: 0,
    wantedCool: 0,
    loseT: 0,
    regenAcc: 0,
    state: ST_DIALOG,
    stateT: 0,
    dlg: OPENING_LINES[0],
    showMap: true,
    ents,
    sceneStart: 0,
    offroad: false,
    ox: 3.5,
    oy: 3.5,
    oa: 0,
    ov: 0,
    courseTime: 0,
    checkpoint: 0,
    offroadTilt: 0,
    raceLap: 0,
    nitro: 100,
    raceFinished: false,
    prevAct: false,
    prevMap: false,
    prevMenu: false,
    prevSkip: false,
    prevKeyMask: 0,
    joyFiltered: [0, 0],
    uptimeMs: 0,
    serialQueue: [
      'PORT CITY 2 — ST7735 160x128 RAYCASTER ONLINE',
      'AJ ELECTRONICS BOOT -> START MENU READY',
    ],
    lowTop: new Int32Array(NC),
    lowBottom: new Int32Array(NC),
    backDepth: new Float32Array(NC),
    zbuf: new Float32Array(NC),
    rdx: new Float32Array(NC),
    rdy: new Float32Array(NC),
    rcs: new Float32Array(NC),
    logoMask: null,
  };

  newGame(s);
  s.menuOpen = true;
  s.startingMenu = true;
  return s;
}

function fillRect(fb: Uint16Array, x: number, y: number, w: number, h: number, c: number) {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(W, Math.floor(x + w));
  const y1 = Math.min(H, Math.floor(y + h));
  const col = c & 0xffff;
  for (let py = y0; py < y1; py++) {
    const row = py * W;
    for (let px = x0; px < x1; px++) {
      fb[row + px] = col;
    }
  }
}

function textS(fb: Uint16Array, x: number, y: number, str: string, col: number, sc: number) {
  let cx = x | 0;
  for (let i = 0; i < str.length; i++) {
    let ch = str.charCodeAt(i);
    if (ch >= 97 && ch <= 122) ch -= 32;
    if (ch < 32 || ch > 90) ch = 63; // '?'
    const g = FONT_3X5[ch - 32] ?? 0;
    for (let r = 0; r < 5; r++) {
      const bits = (g >> (12 - 3 * r)) & 7;
      for (let c = 0; c < 3; c++) {
        if (bits & (4 >> c)) {
          fillRect(fb, cx + c * sc, y + r * sc, sc, sc, col);
        }
      }
    }
    cx += 4 * sc;
  }
}

function text(fb: Uint16Array, x: number, y: number, str: string, col: number) {
  textS(fb, x, y, str, col, 1);
}

// ===================== THE CITY =====================
function hotelFloor(s: PortCityState): boolean {
  return s.indoors === 7 && s.level === 1;
}

function levels(s: PortCityState): number {
  if (s.indoors < 0) return 0;
  return FLOOR_NAMES[s.indoors][2] ? 3 : 2;
}

function dining(s: PortCityState): boolean {
  return (
    s.indoors === 0 ||
    s.indoors === 9 ||
    s.indoors === 10 ||
    ((s.indoors === 7 || s.indoors === 14) && s.level === 2)
  );
}

function river(x: number, y: number): boolean {
  return x >= 128 && x < 144 && (y < 124 || y >= 128) && (y < 188 || y >= 192);
}

function cityEdge(x: number, y: number): boolean {
  return x < 6 || y < 6 || x >= CITY_SIZE - 6 || y >= CITY_SIZE - 6;
}

function harbour(x: number, y: number): boolean {
  if (river(x, y)) return true;
  if (x < 112) return false;
  const spread = x > 121 ? Math.min(x - 121, 24) : 0;
  return y >= 64 - spread && y <= 85 + spread;
}

function waterfront(x: number, y: number): boolean {
  return x >= 104 && x < 128 && y >= 56 && y < 88 && !(x < 112 && y >= 64 && y < 72);
}

function pier(x: number, y: number): boolean {
  if (x < 112 || x > 121 || y < 64 || y > PIER_ROWS[PIER_COUNT - 1]) return false;
  if (x === 112) return true;
  for (let i = 0; i < PIER_COUNT; i++) {
    if (y === PIER_ROWS[i]) return true;
  }
  return false;
}

function water(x: number, y: number): boolean {
  return harbour(x, y) && !pier(x, y);
}

function venueAt(x: number, y: number): number {
  const bx = x >> 3;
  const by = y >> 3;
  for (let i = 0; i < VENUES.length; i++) {
    if (bx === VENUES[i].bx && by === VENUES[i].by) return i;
  }
  return -1;
}

function footpath(x: number, y: number): boolean {
  const sx = x & 7;
  const sy = y & 7;
  return (
    x > 0 &&
    y > 0 &&
    x < CITY_SIZE - 1 &&
    y < CITY_SIZE - 1 &&
    !harbour(x, y) &&
    (((sx === 0 || sx === 3) && (sy === 0 || sy >= 3)) ||
      ((sy === 0 || sy === 3) && (sx === 0 || sx >= 3)))
  );
}

function cityPark(x: number, y: number): boolean {
  return (x >= 80 && x < 120 && y >= 72 && y < 112) || (x >= 176 && x < 224 && y >= 160 && y < 200);
}

function guestDoorNumber(x: number, y: number): number {
  if (x < 1 || x > 49 || x % 5 !== 3 || (y !== 6 && y !== 11)) return 0;
  return Math.floor(x / 5) + 1 + (y === 11 ? 10 : 0);
}

function tile(s: PortCityState, x: number, y: number): string {
  if (s.indoors >= 0) {
    if (hotelFloor(s)) {
      if (x < 1 || x > 49 || y < 1 || y > 16 || (x % 5 === 0 && (y <= 6 || y >= 11))) return '#';
      const c = x % 5;
      if (y === 6 || y === 11) {
        const room = guestDoorNumber(x, y);
        return !room ? '#' : room === 15 && s.room15Open ? '.' : 'R';
      }
      if (x === 10 && y === 8) return 'E';
      const d = y <= 5 ? 6 - y : y >= 12 ? y - 11 : 0;
      if (x >= 21 && x <= 24 && y >= 12) {
        if (y === 15 && x >= 23) return x === 23 && s.bathOpen ? '.' : x === 23 ? 'R' : '#';
        if (y === 16 && x === 24) return 'Y';
        if (x === 21 && y === 16) return 'V';
        if (x === 21 && y === 13) return 'H';
        if (x === 24 && y === 12) return 'J';
        return '.';
      }
      if (d >= 4 && c === 4) return 'Y';
      if (d === 5 && c === 1) return 'J';
      if (d === 3 && c === 1) return 'H';
      if (d === 4 && c === 2) return '#';
      if (d === 5 && c === 2) return '#';
      if (d === 5 && c === 3) return 'I';
      return '.';
    }
    if (x < 1 || y < 1 || x > 10 || y > 10) return '#';
    const style = VENUES[s.indoors].style;
    if (levels(s) > 1 && x === 10 && y === 8) return 'E';
    if (dining(s)) {
      if (y === 2 && x >= 3 && x <= 7) return 'C';
      for (const tx of [3, 7]) {
        for (const ty of [5, 8]) {
          if (x === tx && y === ty) return 'F';
          if (y === ty && Math.abs(x - tx) === 1) return 'H';
          if ((s.indoors !== 0 || ty === 5) && x === tx && Math.abs(y - ty) === 1) return 'H';
        }
      }
      return '.';
    }
    if ((s.indoors === 7 || s.indoors === 14) && s.level === 1) {
      if (y === 6 && x !== 2 && x !== 5 && x !== 8) return '#';
      if (y <= 5 && (x === 4 || x === 7)) return '#';
      const col = x <= 3 ? x : x <= 6 ? x - 3 : x - 6;
      if (y === 2 && col === 1) return 'Y';
      if (y === 2 && col === 3) return 'J';
      if (y === 3 && col === 3) return 'H';
      if (y === 4 && col === 1) return 'V';
      return '.';
    }
    if ((s.indoors === 6 || s.indoors === 13) && s.level) {
      if (y === 4 && (x === 1 || x === 4 || x === 7 || x === 10)) return '#';
      if (y === 3 && (x === 2 || x === 5 || x === 8)) return 'J';
      if (y === 6 && (x === 3 || x === 6)) return s.level === 1 ? 'J' : 'F';
      if (x === 2 && y === 8) return 'V';
      return '.';
    }
    if (style === 5 && s.level === 0) {
      if (s.indoors === 7) {
        if (((y === 2 || y === 4) && x >= 4 && x <= 6) || (y === 3 && (x === 4 || x === 6))) return 'C';
        if (y === 9 && (x === 1 || x === 2 || x === 8 || x === 9)) return 'L';
      } else if (y === 2 && x >= 2 && x <= 7) {
        return 'C';
      }
      if ((x === 2 || x === 8) && (y === 5 || (y === 9 && s.indoors !== 7))) return 'H';
      if ((x === 3 || x === 7) && y === 5) return 'F';
      if ((x === 1 || x === 10) && y === 3) return 'L';
      return '.';
    }
    if (s.level > 0) {
      if (y === 4 && x !== 5 && x !== 6) return '#';
      if (y <= 3 && x === 5) return '#';
      if (y === 2 && (x === 3 || x === 8)) return style === 4 ? 'K' : style === 1 ? 'M' : s.level === 1 ? 'F' : 'M';
      if (y === 6 && (x === 2 || x === 7)) return 'F';
      if (y === 7 && (x === 2 || x === 7)) return 'H';
      if (y === 9 && x === 2) return 'L';
      return '.';
    }
    if ((s.indoors === 2 || s.indoors === 6) && y >= 4 && y <= 7 && x >= 3 && x <= 8) return '.';
    if (y === 9 && (x === 2 || x === 8)) return 'L';
    if (y === 2 && x >= 2 && x <= 8) return 'C';
    if (x === 9 && y >= 2 && y <= 6) return 'S';
    if (style === 0 || style === 5) {
      if ((x === 3 || x === 7) && (y === 5 || y === 8)) return 'F';
      if ((x === 2 || x === 8) && (y === 5 || y === 8)) return 'H';
    } else if (style === 1) {
      if ((x === 3 || x === 7) && y >= 5 && y <= 7) return 'M';
    } else if (style === 4) {
      if ((x === 2 || x === 7) && (y === 5 || y === 7)) return 'K';
    } else {
      if ((x === 3 || x === 7) && (y === 5 || y === 7)) return 'F';
      if ((x === 2 || x === 8) && (y === 5 || y === 7)) return 'H';
    }
    return '.';
  }
  if (cityEdge(x, y) || harbour(x, y) || waterfront(x, y)) return '.';
  const sx = x & 7;
  const sy = y & 7;
  if (sx < 4 || sy < 4) return '.';
  const bx = x >> 3;
  const by = y >> 3;
  if (bx === 2 && by === 1) return 'D';
  if (bx === 1 && by === 1) return 'D';
  if (bx === 3 && by === 2) return 'G';
  if (bx === 5 && by === 4) return 'B';
  if (bx === 2 && by === 5) return 'P';
  if (bx === 6 && by === 6) return 'W';
  if (cityPark(x, y)) {
    if (sx === 6 && sy === 6) return 'Q';
    if (sx === 5 && sy === 4) return 'L';
    if (sx === 4 && sy === 7) return 'U';
    if (sx === 7 && sy === 7) return 'T';
    return '.';
  }
  if (bx === 9 && by === 2) return 'B';
  if (bx === 12 && by === 4) return '3';
  if (bx === 9 && by === 7) return '4';
  if (bx === 13 && by === 8) return 'W';
  const named = venueAt(x, y);
  if (named >= 10) return 'DPG34'[named - 10];
  if (x >= 144 || y >= 128) {
    const h = ((bx * 19349663) >>> 0) ^ ((by * 73856093) >>> 0);
    if (x >= 144 && y < 128) return (h >>> 0) % 5 === 0 ? '4' : '3';
    if (x < 128 && y >= 128) return (h >>> 0) % 4 === 0 ? 'G' : 'W';
    if ((h >>> 0) % 5 === 0) return sx === 5 && sy === 5 ? 'T' : '.';
    return (h >>> 0) % 3 === 0 ? '2' : '1';
  }
  const h = (bx * 7 + by * 13 + bx * by * 5) % 7;
  if (h === 5) {
    if ((sx === 4 || sx === 6) && (sy === 4 || sy === 6)) return 'T';
    return '.';
  }
  return String(1 + (h % 4));
}

function freeAt(s: PortCityState, x: number, y: number): boolean {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  return (
    (s.indoors >= 0 || (ix >= 1 && iy >= 1 && ix < CITY_SIZE - 1 && iy < CITY_SIZE - 1 && !water(ix, iy))) &&
    tile(s, ix, iy) === '.'
  );
}

function carFreeAt(s: PortCityState, x: number, y: number): boolean {
  if (!freeAt(s, x, y)) return false;
  for (const dx of [-0.55, 0, 0.55]) {
    for (const dy of [-0.55, 0, 0.55]) {
      if (harbour(Math.floor(x + dx), Math.floor(y + dy))) return false;
    }
  }
  return true;
}

function wallHeight(t: string): number {
  switch (t) {
    case 'I': return 0.62;
    case 'N': return 0.95;
    case 'Y': return 0.34;
    case 'J': return 0.83;
    case 'V': return 0.85;
    case 'H': return 0.43;
    case 'M': return 0.65;
    case 'K': return 0.8;
    case 'C': return 0.48;
    case 'F': return 0.4;
    case 'S': return 0.95;
    case '1': return 2.4;
    case '2': return 3.4;
    case '3': return 5.0;
    case '4': return 3.0;
    case 'D': return 1.8;
    case 'G': return 2.1;
    case 'B': return 3.2;
    case 'P': return 2.7;
    case 'W': return 2.5;
    case 'Q': return 0.85;
    case 'L': return 0.48;
    case 'U': return 0.37;
    case 'T': return 1.7;
    default: return 2.0;
  }
}

const rgbOut = [0, 0, 0];

function windowBlock(u: number, hz: number, mx: number, my: number, cols: number, floorH: number) {
  const fu = fr(u * cols);
  const fh = fr(hz / floorH);
  if (hz > 0.3 && fu > 0.16 && fu < 0.84 && fh > 0.23 && fh < 0.86) {
    const lit = ((mx * 31 + my * 17 + Math.floor(hz / floorH) * 13) & 7) === 0;
    if (fh < 0.29 || fh > 0.8) {
      rgbOut[0] = 174;
      rgbOut[1] = 165;
      rgbOut[2] = 150;
    } else if (fu < 0.23 || fu > 0.77 || Math.abs(fh - 0.55) < 0.025) {
      rgbOut[0] = 73;
      rgbOut[1] = 68;
      rgbOut[2] = 62;
    } else {
      rgbOut[0] = lit ? 158 : 42;
      rgbOut[1] = lit ? 126 : 62;
      rgbOut[2] = lit ? 78 : 83;
    }
  }
}

function wallTex(s: PortCityState, t: string, u: number, hz: number, mx: number, my: number) {
  let r = 95;
  let g = 95;
  let b = 100;
  if (t === 'L') {
    const slat = hz > 0.2 && fr(hz * 18) > 0.21;
    rgbOut[0] = slat ? 154 : 49;
    rgbOut[1] = slat ? 96 : 45;
    rgbOut[2] = slat ? 54 : 43;
    return;
  }
  if (t === 'U') {
    const leaf = (Math.floor(u * 13) * 7 + Math.floor(hz * 24) * 11) & 15;
    rgbOut[0] = 32 + leaf * 2;
    rgbOut[1] = 88 + leaf * 5;
    rgbOut[2] = 38 + leaf;
    return;
  }
  if (t === 'Q') {
    const stone = hz < 0.24;
    const stream = Math.abs(u - 0.5) < 0.12;
    const ripple = (Math.floor(u * 12) + Math.floor(hz * 25) + Math.floor(s.uptimeMs / 120)) % 5;
    rgbOut[0] = stone ? 140 : stream ? 150 : 42;
    rgbOut[1] = stone ? 153 : stream ? 225 : 115 + ripple * 15;
    rgbOut[2] = stone ? 165 : 240;
    return;
  }
  if (s.indoors < 0 && venueAt(mx, my) >= 0 && (my & 7) === 4 && (mx & 7) === 5 && hz < 0.85) {
    const jamb = u < 0.14 || u > 0.86 || hz > 0.79;
    const pane = u > 0.24 && u < 0.76 && hz > 0.46 && hz < 0.72;
    r = jamb ? 153 : pane ? 56 : 63;
    g = jamb ? 143 : pane ? 85 : 54;
    b = jamb ? 128 : pane ? 101 : 45;
    if (hz < 0.06) {
      r = 140;
      g = 136;
      b = 128;
    }
    if (u > 0.69 && u < 0.76 && hz > 0.34 && hz < 0.39) {
      r = 202;
      g = 168;
      b = 85;
    }
    rgbOut[0] = r;
    rgbOut[1] = g;
    rgbOut[2] = b;
    return;
  }
  if (s.indoors >= 0) {
    const style = VENUES[s.indoors].style;
    const colors = [
      [220, 205, 175],
      [105, 120, 130],
      [215, 210, 185],
      [65, 90, 155],
      [155, 110, 70],
      [185, 105, 80],
    ];
    r = colors[style][0];
    g = colors[style][1];
    b = colors[style][2];
    if (t === '#') {
      if (hz < 0.12) {
        r >>= 1;
        g >>= 1;
        b >>= 1;
      } else if (hz < 0.15) {
        r = 155;
        g = 143;
        b = 124;
      }
      // Twenty original compositions: five subjects, each in four palettes.
      if ((mx + my) % 3 === 0 && hz > 0.65 && hz < 1.35 && u > 0.12 && u < 0.88) {
        r = 103;
        g = 71;
        b = 40;
        if (u > 0.17 && u < 0.83 && hz > 0.7 && hz < 1.3) {
          r = 230;
          g = 213;
          b = 173;
        }
        if (u > 0.21 && u < 0.79 && hz > 0.75 && hz < 1.25) {
          const art = (((mx + 3 * my + 7 * s.indoors + s.level) % 20) + 20) % 20;
          const sky = [
            [102, 166, 192],
            [230, 141, 105],
            [82, 103, 145],
            [169, 190, 156],
          ];
          const ink = [
            [37, 105, 89],
            [132, 66, 81],
            [41, 54, 89],
            [82, 99, 49],
          ];
          const pal = Math.floor(art / 5);
          const subject = art % 5;
          const x = (u - 0.21) / 0.58;
          const y = (hz - 0.75) * 2;
          let shape = false;
          let highlight = false;
          switch (subject) {
            case 0:
              shape = y < 0.18 + 0.48 * (1 - Math.abs(2 * x - 1));
              highlight = y > 0.7 && Math.hypot(x - 0.77, y - 0.8) < 0.09;
              break;
            case 1:
              shape = y < 0.32 || (x > 0.34 && x < 0.65 && y < 0.7 && x - 0.31 > y - 0.32);
              highlight = y < 0.28 && fr(y * 15) < 0.19;
              break;
            case 2:
              shape = y < 0.19 + 0.51 * fr(Math.floor(x * 7) * 0.37);
              highlight = shape && fr(x * 14) > 0.45 && fr(y * 12) > 0.6;
              break;
            case 3:
              shape = Math.abs(x - 0.5) < 0.045 || Math.hypot(x - 0.5, y - 0.68) < 0.27;
              highlight = Math.hypot(x - 0.5, y - 0.68) < 0.09;
              break;
            default:
              shape = fr(x * 2 + y * 1.5) < 0.48;
              highlight = Math.hypot(x - 0.45, y - 0.53) < 0.21;
              break;
          }
          const c = shape ? ink[pal] : sky[pal];
          r = highlight ? 245 : c[0];
          g = highlight ? 208 : c[1];
          b = highlight ? 133 : c[2];
        }
      }
    }
    if (hotelFloor(s) && t === '#' && (my === 0 || my === 17) && u > 0.08 && u < 0.92 && hz > 0.65 && hz < 1.65) {
      r = 74;
      g = 142;
      b = 173;
      if (Math.abs(u - 0.5) < 0.035) {
        r = 210;
        g = 195;
        b = 155;
      }
    }
    if (t === 'R') {
      const frame = u < 0.09 || u > 0.91 || hz > 1.87;
      const knob = Math.abs(u - 0.79) < 0.035 && Math.abs(hz - 0.84) < 0.04;
      const plaque = u > 0.3 && u < 0.7 && hz > 1.39 && hz < 1.53;
      rgbOut[0] = knob || plaque ? 222 : frame ? 67 : 124;
      rgbOut[1] = knob || plaque ? 182 : frame ? 44 : 78;
      rgbOut[2] = knob || plaque ? 100 : frame ? 32 : 53;
      return;
    }
    if (style === 5 && t === 'C') {
      const top = hz > 0.46;
      const inlay = hz > 0.2 && hz < 0.25;
      rgbOut[0] = top ? 205 : inlay ? 173 : 89;
      rgbOut[1] = top ? 190 : inlay ? 128 : 57;
      rgbOut[2] = top ? 166 : inlay ? 65 : 39;
      return;
    }
    if (t === 'I') {
      r = 218;
      g = 220;
      b = 211;
    }
    if (t === 'N') {
      const glass = hz > 0.51 && hz < 0.87 && u > 0.1 && u < 0.76;
      r = glass ? 60 : 48;
      g = glass ? 105 : 41;
      b = glass ? 111 : 36;
    }
    if (t === 'Y') {
      r = hz > 0.23 ? 235 : 73;
      g = hz > 0.23 ? 235 : 110;
      b = hz > 0.23 ? 218 : 145;
      if (hz > 0.3 && u < 0.3) {
        r = 250;
        g = 250;
        b = 250;
      }
    }
    if (t === 'J') {
      r = 104;
      g = 68;
      b = 46;
      if (hz > 0.48) {
        r = 35;
        g = 49;
        b = 58;
        if (u > 0.18 && u < 0.82 && hz > 0.55 && hz < 0.77) {
          r = 82;
          g = 170;
          b = 201;
        }
      }
    }
    if (t === 'V') {
      r = 218;
      g = 225;
      b = 230;
      if (hz > 0.46 && u > 0.23 && u < 0.77) {
        r = 75;
        g = 158;
        b = 189;
      }
    }
    if (t === 'C' || t === 'F') {
      r = 130;
      g = 70;
      b = 35;
      if (hz > (t === 'F' ? 0.32 : 0.46)) {
        r = 225;
        g = 195;
        b = 145;
      } else if (t === 'F' && u > 0.17 && u < 0.83) {
        r = 65;
        g = 50;
        b = 40;
      }
    }
    if (t === 'H') {
      r = 130;
      g = 35;
      b = 35;
      if (hz < 0.25 && u > 0.2 && u < 0.8) {
        r = 65;
        g = 45;
        b = 35;
      }
    }
    if (t === 'M') {
      r = 55;
      g = 85;
      b = 130;
      if (hz > 0.4) {
        r = 100;
        g = 155;
        b = 185;
      }
    }
    if (t === 'K') {
      const panel = fr(hz * 4);
      const grain = (Math.floor(u * 46) * 11) & 15;
      const frame = u < 0.1 || u > 0.9 || panel < 0.1;
      r = frame ? 75 : 136 + grain;
      g = frame ? 50 : 89 + grain;
      b = frame ? 25 : 44 + grain;
      if (u > 0.39 && u < 0.61 && panel > 0.73 && panel < 0.83) {
        r = 183;
        g = 159;
        b = 105;
      }
    }
    if (t === 'S') {
      r = 85;
      g = 60;
      b = 40;
      if (fr(hz * 6) < 0.15) {
        r = 220;
        g = 185;
        b = 125;
      } else if (fr(u * 6) > 0.2) {
        r = 55 + Math.floor(u * 6) * 22;
        g = 85;
        b = 135;
      }
    }
    if (t === 'E') {
      r = 90;
      g = 110;
      b = 125;
      if (Math.abs(u - 0.5) < 0.035 || hz > 1.55) {
        r = 35;
        g = 45;
        b = 55;
      }
    }
    if (s.level === 0 && t === '#' && my === 11 && mx === 5 && hz < 0.85) {
      r = 30;
      g = 130;
      b = 85;
    }
    rgbOut[0] = r;
    rgbOut[1] = g;
    rgbOut[2] = b;
    return;
  }

  switch (t) {
    case '1': {
      r = 165;
      g = 70;
      b = 52;
      const row = Math.floor(hz * 9);
      if (fr(hz * 9) < 0.14 || fr(u * 4 + (row & 1) * 0.5) < 0.07) {
        r = 200;
        g = 180;
        b = 160;
      }
      rgbOut[0] = r;
      rgbOut[1] = g;
      rgbOut[2] = b;
      windowBlock(u, hz, mx, my, 1.0, 1.05);
      r = rgbOut[0];
      g = rgbOut[1];
      b = rgbOut[2];
      break;
    }
    case '2': {
      r = 135;
      g = 135;
      b = 140;
      if (fr(hz * 5) < 0.05) {
        r = 110;
        g = 110;
        b = 115;
      }
      rgbOut[0] = r;
      rgbOut[1] = g;
      rgbOut[2] = b;
      windowBlock(u, hz, mx, my, 1.0, 1.05);
      r = rgbOut[0];
      g = rgbOut[1];
      b = rgbOut[2];
      break;
    }
    case '3': {
      r = 70;
      g = 110;
      b = 160;
      if (fr(u * 6) < 0.08 || fr(hz * 6) < 0.08) {
        r = 40;
        g = 60;
        b = 90;
      } else if (fr(u * 3 + hz) < 0.15) {
        r = 120;
        g = 170;
        b = 220;
      }
      break;
    }
    case '4': {
      r = 205;
      g = 175;
      b = 115;
      if (hz > 0.55 && hz < 0.7) {
        if (fr(u * 8) < 0.5) {
          r = 200;
          g = 40;
          b = 40;
        } else {
          r = 240;
          g = 240;
          b = 240;
        }
      } else if (hz < 0.5 && hz > 0.12 && fr(u * 2) > 0.1 && fr(u * 2) < 0.9) {
        r = 90;
        g = 130;
        b = 160;
      } else if (hz > 0.7) {
        rgbOut[0] = r;
        rgbOut[1] = g;
        rgbOut[2] = b;
        windowBlock(u, hz, mx, my, 1.0, 1.05);
        r = rgbOut[0];
        g = rgbOut[1];
        b = rgbOut[2];
      }
      break;
    }
    case 'D': {
      r = 220;
      g = 215;
      b = 200;
      if (hz < 0.2) {
        r = 190;
        g = 40;
        b = 40;
      } else if (hz < 0.6 && fr(u * 3) > 0.1 && fr(u * 3) < 0.9) {
        r = 235;
        g = 235;
        b = 150;
      } else if (hz > 0.65 && hz < 0.8) {
        if ((Math.floor(u * 12) + Math.floor(hz * 12)) & 1) {
          r = 20;
          g = 20;
          b = 20;
        } else {
          r = 245;
          g = 245;
          b = 245;
        }
      } else if (hz >= 0.8) {
        r = 200;
        g = 40;
        b = 40;
      }
      break;
    }
    case 'G': {
      r = 110;
      g = 115;
      b = 120;
      if (u > 0.15 && u < 0.85 && hz < 0.7) {
        r = 70;
        g = 75;
        b = 80;
        if (fr(hz * 10) < 0.15) {
          r = 50;
          g = 55;
          b = 60;
        }
      } else if (hz > 0.85) {
        if (fr(u * 6 + hz * 6) < 0.5) {
          r = 240;
          g = 200;
          b = 30;
        } else {
          r = 30;
          g = 30;
          b = 30;
        }
      }
      break;
    }
    case 'B': {
      r = 225;
      g = 220;
      b = 205;
      if (hz > 1.25) {
        r = 200;
        g = 170;
        b = 60;
      } else if (u > 0.4 && u < 0.6 && hz < 0.6) {
        r = 60;
        g = 40;
        b = 20;
      } else if (fr(u * 5) < 0.22) {
        r = 170;
        g = 165;
        b = 150;
      }
      break;
    }
    case 'P': {
      r = 60;
      g = 80;
      b = 150;
      if (hz > 0.5 && hz < 0.6) {
        r = 240;
        g = 240;
        b = 250;
      } else {
        rgbOut[0] = r;
        rgbOut[1] = g;
        rgbOut[2] = b;
        windowBlock(u, hz, mx, my, 1.0, 1.05);
        r = rgbOut[0];
        g = rgbOut[1];
        b = rgbOut[2];
      }
      break;
    }
    case 'W': {
      r = 150;
      g = 100;
      b = 60;
      if (fr(u * 10) < 0.5) {
        r = 130;
        g = 85;
        b = 50;
      }
      if (u > 0.3 && u < 0.7 && hz < 0.7) {
        r = 90;
        g = 90;
        b = 95;
      }
      break;
    }
    case 'T': {
      r = 45;
      g = 125;
      b = 55;
      if (fr(u * 5 + hz * 7) < 0.3) {
        r = 30;
        g = 95;
        b = 40;
      }
      break;
    }
    default: {
      r = 95;
      g = 95;
      b = 100;
      if (fr(u * 4) < 0.05) {
        r = 70;
        g = 70;
        b = 75;
      }
      break;
    }
  }

  if (hotelFloor(s) && t === 'J' && mx === 24 && my === 12 && hz > 0.6) {
    r = 35;
    g = 38;
    b = 34;
    if (u > 0.4 && u < 0.72 && hz < 0.75) {
      r = 179;
      g = 172;
      b = 151;
    }
  }
  if (t >= '1' && t <= '4') {
    if (hz < 0.12) {
      r = 99;
      g = 94;
      b = 87;
    } else if (hz > wallHeight(t) - 0.14) {
      r = 158;
      g = 149;
      b = 135;
    } else if (t === '4' && hz < 0.83) {
      const post = u < 0.12 || u > 0.88;
      const glass = !post && hz > 0.25 && hz < 0.62;
      r = glass ? 55 : post ? 131 : 85;
      g = glass ? 79 : post ? 119 : 57;
      b = glass ? 88 : post ? 102 : 47;
      if (glass && Math.abs(u - 0.5) < 0.035) {
        r = 118;
        g = 107;
        b = 90;
      }
    }
  }
  if (t === 'W') {
    const loading = u > 0.15 && u < 0.85 && hz < 1.04;
    const seam = loading ? fr(hz * 13) < 0.14 : fr(u * 8) < 0.08;
    r = loading ? 89 : 122;
    g = loading ? 99 : 128;
    b = loading ? 104 : 126;
    if (seam) {
      r -= 19;
      g -= 19;
      b -= 19;
    }
    if (hz > 2.3) {
      r = 80;
      g = 86;
      b = 87;
    }
  }
  rgbOut[0] = r;
  rgbOut[1] = g;
  rgbOut[2] = b;
}

function floorColor(s: PortCityState, fx: number, fy: number) {
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  if (s.indoors >= 0) {
    const style = VENUES[s.indoors].style;
    const grain = ((((fx * 31) | 0) * 7) ^ (((fy * 39) | 0) * 13)) & 7;
    if (hotelFloor(s)) {
      const border = fr(fx * 0.5) < 0.035 || fr(fy * 0.5) < 0.035;
      let r = (border ? 148 : 111) + grain;
      let g = (border ? 100 : 44) + grain;
      let b = (border ? 59 : 49) + grain;
      if (fx > 22.18 && fx < 24.82 && fy > 12.15 && fy < 15.8) {
        const hem = fx < 22.3 || fx > 24.7 || fy < 12.28 || fy > 15.67;
        r = (hem ? 170 : 54) + grain;
        g = (hem ? 134 : 87) + grain;
        b = (hem ? 82 : 81) + grain;
      }
      rgbOut[0] = r;
      rgbOut[1] = g;
      rgbOut[2] = b;
    } else if (style === 5 && s.level === 0) {
      const runner = fx > 4 && fx < 7 && fy > 3;
      const edge = runner && (fx < 4.13 || fx > 6.87);
      const seam = fr(fx) < 0.027 || fr(fy) < 0.027;
      rgbOut[0] = (edge ? 181 : runner ? 53 : seam ? 134 : 217) + grain;
      rgbOut[1] = (edge ? 139 : runner ? 79 : seam ? 122 : 201) + grain;
      rgbOut[2] = (edge ? 78 : runner ? 75 : seam ? 110 : 172) + grain;
    } else if (style === 0 || style === 4 || style === 5) {
      const plank = (fy * 4) | 0;
      const seam = fr(fy * 4) < 0.047 || fr(fx * 0.5 + plank * 0.37) < 0.025;
      const tone = ((plank * 11) & 15) + grain;
      rgbOut[0] = seam ? 76 : 145 + tone;
      rgbOut[1] = seam ? 51 : 101 + tone;
      rgbOut[2] = seam ? 34 : 65 + tone;
    } else {
      const grout = fr(fx * 2) < 0.045 || fr(fy * 2) < 0.045;
      const tone = (((((fx * 2) | 0) + ((fy * 2) | 0)) & 1) * 12) + grain;
      rgbOut[0] = grout ? 85 : 157 + tone;
      rgbOut[1] = grout ? 88 : 160 + tone;
      rgbOut[2] = grout ? 90 : 156 + tone;
    }
    return;
  }
  const aggregate = ((((fx * 19) | 0) * 13) ^ (((fy * 19) | 0) * 7)) & 7;
  let r = 58 + aggregate;
  let g = 59 + aggregate;
  let b = 63 + aggregate;
  if (ix <= 0 || iy <= 0 || ix >= CITY_SIZE - 1 || iy >= CITY_SIZE - 1) {
    rgbOut[0] = r;
    rgbOut[1] = g;
    rgbOut[2] = b;
    return;
  }
  if (cityPark(ix, iy) && !harbour(ix, iy) && (ix & 7) >= 3 && (iy & 7) >= 3) {
    const path = (ix & 7) === 3 || (iy & 7) === 3 || (ix & 7) === 5 || (iy & 7) === 5;
    const grain = (Math.floor(fx * 12) ^ Math.floor(fy * 12)) & 7;
    rgbOut[0] = path ? 183 + grain : 45 + grain;
    rgbOut[1] = path ? 165 + grain : 124 + grain;
    rgbOut[2] = path ? 134 + grain : 66 + grain;
    return;
  }
  if (harbour(ix, iy)) {
    if (pier(ix, iy)) {
      r = 145;
      g = 100;
      b = 55;
      if (fr(fx * 3) < 0.08) {
        r = 80;
        g = 55;
        b = 30;
      }
    } else {
      const wave = Math.sin(fx * 3 + fy * 2 + s.uptimeMs * 0.0015);
      const crest = wave > 0.91;
      r = crest ? 62 : 22;
      g = (crest ? 157 : 112) + Math.floor(wave * 10);
      b = (crest ? 195 : 166) + Math.floor(wave * 12);
    }
    rgbOut[0] = r;
    rgbOut[1] = g;
    rgbOut[2] = b;
    return;
  }
  if (footpath(ix, iy)) {
    r = 165;
    g = 160;
    b = 150;
    if (fr(fx) < 0.06 || fr(fy) < 0.06) {
      r = 105;
      g = 105;
      b = 100;
    }
    rgbOut[0] = r;
    rgbOut[1] = g;
    rgbOut[2] = b;
    return;
  }
  const sx = ix & 7;
  const sy = iy & 7;
  if (sx >= 4 && sy >= 4) {
    rgbOut[0] = 50 + ((ix + iy) & 1) * 8;
    rgbOut[1] = 125;
    rgbOut[2] = 55;
    return;
  }
  const lx = fx - (ix - sx);
  const ly = fy - (iy - sy);
  if (sx < 4 && sy < 4) {
    const nearX = lx > 0.18 && lx < 0.66;
    const farX = lx > 3.34 && lx < 3.82;
    const nearY = ly > 0.18 && ly < 0.66;
    const farY = ly > 3.34 && ly < 3.82;
    if (
      ((nearY || farY) && lx > 0.73 && lx < 3.27 && fr(lx * 2.5) < 0.55) ||
      ((nearX || farX) && ly > 0.73 && ly < 3.27 && fr(ly * 2.5) < 0.55)
    ) {
      r = 211;
      g = 209;
      b = 196;
    }
  }
  if (sx < 4 && sy >= 4) {
    const o = Math.abs(lx - 2.0);
    if (o > 1.85) {
      rgbOut[0] = rgbOut[1] = rgbOut[2] = 150;
      return;
    }
    if (o < 0.05 && (Math.floor(fy * 2) & 1)) {
      r = 235;
      g = 200;
      b = 40;
    }
  } else if (sy < 4 && sx >= 4) {
    const o = Math.abs(ly - 2.0);
    if (o > 1.85) {
      rgbOut[0] = rgbOut[1] = rgbOut[2] = 150;
      return;
    }
    if (o < 0.05 && (Math.floor(fx * 2) & 1)) {
      r = 235;
      g = 200;
      b = 40;
    }
  }
  rgbOut[0] = r;
  rgbOut[1] = g;
  rgbOut[2] = b;
}

// ===================== ENTITIES & MOVEMENT =====================
function moveBy(s: PortCityState, pos: { x: number; y: number }, dx: number, dy: number, m: number, vehicle = false): boolean {
  const pass = vehicle ? carFreeAt : freeAt;
  let bl = false;
  const nx = pos.x + dx;
  if (pass(s, nx + (dx > 0 ? m : -m), pos.y)) pos.x = nx;
  else if (dx !== 0) bl = true;
  const ny = pos.y + dy;
  if (pass(s, pos.x, ny + (dy > 0 ? m : -m))) pos.y = ny;
  else if (dy !== 0) bl = true;
  return bl;
}

function movePlayerBy(s: PortCityState, dx: number, dy: number, m: number, vehicle = false): boolean {
  const pass = vehicle ? carFreeAt : freeAt;
  let bl = false;
  const nx = s.px + dx;
  if (pass(s, nx + (dx > 0 ? m : -m), s.py)) s.px = nx;
  else if (dx !== 0) bl = true;
  const ny = s.py + dy;
  if (pass(s, s.px, ny + (dy > 0 ? m : -m))) s.py = ny;
  else if (dy !== 0) bl = true;
  return bl;
}

function spawnNear(s: PortCityState, entityIndex: number, minD: number, maxD: number) {
  const e = s.ents[entityIndex];
  for (let k = 0; k < 40; k++) {
    const ang = rnd() * 2 * Math.PI;
    const d = minD + rnd() * (maxD - minD);
    const x = s.px + Math.cos(ang) * d;
    const y = s.py + Math.sin(ang) * d;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (ix < 1 || iy < 1 || ix >= CITY_SIZE - 1 || iy >= CITY_SIZE - 1 || tile(s, ix, iy) !== '.') continue;
    if (harbour(ix, iy)) continue;
    const sx = ix & 7;
    const sy = iy & 7;
    if (e.kind === PED) {
      if (!footpath(ix, iy)) continue;
      e.x = ix + 0.2 + rnd() * 0.6;
      e.y = iy + 0.2 + rnd() * 0.6;
      e.a = rnd() * 2 * Math.PI;
      e.t = rnd() * 2;
      e.spd = 0.5 + rnd() * 0.6;
    } else {
      if (!(sx < 4 || sy < 4) || ix < 8 || iy < 8) continue;
      let dir: number;
      if (sx < 4 && sy >= 4) dir = rnd() < 0.5 ? 1 : 3;
      else if (sy < 4 && sx >= 4) dir = rnd() < 0.5 ? 0 : 2;
      else dir = Math.floor(rnd() * 4) & 3;
      e.dir = dir;
      if (DX4[dir] !== 0) {
        e.y = (iy & ~7) + (dir === 0 ? 3.0 : 1.0);
        e.x = ix + 0.5;
      } else {
        e.x = (ix & ~7) + (dir === 1 ? 1.0 : 3.0);
        e.y = iy + 0.5;
      }
      if (!carFreeAt(s, e.x, e.y)) continue;
      e.spd = 2.6 + rnd() * 1.4;
      e.parked = e.kind === CAR && rnd() < 0.3;
      e.a = (dir * Math.PI) / 2;
    }
    e.alive = true;
    e.lastTx = -1;
    e.lastTy = -1;
    return;
  }
  e.alive = false;
  e.t = 0.5;
}

function updatePed(s: PortCityState, idx: number, dt: number) {
  const e = s.ents[idx];
  e.t -= dt;
  if (e.t <= 0) {
    e.a = rnd() * 2 * Math.PI;
    e.t = 1 + rnd() * 3;
    e.spd = rnd() < 0.3 ? 0 : 0.5 + rnd() * 0.6;
  }
  const nx = e.x + Math.cos(e.a) * e.spd * dt;
  const ny = e.y + Math.sin(e.a) * e.spd * dt;
  if (!footpath(Math.floor(nx), Math.floor(ny))) {
    e.a += Math.PI / 2;
    e.t = 0;
    return;
  }
  if (moveBy(s, e, nx - e.x, ny - e.y, 0.15)) e.t = 0;
}

function updateCar(s: PortCityState, idx: number, dt: number) {
  const e = s.ents[idx];
  if (e.parked) return;
  const d = e.dir;
  if (!freeAt(s, e.x + DX4[d] * 0.8, e.y + DY4[d] * 0.8)) {
    const tryR = [1, 3, 2];
    for (let i = 0; i < 3; i++) {
      const nd = (d + tryR[i]) & 3;
      if (freeAt(s, e.x + DX4[nd] * 0.8, e.y + DY4[nd] * 0.8)) {
        e.dir = nd;
        break;
      }
    }
    return;
  }
  e.x += DX4[d] * e.spd * dt;
  e.y += DY4[d] * e.spd * dt;
  const k = Math.min(1.0, 5 * dt);
  if (DX4[d] !== 0) {
    const ty = (Math.floor(e.y) & ~7) + (d === 0 ? 3.0 : 1.0);
    if (freeAt(s, e.x, ty)) e.y += (ty - e.y) * k;
  } else {
    const tx = (Math.floor(e.x) & ~7) + (d === 1 ? 1.0 : 3.0);
    if (freeAt(s, tx, e.y)) e.x += (tx - e.x) * k;
  }
  const tx = Math.floor(e.x);
  const ty = Math.floor(e.y);
  if (tx !== e.lastTx || ty !== e.lastTy) {
    e.lastTx = tx;
    e.lastTy = ty;
    if ((tx & 7) < 4 && (ty & 7) < 4 && rnd() < 0.4) {
      const nd = (e.dir + (rnd() < 0.5 ? 1 : 3)) & 3;
      if (freeAt(s, e.x + DX4[nd] * 1.6, e.y + DY4[nd] * 1.6)) e.dir = nd;
    }
  }
}

function updateCop(s: PortCityState, idx: number, dt: number) {
  const e = s.ents[idx];
  if (s.wanted <= 0) {
    e.spd = 3.2;
    e.parked = false;
    updateCar(s, idx, dt);
    return;
  }
  const dx = s.px - e.x;
  const dy = s.py - e.y;
  const d = Math.sqrt(dx * dx + dy * dy) + 1e-4;
  e.a = Math.atan2(dy, dx);
  const k = Math.round(e.a / (Math.PI / 2));
  e.dir = ((k % 4) + 4) % 4;
  const sp = d > 1.2 ? 3.8 + s.wanted * 0.7 : 0;
  e.spd = sp;
  moveBy(s, e, (dx / d) * sp * dt, (dy / d) * sp * dt, 0.3, true);
  if (d < 0.95 && s.hurtT <= 0) {
    s.health -= s.inCar ? 6 : 10;
    s.hurtT = 0.6;
  }
}

function updateEnts(s: PortCityState, dt: number) {
  for (let i = 0; i < NE; i++) {
    const e = s.ents[i];
    if (!e.alive) {
      e.t -= dt;
      if (e.t <= 0) spawnNear(s, i, 9, 16);
      continue;
    }
    let dx = e.x - s.px;
    let dy = e.y - s.py;
    if (dx * dx + dy * dy > 26 * 26) {
      if (e.kind === COP && s.wanted > 0) spawnNear(s, i, 16, 22);
      else spawnNear(s, i, 9, 16);
      continue;
    }
    if (e.kind === PED) updatePed(s, i, dt);
    else if (e.kind === CAR) updateCar(s, i, dt);
    else updateCop(s, i, dt);

    dx = e.x - s.px;
    dy = e.y - s.py;
    const d = Math.sqrt(dx * dx + dy * dy) + 1e-4;
    if (e.kind === PED) {
      if (s.inCar && Math.abs(s.speed) > 2.0 && d < 0.8) {
        e.alive = false;
        e.t = 3;
        if (s.wantedCool <= 0) {
          if (s.wanted < 3) s.wanted++;
          s.wantedCool = 3;
        }
      }
    } else if (d < 0.85) {
      if (s.inCar) {
        if (Math.abs(s.speed) > 1.0) {
          s.speed *= -0.3;
          if (s.hurtT <= 0 && e.kind === CAR) {
            s.health -= 4;
            s.hurtT = 0.5;
          }
        }
        const nx = s.px - (dx / d) * 0.12;
        const ny = s.py - (dy / d) * 0.12;
        if (carFreeAt(s, nx, ny)) {
          s.px = nx;
          s.py = ny;
        }
      } else if (e.kind === CAR && e.spd > 1.0 && !e.parked && d < 0.7 && s.hurtT <= 0) {
        s.health -= 12;
        s.hurtT = 0.7;
      }
    }
  }
}

// ===================== STORY & INTERACTIONS =====================
function openDialog(s: PortCityState, t: string) {
  s.dlg = t;
  s.state = ST_DIALOG;
  s.sceneStart = s.uptimeMs;
  s.serialQueue.push(`DIALOG: ${t.replace(/\|/g, ' ')}`);
}

function missionTarget(s: PortCityState): { ok: boolean; tx: number; ty: number } {
  if (!s.storyMode) return { ok: false, tx: 0, ty: 0 };
  if (s.mission === 20) return { ok: true, tx: 106.5, ty: 61.5 };
  const venue =
    s.mission === 21 ? 7 : s.mission === 1 ? 3 : s.mission >= 13 && s.mission <= 17 ? s.mission - 3 : -1;
  if (venue < 0) return { ok: false, tx: 0, ty: 0 };
  return { ok: true, tx: VENUES[venue].bx * 8 + 5.5, ty: VENUES[venue].by * 8 + 3.4 };
}

function missionText(s: PortCityState): string {
  if (!s.storyMode) return 'FREE MODE - EXPLORE THE PORT';
  switch (s.mission) {
    case 20:
      return Math.abs(s.px - 106.5) < 1.6 && Math.hypot(s.px - 106.5, s.py - 61.5) < 1.6
        ? '5: ENTER TAXI'
        : 'FIND THE TAXI STAND';
    case 21: return 'CHECK IN AT SUNSET HOTEL';
    case 22: return 'FLOOR 2 - FIND ROOM 15';
    case 23: return 'CHAPTER 1 - PART 1 COMPLETE';
    case 1: return 'ASK THE LOCAL POLICE';
    case 13: return 'MEET MAYA AT EASTSIDE CAFE';
    case 14: return 'FIND REED AT RIVER WATCH';
    case 15: return 'MEET THE MOTOR CLUB';
    case 16: return 'COMPARE NOTES AT THE OFFICES';
    case 17: return 'MEET THE RIVERSIDE CREW';
    default: return 'CHAPTER ONE COMPLETE';
  }
}

function updateMission(s: PortCityState) {
  if (!s.storyMode || s.mission !== 1) return;
  const mt = missionTarget(s);
  if (mt.ok && Math.hypot(mt.tx - s.px, mt.ty - s.py) < 1.8) {
    s.mission = 13;
    openDialog(
      s,
      'OFFICER: THE GOVERNMENT IS|AFTER THEM. BUT HERE? MOST OF|US ARE AFRAID. SOME WEAR THEIR|COLORS UNDER THE BADGE.|FIND MAYA AT EASTSIDE CAFE.'
    );
  }
}

function respawnAll(s: PortCityState) {
  for (let i = 0; i < NE; i++) {
    s.ents[i].alive = false;
    spawnNear(s, i, 4, 18);
  }
}

function newGame(s: PortCityState) {
  s.indoors = -1;
  s.level = 0;
  s.liftOpen = false;
  s.seated = false;
  s.foodMenu = false;
  s.px = 1.5;
  s.py = 11.5;
  s.pa = -Math.PI / 2;
  s.speed = 0;
  s.inCar = false;
  s.health = 100;
  s.money = 20;
  s.wanted = 0;
  s.mission = 1;
  s.hurtT = 0;
  s.wantedCool = 0;
  s.loseT = 0;
  s.regenAcc = 0;
  respawnAll(s);
  s.taxiWaiting = s.phoneOpen = s.bedSeated = s.bathOpen = false;
  s.hotelKey = false;
  s.tvOpen = false;
  s.room15Open = false;
  s.channel = 0;
  s.prologue = s.storyMode ? 0 : -1;
  if (s.storyMode) {
    s.mission = 20;
    openDialog(s, OPENING_LINES[0]);
  } else {
    s.state = ST_PLAY;
  }
}

function tryEnterCar(s: PortCityState) {
  let best = -1;
  let bd = 1.8;
  for (let i = 0; i < NE; i++) {
    if (s.ents[i].kind !== CAR || !s.ents[i].alive) continue;
    const dx = s.ents[i].x - s.px;
    const dy = s.ents[i].y - s.py;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  if (best < 0) return;
  const e = s.ents[best];
  s.inCar = true;
  s.carCol = e.col;
  s.speed = 0;
  s.px = e.x;
  s.py = e.y;
  s.pa = (e.dir * Math.PI) / 2;
  e.alive = false;
  e.t = 4;
}

function exitCar(s: PortCityState) {
  let slot = -1;
  for (let i = 0; i < NE; i++) {
    if (s.ents[i].kind === CAR && !s.ents[i].alive) {
      slot = i;
      break;
    }
  }
  if (slot < 0) {
    let bd = -1;
    for (let i = 0; i < NE; i++) {
      if (s.ents[i].kind === CAR) {
        const dx = s.ents[i].x - s.px;
        const dy = s.ents[i].y - s.py;
        const d = dx * dx + dy * dy;
        if (d > bd) {
          bd = d;
          slot = i;
        }
      }
    }
  }
  const e = s.ents[slot];
  e.x = s.px;
  e.y = s.py;
  e.col = s.carCol;
  e.alive = true;
  e.parked = true;
  e.spd = 0;
  e.dir = ((Math.round(s.pa / (Math.PI / 2)) % 4) + 4) % 4;
  const ox = -Math.sin(s.pa) * 0.9;
  const oy = Math.cos(s.pa) * 0.9;
  if (freeAt(s, s.px + ox, s.py + oy)) {
    s.px += ox;
    s.py += oy;
  } else if (freeAt(s, s.px - ox, s.py - oy)) {
    s.px -= ox;
    s.py -= oy;
  }
  s.inCar = false;
  s.speed = 0;
}

function nearbyDoor(s: PortCityState): number {
  if (s.inCar || s.indoors >= 0) return -1;
  for (let i = 0; i < VENUES.length; i++) {
    const dx = VENUES[i].bx * 8 + 5.5;
    const dy = VENUES[i].by * 8 + 3.4;
    if (Math.abs(s.px - dx) < 0.85 && Math.abs(s.py - dy) < 0.85) return i;
  }
  return -1;
}

function useDoor(s: PortCityState): boolean {
  if (s.inCar) return false;
  if (s.indoors >= 0) {
    if (s.level === 0 && Math.abs(s.px - 5.5) < 1.3 && s.py > 9.0) {
      s.indoors = -1;
      s.px = s.outsideX;
      s.py = s.outsideY;
      s.pa = s.outsideA;
      s.speed = 0;
      return true;
    }
  } else {
    const i = nearbyDoor(s);
    if (i >= 0) {
      s.outsideX = s.px;
      s.outsideY = s.py;
      s.outsideA = s.pa;
      s.indoors = i;
      s.level = 0;
      s.px = 5.5;
      s.py = 9.8;
      s.pa = -Math.PI / 2;
      s.speed = 0;
      s.serialQueue.push(`ENTERED ${VENUES[i].name}`);
      return true;
    }
  }
  return false;
}

function atLift(s: PortCityState): boolean {
  return (
    s.indoors >= 0 &&
    levels(s) > 1 &&
    (hotelFloor(s) ? Math.abs(s.px - 9.5) < 1.2 : s.px > 8.5) &&
    Math.abs(s.py - 8.5) < 0.85
  );
}

function occupants(s: PortCityState): Resident[] {
  if (s.indoors >= 10 && s.level === 0) return EAST_GUESTS[s.indoors - 10];
  if (dining(s)) return DINING_GUESTS;
  if (hotelFloor(s)) return [];
  if ((s.indoors === 7 || s.indoors === 14) && s.level === 1) return ROOM_GUESTS;
  if ((s.indoors === 6 || s.indoors === 13) && s.level) return OFFICE_WORKERS;
  if (s.level) return UPPER_RES;
  if (s.indoors === 2) return BANK_RES;
  if (s.indoors === 6) return LOBBY_RES;
  return GUESTS_RES[s.indoors] || [];
}

function residentPose(s: PortCityState, r: Resident, i: number): Resident {
  if (i === 0) return r;
  const phase = s.uptimeMs * 0.0015 + i * 2.1;
  const dx = 0.65 * Math.sin(phase);
  const dy = 0.4 * Math.sin(phase * 0.7);
  let rx = r.x;
  let ry = r.y;
  if (freeAt(s, rx + dx, ry) && freeAt(s, rx + dx * 0.5, ry)) rx += dx;
  if (freeAt(s, rx, ry + dy) && freeAt(s, rx, ry + dy * 0.5)) ry += dy;
  return { x: rx, y: ry, outfit: r.outfit, speech: r.speech };
}

function nearbyResident(s: PortCityState): Resident | null {
  if (s.indoors < 0) return null;
  const r = occupants(s);
  let best: Resident | null = null;
  let limit = 2.3;
  for (let i = 0; i < r.length; i++) {
    const q = residentPose(s, r[i], i);
    const dx = q.x - s.px;
    const dy = q.y - s.py;
    const d = Math.hypot(dx, dy);
    if (d < limit && d > 0.01 && dx * Math.cos(s.pa) + dy * Math.sin(s.pa) > 0.63 * d) {
      limit = d;
      best = r[i];
    }
  }
  return best;
}

function tableNear(s: PortCityState): { ok: boolean; x: number; y: number } {
  if (!dining(s)) return { ok: false, x: 0, y: 0 };
  let best = 1.8;
  let rx = 0;
  let ry = 0;
  for (const tx of [3.5, 7.5]) {
    for (const ty of [5.5, 8.5]) {
      const dx = tx - s.px;
      const dy = ty - s.py;
      const d = Math.hypot(dx, dy);
      if (d < best && dx * Math.cos(s.pa) + dy * Math.sin(s.pa) > 0.4 * d) {
        best = d;
        rx = tx;
        ry = ty;
      }
    }
  }
  return { ok: best < 1.8, x: rx, y: ry };
}

function canSit(s: PortCityState): boolean {
  return tableNear(s).ok;
}

function sitDown(s: PortCityState): boolean {
  const res = tableNear(s);
  if (!res.ok) return false;
  s.standX = s.px;
  s.standY = s.py;
  s.standA = s.pa;
  s.px = res.x + (s.px < res.x ? -1 : 1) * 0.86;
  s.py = res.y;
  s.pa = s.px < res.x ? 0 : Math.PI;
  s.seated = true;
  s.foodMenu = false;
  s.orderItem = -1;
  s.waiterAt = s.uptimeMs + 950;
  return true;
}

function standUp(s: PortCityState) {
  s.px = s.standX;
  s.py = s.standY;
  s.pa = s.standA;
  s.seated = false;
  s.foodMenu = false;
}

function facingGuestDoor(s: PortCityState): number {
  if (!hotelFloor(s) || s.py < 6 || s.py >= 12) return 0;
  const dy = Math.sin(s.pa);
  if (Math.abs(dy) < 0.25) return 0;
  const y = dy > 0 ? 11 : 6;
  const d = (y + (dy > 0 ? 0.0 : 1.0) - s.py) / dy;
  if (d < 0 || d > 2.5) return 0;
  return guestDoorNumber(Math.floor(s.px + d * Math.cos(s.pa)), y);
}

function updatePlayer(s: PortCityState, dt: number, jx: number, jy: number, actEdge: boolean, activeKey: string | null) {
  const k = (ch: string) => activeKey === ch;
  let fwd = -jy;
  if (k('2')) fwd += 1;
  if (k('8')) fwd -= 1;
  if (fwd > 1) fwd = 1;
  if (fwd < -1) fwd = -1;
  let turn = jx;
  if (k('4')) turn -= 1;
  if (k('6')) turn += 1;
  let strafe = 0;
  if (k('1')) strafe -= 1;
  if (k('3')) strafe += 1;

  if (!s.inCar) {
    s.pa += turn * 2.3 * dt;
    const dx = (Math.cos(s.pa) * fwd - Math.sin(s.pa) * strafe) * 2.4 * dt;
    const dy = (Math.sin(s.pa) * fwd + Math.cos(s.pa) * strafe) * 2.4 * dt;
    movePlayerBy(s, dx, dy, 0.2);

    if (s.storyMode && s.mission === 22 && hotelFloor(s) && s.room15Open && s.px > 21 && s.px < 25 && s.py >= 12 && s.py < 17) {
      s.mission = 23;
      openDialog(s, 'ROOM 15. MADE IT TO SUNSET.|THE RED HAND HAS THE DRIVE.|CHAPTER 1 - PART 1 COMPLETE.');
      return;
    }
    if (actEdge && hotelFloor(s)) {
      if (Math.hypot(s.px - 23.5, s.py - 11.5) < 1.45 && (s.room15Open || s.py >= 12 || facingGuestDoor(s) === 15)) {
        if (!s.storyMode || s.hotelKey) {
          if (Math.floor(s.py) !== 11) s.room15Open = !s.room15Open;
        } else {
          openDialog(s, 'CHECK IN AT RECEPTION FIRST.');
        }
        return;
      }
      if (s.px >= 21 && s.px < 25 && s.py >= 12 && s.py < 17) {
        if (Math.hypot(s.px - 23.5, s.py - 15.5) < 1.25 && Math.floor(s.py) !== 15) {
          s.bathOpen = !s.bathOpen;
          return;
        }
        if (Math.hypot(s.px - 24.5, s.py - 12.5) < 1.35) {
          s.phoneOpen = true;
          return;
        }
        if (Math.hypot(s.px - 21.5, s.py - 13.5) < 1.35) {
          s.bedSeated = s.tvOpen = true;
          return;
        }
        if (Math.hypot(s.px - 21.5, s.py - 16.5) < 1.4) {
          s.tvOpen = true;
          return;
        }
      }
      if (facingGuestDoor(s)) {
        openDialog(s, 'THIS GUEST ROOM IS LOCKED.');
        return;
      }
    }
    if (actEdge && !useDoor(s)) {
      if (atLift(s)) s.liftOpen = true;
      else if (sitDown(s)) {
        // sat at table
      } else {
        const r = nearbyResident(s);
        if (r) {
          if (s.storyMode && s.mission === 21 && s.indoors === 7 && s.level === 0 && r === GUESTS_RES[7][0]) {
            s.hotelKey = true;
            s.mission = 22;
            openDialog(s, 'RECEPTION: WELCOME TO SUNSET.|HERE IS YOUR KEY. ROOM 15.|TAKE THE LIFT TO FLOOR 2.');
          } else if (
            s.storyMode &&
            s.mission >= 13 &&
            s.mission <= 17 &&
            s.indoors === s.mission - 3 &&
            s.level === 0 &&
            r === EAST_GUESTS[s.indoors - 10][0]
          ) {
            s.mission++;
            s.money += 200;
            openDialog(s, r.speech);
          } else if (s.indoors >= 10 && s.level === 0 && r === EAST_GUESTS[s.indoors - 10][0]) {
            openDialog(s, 'WELCOME TO EASTSIDE.|GOOD TO SEE YOU, JACK.');
          } else {
            openDialog(s, r.speech);
          }
        } else if (s.indoors < 0) {
          tryEnterCar(s);
        }
      }
    }
  } else {
    const targetSpeed = fwd * (fwd >= 0 ? 9.0 : 3.0);
    const rate = s.speed * targetSpeed < 0 || Math.abs(targetSpeed) < Math.abs(s.speed) ? 12.0 : 7.0;
    const step = rate * dt;
    if (s.speed < targetSpeed) s.speed = Math.min(targetSpeed, s.speed + step);
    else s.speed = Math.max(targetSpeed, s.speed - step);
    let sf = s.speed / 4;
    if (sf > 1) sf = 1;
    if (sf < -1) sf = -1;
    s.pa += turn * 1.9 * dt * sf;
    const bl = movePlayerBy(s, Math.cos(s.pa) * s.speed * dt, Math.sin(s.pa) * s.speed * dt, 0.3, true);
    if (bl) {
      if (Math.abs(s.speed) > 3.5 && s.hurtT <= 0) {
        s.health -= Math.floor(Math.abs(s.speed));
        s.hurtT = 0.5;
      }
      s.speed *= -0.3;
    }
    if (actEdge && Math.abs(s.speed) < 2.5) exitCar(s);
  }
}

// ===================== RAYCASTING & RENDERING =====================
const rayOut = { side: 0, hx: 0, hy: 0, dist: 1e9 };

function castRay(s: PortCityState, rx: number, ry: number, fullOnly = false) {
  let mx = Math.floor(s.px);
  let my = Math.floor(s.py);
  const ddx = Math.abs(rx) < 1e-6 ? 1e30 : Math.abs(1.0 / rx);
  const ddy = Math.abs(ry) < 1e-6 ? 1e30 : Math.abs(1.0 / ry);
  let stepx: number;
  let stepy: number;
  let sdx: number;
  let sdy: number;
  if (rx < 0) {
    stepx = -1;
    sdx = (s.px - mx) * ddx;
  } else {
    stepx = 1;
    sdx = (mx + 1.0 - s.px) * ddx;
  }
  if (ry < 0) {
    stepy = -1;
    sdy = (s.py - my) * ddy;
  } else {
    stepy = 1;
    sdy = (my + 1.0 - s.py) * ddy;
  }
  let dist = 0;
  let side = 0;
  for (let i = 0; i < 64; i++) {
    if (sdx < sdy) {
      if (sdx > MAXD) {
        rayOut.dist = 1e9;
        return;
      }
      mx += stepx;
      side = 0;
      dist = sdx;
      sdx += ddx;
    } else {
      if (sdy > MAXD) {
        rayOut.dist = 1e9;
        return;
      }
      my += stepy;
      side = 1;
      dist = sdy;
      sdy += ddy;
    }
    const t = tile(s, mx, my);
    if (t !== '.' && (!fullOnly || wallHeight(t) >= 1.7)) {
      rayOut.side = side;
      rayOut.hx = mx;
      rayOut.hy = my;
      rayOut.dist = dist;
      return;
    }
  }
  rayOut.dist = 1e9;
}

function renderWorld(s: PortCityState, fb: Uint16Array) {
  const { rdx, rdy, rcs, lowTop, lowBottom, backDepth, zbuf } = s;

  for (let c = 0; c < NC; c++) {
    const off = ((c + 0.5) / NC - 0.5) * FOV;
    const ang = s.pa + off;
    rdx[c] = Math.cos(ang);
    rdy[c] = Math.sin(ang);
    rcs[c] = Math.cos(off);
  }

  // Sky & indoor ceiling
  for (let y = 0; y < H / 2; y++) {
    const t = Math.floor((y * 256) / (H / 2));
    const col = pack(92 + (((FOGR - 92) * t) >> 8), 160 + (((FOGG - 160) * t) >> 8), 224 + (((FOGB - 224) * t) >> 8));
    const row = y * W;
    if (s.indoors >= 0) {
      const d = (1.5 * CITY_PROJECTION) / (H / 2 - y);
      for (let c = 0; c < NC; c++) {
        const x = s.px + (rdx[c] * d) / rcs[c];
        const z = s.py + (rdy[c] * d) / rcs[c];
        const u = fr(x * 0.5);
        const v = fr(z * 0.5);
        const light = Math.abs(u - 0.5) < 0.27 && Math.abs(v - 0.5) < 0.16;
        const seam = u < 0.018 || v < 0.018;
        const cc = light ? pack(255, 239, 184) : seam ? pack(108, 104, 94) : pack(160, 154, 140);
        fb[row + c * 2] = fb[row + c * 2 + 1] = cc;
      }
      continue;
    }
    for (let i = 0; i < W; i++) fb[row + i] = col;
  }

  // Floor
  for (let y = H / 2; y < H; y++) {
    const rd = y === H / 2 ? 1000.0 : (CITY_PROJECTION * 0.5) / (y - H / 2);
    let t = rd / MAXD;
    if (t > 1) t = 1;
    const ti = Math.floor(t * t * 256);
    const row = y * W;
    for (let c = 0; c < NC; c++) {
      const k = rd / rcs[c];
      const fx = s.px + rdx[c] * k;
      const fy = s.py + rdy[c] * k;
      if (s.indoors < 0 && water(Math.floor(fx), Math.floor(fy))) {
        const wave = Math.sin((s.px + rdx[c] * k * 1.8) * 3 + (s.py + rdy[c] * k * 1.8) * 2 + s.uptimeMs * 0.0015);
        const crest = wave > 0.91;
        rgbOut[0] = crest ? 62 : 22;
        rgbOut[1] = (crest ? 157 : 112) + Math.floor(wave * 10);
        rgbOut[2] = (crest ? 195 : 166) + Math.floor(wave * 12);
      } else if (s.indoors < 0 && cityEdge(Math.floor(fx), Math.floor(fy))) {
        const grass = Math.sin(fx * 1.3 + fy * 0.7) + Math.sin(fy * 2.1 - fx * 0.6) > 0;
        rgbOut[0] = grass ? 99 : 85;
        rgbOut[1] = grass ? 132 : 118;
        rgbOut[2] = grass ? 77 : 68;
      } else {
        floorColor(s, fx, fy);
      }
      const col = pack(
        (rgbOut[0] * (256 - ti) + FOGR * ti) >> 8,
        (rgbOut[1] * (256 - ti) + FOGG * ti) >> 8,
        (rgbOut[2] * (256 - ti) + FOGB * ti) >> 8
      );
      fb[row + c * 2] = col;
      fb[row + c * 2 + 1] = col;
    }
  }

  // Continuous vertical timber edge of each raised pier deck
  for (let c = 0; c < NC && s.indoors < 0; c++) {
    const dx = Math.abs(rdx[c]) < 0.00001 ? 0.00001 : rdx[c];
    const dy = Math.abs(rdy[c]) < 0.00001 ? 0.00001 : rdy[c];
    for (let i = PIER_COUNT; i >= 0; i--) {
      const row = i === PIER_COUNT ? 64 : PIER_ROWS[i];
      const ax = (112 - s.px) / dx;
      const bx = ((i === PIER_COUNT ? 113 : 122) - s.px) / dx;
      const ay = (row - s.py) / dy;
      const by = ((i === PIER_COUNT ? PIER_ROWS[PIER_COUNT - 1] + 1 : row + 1) - s.py) / dy;
      const t = Math.max(Math.min(ax, bx), Math.min(ay, by));
      if (t < 0.08 || t > MAXD || t > Math.min(Math.max(ax, bx), Math.max(ay, by))) continue;
      const q = CITY_PROJECTION / (t * rcs[c]);
      const top = H / 2 + Math.floor(0.5 * q);
      const bottom = H / 2 + Math.floor(0.7 * q);
      const along = Math.min(ax, bx) > Math.min(ay, by) ? s.py + dy * t : s.px + dx * t;
      for (let y = Math.max(0, top); y < Math.min(bottom, H); y++) {
        const shade =
          y < top + q * 0.06
            ? pack(184, 134, 83)
            : fr(along * 2) < 0.08
              ? pack(79, 52, 31)
              : pack(119, 78, 46);
        fb[y * W + c * 2] = fb[y * W + c * 2 + 1] = shade;
      }
    }
  }

  // Walls (2-pass indoors for full walls then low furniture)
  for (let c = 0; c < NC; c++) {
    lowTop[c] = lowBottom[c] = 0;
    backDepth[c] = 1e9;
    for (let pass = 0; pass < (s.indoors >= 0 ? 2 : 1); pass++) {
      castRay(s, rdx[c], rdy[c], s.indoors >= 0 && pass === 0);
      const td = rayOut.dist;
      if (td >= MAXD) {
        zbuf[c] = 1e9;
        continue;
      }
      let d = td * rcs[c];
      if (d < 0.08) d = 0.08;
      zbuf[c] = d;
      if (pass === 0) backDepth[c] = d;
      const t = tile(s, rayOut.hx, rayOut.hy);
      const ppu = CITY_PROJECTION / d;
      const bottom = H / 2 + Math.floor(ppu * 0.5);
      const top = bottom - Math.floor(ppu * wallHeight(t));
      const wx = rayOut.side === 0 ? s.py + rdy[c] * td : s.px + rdx[c] * td;
      const u = wx - Math.floor(wx);
      const ft = d / MAXD;
      let ti = Math.floor(ft * ft * 256);
      if (ti > 256) ti = 256;
      const sh = rayOut.side ? 190 : 256;
      let y0 = Math.max(top, 0);
      const y1 = Math.min(bottom, H);
      if (pass === 1 && d < backDepth[c] && wallHeight(t) < 0.5) {
        const farX = (rayOut.hx + (rdx[c] > 0 ? 1 : 0) - s.px) / rdx[c];
        const farY = (rayOut.hy + (rdy[c] > 0 ? 1 : 0) - s.py) / rdy[c];
        const farD = Math.max(d, Math.min(farX, farY) * rcs[c]);
        const cap = Math.floor(H / 2) + Math.floor((CITY_PROJECTION * (0.5 - wallHeight(t))) / farD);
        const color = t === 'Y' ? pack(239, 225, 202) : t === 'L' ? pack(157, 103, 65) : pack(195, 155, 109);
        for (let y = Math.max(cap, 0); y < y0; y++) {
          fb[y * W + c * 2] = fb[y * W + c * 2 + 1] = color;
        }
        y0 = Math.max(cap, 0);
      }
      if (pass === 1) {
        lowTop[c] = y0;
        lowBottom[c] = y1;
      }
      for (let y = y0; y < y1; y++) {
        const hz = (bottom - y - 0.5) / ppu;
        wallTex(s, t, u, hz, rayOut.hx, rayOut.hy);
        const r = (rgbOut[0] * sh) >> 8;
        const g = (rgbOut[1] * sh) >> 8;
        const b = (rgbOut[2] * sh) >> 8;
        const col = pack(
          (r * (256 - ti) + FOGR * ti) >> 8,
          (g * (256 - ti) + FOGG * ti) >> 8,
          (b * (256 - ti) + FOGB * ti) >> 8
        );
        fb[y * W + c * 2] = col;
        fb[y * W + c * 2 + 1] = col;
      }
    }
  }
}

let vehicleView = 0;

function spritePix(s: PortCityState, kind: number, col: number, rel: number, v: number, y: number): number {
  const a = Math.abs(rel);
  let cr = PAL[col & 7][0];
  let cg = PAL[col & 7][1];
  let cb = PAL[col & 7][2];
  if (kind === CAR && col === 16) {
    cr = 236;
    cg = 182;
    cb = 43;
    if (v > 0.015 && v < 0.09 && a < 0.15) return v < 0.038 ? 0xfff0b0 : 0xeabb45;
  }
  switch (kind) {
    case PILE:
      if (v < 0.22) return -1;
      if (a < 0.11) return v > 0.77 ? 0x36443b : rel < 0 ? 0x806044 : 0x503827;
      if (v > 0.25 && v < 0.62 && Math.abs(a - (v - 0.25) * 0.88) < 0.047) return 0x725338;
      return -1;
    case BOAT:
      if (v > 0.62 && v < 0.98 && rel > -0.48 + (v - 0.62) * 0.32 && rel < 0.5 - (v - 0.62) * 0.68)
        return v > 0.89 ? 0x26373e : v < 0.68 ? 0xcab994 : col === 0 ? 0x913d2d : col === 1 ? 0x356456 : 0x354e6d;
      if (v > 0.36 && v <= 0.62 && rel > 0.03 && rel < 0.34)
        return v < 0.41 ? 0x716656 : v < 0.51 && a > 0.09 && a < 0.29 ? 0x42616e : 0xdbd1ba;
      if (v > 0.14 && v <= 0.36 && Math.abs(rel - 0.11) < 0.023) return 0x51483d;
      if (v > 0.48 && v < 0.62 && rel > -0.39 && rel < -0.12) return v < 0.54 ? 0xac864b : 0x62513b;
      return -1;
    case SEATED:
      if (v < 0.25 && a < 0.22) return v < 0.08 ? 0x352519 : col % 3 === 0 ? 0xa96d49 : 0xe6be96;
      if (v >= 0.25 && v < 0.7 && a < 0.4) return (cr << 16) | (cg << 8) | cb;
      if (v >= 0.7 && a < 0.43) return 0x28325a;
      return -1;
    case PED: {
      const skin = col % 3 === 0 ? 0xa96d49 : col % 3 === 1 ? 0xeac098 : 0xc38a62;
      if (v < 0.23 && a < 0.22) return v < 0.075 ? (col === 8 ? 0x223044 : 0x38271e) : skin;
      if (v >= 0.23 && v < 0.62) {
        if (a > 0.27 && a < 0.45) return v > 0.5 ? skin : (cr << 16) | (cg << 8) | cb;
        if (v > 0.56 && a <= 0.27 && col % 3 !== 1) return a < 0.065 ? 0xd5aa53 : 0x402919;
        if (a <= 0.27) {
          if (col >= 10 && v > 0.33 && v < 0.39) return 0xe8e2d4;
          if (col === 8 && a < 0.07) return 0xf4ecdd;
          if (col === 9 && v > 0.39 && v < 0.47) return 0xffc746;
          return (cr << 16) | (cg << 8) | cb;
        }
      }
      if (v >= 0.62 && a < 0.31 && a > 0.055)
        return v > 0.91
          ? 0x22212b
          : col % 4 === 0
            ? 0x303947
            : col % 4 === 1
              ? 0x416a91
              : col % 4 === 2
                ? 0x765640
                : 0x45654d;
      return -1;
    }
    case CAR:
    case COP: {
      const cop = kind === COP;
      const front = Math.cos(vehicleView) > 0;
      const model = cop || col === 16 ? 0 : col >> 3;
      if (model >= 1) {
        const side = Math.abs(Math.sin(vehicleView)) > 0.65;
        const u = Math.sin(vehicleView) > 0 ? rel : -rel;
        if (v > 0.73 && a < 0.46 && (side ? Math.abs(a - 0.33) < 0.1 : a > 0.29)) return v > 0.84 ? 0x292c34 : 0x111217;
        if (v > 0.59 && v < 0.76 && a < 0.48) {
          if (a > 0.32 && v < 0.68) return (side ? u > 0 : front) ? 0xfff0af : 0xf03834;
          return front && !side ? 0x505b65 : 0x343a43;
        }
        if (a < 0.47 && v < 0.6 && v > 0.08) {
          if (model === 3 && v > 0.16 && v < 0.37 && a < 0.42 && (side ? fr((rel + 0.5) * 6) > 0.14 : front))
            return 0x5b8899;
          if (model === 1 && !side && !front && v > 0.12 && v < 0.56) return fr(v * 37) < 0.22 ? 0x788591 : 0xb3bbc0;
          if (model === 3 && v > 0.48 && v < 0.55) return 0xcbc7aa;
          if (side && model === 1 && u < 0.08) return v > 0.15 && v < 0.54 ? 0xb3bbc0 : 0x737e88;
          if (v > 0.2 && v < 0.4 && a < 0.38 && (front || side)) return 0x648fa8;
          if (!front && !side && a < 0.02) return 0x39434a;
          return (cr << 16) | (cg << 8) | cb;
        }
        return -1;
      }
      const sideView = Math.abs(Math.sin(vehicleView)) > 0.65;
      if (sideView) {
        if (v > 0.7 && v < 0.98 && (Math.abs(rel - 0.32) < 0.1 || Math.abs(rel + 0.32) < 0.1))
          return v > 0.78 && v < 0.89 ? 0x777780 : 0x141418;
        if (v > 0.38 && v < 0.79 && a < 0.49) {
          if (col === 16 && v > 0.54 && v < 0.63 && a < 0.39)
            return ((Math.floor((rel + 0.5) * 24) + (v > 0.585 ? 1 : 0)) & 1) ? 0x302623 : 0xffe5a3;
          if (v > 0.66 && v < 0.7) return 0x303038;
          if (a < 0.03 && v < 0.62) return 0x303038;
          if (a > 0.43 && v < 0.53) return rel * Math.sin(vehicleView) > 0 ? 0xfff4bb : 0xdd2525;
          return cop ? 0xe6e6eb : (cr << 16) | (cg << 8) | cb;
        }
        if (v > 0.08 && v <= 0.38 && a < 0.27 + v * 0.25) {
          if (cop && v < 0.16) return ((Math.floor(s.uptimeMs / 150) & 1) !== 0) ? 0x2255ff : 0xff2222;
          if (v > 0.15 && a > 0.025 && a < 0.25) return 0x719db8;
          return cop ? 0xeeeeee : (cr << 16) | (cg << 8) | cb;
        }
        return -1;
      }
      if (v > 0.78 && a > 0.28 && a < 0.46) return 0x141414;
      if (v >= 0.4 && v < 0.85 && a < 0.5) {
        if (cop) return v > 0.6 && v < 0.75 ? 0x1e1e28 : 0xe6e6eb;
        if (v > 0.45 && v < 0.55 && a > 0.38) return front ? 0xfff1ac : 0xff2828;
        return (cr << 16) | (cg << 8) | cb;
      }
      if (v > (col === 16 ? 0.09 : 0.03) && v < 0.4 && a < 0.34) {
        if (cop && v < 0.1 && a < 0.2)
          return ((Math.floor(s.uptimeMs / 150) & 1) ^ (rel > 0 ? 1 : 0)) ? 0x0050ff : 0xff1e1e;
        if (v > 0.08 && a < 0.3) return 0x506e8c;
        return cop ? 0xe6e6eb : (cr << 16) | (cg << 8) | cb;
      }
      return -1;
    }
    default:
      if (y & 1) return -1;
      return a < 0.15 ? 0xfff08c : 0xffd83c;
  }
}

function drawBillboard(s: PortCityState, fb: Uint16Array, wx: number, wy: number, kind: number, col: number) {
  const dx = wx - s.px;
  const dy = wy - s.py;
  const d = Math.sqrt(dx * dx + dy * dy);
  let a = Math.atan2(dy, dx) - s.pa;
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  if (Math.abs(a) > FOV * 0.5 + 0.35) return;
  const dist = d * Math.cos(a);
  if (dist < 0.2 || dist > MAXD) return;
  let hU: number;
  let wU: number;
  if (kind === PILE) {
    hU = 0.25;
    wU = 0.76;
  } else if (kind === BOAT) {
    hU = 1.05;
    wU = 2.45;
  } else if (kind === SEATED) {
    hU = 0.87;
    wU = 0.46;
  } else if (kind === PED) {
    hU = 1.0;
    wU = 0.55;
  } else if (kind === MARK) {
    hU = 3.0;
    wU = 0.5;
  } else {
    const large = kind === CAR && ((col >> 3) === 1 || (col >> 3) === 3);
    const side = Math.abs(Math.sin(vehicleView));
    hU = large ? 1.17 : col === 16 ? 0.73 : 0.64;
    wU = side > 0.65 ? (large ? 2.65 : 1.67) : (0.67 + 0.23 * side) * (large ? 1.22 : 1.0);
  }
  const ppu = CITY_PROJECTION / dist;
  const sh = Math.max(Math.floor(ppu * hU), 2);
  const sw = Math.max(Math.floor(ppu * wU), 2);
  const cx = Math.floor((0.5 + a / FOV) * W);
  const base = kind === PILE ? 0.9 : kind === BOAT ? 0.94 : 0.5;
  const bottom = H / 2 + Math.floor(ppu * base);
  const top = bottom - sh;
  const ft = dist / MAXD;
  let ti = Math.floor(ft * ft * 256);
  if (ti > 256) ti = 256;
  const yStart = Math.max(top, 0);
  const yEnd = Math.min(bottom, H);
  for (let x = cx - Math.floor(sw / 2); x < cx + Math.floor(sw / 2); x++) {
    if (x < 0 || x >= W) continue;
    const rel = (x - cx) / sw;
    const ray = Math.floor(x / COLW);
    for (let y = yStart; y < yEnd; y++) {
      if (s.backDepth[ray] < dist || (y >= s.lowTop[ray] && y < s.lowBottom[ray] && s.zbuf[ray] < dist)) continue;
      const c = spritePix(s, kind, col, rel, (y - top) / sh, y);
      if (c < 0) continue;
      const r = (c >> 16) & 255;
      const g = (c >> 8) & 255;
      const b = c & 255;
      fb[y * W + x] = pack(
        (r * (256 - ti) + FOGR * ti) >> 8,
        (g * (256 - ti) + FOGG * ti) >> 8,
        (b * (256 - ti) + FOGB * ti) >> 8
      );
    }
  }
}

interface SRef {
  d: number;
  x: number;
  y: number;
  kind: number;
  col: number;
  heading: number;
}

const PORT_STATIC: SRef[] = [
  { d: 0, x: 118.0, y: 65.5, kind: BOAT, col: 0, heading: 0 },
  { d: 0, x: 119.5, y: 74.5, kind: BOAT, col: 1, heading: 0 },
  { d: 0, x: 106.5, y: 61.5, kind: CAR, col: 16, heading: -Math.PI / 2 },
  { d: 0, x: 105.5, y: 65.5, kind: CAR, col: 27, heading: -Math.PI / 2 },
  { d: 0, x: 101.5, y: 58.5, kind: CAR, col: 11, heading: Math.PI },
  { d: 0, x: 117.7, y: 78.5, kind: BOAT, col: 2, heading: 0 },
  { d: 0, x: 116.0, y: 80.5, kind: BOAT, col: 1, heading: 0 },
  { d: 0, x: 120.0, y: 83.5, kind: BOAT, col: 0, heading: 0 },
  { d: 0, x: 116.5, y: 82.5, kind: PED, col: 5, heading: 0 },
  { d: 0, x: 119.5, y: 85.5, kind: PED, col: 10, heading: 0 },
  { d: 0, x: 121.0, y: 68.5, kind: PED, col: 9, heading: 0 },
  { d: 0, x: 116.5, y: 68.5, kind: PED, col: 11, heading: 0 },
  { d: 0, x: 115.5, y: 73.5, kind: PED, col: 6, heading: 0 },
  { d: 0, x: 117.2, y: 73.5, kind: PED, col: 12, heading: 0 },
  { d: 0, x: 114.5, y: 68.5, kind: PED, col: 3, heading: 0 },
];

function renderSprites(s: PortCityState, fb: Uint16Array) {
  const list: SRef[] = [];
  if (s.indoors < 0) {
    for (const p of PORT_STATIC) {
      if (p.y === 61.5 && s.storyMode && s.mission >= 21) continue;
      if (p.col === 16 && p.kind === CAR && (s.prologue === 7 || s.taxiWaiting) && p.y === 61.5) continue;
      const sx = p.kind === PED ? p.x + 0.42 * Math.sin(s.uptimeMs * 0.0017 + p.x) : p.x;
      const dx = sx - s.px;
      const dy = p.y - s.py;
      const d = dx * dx + dy * dy;
      if (d < MAXD * MAXD) list.push({ ...p, x: sx, d });
    }
    for (const row of PIER_ROWS) {
      for (let x = 113; x <= 121; x += 2) {
        for (const edge of [0.08, 0.92]) {
          const wx = x + 0.5;
          const wy = row + edge;
          const dx = wx - s.px;
          const dy = wy - s.py;
          const d = dx * dx + dy * dy;
          if (d < MAXD * MAXD) list.push({ d, x: wx, y: wy, kind: PILE, col: 0, heading: 0 });
        }
      }
    }
  }
  for (let i = 0; i < NE; i++) {
    const e = s.ents[i];
    if (!e.alive) continue;
    const dx = e.x - s.px;
    const dy = e.y - s.py;
    list.push({
      d: dx * dx + dy * dy,
      x: e.x,
      y: e.y,
      kind: e.kind,
      col: e.col,
      heading: e.kind === CAR ? (e.dir * Math.PI) / 2 : e.a,
    });
  }
  const mt = missionTarget(s);
  if (mt.ok) {
    list.push({
      d: (mt.tx - s.px) * (mt.tx - s.px) + (mt.ty - s.py) * (mt.ty - s.py),
      x: mt.tx,
      y: mt.ty,
      kind: MARK,
      col: 0,
      heading: 0,
    });
  }
  list.sort((a, b) => b.d - a.d);
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    vehicleView = item.heading - Math.atan2(s.py - item.y, s.px - item.x);
    drawBillboard(s, fb, item.x, item.y, item.kind, item.col);
  }
}

function drawMinimap(s: PortCityState, fb: Uint16Array) {
  const S = 32;
  const ox = W - S - 2;
  const oy = 2;
  fillRect(fb, ox - 1, oy - 1, S + 2, S + 2, pack(0, 0, 0));
  const cx = Math.floor(s.px);
  const cy = Math.floor(s.py);
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const tx = cx + i - S / 2;
      const ty = cy + j - S / 2;
      if (tx < 0 || ty < 0 || tx >= CITY_SIZE || ty >= CITY_SIZE) continue;
      let c: number;
      if (tile(s, tx, ty) === '.') c = (tx & 7) >= 4 && (ty & 7) >= 4 ? pack(40, 110, 45) : pack(75, 75, 82);
      else c = pack(150, 150, 160);
      if (s.indoors < 0 && footpath(tx, ty)) c = pack(175, 170, 155);
      if (
        s.indoors < 0 &&
        venueAt(tx, ty) >= 0 &&
        (tx & 7) >= 4 &&
        (ty & 7) >= 4 &&
        ((tx & 7) === 4 || (tx & 7) === 7 || (ty & 7) === 4 || (ty & 7) === 7)
      ) {
        c = pack(255, 200, 50);
      }
      if (s.indoors < 0 && harbour(tx, ty)) c = pier(tx, ty) ? pack(145, 100, 55) : pack(15, 90, 170);
      fb[(oy + j) * W + ox + i] = c;
    }
  }
  if (s.wanted > 0) {
    for (let i = 0; i < NE; i++) {
      if (s.ents[i].kind === COP && s.ents[i].alive) {
        const x = Math.floor(s.ents[i].x - s.px) + S / 2;
        const y = Math.floor(s.ents[i].y - s.py) + S / 2;
        if (x >= 0 && y >= 0 && x < S && y < S) {
          fillRect(fb, ox + x, oy + y, 2, 2, (Math.floor(s.uptimeMs / 200) & 1) ? pack(60, 100, 255) : pack(255, 40, 40));
        }
      }
    }
  }
  const mt = missionTarget(s);
  if (mt.ok) {
    let x = Math.floor(mt.tx - s.px) + S / 2;
    let y = Math.floor(mt.ty - s.py) + S / 2;
    x = Math.max(1, Math.min(S - 3, x));
    y = Math.max(1, Math.min(S - 3, y));
    fillRect(fb, ox + x, oy + y, 3, 3, pack(255, 230, 40));
  }
  fillRect(fb, ox + S / 2 - 1, oy + S / 2 - 1, 3, 3, pack(255, 40, 40));
  fillRect(
    fb,
    ox + S / 2 + Math.floor(Math.cos(s.pa) * 4),
    oy + S / 2 + Math.floor(Math.sin(s.pa) * 4),
    1,
    1,
    pack(255, 255, 255)
  );
}

function drawHud(s: PortCityState, fb: Uint16Array) {
  const white = pack(255, 255, 255);
  if (s.inCar) {
    const trim = pack(45, 49, 57);
    const dark = pack(21, 24, 31);
    fillRect(fb, 0, 0, W, 5, dark);
    for (let y = 5; y < 96; y += 2) {
      const edge = 4 + Math.floor((90 - y) / 7);
      fillRect(fb, 0, y, edge, 2, trim);
      fillRect(fb, W - edge, y, edge, 2, trim);
    }
    fillRect(fb, 12, 3, 42, 4, trim);
    fillRect(fb, 106, 3, 42, 4, trim);
    fillRect(fb, 64, 5, 32, 9, dark);
    fillRect(fb, 67, 7, 26, 4, pack(98, 133, 155));
    fillRect(fb, 0, 97, W, 23, dark);
    fillRect(fb, 0, 97, W, 2, trim);
    fillRect(fb, 56, 100, W - 56, 6, pack(116, 73, 44));
    fillRect(fb, 56, 100, W - 56, 1, pack(165, 112, 65));
    for (let vent = 0; vent < 2; vent++) {
      const vx = 101 + vent * 16;
      fillRect(fb, vx, 101, 13, 6, dark);
      fillRect(fb, vx + 2, 103, 9, 1, trim);
      fillRect(fb, vx + 2, 105, 9, 1, trim);
    }
    for (let y = -16; y <= 16; y += 2) {
      for (let x = -16; x <= 16; x += 2) {
        const d = x * x + y * y;
        if ((d >= 120 && d <= 270) || (d < 120 && (Math.abs(y) <= 2 || (Math.abs(x) <= 2 && y > 0)))) {
          fillRect(fb, 38 + x, 102 + y, 2, 2, d >= 205 ? pack(114, 104, 99) : pack(58, 54, 54));
        }
      }
    }
    // Instrument binnacle behind the steering wheel, plus radio and heater controls.
    fillRect(fb, 18, 81, 42, 6, dark);
    fillRect(fb, 14, 87, 50, 9, dark);
    for (let i = 0; i < 2; i++) {
      const x = 25 + i * 25;
      for (let j = -6; j <= 6; j += 3) {
        fillRect(fb, x + j, 85 + Math.floor(Math.abs(j) / 3), 1, 2, pack(214, 216, 180));
      }
      fillRect(fb, x + (i ? 2 : Math.floor(Math.abs(s.speed) * 0.6)), 89, 1, 4, pack(244, 109, 71));
    }
    fillRect(fb, 83, 101, 13, 17, trim);
    fillRect(fb, 87, 106, 5, 8, dark);
    fillRect(fb, 86, 104, 7, 4, pack(123, 119, 109));
    fillRect(fb, 102, 109, 28, 7, trim);
    fillRect(fb, 106, 111, 13, 2, pack(112, 182, 141));
    for (let i = 0; i < 3; i++) fillRect(fb, 134 + 7 * i, 109, 4, 5, trim);
    text(fb, 62, 109, `${Math.floor(Math.abs(s.speed) * 18)} KMH`, pack(100, 255, 165));
  }
  fillRect(fb, 1, 1, 42, 6, pack(60, 0, 0));
  fillRect(fb, 2, 2, Math.max(0, Math.min(40, Math.floor((s.health * 40) / 100))), 4, pack(0, 200, 0));
  const mb = `$${s.money}`;
  fillRect(fb, 1, 9, 4 * mb.length + 1, 7, pack(0, 0, 0));
  text(fb, 2, 10, mb, pack(120, 255, 120));
  for (let i = 0; i < 3; i++) {
    text(fb, 2 + i * 5, 18, '*', i < s.wanted ? pack(255, 220, 0) : pack(70, 70, 70));
  }
  const district =
    s.px >= 128 && s.px < 144
      ? 'EAST RIVER'
      : s.px >= 144 && s.py < 128
        ? 'EASTSIDE TOWERS'
        : s.px >= 176 && s.px < 224 && s.py >= 160 && s.py < 200
          ? 'RIVERSIDE GARDENS'
          : s.px >= 144
            ? 'SOUTH BANK'
            : s.py >= 128
              ? 'FREIGHT DISTRICT'
              : s.px >= 80 && s.py >= 72
                ? 'FOUNTAIN PARK'
                : s.px >= 96 && s.py >= 64
                  ? 'PORT TERMINAL'
                  : s.px >= 64 && s.py >= 48
                    ? 'SUNSET HOTEL'
                    : s.px >= 88
                      ? 'SKYLINE TOWER'
                      : s.px >= 64
                        ? 'CIVIC PALACE'
                        : 'OLD PORT CITY';
  text(fb, 2, 27, district, pack(255, 240, 180));
  if (s.indoors >= 0) {
    fillRect(fb, 0, 24, W, 14, pack(15, 20, 25));
    text(fb, 2, 26, VENUES[s.indoors].name, pack(255, 225, 130));
    text(fb, 2, 33, `FLOOR ${s.level + 1}  ${s.level ? 'UPSTAIRS' : 'LOBBY'}`, white);
  } else if (s.showMap) {
    drawMinimap(s, fb);
  }
  fillRect(fb, 0, H - 9, W, 9, pack(0, 0, 0));
  const prompt =
    s.indoors >= 0
      ? atLift(s)
        ? 'A: USE LIFT'
        : canSit(s)
          ? 'A: SIT AT TABLE'
          : nearbyResident(s)
            ? 'A: TALK'
            : s.level === 0 && s.py > 9 && Math.abs(s.px - 5.5) < 1.3
              ? 'A: EXIT BUILDING'
              : 'B: MENU'
      : nearbyDoor(s) >= 0
        ? 'A: ENTER BUILDING'
        : missionText(s);
  text(fb, 2, H - 7, prompt, white);

  if (hotelFloor(s)) {
    let room = facingGuestDoor(s);
    if (!room && (s.py < 6 || s.py >= 12)) {
      room = Math.min(10, 1 + Math.floor(s.px / 5)) + (s.py >= 12 ? 10 : 0);
    }
    const line = room
      ? `ROOM ${String(room).padStart(2, '0')}${facingGuestDoor(s) ? '  A: DOOR' : ''}`
      : 'FLOOR 2  GUEST ROOMS';
    fillRect(fb, 0, 10, 125, 9, pack(24, 26, 31));
    text(fb, 2, 11, line, white);
  }
  if (hotelFloor(s) && s.px >= 21 && s.px < 25 && s.py >= 12 && s.py < 17) {
    const hint =
      Math.hypot(s.px - 23.5, s.py - 11.5) < 1.45
        ? s.room15Open
          ? 'A: CLOSE GUEST DOOR'
          : 'A: OPEN GUEST DOOR'
        : Math.hypot(s.px - 23.5, s.py - 15.5) < 1.25
          ? 'A: BATHROOM DOOR'
          : Math.hypot(s.px - 24.5, s.py - 12.5) < 1.35
            ? 'A: CALL'
            : Math.hypot(s.px - 21.5, s.py - 13.5) < 1.35
              ? 'A: SIT AND WATCH TV'
              : Math.hypot(s.px - 21.5, s.py - 16.5) < 1.4
                ? 'A: WATCH TV'
                : 'ROOM 15';
    fillRect(fb, 0, H - 9, W, 9, 0);
    text(fb, 2, H - 7, hint, white);
  }
  const mt = missionTarget(s);
  if (s.indoors < 0 && nearbyDoor(s) < 0 && mt.ok) {
    const db = `${Math.floor(Math.hypot(mt.tx - s.px, mt.ty - s.py) * 10)}M`;
    text(fb, W - 4 * db.length - 2, H - 7, db, pack(255, 230, 40));
  }
}

function drawDialog(s: PortCityState, fb: Uint16Array) {
  const splitLines = s.dlg.split('|');
  const bh = splitLines.length * 7 + 8;
  const by = H - bh - 12;
  fillRect(fb, 4, by, W - 8, bh, pack(10, 10, 40));
  fillRect(fb, 4, by, W - 8, 1, pack(255, 255, 255));
  fillRect(fb, 4, by + bh - 1, W - 8, 1, pack(255, 255, 255));
  fillRect(fb, 4, by, 1, bh, pack(255, 255, 255));
  fillRect(fb, W - 5, by, 1, bh, pack(255, 255, 255));
  let ly = by + 4;
  for (const line of splitLines) {
    text(fb, 8, ly, line.slice(0, 42), pack(255, 255, 255));
    ly += 7;
  }
  if (Math.floor(s.uptimeMs / 400) & 1) {
    text(fb, W - 14, by + bh - 7, '>', pack(255, 230, 40));
  }
}

function portrait(fb: Uint16Array, x: number, y: number, scale: number, look: number) {
  const skin = [pack(201, 151, 116), pack(116, 75, 55), pack(225, 175, 135), pack(168, 112, 79)];
  const coat = [pack(66, 69, 58), pack(52, 112, 52), pack(113, 88, 113), pack(79, 74, 63)];
  const block = (dx: number, dy: number, w: number, h: number, c: number) =>
    fillRect(fb, x + dx * scale, y + dy * scale, w * scale, h * scale, c);
  block(3, 1, 8, 9, pack(48, 33, 27));
  block(4, 3, 6, 7, skin[look]);
  block(3, 5, 1, 2, skin[look]);
  block(10, 5, 1, 2, skin[look]);
  block(5, 10, 4, 3, skin[look]);
  block(2, 12, 10, 2, coat[look]);
  block(0, 14, 14, 6, coat[look]);
  block(6, 12, 2, 8, pack(216, 207, 185));
  if (!look) block(2, 15, 3, 2, pack(92, 120, 92));
  if (look) block(7, 14, 1, 5, pack(145, 67, 145));
}

function drawCRT(s: PortCityState, fb: Uint16Array, ch: number) {
  fillRect(fb, 27, 15, 108, 59, pack(58, 49, 42));
  fillRect(fb, 34, 20, 80, 43, pack(22, 46, 55));
  for (let y = 21; y < 63; y += 3) fillRect(fb, 35, y, 78, 1, pack(38, 72, 78));
  fillRect(fb, 119, 26, 8, 8, pack(174, 161, 130));
  fillRect(fb, 119, 41, 8, 4, pack(109, 105, 90));
  const labels = ['CH 2 WEATHER', 'CH 5 TRAFFIC', 'CH 8 NEWS', 'CH 9 RACING', 'CH 12 SHOW'];
  text(fb, 37, 22, labels[ch] || labels[0], pack(244, 230, 181));
  if (ch === 3) {
    fillRect(fb, 35, 31, 78, 23, pack(63, 65, 70));
    for (let x = 38; x < 110; x += 12) fillRect(fb, x, 42, 6, 1, pack(241, 223, 160));
    for (let i = 0; i < 2; i++) {
      const x = 36 + ((Math.floor(s.uptimeMs / 45) + i * 21) % 59);
      const y = 34 + i * 12;
      fillRect(fb, x, y, 16, 6, i ? pack(214, 139, 43) : pack(194, 47, 55));
      fillRect(fb, x + 5, y + 1, 5, 3, pack(114, 181, 198));
      fillRect(fb, x + 2, y + 5, 3, 2, 0);
      fillRect(fb, x + 11, y + 5, 3, 2, 0);
    }
    text(fb, 37, 55, 'CITY GRAND PRIX', pack(255, 245, 224));
  } else if (ch === 4) {
    fillRect(fb, 35, 30, 78, 22, pack(84, 59, 120));
    portrait(fb, 53, 30, 1, 1);
    portrait(fb, 85, 30, 1, 3);
    text(fb, 37, 55, 'SUNSET TONIGHT', pack(255, 245, 224));
  } else if (ch === 2) {
    fillRect(fb, 35, 30, 78, 21, pack(176, 143, 104));
    fillRect(fb, 65, 31, 18, 14, pack(217, 194, 152));
    fillRect(fb, 67, 38, 4, 7, pack(101, 87, 86));
    fillRect(fb, 72, 34, 5, 11, pack(101, 87, 86));
    fillRect(fb, 78, 37, 3, 8, pack(101, 87, 86));
    portrait(fb, 46, 30, 1, 1);
    portrait(fb, 85, 30, 1, 2);
    fillRect(fb, 39, 46, 69, 5, pack(117, 82, 72));
    fillRect(fb, 39, 46, 69, 1, pack(210, 174, 133));
    fillRect(fb, 35, 52, 78, 10, pack(165, 39, 35));
    fillRect(fb, 35, 61, 78, 1, pack(235, 192, 106));
    text(fb, 37, 53, 'BREAKING NEWS', pack(255, 245, 224));
  } else {
    const weather = ch === 0;
    fillRect(fb, 35, 30, 78, 22, weather ? pack(188, 169, 119) : pack(160, 146, 137));
    fillRect(fb, 68, 31, 42, 19, weather ? pack(82, 136, 113) : pack(72, 77, 69));
    if (weather) {
      fillRect(fb, 80, 34, 9, 8, pack(242, 206, 74));
      fillRect(fb, 86, 40, 16, 5, pack(234, 231, 214));
      fillRect(fb, 90, 38, 8, 3, pack(234, 231, 214));
    } else {
      fillRect(fb, 72, 38, 34, 5, pack(172, 165, 143));
      fillRect(fb, 89, 32, 5, 17, pack(172, 165, 143));
      fillRect(fb, 77, 39, 8, 3, pack(225, 174, 52));
      fillRect(fb, 96, 39, 6, 3, pack(106, 172, 103));
    }
    portrait(fb, 43, 30, 1, weather ? 2 : 3);
    fillRect(fb, 39, 47, 27, 4, pack(112, 82, 65));
    fillRect(fb, 35, 52, 78, 10, weather ? pack(51, 101, 68) : pack(117, 85, 52));
    fillRect(fb, 35, 61, 78, 1, pack(235, 192, 106));
    text(fb, 37, 53, weather ? 'COAST FORECAST' : 'PORT ROAD REPORT', pack(255, 245, 224));
  }
}

function render(s: PortCityState, fb: Uint16Array) {
  const opening = s.state === ST_DIALOG && s.prologue >= 0;
  const saveX = s.px;
  const saveY = s.py;
  const saveA = s.pa;

  if (opening && s.prologue < 6) {
    fillRect(fb, 0, 0, W, H, pack(92, 139, 100));
    for (let x = 0; x < W; x += 12) fillRect(fb, x, 0, 3, 82, pack(216, 224, 180));
    fillRect(fb, 0, 76, W, 52, pack(105, 67, 46));
    if (s.prologue < 2) {
      drawCRT(s, fb, s.prologue ? 2 : Math.floor(s.uptimeMs / 850) % 2);
    } else {
      portrait(fb, 59, 16, 3, 0);
      fillRect(fb, 18, 80, 35, 12, pack(227, 220, 192));
      fillRect(fb, 47, 77, 12, 2, pack(192, 162, 66));
      fillRect(fb, 111, 72, 32, 13, pack(45, 40, 37));
      fillRect(fb, 109, 68, 36, 5, pack(27, 25, 23));
      if (s.prologue === 2 && (Math.floor(s.uptimeMs / 300) % 2)) {
        text(fb, 101, 53, 'RING!', pack(255, 250, 190));
      }
    }
    drawDialog(s, fb);
    text(fb, 4, H - 8, 'A: NEXT  C: SKIP INTRO', pack(255, 225, 160));
    return;
  }

  const taxiMS = 16000;
  if (s.taxiWaiting) {
    s.px = 106.74;
    s.py = 61.5;
    s.pa = -Math.PI / 2;
  }
  if (opening) {
    const t = Math.min(1.0, (s.uptimeMs - s.sceneStart) / 5500.0);
    if (s.prologue === 6) {
      s.px = 125.5 - 11.0 * t;
      s.py = 70.1 - 0.48 * t;
      s.pa = Math.PI + 0.65 * t;
    } else {
      const d = 40.0 * Math.min(1.0, (s.uptimeMs - s.sceneStart) / taxiMS);
      if (d < 3.0) {
        s.px = 106.5;
        s.py = 61.5 - d;
        s.pa = -Math.PI / 2;
      } else if (d < 4.5) {
        const a = ((d - 3.0) / 1.5) * (Math.PI / 2);
        s.px = 105.5 + Math.cos(a);
        s.py = 58.5 - Math.sin(a);
        s.pa = -Math.PI / 2 - a;
      } else {
        s.px = 105.5 - ((d - 4.5) * 28.0) / 35.5;
        s.py = 57.5;
        s.pa = Math.PI;
      }
      s.px -= Math.sin(s.pa) * 0.24;
      s.py += Math.cos(s.pa) * 0.24;
    }
  }

  renderWorld(s, fb);

  if (s.indoors < 0) {
    renderSprites(s, fb);
  } else {
    const r = occupants(s);
    const order = r.map((_, idx) => idx);
    order.sort((a, b) => Math.hypot(r[b].x - s.px, r[b].y - s.py) - Math.hypot(r[a].x - s.px, r[a].y - s.py));
    for (const idx of order) {
      const q = residentPose(s, r[idx], idx);
      drawBillboard(s, fb, q.x, q.y, PED, q.outfit);
    }
    if (dining(s)) {
      drawBillboard(s, fb, 2.5, 5.5, SEATED, 3);
      drawBillboard(s, fb, 8.5, 8.5, SEATED, 7);
    } else if (s.level === 0) {
      drawBillboard(s, fb, 2.5, 9.5, SEATED, 3);
      drawBillboard(s, fb, 8.5, 9.5, SEATED, 6);
    }
  }

  if (opening && s.prologue === 6) {
    fillRect(fb, 30, 94, 100, 23, pack(100, 66, 43));
    fillRect(fb, 26, 92, 108, 4, pack(220, 201, 154));
  }
  if (s.taxiWaiting || (opening && s.prologue === 7)) {
    const trim = pack(54, 49, 43);
    const cloth = pack(83, 72, 60);
    fillRect(fb, 0, 0, W, 20, trim);
    fillRect(fb, 0, 20, 8, 76, trim);
    fillRect(fb, 152, 20, 8, 76, trim);
    fillRect(fb, 64, 21, 28, 7, pack(28, 31, 32));
    fillRect(fb, 67, 22, 22, 4, pack(101, 129, 134));
    fillRect(fb, 8, 86, 144, 42, trim);
    fillRect(fb, 11, 90, 138, 4, cloth);
    fillRect(fb, 67, 97, 26, 11, pack(24, 27, 29));
    text(fb, 69, 99, 'CAB', pack(237, 180, 68));
    portrait(fb, 12, 42, 3, 1);
    fillRect(fb, 39, 83, 23, 22, pack(24, 23, 23));
    fillRect(fb, 44, 87, 13, 12, cloth);
    fillRect(fb, 41, 91, 6, 5, pack(116, 75, 55));
    fillRect(fb, 124, 96, 36, 32, pack(66, 69, 58));
    fillRect(fb, 120, 21, 27, 9, pack(48, 43, 36));
    text(fb, 125, 22, 'CAB', pack(255, 226, 151));
  }

  s.px = saveX;
  s.py = saveY;
  s.pa = saveA;

  if (s.state === ST_DIALOG) {
    fillRect(fb, 0, 0, W, 18, pack(9, 14, 27));
    fillRect(fb, 0, H - 11, W, 11, pack(9, 14, 27));
    text(fb, 5, 5, opening ? (s.prologue === 6 ? 'PORT CITY - BOAT' : 'SUNSET HOTEL - TAXI') : 'STORY SCENE', pack(255, 215, 130));
    text(fb, 5, H - 8, opening ? 'C: SKIP RIDE' : 'A: NEXT  C: SKIP', pack(255, 215, 130));
    drawDialog(s, fb);
  } else {
    drawHud(s, fb);
  }

  if (s.state === ST_WASTED) {
    fillRect(fb, 0, 48, W, 30, pack(0, 0, 0));
    textS(fb, 44, 56, 'WASTED', pack(255, 30, 30), 3);
  }
}

// ===================== STREET RACER =====================
function terrain(x: number, y: number): number {
  if (x < 1 || y < 1 || x > 30 || y > 30) return 1;
  if (x < 6 || x > 25 || y < 6 || y > 25) return 0;
  return 1;
}

function startOffroad(s: PortCityState) {
  s.offroad = true;
  s.ox = 3.5;
  s.oy = 3.5;
  s.oa = 0;
  s.ov = 0;
  s.checkpoint = 0;
  s.courseTime = 0;
  s.offroadTilt = 0;
  s.raceLap = 0;
  s.nitro = 100;
  s.raceFinished = false;
}

function offroadFrame(s: PortCityState, fb: Uint16Array, dt: number, steer: number, throttle: number, activeKey: string | null) {
  if (!s.raceFinished) s.courseTime += dt;
  const boost = activeKey === 'A' && s.nitro > 0 && throttle < -0.15 && !s.raceFinished;
  s.nitro = constrain(s.nitro + (boost ? -32.0 : 12.0) * dt, 0.0, 100.0);
  s.ov += (-throttle * (boost ? 10.0 : 6.5) - s.ov * 0.9) * dt;
  s.ov = constrain(s.ov, -2.0, boost ? 10.0 : 7.0);
  if (s.raceFinished) s.ov = 0;
  const effSteer = Math.abs(steer) > 0.08 ? steer : activeKey === '4' ? -1 : activeKey === '6' ? 1 : 0;
  s.oa += effSteer * dt * 1.7 * (s.ov < 0 ? -1 : 1) * (0.25 + Math.abs(s.ov) * 0.2);
  const nx = s.ox + Math.cos(s.oa) * s.ov * dt;
  const ny = s.oy + Math.sin(s.oa) * s.ov * dt;
  let clear = true;
  for (let i = 0; i < 4; i++) {
    if (terrain(Math.floor(nx + (i & 1 ? 0.22 : -0.22)), Math.floor(ny + (i & 2 ? 0.22 : -0.22)))) clear = false;
  }
  if (clear) {
    s.ox = nx;
    s.oy = ny;
  } else {
    s.ov = 0;
  }

  if (!s.raceFinished && Math.hypot(s.ox - GATES[s.checkpoint][0], s.oy - GATES[s.checkpoint][1]) < 2.3) {
    s.checkpoint++;
    if (s.checkpoint === 6) {
      s.checkpoint = 0;
      s.raceLap++;
      if (s.raceLap === 3) s.raceFinished = true;
    }
  }

  if (activeKey === '2') s.offroadTilt = constrain(s.offroadTilt + 45.0 * dt, -18.0, 22.0);
  if (activeKey === '8') s.offroadTilt = constrain(s.offroadTilt - 45.0 * dt, -18.0, 22.0);
  if (activeKey === '5') s.offroadTilt = 0;

  let boom = 0;
  for (let b = 0.1; b <= 2.4; b += 0.1) {
    if (terrain(Math.floor(s.ox - Math.cos(s.oa) * b), Math.floor(s.oy - Math.sin(s.oa) * b))) break;
    boom = b;
  }
  const cx = s.ox - Math.cos(s.oa) * boom;
  const cy = s.oy - Math.sin(s.oa) * boom;
  const horizon = 43 + s.offroadTilt;

  for (let y = 0; y < H; y++) {
    if (y < horizon) {
      fillRect(fb, 0, y, W, 1, pack(95 + y, 160 + Math.floor(y / 2), 220));
      continue;
    }
    const dist = 80.0 / (y - horizon + 1);
    for (let x = 0; x < W; x += 2) {
      const side = (x / W - 0.5) * 1.15;
      const wx = cx + dist * (Math.cos(s.oa) - Math.sin(s.oa) * side);
      const wy = cy + dist * (Math.sin(s.oa) + Math.cos(s.oa) * side);
      const trail = wx < 6 || wx > 26 || wy < 6 || wy > 26;
      const grain = ((Math.floor(wx * 7) ^ Math.floor(wy * 7)) & 3) * 7;
      const edge = Math.min(Math.min(Math.abs(wx - 1), Math.abs(wx - 6)), Math.min(Math.abs(wx - 26), Math.abs(wx - 31)));
      const hedge = Math.min(Math.min(Math.abs(wy - 1), Math.abs(wy - 6)), Math.min(Math.abs(wy - 26), Math.abs(wy - 31)));
      const line = wx > 6 && wx < 26 ? hedge < 0.12 : wy > 6 && wy < 26 ? edge < 0.12 : Math.min(edge, hedge) < 0.12;
      const center =
        ((wx < 6 || wx > 26) && Math.abs(wx - (wx < 6 ? 3.5 : 28.5)) < 0.07 && Math.floor(wy) % 3 !== 0) ||
        ((wy < 6 || wy > 26) && Math.abs(wy - (wy < 6 ? 3.5 : 28.5)) < 0.07 && Math.floor(wx) % 3 !== 0);
      const c = !trail
        ? pack(100, 105, 115)
        : line
          ? pack(240, 240, 230)
          : center
            ? pack(245, 200, 40)
            : pack(48 + Math.floor(grain / 3), 50 + Math.floor(grain / 3), 55 + Math.floor(grain / 3));
      fillRect(fb, x, y, 2, 1, c);
    }
  }

  for (let x = 0; x < W; x += 2) {
    const angle = s.oa + Math.atan((x / W - 0.5) * 1.15);
    let d = 0;
    let t = 0;
    while (d < 22) {
      d += 0.09;
      t = terrain(Math.floor(cx + Math.cos(angle) * d), Math.floor(cy + Math.sin(angle) * d));
      if (t === 1 || t === 2) break;
    }
    if (d >= 22) continue;
    const depth = d * Math.cos(angle - s.oa);
    const height = Math.min(100, Math.floor((t === 1 ? 65 : 28) / Math.max(0.2, depth)));
    const bottom = Math.floor(horizon) + Math.floor(80 / Math.max(0.2, depth));
    fillRect(
      fb,
      x,
      bottom - height,
      2,
      height,
      Math.floor((bottom - height) / 6) % 2 ? pack(75, 100, 135) : pack(105, 125, 150)
    );
    for (let wy = bottom - height + 4; wy < bottom - 3; wy += 8) fillRect(fb, x, wy, 2, 2, pack(185, 215, 235));
  }

  if (s.checkpoint < 6) {
    const dx = GATES[s.checkpoint][0] - cx;
    const dy = GATES[s.checkpoint][1] - cy;
    let a = Math.atan2(dy, dx) - s.oa;
    while (a > Math.PI) a -= 2 * Math.PI;
    while (a < -Math.PI) a += 2 * Math.PI;
    if (Math.abs(a) < 0.5) {
      const gx = 80 + Math.floor(Math.tan(a) * 139);
      const gh = constrain(Math.floor(100 / Math.max(1.0, Math.hypot(dx, dy))), 4, 45);
      fillRect(fb, gx - gh / 2, horizon - gh / 2, 2, gh, pack(255, 210, 30));
      fillRect(fb, gx + gh / 2, horizon - gh / 2, 2, gh, pack(255, 210, 30));
      fillRect(fb, gx - gh / 2, horizon - gh / 2, gh, 2, pack(255, 210, 30));
    }
    text(fb, 4, 21, a < -0.5 ? 'CHECKPOINT: LEFT' : a > 0.5 ? 'CHECKPOINT: RIGHT' : 'CHECKPOINT: AHEAD', pack(255, 230, 70));
  }

  for (let r = 0; r < 3; r++) {
    const q = (s.courseTime * (4.0 + r * 0.35) + 12 + r * 23) % 100.0;
    const along = q % 25.0;
    let rx: number;
    let ry: number;
    if (q < 25) {
      rx = 3.5 + along;
      ry = 3.0;
    } else if (q < 50) {
      rx = 29;
      ry = 3.5 + along;
    } else if (q < 75) {
      rx = 28.5 - along;
      ry = 29;
    } else {
      rx = 3;
      ry = 28.5 - along;
    }
    const dx = rx - cx;
    const dy = ry - cy;
    const depth = dx * Math.cos(s.oa) + dy * Math.sin(s.oa);
    const side = -dx * Math.sin(s.oa) + dy * Math.cos(s.oa);
    if (depth > 1 && Math.abs(side / depth) < 0.65) {
      const w = constrain(Math.floor(72 / depth), 2, 35);
      const sx = 80 + Math.floor((side / depth) * 139);
      const sy = Math.floor(horizon) + Math.floor(80 / depth);
      const col = r === 0 ? pack(245, 190, 25) : r === 1 ? pack(35, 135, 240) : pack(210, 210, 220);
      fillRect(fb, sx - w / 2, sy - w / 2, w, w / 2, col);
      fillRect(fb, sx - w / 3, sy - (w * 3) / 4, (w * 2) / 3, w / 3, pack(30, 60, 85));
      if (Math.hypot(rx - s.ox, ry - s.oy) < 0.65) s.ov *= 0.95;
    }
  }

  const jy = constrain(Math.floor(91 + s.offroadTilt), 68, 113);
  fillRect(fb, 53, jy + 9, 54, 5, pack(45, 48, 33));
  fillRect(fb, 54, jy - 10, 10, 22, pack(24, 25, 24));
  fillRect(fb, 96, jy - 10, 10, 22, pack(24, 25, 24));
  fillRect(fb, 61, jy - 24, 38, 31, pack(180, 24, 35));
  fillRect(fb, 64, jy - 22, 32, 13, pack(32, 62, 75));
  fillRect(fb, 65, jy - 21, 30, 2, pack(145, 180, 184));
  fillRect(fb, 58, jy - 6, 44, 15, pack(225, 35, 45));
  fillRect(fb, 63, jy - 7, 34, 3, pack(35, 35, 42));
  if (boost) {
    fillRect(fb, 66, jy + 12, 5, 7, pack(50, 160, 255));
    fillRect(fb, 90, jy + 12, 5, 7, pack(50, 160, 255));
  }
  fillRect(fb, 60, jy + 1, 5, 4, pack(230, 55, 30));
  fillRect(fb, 95, jy + 1, 5, 4, pack(230, 55, 30));
  fillRect(fb, 58, jy + 9, 44, 3, pack(170, 173, 155));

  fillRect(fb, 0, 0, W, 18, pack(15, 28, 30));
  text(
    fb,
    3,
    3,
    `LAP ${Math.min(s.raceLap + 1, 3)}/3 ${Math.floor(Math.abs(s.ov) * 24)} KM/H ${Math.floor(s.courseTime)}S`,
    pack(255, 230, 120)
  );
  text(fb, 3, 12, 'A BOOST  2/8 TILT B MENU', pack(230, 235, 230));
  fillRect(fb, 112, 21, 44, 4, pack(30, 35, 45));
  fillRect(fb, 112, 21, Math.floor(s.nitro * 0.44), 4, pack(30, 165, 255));
  if (s.raceFinished) {
    fillRect(fb, 10, 43, 140, 28, pack(15, 25, 45));
    textS(fb, 20, 48, 'RACE COMPLETE', pack(255, 215, 50), 2);
    text(fb, 24, 62, 'B: MENU / NEW RACE', pack(255, 255, 255));
  }
}

// ===================== STARTUP LOGO =====================
function buildLogoMask(): Uint8Array {
  const strokes = [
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
  const mask = new Uint8Array(76 * 125);
  for (let y = 16; y < 92; y++) {
    for (let x = 18; x < 143; x++) {
      for (const st of strokes) {
        const dx = st[2] - st[0];
        const dy = st[3] - st[1];
        let t = ((x - st[0]) * dx + (y - st[1]) * dy) / (dx * dx + dy * dy);
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = x - st[0] - t * dx;
        const ey = y - st[1] - t * dy;
        if (ex * ex + ey * ey <= 16) {
          mask[(y - 16) * 125 + (x - 18)] = 1;
          break;
        }
      }
    }
  }
  return mask;
}

function renderStartupLogo(s: PortCityState, fb: Uint16Array) {
  if (!s.logoMask) s.logoMask = buildLogoMask();
  const white = pack(255, 255, 255);
  const stripe = pack(250, 232, 167);
  const dot = pack(172, 205, 235);
  const star = pack(235, 172, 172);
  const at = pack(165, 189, 214);
  const navy = pack(15, 23, 42);

  const frame = Math.min(14, Math.floor(s.bootTimerMs / 100));
  fillRect(fb, 0, 0, W, H, white);
  const pattern = Math.floor((frame * 4) / 15);
  for (let y = 8; y < 104; y += 12) {
    for (let x = 5 + ((frame * 2 + Math.floor(y / 12) * 4) % 16); x < W - 5; x += 16) {
      if (pattern === 0) fillRect(fb, x, y, 8, 2, stripe);
      else if (pattern === 1) fillRect(fb, x, y, 2, 2, dot);
      else if (pattern === 2) text(fb, x, y, '*', star);
      else text(fb, x, y, '@', at);
    }
  }
  for (let y = 16; y < 92; y++) {
    for (let x = 18; x < 143; x++) {
      if (s.logoMask[(y - 16) * 125 + (x - 18)]) fb[y * W + x] = navy;
    }
  }
  text(fb, 30, 112, 'AARON JOSEPH ELECTRONICS', navy);
}

// ===================== MAIN TICK =====================
export function stepPortCityEngine(
  s: PortCityState,
  fb: Uint16Array,
  dtMs: number,
  hw: SketchHardwareInput
) {
  const dt = Math.min(0.05, Math.max(0.001, dtMs / 1000));
  s.uptimeMs += dtMs;

  if (!s.bootDone) {
    s.bootTimerMs += dtMs;
    renderStartupLogo(s, fb);
    if (s.bootTimerMs >= 1500 || hw.activeKey || hw.joyPressed) {
      s.bootDone = true;
    }
    return;
  }

  const k = hw.activeKey;
  const jx = hw.joyX;
  const jy = hw.joyY;

  const skip = k === 'C';
  const skipEdge = skip && !s.prevSkip;
  s.prevSkip = skip;

  const act = hw.joyPressed || k === 'A' || k === '5';
  const actEdge = act && !s.prevAct;
  s.prevAct = act;

  const menuKey = k === 'B';
  if (menuKey && !s.prevMenu) {
    s.menuOpen = !s.menuOpen;
    s.menuPage = 0;
    s.menuSelection = 0;
    s.menuClickReady = false;
    s.menuStickReady = Math.abs(jy) < 0.25;
  }
  s.prevMenu = menuKey;

  const mk = (k === '1' ? 1 : 0) | (k === '2' ? 2 : 0) | (k === '3' ? 4 : 0) | (k === '4' ? 8 : 0) | (k === '5' ? 16 : 0);
  const edge = mk & ~s.prevKeyMask;
  s.prevKeyMask = mk;

  // 1. Start / Pause Menu
  if (s.menuOpen) {
    if (!act) s.menuClickReady = true;
    if (Math.abs(jy) < 0.25) s.menuStickReady = true;
    if (s.menuPage === 0 && s.menuStickReady && Math.abs(jy) > 0.55) {
      s.menuSelection = (s.menuSelection + (jy > 0 ? 1 : 7)) % 8;
      s.menuStickReady = false;
    }
    let chosen = -1;
    if (edge & 1) chosen = 0;
    if (edge & 2) chosen = 1;
    if (edge & 4) chosen = 2;
    if (edge & 8) chosen = 3;
    if (edge & 16) chosen = 4;
    const confirm = actEdge && s.menuClickReady;

    if (s.menuPage !== 0) {
      if (confirm || (edge & 1)) {
        s.menuPage = 0;
        s.menuClickReady = false;
      }
    } else {
      if (confirm) chosen = s.menuSelection;
      if (chosen === 0) {
        s.menuOpen = false;
        s.startingMenu = false;
      }
      if (chosen === 1 || chosen === 2) {
        s.offroad = false;
        s.storyMode = chosen === 1;
        newGame(s);
        s.menuOpen = false;
        s.startingMenu = false;
      }
      if (chosen === 3) {
        s.menuPage = 1;
        s.menuClickReady = false;
      }
      if (chosen === 4) s.showMap = !s.showMap;
      if (chosen === 5) {
        s.menuPage = 2;
        s.menuClickReady = false;
      }
      if (chosen === 6) {
        startOffroad(s);
        s.menuOpen = false;
        s.startingMenu = false;
      }
      if (chosen === 7) {
        s.offroad = false;
        s.storyMode = true;
        newGame(s);
        s.menuOpen = false;
      }
    }

    if (!s.menuOpen) {
      if (s.offroad) offroadFrame(s, fb, 0, 0, 0, k);
      else render(s, fb);
      return;
    }

    fillRect(fb, 0, 0, W, H, pack(12, 22, 38));
    textS(fb, 8, 8, 'PORT CITY', pack(255, 210, 90), 2);
    if (s.menuPage === 0) {
      text(fb, 8, 29, s.startingMenu ? 'START MENU' : 'PAUSED', pack(240, 240, 240));
      const rows = [
        s.startingMenu ? 'CONTINUE STORY' : 'RESUME',
        'NEW STORY MODE',
        '3: FREE ROAM',
        'CONTROLS / DOORS',
        'TOGGLE MINIMAP',
        'BUILDING DIRECTORY',
        'NEW STREET RACE',
        'RESTART STORY',
      ];
      for (let i = 0; i < 8; i++) {
        if (i === s.menuSelection) fillRect(fb, 3, 38 + i * 9, W - 6, 9, pack(35, 65, 95));
        text(fb, 8, 39 + i * 9, rows[i], pack(230, 235, 245));
      }
      text(fb, 4, 117, 'STICK SELECT  CLICK OK', pack(255, 210, 90));
    } else if (s.menuPage === 1) {
      const rows = [
        'STICK: MOVE AND TURN',
        'CLICK: OK / CAR / DOOR',
        'WALK TO GOLD-FRAMED DOOR',
        'ENTRANCES ON NORTH WALLS',
        'ONLY ENTER ON FOOT',
        'GREEN DOOR: CLICK TO EXIT',
        'B: MENU  C: SKIP SCENE',
        'CLICK OK: BACK TO MENU',
      ];
      for (let i = 0; i < 8; i++) text(fb, 4, 30 + i * 11, rows[i], pack(240, 240, 240));
    } else {
      for (let i = 0; i < VENUES.length; i++) {
        const line = `${VENUES[i].name} ${VENUES[i].bx * 8 + 5},${VENUES[i].by * 8 + 3}`;
        text(fb, 3, 26 + i * 6, line, pack(240, 240, 240));
      }
      text(fb, 3, 119, 'CLICK OK: BACK', pack(255, 210, 90));
    }
    return;
  }

  // Taxi Waiting / Room 15 Landline Modal
  if (s.taxiWaiting || s.phoneOpen) {
    const taxi = s.taxiWaiting;
    if (k === '*') s.taxiWaiting = s.phoneOpen = false;
    else if (taxi && (edge & 1)) {
      s.taxiWaiting = false;
      s.prologue = 7;
      openDialog(s, OPENING_LINES[7]);
    } else if (!taxi && (edge & 3)) {
      s.phoneOpen = false;
      openDialog(s, edge & 1 ? 'RECEPTION: FRONT DESK.|HOW CAN WE HELP?' : 'CARLO - NO ANSWER.');
    }
    render(s, fb);
    if (s.taxiWaiting || s.phoneOpen) {
      fillRect(fb, 9, 38, 142, 56, pack(17, 27, 40));
      text(fb, 15, 43, taxi ? 'DRIVER: WHERE TO?' : 'ROOM 15 LANDLINE', pack(255, 221, 152));
      text(fb, 15, 57, taxi ? '1: SUNSET HOTEL' : '1: RECEPTION', pack(255, 255, 255));
      if (!taxi) text(fb, 15, 68, '2: CARLO', pack(255, 255, 255));
      text(fb, 15, 81, taxi ? '*: LEAVE TAXI' : '*: HANG UP', pack(255, 221, 152));
    }
    return;
  }

  // 2. Room 15 TV
  if (s.tvOpen) {
    if (k === '*') {
      s.tvOpen = s.bedSeated = false;
      return;
    }
    if (edge & 1) s.channel = (s.channel + 4) % 5;
    if (edge & 2) s.channel = (s.channel + 1) % 5;
    fillRect(fb, 0, 0, W, H, pack(25, 29, 35));
    drawCRT(s, fb, s.channel);
    if (s.bedSeated) {
      fillRect(fb, 14, 108, 132, 20, pack(60, 100, 115));
      text(fb, 7, 102, 'SEATED ON BED', pack(255, 230, 160));
    }
    text(fb, 7, 90, s.bedSeated ? '1/2: CHANNEL  *: STAND' : '1/2: CHANNEL  *: EXIT', pack(255, 230, 160));
    return;
  }

  // 3. Seated in Cafe / Diner
  if (s.seated) {
    if (k === '*' || skipEdge) standUp(s);
    else if (s.foodMenu && (edge & 7)) {
      s.orderItem = edge & 1 ? 0 : edge & 2 ? 1 : 2;
      s.foodMenu = false;
    } else if (s.orderItem < 0 && s.uptimeMs - s.waiterAt >= 0) {
      s.foodMenu = true;
    }
    render(s, fb);
    if (s.seated) {
      for (let y = 88; y < H; y++) {
        const inset = Math.floor((H - y) / 2);
        fillRect(fb, inset, y, W - 2 * inset, 1, pack(181 + (y & 1) * 7, 128, 77));
      }
      fillRect(fb, 64, 93, 32, 13, pack(235, 226, 201));
      if (!s.foodMenu) {
        drawBillboard(s, fb, s.px + Math.cos(s.pa) * 1.75 - Math.sin(s.pa) * 0.55, s.py + Math.sin(s.pa) * 1.75 + Math.cos(s.pa) * 0.55, PED, 8);
        text(fb, 3, 114, s.orderItem >= 0 ? 'ORDER PLACED  C: SKIP' : 'WAITER COMING  C: SKIP', pack(255, 255, 255));
      } else {
        fillRect(fb, 9, 25, W - 18, 77, pack(23, 32, 46));
        text(fb, 16, 32, 'WAITER: READY TO ORDER?', pack(255, 222, 125));
        text(fb, 16, 47, s.indoors === 0 ? '1 BURGER       $6' : '1 SANDWICH     $5', pack(255, 255, 255));
        text(fb, 16, 59, '2 SOUP         $4', pack(255, 255, 255));
        text(fb, 16, 71, '3 COFFEE       $2', pack(255, 255, 255));
        text(fb, 16, 88, 'C: SKIP  *: STAND', pack(215, 230, 250));
      }
    }
    return;
  }

  // 4. Elevator floor picker
  if (s.liftOpen) {
    let dest = 0;
    if (edge & 1) dest = 1;
    if (edge & 2) dest = 2;
    if (edge & 4) dest = 3;
    if (k === '*') s.liftOpen = false;
    if (dest === 2 && s.indoors === 7 && s.storyMode && !s.hotelKey) {
      dest = 0;
      s.liftOpen = false;
      openDialog(s, 'PLEASE CHECK IN AT RECEPTION.');
    }
    if (dest && dest <= levels(s)) {
      s.level = dest - 1;
      s.px = 9.5;
      s.py = 8.5;
      s.pa = Math.PI;
      s.liftOpen = false;
    }
    render(s, fb);
    if (s.liftOpen) {
      fillRect(fb, 16, 37, 128, 64, pack(13, 28, 48));
      text(fb, 46, 43, 'LIFT: PICK FLOOR', pack(255, 222, 130));
      for (let i = 0; i < levels(s); i++) {
        text(fb, 22, 55 + i * 10, `${i + 1}: ${FLOOR_NAMES[s.indoors][i]}`, pack(255, 255, 255));
      }
      text(fb, 40, 87, '*: CANCEL', pack(180, 220, 250));
    }
    return;
  }

  // 5. Street Racer mode
  if (s.offroad) {
    offroadFrame(s, fb, dt, jx, jy, k);
    return;
  }

  // 6. Toggle Minimap with 'D'
  const mp = k === 'D';
  if (mp && !s.prevMap) s.showMap = !s.showMap;
  s.prevMap = mp;

  // 7. Play / Dialog / Wasted
  if (s.state === ST_PLAY) {
    if (s.storyMode && s.mission === 20 && s.indoors < 0 && !s.inCar && Math.hypot(s.px - 106.5, s.py - 61.5) < 1.6) {
      if (edge & 16) s.taxiWaiting = true;
      else updatePlayer(s, dt, jx, jy, actEdge && k !== '5', k);
    } else {
      updatePlayer(s, dt, jx, jy, actEdge, k);
    }
    if (s.indoors < 0 && !s.taxiWaiting) updateEnts(s, dt);
    if (s.hurtT > 0) s.hurtT -= dt;
    if (s.wantedCool > 0) s.wantedCool -= dt;
    if (s.wanted > 0) {
      let near = false;
      for (let i = 0; i < NE; i++) {
        if (s.ents[i].kind === COP && s.ents[i].alive) {
          const dx = s.ents[i].x - s.px;
          const dy = s.ents[i].y - s.py;
          if (dx * dx + dy * dy < 11 * 11) near = true;
        }
      }
      if (near) s.loseT = 0;
      else s.loseT += dt;
      if (s.loseT > 5) {
        s.wanted--;
        s.loseT = 0;
      }
    } else if (s.health < 100) {
      s.regenAcc += dt;
      if (s.regenAcc >= 1) {
        s.regenAcc = 0;
        s.health++;
      }
    }
    if (s.indoors < 0 && s.state === ST_PLAY) updateMission(s);
    if (s.health <= 0) {
      s.health = 0;
      s.state = ST_WASTED;
      s.stateT = 2.5;
    }
  } else if (s.state === ST_DIALOG) {
    if ((skipEdge && s.prologue >= 0) || (s.prologue >= 6 && s.uptimeMs - s.sceneStart >= (s.prologue === 7 ? 16000 : 5500))) {
      if (s.prologue !== 7) {
        s.px = 114.5;
        s.py = 68.5;
        s.pa = Math.PI;
        s.mission = 20;
      } else {
        s.px = 77.5;
        s.py = 59.4;
        s.pa = Math.PI / 2;
        s.mission = 21;
      }
      s.prologue = -1;
      s.state = ST_PLAY;
      respawnAll(s);
    } else if (actEdge && s.prologue >= 0 && s.prologue < 6) {
      s.prologue++;
      openDialog(s, OPENING_LINES[s.prologue]);
    } else if ((actEdge || skipEdge) && s.prologue < 0) {
      s.state = ST_PLAY;
    }
  } else {
    s.stateT -= dt;
    if (s.stateT <= 0) {
      const keepMission = s.mission;
      const keepMoney = Math.floor(s.money / 2);
      newGame(s);
      s.mission = keepMission;
      s.prologue = -1;
      s.hotelKey = keepMission >= 22;
      if (keepMission === 20) {
        s.px = 114.5;
        s.py = 68.5;
      }
      if (keepMission >= 21) {
        s.px = 77.5;
        s.py = 59.4;
      }
      s.money = keepMoney;
      s.state = ST_PLAY;
    }
  }

  render(s, fb);
}
