export type SimComponentType =
  | 'esp32'
  // Sources & Ground
  | 'dc_source'
  | 'battery_aa'
  | 'battery_9v'
  | 'battery_18650'
  | 'battery_12v'
  | 'ac_source'
  | 'solar_cell'
  | 'ground'
  // Resistors & Variable Resistive
  | 'resistor'
  | 'resistor_100'
  | 'resistor_220'
  | 'resistor_1k'
  | 'resistor_4k7'
  | 'resistor_10k'
  | 'resistor_100k'
  | 'resistor_power'
  | 'potentiometer'
  | 'trimpot'
  | 'ldr'
  | 'thermistor_ntc'
  // Capacitors & Inductors
  | 'capacitor'
  | 'cap_ceramic'
  | 'cap_film'
  | 'cap_super'
  | 'cap_variable'
  | 'inductor'
  | 'inductor_toroid'
  | 'inductor_air'
  | 'ferrite_bead'
  | 'transformer'
  | 'crystal'
  // Diodes, LEDs & Opto
  | 'diode'
  | 'diode_schottky'
  | 'diode_1n4148'
  | 'diode_zener'
  | 'bridge_rectifier'
  | 'led'
  | 'led_green'
  | 'led_blue'
  | 'led_amber'
  | 'led_white'
  | 'led_rgb'
  | 'photodiode'
  // Transistors & Thyristors
  | 'npn_bjt'
  | 'npn_bc547'
  | 'npn_tip122'
  | 'pnp_bjt'
  | 'nmos_fet'
  | 'nmos_2n7000'
  | 'pmos_fet'
  | 'scr_thyristor'
  | 'triac'
  | 'optocoupler'
  // Switches & Protection
  | 'switch'
  | 'push_button_no'
  | 'push_button_nc'
  | 'spdt_switch'
  | 'dpdt_switch'
  | 'fuse'
  | 'ptc_polyfuse'
  | 'varistor_mov'
  | 'terminal_2pin'
  // Modules, ICs & Loads
  | 'lm317_module'
  | 'lm7805'
  | 'lm7812'
  | 'ams1117_33'
  | 'lm2596_buck'
  | 'mt3608_boost'
  | 'opamp_lm358'
  | 'ne555_timer'
  | 'relay_module'
  | 'relay_spdt'
  | 'motor'
  | 'buzzer'
  | 'lamp_bulb'
  | 'solenoid';

export type AnalogSimComponentType = Exclude<SimComponentType, 'esp32'>;

export type EspPinMode = 'OUTPUT' | 'INPUT' | 'PWM';

export interface EspGpioConfig {
  mode: EspPinMode;
  high: boolean;
  pwmPercent: number;
}

export type LedColorName = 'red' | 'amber' | 'green' | 'blue' | 'white';

export interface CircuitComponent {
  id: string;
  type: SimComponentType;
  label: string;
  x: number;
  y: number;
  rotation?: 0 | 90 | 180 | 270;
  voltage?: number;
  resistanceOhms?: number;
  capacitanceUf?: number;
  capVoltage?: number;
  inductanceUh?: number;
  zenerVolts?: number;
  ledColor?: LedColorName;
  closed?: boolean;
  wiper?: number;
  motorOhms?: number;
  lightPercent?: number;
  tempC?: number;
  maxCurrentMa?: number;
  gpioStates?: Record<string, EspGpioConfig>;
}

export interface CircuitWire {
  id: string;
  from: string;
  to: string;
  color: string;
}

export interface CircuitPinDef {
  id: string;
  label: string;
  dx: number;
  dy: number;
  kind: 'power' | 'ground' | 'gpio' | 'passive' | 'anode' | 'cathode';
}

export interface ResolvedPinPosition {
  key: string;
  compId: string;
  pinId: string;
  label: string;
  kind: CircuitPinDef['kind'];
  x: number;
  y: number;
}

export interface SolvedComponentMetrics {
  compId: string;
  currentMa: number;
  voltageDropV: number;
  powerMw: number;
  isActive: boolean;
  warning?: string;
  adcReadings?: Record<string, { volts: number; raw12Bit: number }>;
  motorRpm?: number;
  capVoltage?: number;
  relayClosed?: boolean;
  fuseBlown?: boolean;
  shortCircuit?: boolean;
}

export interface CircuitSimulationResult {
  converged: boolean;
  shortCircuit: boolean;
  pinVoltages: Record<string, number>;
  wireCurrentsMa: Record<string, number>;
  shortedWireIds: Record<string, boolean>;
  componentMetrics: Record<string, SolvedComponentMetrics>;
  warnings: string[];
}

export interface WireValidationResult {
  ok: boolean;
  reason?: string;
}

export const ESP32_BOARD_PINS: CircuitPinDef[] = [
  { id: '3V3', label: '3V3', dx: -60, dy: -60, kind: 'power' },
  { id: 'VIN', label: '5V', dx: -60, dy: -36, kind: 'power' },
  { id: 'GND', label: 'GND', dx: -60, dy: -12, kind: 'ground' },
  { id: 'GPIO34', label: 'G34 (ADC)', dx: -60, dy: 12, kind: 'gpio' },
  { id: 'GPIO25', label: 'G25', dx: -60, dy: 36, kind: 'gpio' },
  { id: 'GPIO2', label: 'G2 (LED)', dx: 60, dy: -60, kind: 'gpio' },
  { id: 'GPIO4', label: 'G4', dx: 60, dy: -36, kind: 'gpio' },
  { id: 'GPIO16', label: 'G16', dx: 60, dy: -12, kind: 'gpio' },
  { id: 'GPIO18', label: 'G18', dx: 60, dy: 12, kind: 'gpio' },
  { id: 'GPIO23', label: 'G23', dx: 60, dy: 36, kind: 'gpio' },
];

export const DEFAULT_ESP_GPIO_STATES: Record<string, EspGpioConfig> = {
  GPIO2: { mode: 'OUTPUT', high: true, pwmPercent: 100 },
  GPIO4: { mode: 'OUTPUT', high: false, pwmPercent: 100 },
  GPIO16: { mode: 'OUTPUT', high: true, pwmPercent: 50 },
  GPIO18: { mode: 'OUTPUT', high: false, pwmPercent: 100 },
  GPIO23: { mode: 'OUTPUT', high: false, pwmPercent: 100 },
  GPIO25: { mode: 'PWM', high: true, pwmPercent: 60 },
  GPIO34: { mode: 'INPUT', high: false, pwmPercent: 0 },
};

export const LED_FORWARD_VOLTS: Record<LedColorName, number> = {
  red: 2.0,
  amber: 2.1,
  green: 2.8,
  blue: 3.0,
  white: 3.1,
};

export const RESISTOR_BAND_COLORS: string[] = [
  '#111827',
  '#78350F',
  '#DC2626',
  '#EA580C',
  '#EAB308',
  '#16A34A',
  '#2563EB',
  '#9333EA',
  '#64748B',
  '#F8FAFC',
];

export function getResistorColorBands(ohms: number): [string, string, string, string] {
  const safe = Math.max(1, Math.min(99000000, ohms));
  const exp = Math.floor(Math.log10(safe));
  const normalized = safe / Math.pow(10, Math.max(0, exp - 1));
  const twoDigits = Math.max(10, Math.min(99, Math.round(normalized)));
  const d1 = Math.floor(twoDigits / 10);
  const d2 = twoDigits % 10;
  const mult = Math.max(0, Math.min(9, exp - 1));
  return [
    RESISTOR_BAND_COLORS[d1] ?? '#78350F',
    RESISTOR_BAND_COLORS[d2] ?? '#111827',
    RESISTOR_BAND_COLORS[mult] ?? '#DC2626',
    '#D4AF37',
  ];
}

export function isSourceType(type: SimComponentType): boolean {
  return (
    type === 'dc_source' ||
    type === 'battery_aa' ||
    type === 'battery_9v' ||
    type === 'battery_18650' ||
    type === 'battery_12v' ||
    type === 'ac_source' ||
    type === 'solar_cell'
  );
}

export function getDefaultVoltageForSource(comp: CircuitComponent): number {
  if (comp.voltage !== undefined) return comp.voltage;
  switch (comp.type) {
    case 'battery_aa':
      return 1.5;
    case 'battery_9v':
      return 9;
    case 'battery_18650':
      return 3.7;
    case 'battery_12v':
      return 12;
    case 'ac_source':
      return 12;
    case 'solar_cell':
      return 6;
    default:
      return 5;
  }
}

export function getEffectiveResistanceOhms(comp: CircuitComponent): number {
  switch (comp.type) {
    case 'resistor_100':
      return comp.resistanceOhms ?? 100;
    case 'resistor_220':
      return comp.resistanceOhms ?? 220;
    case 'resistor_1k':
      return comp.resistanceOhms ?? 1000;
    case 'resistor_4k7':
      return comp.resistanceOhms ?? 4700;
    case 'resistor_10k':
      return comp.resistanceOhms ?? 10000;
    case 'resistor_100k':
      return comp.resistanceOhms ?? 100000;
    case 'resistor_power':
      return comp.resistanceOhms ?? 10;
    case 'ldr': {
      const lux = Math.max(0, Math.min(100, comp.lightPercent ?? 50));
      return Math.round(50000 * Math.pow(0.008, lux / 100));
    }
    case 'thermistor_ntc': {
      const tc = Math.max(-20, Math.min(120, comp.tempC ?? 25));
      return Math.round(10000 * Math.exp(3950 * (1 / (tc + 273.15) - 1 / 298.15)));
    }
    default:
      return Math.max(0.1, comp.resistanceOhms ?? 1000);
  }
}

export function getComponentPins(comp: CircuitComponent): CircuitPinDef[] {
  switch (comp.type) {
    case 'esp32':
      return ESP32_BOARD_PINS;

    // Upright sources: (+) strictly TOP (0, -40), (-) strictly BOTTOM (0, +40) so wires never overlap or share a point!
    case 'dc_source':
    case 'battery_aa':
    case 'battery_9v':
    case 'battery_18650':
    case 'battery_12v':
    case 'ac_source':
    case 'solar_cell':
      return [
        { id: 'pos', label: '+', dx: 0, dy: -40, kind: 'power' },
        { id: 'neg', label: '−', dx: 0, dy: 40, kind: 'ground' },
      ];

    case 'ground':
      return [{ id: 'gnd', label: 'GND', dx: 0, dy: -20, kind: 'ground' }];

    // 2-pin horizontal passive parts
    case 'resistor':
    case 'resistor_100':
    case 'resistor_220':
    case 'resistor_1k':
    case 'resistor_4k7':
    case 'resistor_10k':
    case 'resistor_100k':
    case 'resistor_power':
    case 'ldr':
    case 'thermistor_ntc':
    case 'inductor':
    case 'inductor_toroid':
    case 'inductor_air':
    case 'ferrite_bead':
    case 'crystal':
    case 'switch':
    case 'push_button_no':
    case 'push_button_nc':
    case 'fuse':
    case 'ptc_polyfuse':
    case 'varistor_mov':
    case 'terminal_2pin':
      return [
        { id: 'p1', label: '1', dx: -40, dy: 0, kind: 'passive' },
        { id: 'p2', label: '2', dx: 40, dy: 0, kind: 'passive' },
      ];

    case 'capacitor':
    case 'cap_super':
      return [
        { id: 'pos', label: '+', dx: -40, dy: 0, kind: 'anode' },
        { id: 'neg', label: '−', dx: 40, dy: 0, kind: 'cathode' },
      ];

    case 'cap_ceramic':
    case 'cap_film':
    case 'cap_variable':
      return [
        { id: 'pos', label: '1', dx: -40, dy: 0, kind: 'passive' },
        { id: 'neg', label: '2', dx: 40, dy: 0, kind: 'passive' },
      ];

    case 'diode':
    case 'diode_schottky':
    case 'diode_1n4148':
    case 'diode_zener':
    case 'led':
    case 'led_green':
    case 'led_blue':
    case 'led_amber':
    case 'led_white':
    case 'photodiode':
      return [
        { id: 'a', label: 'A+', dx: -40, dy: 0, kind: 'anode' },
        { id: 'k', label: 'K−', dx: 40, dy: 0, kind: 'cathode' },
      ];

    case 'bridge_rectifier':
      return [
        { id: 'ac1', label: 'AC1', dx: -54, dy: -14, kind: 'passive' },
        { id: 'ac2', label: 'AC2', dx: -54, dy: 14, kind: 'passive' },
        { id: 'pos', label: 'OUT+', dx: 54, dy: -14, kind: 'power' },
        { id: 'neg', label: 'OUT−', dx: 54, dy: 14, kind: 'ground' },
      ];

    case 'led_rgb':
      return [
        { id: 'r', label: 'R+', dx: -40, dy: -20, kind: 'anode' },
        { id: 'g', label: 'G+', dx: -40, dy: 20, kind: 'anode' },
        { id: 'b', label: 'B+', dx: 40, dy: -20, kind: 'anode' },
        { id: 'k', label: 'K−', dx: 40, dy: 20, kind: 'cathode' },
      ];

    case 'potentiometer':
    case 'trimpot':
      return [
        { id: 'in', label: 'IN', dx: -40, dy: 0, kind: 'passive' },
        { id: 'wiper', label: 'OUT', dx: 0, dy: -40, kind: 'passive' },
        { id: 'gnd', label: 'GND', dx: 40, dy: 0, kind: 'passive' },
      ];

    case 'spdt_switch':
    case 'dpdt_switch':
      return [
        { id: 'com', label: 'COM', dx: -40, dy: 0, kind: 'passive' },
        { id: 'a', label: 'A', dx: 40, dy: -20, kind: 'passive' },
        { id: 'b', label: 'B', dx: 40, dy: 20, kind: 'passive' },
      ];

    case 'npn_bjt':
    case 'npn_bc547':
    case 'npn_tip122':
    case 'pnp_bjt':
    case 'nmos_fet':
    case 'nmos_2n7000':
    case 'pmos_fet':
    case 'scr_thyristor':
    case 'triac':
      return [
        { id: 'b', label: comp.type.includes('mos') ? 'G' : comp.type === 'scr_thyristor' || comp.type === 'triac' ? 'G' : 'B', dx: -40, dy: 0, kind: 'passive' },
        { id: 'c', label: comp.type.includes('mos') ? 'D' : comp.type === 'scr_thyristor' ? 'A' : comp.type === 'triac' ? 'MT2' : 'C', dx: 40, dy: -20, kind: 'passive' },
        { id: 'e', label: comp.type.includes('mos') ? 'S' : comp.type === 'scr_thyristor' ? 'K' : comp.type === 'triac' ? 'MT1' : 'E', dx: 40, dy: 20, kind: 'passive' },
      ];

    case 'optocoupler':
      return [
        { id: 'a', label: 'IN+', dx: -54, dy: -14, kind: 'anode' },
        { id: 'k', label: 'IN−', dx: -54, dy: 14, kind: 'cathode' },
        { id: 'c', label: 'OUT+', dx: 54, dy: -14, kind: 'passive' },
        { id: 'e', label: 'OUT−', dx: 54, dy: 14, kind: 'passive' },
      ];

    case 'transformer':
      return [
        { id: 'p1', label: 'IN1', dx: -54, dy: -14, kind: 'passive' },
        { id: 'p2', label: 'IN2', dx: -54, dy: 14, kind: 'passive' },
        { id: 's1', label: 'OUT+', dx: 54, dy: -14, kind: 'power' },
        { id: 's2', label: 'OUT−', dx: 54, dy: 14, kind: 'ground' },
      ];

    case 'motor':
    case 'buzzer':
    case 'lamp_bulb':
    case 'solenoid':
      return [
        { id: 'p1', label: '+', dx: -40, dy: 0, kind: 'passive' },
        { id: 'p2', label: '−', dx: 40, dy: 0, kind: 'passive' },
      ];

    case 'lm317_module':
      return [
        { id: 'vin', label: 'IN+', dx: -56, dy: 0, kind: 'power' },
        { id: 'adj', label: 'ADJ', dx: 0, dy: 34, kind: 'passive' },
        { id: 'vout', label: 'OUT+', dx: 56, dy: 0, kind: 'power' },
      ];

    case 'lm7805':
    case 'lm7812':
    case 'ams1117_33':
      return [
        { id: 'vin', label: 'IN+', dx: -56, dy: 0, kind: 'power' },
        { id: 'gnd', label: 'GND−', dx: 0, dy: 34, kind: 'ground' },
        { id: 'vout', label: 'OUT+', dx: 56, dy: 0, kind: 'power' },
      ];

    case 'lm2596_buck':
    case 'mt3608_boost':
      return [
        { id: 'vin', label: 'IN+', dx: -56, dy: -14, kind: 'power' },
        { id: 'gnd', label: 'IN−', dx: -56, dy: 14, kind: 'ground' },
        { id: 'vout', label: 'OUT+', dx: 56, dy: -14, kind: 'power' },
        { id: 'gnd_out', label: 'OUT−', dx: 56, dy: 14, kind: 'ground' },
      ];

    case 'opamp_lm358':
      return [
        { id: 'inp', label: 'IN+', dx: -56, dy: -14, kind: 'passive' },
        { id: 'inn', label: 'IN−', dx: -56, dy: 14, kind: 'passive' },
        { id: 'vcc', label: 'VCC+', dx: 0, dy: -34, kind: 'power' },
        { id: 'gnd', label: 'GND−', dx: 0, dy: 34, kind: 'ground' },
        { id: 'out', label: 'OUT+', dx: 56, dy: 0, kind: 'power' },
      ];

    case 'ne555_timer':
      return [
        { id: 'vcc', label: 'VCC+', dx: 0, dy: -34, kind: 'power' },
        { id: 'trig', label: 'TRIG', dx: -56, dy: 0, kind: 'passive' },
        { id: 'gnd', label: 'GND−', dx: 0, dy: 34, kind: 'ground' },
        { id: 'out', label: 'OUT+', dx: 56, dy: 0, kind: 'power' },
      ];

    case 'relay_module':
    case 'relay_spdt':
      return [
        { id: 'coil_p', label: 'IN+', dx: -56, dy: -14, kind: 'power' },
        { id: 'coil_n', label: 'IN−', dx: -56, dy: 14, kind: 'ground' },
        { id: 'com', label: 'OUT COM', dx: 56, dy: -14, kind: 'passive' },
        { id: 'no', label: 'OUT NO', dx: 56, dy: 14, kind: 'passive' },
      ];
  }
}

export function rotateOffset(dx: number, dy: number, rotation: 0 | 90 | 180 | 270 = 0): { dx: number; dy: number } {
  switch (rotation) {
    case 90:
      return { dx: -dy, dy: dx };
    case 180:
      return { dx: -dx, dy: -dy };
    case 270:
      return { dx: dy, dy: -dx };
    default:
      return { dx, dy };
  }
}

export function resolveAllPins(components: CircuitComponent[]): ResolvedPinPosition[] {
  const result: ResolvedPinPosition[] = [];
  for (const comp of components) {
    const defs = getComponentPins(comp);
    for (const def of defs) {
      const rot = rotateOffset(def.dx, def.dy, comp.rotation ?? 0);
      result.push({
        key: `${comp.id}:${def.id}`,
        compId: comp.id,
        pinId: def.id,
        label: def.label,
        kind: def.kind,
        x: Math.round(comp.x + rot.dx),
        y: Math.round(comp.y + rot.dy),
      });
    }
  }
  return result;
}

export function getBreadboardNetId(x: number, y: number): string | null {
  const rx = Math.round(x / 20) * 20;
  const ry = Math.round(y / 20) * 20;
  if (Math.abs(x - rx) > 4 || Math.abs(y - ry) > 4) return null;
  if (rx < 140 || rx > 720) return null;

  if (ry === 90) return 'BB_RAIL_TOP_POS';
  if (ry === 110) return 'BB_RAIL_TOP_NEG';
  if (ry >= 140 && ry <= 220) return `BB_TOP_COL_${rx}`;
  if (ry >= 260 && ry <= 340) return `BB_BOT_COL_${rx}`;
  if (ry === 370) return 'BB_RAIL_BOT_POS';
  if (ry === 390) return 'BB_RAIL_BOT_NEG';
  return null;
}

function solveLinearSystem(matrix: number[][], rhs: number[]): number[] | null {
  const n = rhs.length;
  if (n === 0) return [];
  const a = matrix.map((row, idx) => [...row, rhs[idx]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(a[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(a[r][col]);
      if (val > maxAbs) {
        maxAbs = val;
        pivotRow = r;
      }
    }
    if (maxAbs < 1e-14) return null;

    if (pivotRow !== col) {
      const tmp = a[col];
      a[col] = a[pivotRow];
      a[pivotRow] = tmp;
    }

    const pivot = a[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = a[r][col] / pivot;
      if (factor === 0) continue;
      for (let c = col; c <= n; c++) {
        a[r][c] -= factor * a[col][c];
      }
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let sum = a[r][n];
    for (let c = r + 1; c < n; c++) {
      sum -= a[r][c] * x[c];
    }
    x[r] = sum / a[r][r];
  }
  return x;
}

function getLedColorForType(comp: CircuitComponent): LedColorName {
  if (comp.ledColor) return comp.ledColor;
  switch (comp.type) {
    case 'led_green':
      return 'green';
    case 'led_blue':
      return 'blue';
    case 'led_amber':
      return 'amber';
    case 'led_white':
      return 'white';
    default:
      return 'red';
  }
}

/**
 * Validates whether adding a wire between `fromPinKey` and `toPinKey` would directly
 * merge opposite-polarity pins (+ and -) or collapse a component's two terminals onto
 * the same electrical node (which causes a short circuit or leaves one pin orphaned).
 */
export function validateWireConnection(
  components: CircuitComponent[],
  existingWires: CircuitWire[],
  fromPinKey: string,
  toPinKey: string,
  options: { breadboardEnabled?: boolean } = {}
): WireValidationResult {
  if (fromPinKey === toPinKey) {
    return { ok: false, reason: 'Select a different pin to complete the wire.' };
  }

  const [fromCompId, fromPinId] = fromPinKey.split(':');
  const [toCompId, toPinId] = toPinKey.split(':');
  const pins = resolveAllPins(components);
  const compLookup = new Map(components.map((c) => [c.id, c]));

  if (fromCompId === toCompId) {
    const comp = compLookup.get(fromCompId);
    const label = comp?.label ?? fromCompId;
    const allowedSelfLinks =
      comp?.type === 'potentiometer' || comp?.type === 'trimpot'
        ? (fromPinId === 'wiper' && (toPinId === 'in' || toPinId === 'gnd')) ||
          (toPinId === 'wiper' && (fromPinId === 'in' || fromPinId === 'gnd'))
        : comp?.type === 'opamp_lm358'
        ? (fromPinId === 'out' && toPinId === 'inn') || (toPinId === 'out' && fromPinId === 'inn')
        : false;
    if (!allowedSelfLinks) {
      return {
        ok: false,
        reason: `Blocked: cannot wire ${label}:${fromPinId} directly to ${label}:${toPinId} on the same component — each pin (+ and −) must go to a different part.`,
      };
    }
  }

  const parent = new Map<string, string>();
  for (const p of pins) parent.set(p.key, p.key);

  const find = (k: string): string => {
    let cur = k;
    while (parent.get(cur) !== cur) {
      cur = parent.get(cur) ?? cur;
    }
    return cur;
  };
  const union = (a: string, b: string) => {
    if (!parent.has(a) || !parent.has(b)) return;
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(ra, rb);
  };

  for (const w of existingWires) {
    union(w.from, w.to);
  }
  for (const comp of components) {
    if (comp.type === 'lm2596_buck' || comp.type === 'mt3608_boost') {
      union(`${comp.id}:gnd_out`, `${comp.id}:gnd`);
    }
  }
  if (options.breadboardEnabled) {
    const netBuckets = new Map<string, string>();
    for (const p of pins) {
      const net = getBreadboardNetId(p.x, p.y);
      if (net) {
        const existing = netBuckets.get(net);
        if (existing) union(existing, p.key);
        else netBuckets.set(net, p.key);
      }
    }
  }

  // Merge candidate wire
  union(fromPinKey, toPinKey);

  // Check every power source and component for opposite-pin short circuits
  for (const comp of components) {
    if (isSourceType(comp.type)) {
      if (find(`${comp.id}:pos`) === find(`${comp.id}:neg`)) {
        return {
          ok: false,
          reason: `Short-circuit prevented on ${comp.label}: + and − wires cannot connect to the same pin or node! Connect the − wire to the free − terminal instead.`,
        };
      }
    } else if (
      comp.type === 'capacitor' ||
      comp.type.startsWith('cap_') ||
      comp.type === 'led' ||
      comp.type.startsWith('led_') ||
      comp.type.startsWith('diode') ||
      comp.type === 'photodiode' ||
      comp.type === 'motor' ||
      comp.type === 'lamp_bulb' ||
      comp.type === 'buzzer' ||
      comp.type === 'solenoid' ||
      comp.type === 'resistor' ||
      comp.type.startsWith('resistor_') ||
      comp.type === 'ldr' ||
      comp.type === 'thermistor_ntc' ||
      comp.type === 'inductor' ||
      comp.type.startsWith('inductor_')
    ) {
      const compPins = getComponentPins(comp);
      if (compPins.length === 2) {
        const k1 = `${comp.id}:${compPins[0].id}`;
        const k2 = `${comp.id}:${compPins[1].id}`;
        if (find(k1) === find(k2)) {
          return {
            ok: false,
            reason: `Short-circuit prevented: both pins (${compPins[0].label} and ${compPins[1].label}) of ${comp.label} would connect to the same node! Keep + and − wires separate.`,
          };
        }
      }
    } else if (comp.type === 'relay_module' || comp.type === 'relay_spdt') {
      if (find(`${comp.id}:coil_p`) === find(`${comp.id}:coil_n`)) {
        return {
          ok: false,
          reason: `Short-circuit prevented: relay coil IN+ and IN− on ${comp.label} cannot connect to the same node!`,
        };
      }
    } else if (comp.type === 'lm2596_buck' || comp.type === 'mt3608_boost') {
      if (find(`${comp.id}:vin`) === find(`${comp.id}:gnd`) || find(`${comp.id}:vout`) === find(`${comp.id}:gnd`)) {
        return {
          ok: false,
          reason: `Short-circuit prevented on ${comp.label}: + and − terminals cannot connect to the same node!`,
        };
      }
    }
  }

  return { ok: true };
}

export function solveCircuit(
  components: CircuitComponent[],
  wires: CircuitWire[],
  options: { breadboardEnabled?: boolean; dtSeconds?: number } = {}
): CircuitSimulationResult {
  const dtSeconds = Math.max(0.001, Math.min(0.2, options.dtSeconds ?? 0.04));
  const pins = resolveAllPins(components);

  const parent = new Map<string, string>();
  for (const p of pins) parent.set(p.key, p.key);

  const find = (k: string): string => {
    let cur = k;
    while (parent.get(cur) !== cur) {
      cur = parent.get(cur) ?? cur;
    }
    const root = cur;
    cur = k;
    while (parent.get(cur) !== root) {
      const next = parent.get(cur) ?? root;
      parent.set(cur, root);
      cur = next;
    }
    return root;
  };

  const union = (a: string, b: string) => {
    if (!parent.has(a) || !parent.has(b)) return;
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(ra, rb);
  };

  for (const wire of wires) {
    union(wire.from, wire.to);
  }
  for (const comp of components) {
    if (comp.type === 'lm2596_buck' || comp.type === 'mt3608_boost') {
      union(`${comp.id}:gnd_out`, `${comp.id}:gnd`);
    }
  }

  if (options.breadboardEnabled) {
    const netBuckets = new Map<string, string>();
    for (const p of pins) {
      const net = getBreadboardNetId(p.x, p.y);
      if (net) {
        const existing = netBuckets.get(net);
        if (existing) union(existing, p.key);
        else netBuckets.set(net, p.key);
      }
    }
  }

  const rootToNode = new Map<string, number>();
  let hasExplicitGround = false;

  for (const comp of components) {
    if (comp.type === 'ground') {
      rootToNode.set(find(`${comp.id}:gnd`), 0);
      hasExplicitGround = true;
    } else if (comp.type === 'esp32') {
      rootToNode.set(find(`${comp.id}:GND`), 0);
      hasExplicitGround = true;
    }
  }

  if (!hasExplicitGround) {
    const firstSource = components.find((c) => isSourceType(c.type));
    if (firstSource) {
      rootToNode.set(find(`${firstSource.id}:neg`), 0);
    }
  }

  let nextNodeId = 1;
  for (const p of pins) {
    const root = find(p.key);
    if (!rootToNode.has(root)) {
      rootToNode.set(root, nextNodeId++);
    }
  }

  const numUnknownNodes = nextNodeId - 1;
  const getNode = (compId: string, pinId: string): number => {
    const r = find(`${compId}:${pinId}`);
    return rootToNode.get(r) ?? 0;
  };

  const diodeConducting = new Map<string, boolean>();
  const zenerReverseOn = new Map<string, boolean>();
  const relayEnergized = new Map<string, boolean>();
  const transistorOn = new Map<string, boolean>();
  const fuseBlownMap = new Map<string, boolean>();
  const lm317OutV = new Map<string, number>();
  const lm317DrawA = new Map<string, number>();
  const regDrawA = new Map<string, number>();
  const regOutV = new Map<string, number>();
  const sourceSeriesR = new Map<string, number>();

  for (const c of components) {
    if (isSourceType(c.type)) sourceSeriesR.set(c.id, 0.05);
    if (
      c.type === 'led' ||
      c.type === 'led_green' ||
      c.type === 'led_blue' ||
      c.type === 'led_amber' ||
      c.type === 'led_white' ||
      c.type === 'diode' ||
      c.type === 'diode_schottky' ||
      c.type === 'diode_1n4148' ||
      c.type === 'diode_zener' ||
      c.type === 'optocoupler'
    ) {
      diodeConducting.set(c.id, true);
    }
    if (c.type === 'diode_zener') zenerReverseOn.set(c.id, false);
    if (c.type === 'relay_module' || c.type === 'relay_spdt') relayEnergized.set(c.id, false);
    if (
      c.type === 'npn_bjt' ||
      c.type === 'npn_bc547' ||
      c.type === 'npn_tip122' ||
      c.type === 'pnp_bjt' ||
      c.type === 'nmos_fet' ||
      c.type === 'nmos_2n7000' ||
      c.type === 'pmos_fet' ||
      c.type === 'scr_thyristor' ||
      c.type === 'triac'
    ) {
      transistorOn.set(c.id, false);
    }
    if (c.type === 'fuse' || c.type === 'ptc_polyfuse') fuseBlownMap.set(c.id, false);
    if (c.type === 'lm317_module') {
      lm317OutV.set(c.id, 1.25);
      lm317DrawA.set(c.id, 0.005);
    }
    if (
      c.type === 'lm7805' ||
      c.type === 'lm7812' ||
      c.type === 'ams1117_33' ||
      c.type === 'lm2596_buck' ||
      c.type === 'mt3608_boost' ||
      c.type === 'transformer' ||
      c.type === 'opamp_lm358' ||
      c.type === 'ne555_timer'
    ) {
      regOutV.set(c.id, 0);
      regDrawA.set(c.id, 0);
    }
  }

  let nodeVoltages = new Array<number>(nextNodeId).fill(0);
  let converged = true;

  for (let iter = 0; iter < 16; iter++) {
    const G = Array.from({ length: numUnknownNodes }, () => new Array<number>(numUnknownNodes).fill(0));
    const I = new Array<number>(numUnknownNodes).fill(0);

    const stampConductor = (n1: number, n2: number, g: number) => {
      if (n1 > 0) G[n1 - 1][n1 - 1] += g;
      if (n2 > 0) G[n2 - 1][n2 - 1] += g;
      if (n1 > 0 && n2 > 0) {
        G[n1 - 1][n2 - 1] -= g;
        G[n2 - 1][n1 - 1] -= g;
      }
    };

    const stampNortonSource = (nPos: number, nNeg: number, volts: number, rSeries: number) => {
      const g = 1 / Math.max(0.01, rSeries);
      stampConductor(nPos, nNeg, g);
      const isc = volts * g;
      if (nPos > 0) I[nPos - 1] += isc;
      if (nNeg > 0) I[nNeg - 1] -= isc;
    };

    for (let u = 1; u <= numUnknownNodes; u++) {
      G[u - 1][u - 1] += 1e-9;
    }

    for (const comp of components) {
      if (isSourceType(comp.type)) {
        const nPos = getNode(comp.id, 'pos');
        const nNeg = getNode(comp.id, 'neg');
        const emf = getDefaultVoltageForSource(comp);
        const rSeries = sourceSeriesR.get(comp.id) ?? 0.05;
        stampNortonSource(nPos, nNeg, emf, rSeries);
      } else if (comp.type === 'esp32') {
        const nGnd = getNode(comp.id, 'GND');
        stampNortonSource(getNode(comp.id, '3V3'), nGnd, 3.3, 0.08);
        stampNortonSource(getNode(comp.id, 'VIN'), nGnd, 5.0, 0.08);
        const gpioStates = comp.gpioStates ?? DEFAULT_ESP_GPIO_STATES;
        for (const pinId of ['GPIO2', 'GPIO4', 'GPIO16', 'GPIO18', 'GPIO23', 'GPIO25', 'GPIO34']) {
          const cfg = gpioStates[pinId];
          const nPin = getNode(comp.id, pinId);
          if (!cfg || cfg.mode === 'INPUT') {
            stampConductor(nPin, nGnd, 1e-6);
          } else {
            const vOut =
              cfg.mode === 'PWM' ? 3.3 * (Math.max(0, Math.min(100, cfg.pwmPercent)) / 100) : cfg.high ? 3.3 : 0;
            stampNortonSource(nPin, nGnd, vOut, 40);
          }
        }
      } else if (
        comp.type === 'resistor' ||
        comp.type === 'resistor_100' ||
        comp.type === 'resistor_220' ||
        comp.type === 'resistor_1k' ||
        comp.type === 'resistor_4k7' ||
        comp.type === 'resistor_10k' ||
        comp.type === 'resistor_100k' ||
        comp.type === 'resistor_power' ||
        comp.type === 'ldr' ||
        comp.type === 'thermistor_ntc'
      ) {
        const r = getEffectiveResistanceOhms(comp);
        stampConductor(getNode(comp.id, 'p1'), getNode(comp.id, 'p2'), 1 / r);
      } else if (comp.type === 'terminal_2pin') {
        stampConductor(getNode(comp.id, 'p1'), getNode(comp.id, 'p2'), 1 / 0.05);
      } else if (comp.type === 'varistor_mov') {
        stampConductor(getNode(comp.id, 'p1'), getNode(comp.id, 'p2'), 1e-7);
      } else if (
        comp.type === 'inductor' ||
        comp.type === 'inductor_toroid' ||
        comp.type === 'inductor_air' ||
        comp.type === 'ferrite_bead'
      ) {
        const rDc = Math.max(0.2, Math.min(15, 0.4 + (comp.inductanceUh ?? 470) / 5000));
        stampConductor(getNode(comp.id, 'p1'), getNode(comp.id, 'p2'), 1 / rDc);
      } else if (comp.type === 'crystal') {
        stampConductor(getNode(comp.id, 'p1'), getNode(comp.id, 'p2'), 1e-7);
      } else if (
        comp.type === 'capacitor' ||
        comp.type === 'cap_ceramic' ||
        comp.type === 'cap_film' ||
        comp.type === 'cap_super' ||
        comp.type === 'cap_variable'
      ) {
        const capF = Math.max(1e-7, (comp.capacitanceUf ?? 470) * 1e-6);
        const rEq = Math.max(0.2, dtSeconds / capF);
        const vStored = comp.capVoltage ?? 0;
        stampNortonSource(getNode(comp.id, 'pos'), getNode(comp.id, 'neg'), vStored, rEq);
      } else if (comp.type === 'switch' || comp.type === 'push_button_no' || comp.type === 'push_button_nc') {
        const isClosed = comp.closed ?? comp.type !== 'push_button_no';
        stampConductor(getNode(comp.id, 'p1'), getNode(comp.id, 'p2'), isClosed ? 1 / 0.05 : 1e-8);
      } else if (comp.type === 'spdt_switch' || comp.type === 'dpdt_switch') {
        const nCom = getNode(comp.id, 'com');
        const nA = getNode(comp.id, 'a');
        const nB = getNode(comp.id, 'b');
        const toA = comp.closed ?? true;
        stampConductor(nCom, nA, toA ? 1 / 0.05 : 1e-8);
        stampConductor(nCom, nB, toA ? 1e-8 : 1 / 0.05);
      } else if (comp.type === 'fuse' || comp.type === 'ptc_polyfuse') {
        const blown = fuseBlownMap.get(comp.id) ?? false;
        stampConductor(getNode(comp.id, 'p1'), getNode(comp.id, 'p2'), blown ? 1e-8 : 1 / 0.12);
      } else if (comp.type === 'motor' || comp.type === 'lamp_bulb' || comp.type === 'solenoid') {
        const defaultR = comp.type === 'lamp_bulb' ? 24 : comp.type === 'solenoid' ? 18 : 12;
        const r = Math.max(0.5, comp.motorOhms ?? defaultR);
        stampConductor(getNode(comp.id, 'p1'), getNode(comp.id, 'p2'), 1 / r);
      } else if (comp.type === 'buzzer') {
        stampConductor(getNode(comp.id, 'p1'), getNode(comp.id, 'p2'), 1 / 120);
      } else if (comp.type === 'potentiometer' || comp.type === 'trimpot') {
        const rTot = Math.max(10, comp.resistanceOhms ?? (comp.type === 'trimpot' ? 5000 : 10000));
        const alpha = Math.max(0.01, Math.min(0.99, comp.wiper ?? 0.5));
        const nIn = getNode(comp.id, 'in');
        const nWiper = getNode(comp.id, 'wiper');
        const nGnd = getNode(comp.id, 'gnd');
        stampConductor(nIn, nWiper, 1 / (rTot * (1 - alpha)));
        stampConductor(nWiper, nGnd, 1 / (rTot * alpha));
      } else if (
        comp.type === 'led' ||
        comp.type === 'led_green' ||
        comp.type === 'led_blue' ||
        comp.type === 'led_amber' ||
        comp.type === 'led_white' ||
        comp.type === 'diode' ||
        comp.type === 'diode_schottky' ||
        comp.type === 'diode_1n4148' ||
        comp.type === 'diode_zener' ||
        comp.type === 'photodiode'
      ) {
        const nA = getNode(comp.id, 'a');
        const nK = getNode(comp.id, 'k');
        const isFwd = diodeConducting.get(comp.id) ?? false;
        const isZenerRev = comp.type === 'diode_zener' && (zenerReverseOn.get(comp.id) ?? false);
        const vf =
          comp.type === 'diode_schottky'
            ? 0.3
            : comp.type === 'diode_1n4148'
            ? 0.65
            : comp.type === 'diode' || comp.type === 'diode_zener'
            ? 0.7
            : LED_FORWARD_VOLTS[getLedColorForType(comp)];
        const rOn = comp.type.startsWith('diode') ? 1.5 : 8;
        if (isFwd) {
          stampNortonSource(nA, nK, vf, rOn);
        } else if (isZenerRev) {
          stampNortonSource(nK, nA, comp.zenerVolts ?? 5.1, 2.0);
        } else {
          stampConductor(nA, nK, comp.type === 'photodiode' ? (comp.lightPercent ?? 60) * 1e-6 : 1e-8);
        }
      } else if (comp.type === 'led_rgb') {
        const nK = getNode(comp.id, 'k');
        stampNortonSource(getNode(comp.id, 'r'), nK, 2.0, 12);
        stampNortonSource(getNode(comp.id, 'g'), nK, 2.8, 12);
        stampNortonSource(getNode(comp.id, 'b'), nK, 3.0, 12);
      } else if (comp.type === 'bridge_rectifier') {
        const nAc1 = getNode(comp.id, 'ac1');
        const nAc2 = getNode(comp.id, 'ac2');
        const nPos = getNode(comp.id, 'pos');
        const nNeg = getNode(comp.id, 'neg');
        // Simplified full-wave bridge conduction model when differential |AC1 - AC2| > 1.4V
        const vAc = (nodeVoltages[nAc1] ?? 0) - (nodeVoltages[nAc2] ?? 0);
        if (Math.abs(vAc) > 1.4) {
          stampNortonSource(nPos, nNeg, Math.max(0, Math.abs(vAc) - 1.4), 1.5);
        } else {
          stampConductor(nAc1, nAc2, 1e-6);
        }
      } else if (
        comp.type === 'npn_bjt' ||
        comp.type === 'npn_bc547' ||
        comp.type === 'npn_tip122' ||
        comp.type === 'pnp_bjt' ||
        comp.type === 'nmos_fet' ||
        comp.type === 'nmos_2n7000' ||
        comp.type === 'pmos_fet' ||
        comp.type === 'scr_thyristor' ||
        comp.type === 'triac'
      ) {
        const nB = getNode(comp.id, 'b');
        const nC = getNode(comp.id, 'c');
        const nE = getNode(comp.id, 'e');
        const isFet = comp.type.includes('mos');
        // BJT base-emitter junction diode bias; MOSFET high-Z gate
        stampConductor(nB, nE, isFet ? 1e-8 : 1 / 1200);
        const isOn = transistorOn.get(comp.id) ?? false;
        stampConductor(nC, nE, isOn ? 1 / 0.5 : 1e-7);
      } else if (comp.type === 'optocoupler') {
        const nA = getNode(comp.id, 'a');
        const nK = getNode(comp.id, 'k');
        const ledOn = diodeConducting.get(comp.id) ?? false;
        if (ledOn) stampNortonSource(nA, nK, 1.2, 12);
        else stampConductor(nA, nK, 1e-8);
        stampConductor(getNode(comp.id, 'c'), getNode(comp.id, 'e'), ledOn ? 1 / 4 : 1e-8);
      } else if (comp.type === 'relay_module' || comp.type === 'relay_spdt') {
        stampConductor(getNode(comp.id, 'coil_p'), getNode(comp.id, 'coil_n'), 1 / 70);
        const isClosed = relayEnergized.get(comp.id) ?? false;
        stampConductor(getNode(comp.id, 'com'), getNode(comp.id, 'no'), isClosed ? 1 / 0.05 : 1e-8);
      } else if (comp.type === 'lm317_module') {
        const nVin = getNode(comp.id, 'vin');
        const nVout = getNode(comp.id, 'vout');
        const nAdj = getNode(comp.id, 'adj');
        const vTarget = lm317OutV.get(comp.id) ?? 1.25;
        const drawA = lm317DrawA.get(comp.id) ?? 0;
        stampConductor(nVin, nAdj, 1e-5);
        stampNortonSource(nVout, 0, Math.max(0, vTarget), 0.25);
        if (nVin > 0 && drawA > 0) I[nVin - 1] -= drawA;
      } else if (
        comp.type === 'lm7805' ||
        comp.type === 'lm7812' ||
        comp.type === 'ams1117_33' ||
        comp.type === 'lm2596_buck' ||
        comp.type === 'mt3608_boost'
      ) {
        const nVin = getNode(comp.id, 'vin');
        const nGnd = getNode(comp.id, 'gnd');
        const nVout = getNode(comp.id, 'vout');
        const vT = regOutV.get(comp.id) ?? 0;
        const dA = regDrawA.get(comp.id) ?? 0;
        stampConductor(nVin, nGnd, 1e-4);
        stampNortonSource(nVout, nGnd, Math.max(0, vT), 0.2);
        if (nVin > 0 && dA > 0) I[nVin - 1] -= dA;
      } else if (comp.type === 'transformer') {
        const nP1 = getNode(comp.id, 'p1');
        const nP2 = getNode(comp.id, 'p2');
        const nS1 = getNode(comp.id, 's1');
        const nS2 = getNode(comp.id, 's2');
        stampConductor(nP1, nP2, 1 / 30);
        const vSec = regOutV.get(comp.id) ?? 0;
        stampNortonSource(nS1, nS2, vSec, 0.3);
      } else if (comp.type === 'opamp_lm358') {
        const nVcc = getNode(comp.id, 'vcc');
        const nGnd = getNode(comp.id, 'gnd');
        const nOut = getNode(comp.id, 'out');
        stampConductor(nVcc, nGnd, 1e-4);
        stampNortonSource(nOut, nGnd, regOutV.get(comp.id) ?? 0, 15);
      } else if (comp.type === 'ne555_timer') {
        const nVcc = getNode(comp.id, 'vcc');
        const nGnd = getNode(comp.id, 'gnd');
        const nOut = getNode(comp.id, 'out');
        stampConductor(nVcc, nGnd, 1e-4);
        stampNortonSource(nOut, nGnd, regOutV.get(comp.id) ?? 0, 20);
      }
    }

    const solvedUnknowns = solveLinearSystem(G, I);
    if (!solvedUnknowns) {
      converged = false;
      break;
    }

    const nextV = [0, ...solvedUnknowns];
    let stateChanged = false;

    for (const comp of components) {
      if (
        comp.type === 'led' ||
        comp.type === 'led_green' ||
        comp.type === 'led_blue' ||
        comp.type === 'led_amber' ||
        comp.type === 'led_white' ||
        comp.type === 'diode' ||
        comp.type === 'diode_schottky' ||
        comp.type === 'diode_1n4148' ||
        comp.type === 'diode_zener' ||
        comp.type === 'optocoupler'
      ) {
        const nA = getNode(comp.id, 'a');
        const nK = getNode(comp.id, 'k');
        const vf =
          comp.type === 'optocoupler'
            ? 1.2
            : comp.type === 'diode_schottky'
            ? 0.3
            : comp.type === 'diode_1n4148'
            ? 0.65
            : comp.type === 'diode' || comp.type === 'diode_zener'
            ? 0.7
            : LED_FORWARD_VOLTS[getLedColorForType(comp)];
        const vDrop = nextV[nA] - nextV[nK];
        const wasOn = diodeConducting.get(comp.id) ?? false;
        const shouldBeOn = vDrop > vf - 0.02;
        if (wasOn !== shouldBeOn) {
          diodeConducting.set(comp.id, shouldBeOn);
          stateChanged = true;
        }
        if (comp.type === 'diode_zener') {
          const vz = comp.zenerVolts ?? 5.1;
          const wasZ = zenerReverseOn.get(comp.id) ?? false;
          const shouldZ = nextV[nK] - nextV[nA] > vz - 0.03;
          if (wasZ !== shouldZ) {
            zenerReverseOn.set(comp.id, shouldZ);
            stateChanged = true;
          }
        }
      } else if (comp.type === 'relay_module' || comp.type === 'relay_spdt') {
        const vCoil = Math.abs((nextV[getNode(comp.id, 'coil_p')] ?? 0) - (nextV[getNode(comp.id, 'coil_n')] ?? 0));
        const thresh = comp.type === 'relay_spdt' ? 8.0 : 3.3;
        const wasClosed = relayEnergized.get(comp.id) ?? false;
        const shouldClose = vCoil >= thresh;
        if (wasClosed !== shouldClose) {
          relayEnergized.set(comp.id, shouldClose);
          stateChanged = true;
        }
      } else if (
        comp.type === 'npn_bjt' ||
        comp.type === 'npn_bc547' ||
        comp.type === 'npn_tip122' ||
        comp.type === 'nmos_fet' ||
        comp.type === 'nmos_2n7000' ||
        comp.type === 'scr_thyristor' ||
        comp.type === 'triac'
      ) {
        const vBe = (nextV[getNode(comp.id, 'b')] ?? 0) - (nextV[getNode(comp.id, 'e')] ?? 0);
        const thresh = comp.type.includes('mos') ? 2.1 : comp.type === 'npn_tip122' ? 1.25 : 0.65;
        const wasOn = transistorOn.get(comp.id) ?? false;
        const shouldOn = comp.type === 'triac' ? Math.abs(vBe) > 0.7 : vBe >= thresh;
        if (wasOn !== shouldOn) {
          transistorOn.set(comp.id, shouldOn);
          stateChanged = true;
        }
      } else if (comp.type === 'pnp_bjt' || comp.type === 'pmos_fet') {
        const vEb = (nextV[getNode(comp.id, 'e')] ?? 0) - (nextV[getNode(comp.id, 'b')] ?? 0);
        const thresh = comp.type === 'pmos_fet' ? 2.1 : 0.65;
        const wasOn = transistorOn.get(comp.id) ?? false;
        const shouldOn = vEb >= thresh;
        if (wasOn !== shouldOn) {
          transistorOn.set(comp.id, shouldOn);
          stateChanged = true;
        }
      } else if (comp.type === 'fuse' || comp.type === 'ptc_polyfuse') {
        const iMa = Math.abs(((nextV[getNode(comp.id, 'p1')] ?? 0) - (nextV[getNode(comp.id, 'p2')] ?? 0)) / 0.12) * 1000;
        const limitMa = comp.maxCurrentMa ?? (comp.type === 'ptc_polyfuse' ? 300 : 500);
        if (iMa > limitMa && !(fuseBlownMap.get(comp.id) ?? false)) {
          fuseBlownMap.set(comp.id, true);
          stateChanged = true;
        }
      } else if (comp.type === 'lm317_module') {
        const vIn = nextV[getNode(comp.id, 'vin')] ?? 0;
        const vAdj = nextV[getNode(comp.id, 'adj')] ?? 0;
        const vOut = nextV[getNode(comp.id, 'vout')] ?? 0;
        const maxOut = Math.max(0, vIn - 1.5);
        const nextReg = vIn >= 2.5 ? Math.min(maxOut, Math.max(1.25, vAdj + 1.25)) : 0;
        const prevReg = lm317OutV.get(comp.id) ?? 1.25;
        const blendedReg = prevReg * 0.4 + nextReg * 0.6;
        const nextDraw = vIn >= 2.5 ? Math.max(0.005, (prevReg - vOut) / 0.25 + 0.005) : 0;
        const prevDraw = lm317DrawA.get(comp.id) ?? 0;
        if (Math.abs(nextReg - prevReg) > 0.015 || Math.abs(nextDraw - prevDraw) > 0.005) {
          lm317OutV.set(comp.id, blendedReg);
          lm317DrawA.set(comp.id, prevDraw * 0.4 + nextDraw * 0.6);
          stateChanged = true;
        }
      } else if (
        comp.type === 'lm7805' ||
        comp.type === 'lm7812' ||
        comp.type === 'ams1117_33' ||
        comp.type === 'lm2596_buck' ||
        comp.type === 'mt3608_boost'
      ) {
        const vIn = (nextV[getNode(comp.id, 'vin')] ?? 0) - (nextV[getNode(comp.id, 'gnd')] ?? 0);
        const vOut = (nextV[getNode(comp.id, 'vout')] ?? 0) - (nextV[getNode(comp.id, 'gnd')] ?? 0);
        let nextT = 0;
        if (comp.type === 'lm7805') nextT = vIn >= 6.8 ? 5.0 : Math.max(0, vIn - 1.8);
        else if (comp.type === 'lm7812') nextT = vIn >= 13.8 ? 12.0 : Math.max(0, vIn - 1.8);
        else if (comp.type === 'ams1117_33') nextT = vIn >= 4.4 ? 3.3 : Math.max(0, vIn - 1.1);
        else if (comp.type === 'lm2596_buck') nextT = vIn >= 4.0 ? Math.min(vIn - 1.0, comp.voltage ?? 5.0) : 0;
        else if (comp.type === 'mt3608_boost') nextT = vIn >= 2.0 ? Math.max(vIn, comp.voltage ?? 12.0) : 0;

        const prevT = regOutV.get(comp.id) ?? 0;
        const nextDraw = vIn >= 2.0 ? Math.max(0.004, (prevT - vOut) / 0.2 + 0.004) : 0;
        const prevDraw = regDrawA.get(comp.id) ?? 0;
        if (Math.abs(nextT - prevT) > 0.02 || Math.abs(nextDraw - prevDraw) > 0.005) {
          regOutV.set(comp.id, prevT * 0.4 + nextT * 0.6);
          regDrawA.set(comp.id, prevDraw * 0.4 + nextDraw * 0.6);
          stateChanged = true;
        }
      } else if (comp.type === 'transformer') {
        const vPri = (nextV[getNode(comp.id, 'p1')] ?? 0) - (nextV[getNode(comp.id, 'p2')] ?? 0);
        const nextSec = vPri * 0.5;
        const prevSec = regOutV.get(comp.id) ?? 0;
        if (Math.abs(nextSec - prevSec) > 0.02) {
          regOutV.set(comp.id, nextSec);
          stateChanged = true;
        }
      } else if (comp.type === 'opamp_lm358') {
        const vcc = (nextV[getNode(comp.id, 'vcc')] ?? 0) - (nextV[getNode(comp.id, 'gnd')] ?? 0);
        const vDiff = (nextV[getNode(comp.id, 'inp')] ?? 0) - (nextV[getNode(comp.id, 'inn')] ?? 0);
        const nextOut = vcc > 2.5 ? (vDiff >= 0 ? Math.max(0, vcc - 1.2) : 0) : 0;
        const prevOut = regOutV.get(comp.id) ?? 0;
        if (Math.abs(nextOut - prevOut) > 0.02) {
          regOutV.set(comp.id, nextOut);
          stateChanged = true;
        }
      } else if (comp.type === 'ne555_timer') {
        const vcc = (nextV[getNode(comp.id, 'vcc')] ?? 0) - (nextV[getNode(comp.id, 'gnd')] ?? 0);
        const vTrig = (nextV[getNode(comp.id, 'trig')] ?? 0) - (nextV[getNode(comp.id, 'gnd')] ?? 0);
        const nextOut = vcc >= 4.5 ? (vTrig < vcc / 3 ? vcc - 1.2 : 0) : 0;
        const prevOut = regOutV.get(comp.id) ?? 0;
        if (Math.abs(nextOut - prevOut) > 0.02) {
          regOutV.set(comp.id, nextOut);
          stateChanged = true;
        }
      }
    }

    nodeVoltages = nextV;
    if (!stateChanged) break;
  }

  const pinVoltages: Record<string, number> = {};
  for (const p of pins) {
    const nodeIdx = getNode(p.compId, p.pinId);
    pinVoltages[p.key] = Math.round((nodeVoltages[nodeIdx] ?? 0) * 1000) / 1000;
  }

  const componentMetrics: Record<string, SolvedComponentMetrics> = {};
  const warnings: string[] = [];

  for (const comp of components) {
    if (
      comp.type === 'resistor' ||
      comp.type === 'resistor_100' ||
      comp.type === 'resistor_220' ||
      comp.type === 'resistor_1k' ||
      comp.type === 'resistor_4k7' ||
      comp.type === 'resistor_10k' ||
      comp.type === 'resistor_100k' ||
      comp.type === 'resistor_power' ||
      comp.type === 'ldr' ||
      comp.type === 'thermistor_ntc'
    ) {
      const vDrop = (nodeVoltages[getNode(comp.id, 'p1')] ?? 0) - (nodeVoltages[getNode(comp.id, 'p2')] ?? 0);
      const r = getEffectiveResistanceOhms(comp);
      const currentMa = (vDrop / r) * 1000;
      const powerMw = Math.abs(vDrop * currentMa);
      const limitMw = comp.type === 'resistor_power' ? 5000 : 250;
      componentMetrics[comp.id] = {
        compId: comp.id,
        currentMa: Math.round(currentMa * 100) / 100,
        voltageDropV: Math.round(vDrop * 1000) / 1000,
        powerMw: Math.round(powerMw * 100) / 100,
        isActive: Math.abs(currentMa) > 0.05,
        warning: powerMw > limitMw ? `High power (${powerMw.toFixed(0)} mW > ${limitMw} mW rating)` : undefined,
      };
    } else if (
      comp.type === 'inductor' ||
      comp.type === 'inductor_toroid' ||
      comp.type === 'inductor_air' ||
      comp.type === 'ferrite_bead'
    ) {
      const vDrop = (nodeVoltages[getNode(comp.id, 'p1')] ?? 0) - (nodeVoltages[getNode(comp.id, 'p2')] ?? 0);
      const rDc = Math.max(0.2, Math.min(15, 0.4 + (comp.inductanceUh ?? 470) / 5000));
      const currentMa = (vDrop / rDc) * 1000;
      componentMetrics[comp.id] = {
        compId: comp.id,
        currentMa: Math.round(currentMa * 100) / 100,
        voltageDropV: Math.round(vDrop * 1000) / 1000,
        powerMw: Math.round(Math.abs(vDrop * currentMa) * 100) / 100,
        isActive: Math.abs(currentMa) > 0.5,
      };
    } else if (
      comp.type === 'capacitor' ||
      comp.type === 'cap_ceramic' ||
      comp.type === 'cap_film' ||
      comp.type === 'cap_super' ||
      comp.type === 'cap_variable'
    ) {
      const vTerm = (nodeVoltages[getNode(comp.id, 'pos')] ?? 0) - (nodeVoltages[getNode(comp.id, 'neg')] ?? 0);
      const capF = Math.max(1e-7, (comp.capacitanceUf ?? 470) * 1e-6);
      const rEq = Math.max(0.2, dtSeconds / capF);
      const vPrev = comp.capVoltage ?? 0;
      const currentMa = ((vTerm - vPrev) / rEq) * 1000;
      componentMetrics[comp.id] = {
        compId: comp.id,
        currentMa: Math.round(currentMa * 100) / 100,
        voltageDropV: Math.round(vTerm * 1000) / 1000,
        powerMw: Math.round(Math.abs(vTerm * currentMa) * 100) / 100,
        isActive: Math.abs(vTerm) > 0.05 || Math.abs(currentMa) > 0.05,
        capVoltage: Math.round(vTerm * 1000) / 1000,
      };
    } else if (
      comp.type === 'led' ||
      comp.type === 'led_green' ||
      comp.type === 'led_blue' ||
      comp.type === 'led_amber' ||
      comp.type === 'led_white' ||
      comp.type === 'diode' ||
      comp.type === 'diode_schottky' ||
      comp.type === 'diode_1n4148' ||
      comp.type === 'diode_zener' ||
      comp.type === 'photodiode'
    ) {
      const vDrop = (nodeVoltages[getNode(comp.id, 'a')] ?? 0) - (nodeVoltages[getNode(comp.id, 'k')] ?? 0);
      const vf =
        comp.type === 'diode_schottky'
          ? 0.3
          : comp.type === 'diode_1n4148'
          ? 0.65
          : comp.type === 'diode' || comp.type === 'diode_zener'
          ? 0.7
          : LED_FORWARD_VOLTS[getLedColorForType(comp)];
      const rOn = comp.type.startsWith('diode') ? 1.5 : 8;
      const isFwd = diodeConducting.get(comp.id) && vDrop >= vf - 0.05;
      const isZRev = comp.type === 'diode_zener' && (zenerReverseOn.get(comp.id) ?? false);
      const currentMa = isFwd
        ? Math.max(0, ((vDrop - vf) / rOn) * 1000)
        : isZRev
        ? Math.max(0, ((-vDrop - (comp.zenerVolts ?? 5.1)) / 2.0) * 1000)
        : 0;
      let warning: string | undefined;
      if (comp.type.startsWith('led') && currentMa > 30) {
        warning = `${comp.label}: Overcurrent (${currentMa.toFixed(1)} mA) — add a series resistor!`;
        warnings.push(warning);
      }
      componentMetrics[comp.id] = {
        compId: comp.id,
        currentMa: Math.round(currentMa * 100) / 100,
        voltageDropV: Math.round(vDrop * 1000) / 1000,
        powerMw: Math.round(Math.abs(vDrop * currentMa) * 100) / 100,
        isActive: currentMa >= 0.4,
        warning,
      };
    } else if (comp.type === 'switch' || comp.type === 'push_button_no' || comp.type === 'push_button_nc') {
      const isClosed = comp.closed ?? comp.type !== 'push_button_no';
      const vDrop = (nodeVoltages[getNode(comp.id, 'p1')] ?? 0) - (nodeVoltages[getNode(comp.id, 'p2')] ?? 0);
      const currentMa = (vDrop / (isClosed ? 0.05 : 1e8)) * 1000;
      componentMetrics[comp.id] = {
        compId: comp.id,
        currentMa: Math.round(currentMa * 100) / 100,
        voltageDropV: Math.round(vDrop * 1000) / 1000,
        powerMw: Math.round(Math.abs(vDrop * currentMa) * 100) / 100,
        isActive: Boolean(isClosed),
      };
    } else if (comp.type === 'fuse' || comp.type === 'ptc_polyfuse') {
      const blown = fuseBlownMap.get(comp.id) ?? false;
      const vDrop = (nodeVoltages[getNode(comp.id, 'p1')] ?? 0) - (nodeVoltages[getNode(comp.id, 'p2')] ?? 0);
      const currentMa = blown ? 0 : (vDrop / 0.12) * 1000;
      const warning = blown ? `${comp.label}: Fuse blown / tripped (> ${comp.maxCurrentMa ?? 500} mA)!` : undefined;
      if (warning) warnings.push(warning);
      componentMetrics[comp.id] = {
        compId: comp.id,
        currentMa: Math.round(currentMa * 100) / 100,
        voltageDropV: Math.round(vDrop * 1000) / 1000,
        powerMw: Math.round(Math.abs(vDrop * currentMa) * 100) / 100,
        isActive: !blown && Math.abs(currentMa) > 0.2,
        fuseBlown: blown,
        warning,
      };
    } else if (comp.type === 'motor' || comp.type === 'lamp_bulb' || comp.type === 'solenoid' || comp.type === 'buzzer') {
      const defaultR = comp.type === 'buzzer' ? 120 : comp.type === 'lamp_bulb' ? 24 : comp.type === 'solenoid' ? 18 : 12;
      const vDrop = (nodeVoltages[getNode(comp.id, 'p1')] ?? 0) - (nodeVoltages[getNode(comp.id, 'p2')] ?? 0);
      const r = Math.max(0.5, comp.motorOhms ?? defaultR);
      const currentMa = (vDrop / r) * 1000;
      componentMetrics[comp.id] = {
        compId: comp.id,
        currentMa: Math.round(currentMa * 100) / 100,
        voltageDropV: Math.round(vDrop * 1000) / 1000,
        powerMw: Math.round(Math.abs(vDrop * currentMa) * 100) / 100,
        isActive: Math.abs(vDrop) > 0.4,
        motorRpm: comp.type === 'motor' ? Math.round(Math.abs(vDrop) * 280) : undefined,
      };
    } else if (comp.type === 'relay_module' || comp.type === 'relay_spdt') {
      const vCoil =
        (nodeVoltages[getNode(comp.id, 'coil_p')] ?? 0) - (nodeVoltages[getNode(comp.id, 'coil_n')] ?? 0);
      const isClosed = relayEnergized.get(comp.id) ?? false;
      const vCom = nodeVoltages[getNode(comp.id, 'com')] ?? 0;
      const vNo = nodeVoltages[getNode(comp.id, 'no')] ?? 0;
      const contactMa = isClosed ? ((vCom - vNo) / 0.05) * 1000 : 0;
      const coilMa = (vCoil / 70) * 1000;
      componentMetrics[comp.id] = {
        compId: comp.id,
        currentMa: Math.round((Math.abs(contactMa) > 0.5 ? contactMa : coilMa) * 100) / 100,
        voltageDropV: Math.round(vCoil * 1000) / 1000,
        powerMw: Math.round(Math.abs(vCoil * coilMa) * 100) / 100,
        isActive: isClosed,
        relayClosed: isClosed,
      };
    } else if (
      comp.type === 'npn_bjt' ||
      comp.type === 'npn_bc547' ||
      comp.type === 'npn_tip122' ||
      comp.type === 'pnp_bjt' ||
      comp.type === 'nmos_fet' ||
      comp.type === 'nmos_2n7000' ||
      comp.type === 'pmos_fet' ||
      comp.type === 'scr_thyristor' ||
      comp.type === 'triac'
    ) {
      const isOn = transistorOn.get(comp.id) ?? false;
      const vCe = (nodeVoltages[getNode(comp.id, 'c')] ?? 0) - (nodeVoltages[getNode(comp.id, 'e')] ?? 0);
      const currentMa = isOn ? (vCe / 0.5) * 1000 : 0;
      componentMetrics[comp.id] = {
        compId: comp.id,
        currentMa: Math.round(currentMa * 100) / 100,
        voltageDropV: Math.round(vCe * 1000) / 1000,
        powerMw: Math.round(Math.abs(vCe * currentMa) * 100) / 100,
        isActive: isOn,
      };
    } else if (comp.type === 'lm317_module') {
      const vIn = nodeVoltages[getNode(comp.id, 'vin')] ?? 0;
      const vOut = nodeVoltages[getNode(comp.id, 'vout')] ?? 0;
      const vTarget = lm317OutV.get(comp.id) ?? 0;
      const currentMa = ((vTarget - vOut) / 0.25) * 1000;
      componentMetrics[comp.id] = {
        compId: comp.id,
        currentMa: Math.round(currentMa * 100) / 100,
        voltageDropV: Math.round(Math.max(0, vIn - vOut) * 1000) / 1000,
        powerMw: Math.round(Math.abs((vIn - vOut) * currentMa) * 100) / 100,
        isActive: vOut >= 1.0,
      };
    } else if (
      comp.type === 'lm7805' ||
      comp.type === 'lm7812' ||
      comp.type === 'ams1117_33' ||
      comp.type === 'lm2596_buck' ||
      comp.type === 'mt3608_boost'
    ) {
      const vIn = nodeVoltages[getNode(comp.id, 'vin')] ?? 0;
      const vOut = nodeVoltages[getNode(comp.id, 'vout')] ?? 0;
      const vT = regOutV.get(comp.id) ?? 0;
      const currentMa = ((vT - vOut) / 0.2) * 1000;
      componentMetrics[comp.id] = {
        compId: comp.id,
        currentMa: Math.round(currentMa * 100) / 100,
        voltageDropV: Math.round(Math.max(0, vIn - vOut) * 1000) / 1000,
        powerMw: Math.round(Math.abs((vIn - vOut) * currentMa) * 100) / 100,
        isActive: vOut >= 1.0,
      };
    } else if (isSourceType(comp.type)) {
      const nPos = getNode(comp.id, 'pos');
      const nNeg = getNode(comp.id, 'neg');
      const vp = nodeVoltages[nPos] ?? 0;
      const vn = nodeVoltages[nNeg] ?? 0;
      const emf = getDefaultVoltageForSource(comp);
      const sameNodeShort = nPos === nNeg;
      const rSeries = sourceSeriesR.get(comp.id) ?? 0.05;
      const currentMa = sameNodeShort ? 0 : ((emf - (vp - vn)) / rSeries) * 1000;
      const deadShort = !sameNodeShort && emf > 0.2 && Math.abs(vp - vn) < emf * 0.25 && Math.abs(currentMa) > 2500;
      const isShort = sameNodeShort || deadShort;
      let warning: string | undefined;
      if (sameNodeShort) {
        warning = `${comp.label}: SHORT CIRCUIT (+ and − pins meet on the same pin/node)! Output shut off — connect + and − to separate pins.`;
        warnings.push(warning);
      } else if (deadShort) {
        warning = `${comp.label}: Short circuit / excessive draw (${(Math.abs(currentMa) / 1000).toFixed(2)} A)!`;
        warnings.push(warning);
      }
      componentMetrics[comp.id] = {
        compId: comp.id,
        currentMa: isShort ? 0 : Math.round(currentMa * 100) / 100,
        voltageDropV: sameNodeShort ? 0 : Math.round((vp - vn) * 1000) / 1000,
        powerMw: isShort ? 0 : Math.round(Math.abs((vp - vn) * currentMa) * 100) / 100,
        isActive: !isShort,
        shortCircuit: isShort,
        warning,
      };
    } else if (comp.type === 'esp32') {
      const gndV = nodeVoltages[getNode(comp.id, 'GND')] ?? 0;
      const gpio34V = Math.max(0, Math.min(3.3, (nodeVoltages[getNode(comp.id, 'GPIO34')] ?? 0) - gndV));
      const raw12Bit = Math.round((gpio34V / 3.3) * 4095);
      const v33 = (nodeVoltages[getNode(comp.id, '3V3')] ?? 0) - gndV;
      const i33Ma = ((3.3 - v33) / 0.08) * 1000;
      componentMetrics[comp.id] = {
        compId: comp.id,
        currentMa: Math.round(i33Ma * 100) / 100,
        voltageDropV: 3.3,
        powerMw: Math.round(Math.abs(3.3 * i33Ma) * 100) / 100,
        isActive: true,
        adcReadings: { GPIO34: { volts: Math.round(gpio34V * 1000) / 1000, raw12Bit } },
      };
    } else if (comp.type === 'potentiometer' || comp.type === 'trimpot') {
      const vIn = nodeVoltages[getNode(comp.id, 'in')] ?? 0;
      const vWiper = nodeVoltages[getNode(comp.id, 'wiper')] ?? 0;
      const vGnd = nodeVoltages[getNode(comp.id, 'gnd')] ?? 0;
      const rTot = Math.max(10, comp.resistanceOhms ?? 10000);
      const currentMa = ((vIn - vGnd) / rTot) * 1000;
      componentMetrics[comp.id] = {
        compId: comp.id,
        currentMa: Math.round(currentMa * 100) / 100,
        voltageDropV: Math.round((vWiper - vGnd) * 1000) / 1000,
        powerMw: Math.round(Math.abs((vIn - vGnd) * currentMa) * 100) / 100,
        isActive: Math.abs(vIn - vGnd) > 0.05,
      };
    } else {
      const compPins = getComponentPins(comp);
      const vVals = compPins.map((p) => nodeVoltages[getNode(comp.id, p.id)] ?? 0);
      const vSpan = vVals.length > 0 ? Math.max(...vVals) - Math.min(...vVals) : 0;
      componentMetrics[comp.id] = {
        compId: comp.id,
        currentMa: 0,
        voltageDropV: Math.round(vSpan * 1000) / 1000,
        powerMw: 0,
        isActive: vSpan > 0.5,
      };
    }
  }

  // Flag any wired 2-terminal component whose pins meet on the exact same node
  const wiredPinSet = new Set<string>();
  for (const w of wires) {
    wiredPinSet.add(w.from);
    wiredPinSet.add(w.to);
  }
  const shortedNodes = new Set<number>();
  let anyShortCircuit = false;
  for (const comp of components) {
    if (!isSourceType(comp.type)) {
      const compPins = getComponentPins(comp);
      if (compPins.length === 2) {
        const k1 = `${comp.id}:${compPins[0].id}`;
        const k2 = `${comp.id}:${compPins[1].id}`;
        if (wiredPinSet.has(k1) && wiredPinSet.has(k2) && getNode(comp.id, compPins[0].id) === getNode(comp.id, compPins[1].id)) {
          const metric = componentMetrics[comp.id];
          if (metric) {
            metric.shortCircuit = true;
            metric.isActive = false;
            metric.currentMa = 0;
            metric.voltageDropV = 0;
            metric.warning = `${comp.label}: Short circuit — both pins meet on the same node! Connect + and − to different pins.`;
            warnings.push(metric.warning);
          }
        }
      }
    }
    if (componentMetrics[comp.id]?.shortCircuit) {
      anyShortCircuit = true;
      if (isSourceType(comp.type)) {
        shortedNodes.add(getNode(comp.id, 'pos'));
        shortedNodes.add(getNode(comp.id, 'neg'));
      } else {
        const compPins = getComponentPins(comp);
        if (compPins.length === 2) {
          shortedNodes.add(getNode(comp.id, compPins[0].id));
        }
      }
    }
  }

  const wireCurrentsMa: Record<string, number> = {};
  const shortedWireIds: Record<string, boolean> = {};
  for (const w of wires) {
    const [compIdFrom, pinIdFrom] = w.from.split(':');
    const [compIdTo, pinIdTo] = w.to.split(':');
    const nFrom = getNode(compIdFrom, pinIdFrom);
    const nTo = getNode(compIdTo, pinIdTo);
    const fromMetric = componentMetrics[compIdFrom];
    const toMetric = componentMetrics[compIdTo];
    const touchesShort =
      Boolean(fromMetric?.shortCircuit) ||
      Boolean(toMetric?.shortCircuit) ||
      shortedNodes.has(nFrom) ||
      shortedNodes.has(nTo);

    if (touchesShort) {
      shortedWireIds[w.id] = true;
      wireCurrentsMa[w.id] = 0;
      continue;
    }

    const mFrom = Math.abs(fromMetric?.currentMa ?? 0);
    const mTo = Math.abs(toMetric?.currentMa ?? 0);
    const effective = mFrom > 0.05 && mTo > 0.05 ? Math.min(mFrom, mTo) : Math.max(mFrom, mTo);
    wireCurrentsMa[w.id] = Math.round(effective * 100) / 100;
  }

  return {
    converged,
    shortCircuit: anyShortCircuit,
    pinVoltages,
    wireCurrentsMa,
    shortedWireIds,
    componentMetrics,
    warnings,
  };
}

export interface StarterCircuitPreset {
  id: string;
  name: string;
  description: string;
  breadboardDefault: boolean;
  components: CircuitComponent[];
  wires: CircuitWire[];
}

export const ANALOG_STARTER_CIRCUITS: StarterCircuitPreset[] = [
  {
    id: 'analog_switch_led',
    name: '5V Switch + Resistor + LED',
    description: 'Classic analog LED loop with upright 5V supply (+ top, − bottom), toggle switch, 220 Ω resistor, and green LED.',
    breadboardDefault: false,
    components: [
      { id: 'vcc1', type: 'dc_source', label: 'PS1 (5V)', x: 160, y: 220, rotation: 0, voltage: 5 },
      { id: 'sw1', type: 'switch', label: 'SW1', x: 320, y: 140, rotation: 0, closed: true },
      { id: 'r1', type: 'resistor', label: 'R1', x: 500, y: 140, rotation: 0, resistanceOhms: 220 },
      { id: 'led1', type: 'led_green', label: 'LED1', x: 640, y: 220, rotation: 0, ledColor: 'green' },
      { id: 'gnd1', type: 'ground', label: 'GND', x: 160, y: 340, rotation: 0 },
    ],
    wires: [
      { id: 'w1', from: 'vcc1:pos', to: 'sw1:p1', color: '#EF4444' },
      { id: 'w2', from: 'sw1:p2', to: 'r1:p1', color: '#F59E0B' },
      { id: 'w3', from: 'r1:p2', to: 'led1:a', color: '#22C55E' },
      { id: 'w4', from: 'led1:k', to: 'vcc1:neg', color: '#64748B' },
      { id: 'w5', from: 'vcc1:neg', to: 'gnd1:gnd', color: '#64748B' },
    ],
  },
  {
    id: 'analog_rc_capacitor',
    name: 'RC Capacitor Charge Bank',
    description: '9V battery charges a 1000 µF capacitor through 1 kΩ while powering an Amber LED.',
    breadboardDefault: false,
    components: [
      { id: 'vcc1', type: 'battery_9v', label: 'BT1 (9V)', x: 140, y: 220, rotation: 0, voltage: 9 },
      { id: 'sw1', type: 'switch', label: 'SW1', x: 280, y: 140, rotation: 0, closed: true },
      { id: 'r1', type: 'resistor', label: 'R1', x: 440, y: 140, rotation: 0, resistanceOhms: 1000 },
      { id: 'c1', type: 'capacitor', label: 'C1', x: 560, y: 260, rotation: 0, capacitanceUf: 1000, capVoltage: 0 },
      { id: 'led1', type: 'led_amber', label: 'LED1', x: 700, y: 220, rotation: 0, ledColor: 'amber' },
      { id: 'gnd1', type: 'ground', label: 'GND', x: 140, y: 340, rotation: 0 },
    ],
    wires: [
      { id: 'w1', from: 'vcc1:pos', to: 'sw1:p1', color: '#EF4444' },
      { id: 'w2', from: 'sw1:p2', to: 'r1:p1', color: '#F59E0B' },
      { id: 'w3', from: 'r1:p2', to: 'c1:pos', color: '#38BDF8' },
      { id: 'w4', from: 'r1:p2', to: 'led1:a', color: '#F59E0B' },
      { id: 'w5', from: 'c1:neg', to: 'vcc1:neg', color: '#64748B' },
      { id: 'w6', from: 'led1:k', to: 'vcc1:neg', color: '#64748B' },
      { id: 'w7', from: 'vcc1:neg', to: 'gnd1:gnd', color: '#64748B' },
    ],
  },
  {
    id: 'analog_relay_motor',
    name: '5V Relay Module + 12V Motor',
    description: 'Clean upright 5V & 12V sources: 5V switch energizes the relay module to drive a 12V DC motor.',
    breadboardDefault: false,
    components: [
      { id: 'v5', type: 'dc_source', label: 'PS1 (5V)', x: 140, y: 140, rotation: 0, voltage: 5 },
      { id: 'sw1', type: 'switch', label: 'SW1', x: 280, y: 120, rotation: 0, closed: true },
      { id: 'k1', type: 'relay_module', label: 'K1 RELAY', x: 460, y: 200, rotation: 0 },
      { id: 'v12', type: 'battery_12v', label: 'BT1 (12V)', x: 140, y: 320, rotation: 0, voltage: 12 },
      { id: 'm1', type: 'motor', label: 'M1', x: 660, y: 240, rotation: 0, motorOhms: 12 },
      { id: 'gnd1', type: 'ground', label: 'GND', x: 140, y: 420, rotation: 0 },
    ],
    wires: [
      { id: 'w1', from: 'v5:pos', to: 'sw1:p1', color: '#EF4444' },
      { id: 'w2', from: 'sw1:p2', to: 'k1:coil_p', color: '#F59E0B' },
      { id: 'w3', from: 'k1:coil_n', to: 'v5:neg', color: '#64748B' },
      { id: 'w4', from: 'v5:neg', to: 'gnd1:gnd', color: '#64748B' },
      { id: 'w5', from: 'v12:pos', to: 'k1:com', color: '#EF4444' },
      { id: 'w6', from: 'k1:no', to: 'm1:p1', color: '#22C55E' },
      { id: 'w7', from: 'm1:p2', to: 'v12:neg', color: '#64748B' },
      { id: 'w8', from: 'v12:neg', to: 'gnd1:gnd', color: '#64748B' },
    ],
  },
  {
    id: 'analog_lm317_reg',
    name: 'LM317 Variable Regulator Module',
    description: '12V input regulated cleanly with LM317 module + 240 Ω feedback resistor + 5 kΩ potentiometer.',
    breadboardDefault: false,
    components: [
      { id: 'v12', type: 'dc_source', label: 'PS1 (12V)', x: 160, y: 200, rotation: 0, voltage: 12 },
      { id: 'u1', type: 'lm317_module', label: 'U1 LM317', x: 360, y: 170, rotation: 0 },
      { id: 'r1', type: 'resistor', label: 'R1', x: 520, y: 220, rotation: 0, resistanceOhms: 240 },
      { id: 'pot1', type: 'potentiometer', label: 'RV1 (5kΩ)', x: 360, y: 310, rotation: 0, resistanceOhms: 5000, wiper: 0.6 },
      { id: 'm1', type: 'motor', label: 'M1 LOAD', x: 680, y: 170, rotation: 0, motorOhms: 24 },
      { id: 'gnd1', type: 'ground', label: 'GND', x: 160, y: 340, rotation: 0 },
    ],
    wires: [
      { id: 'w1', from: 'v12:pos', to: 'u1:vin', color: '#EF4444' },
      { id: 'w2', from: 'u1:vout', to: 'm1:p1', color: '#F59E0B' },
      { id: 'w3', from: 'u1:vout', to: 'r1:p1', color: '#F59E0B' },
      { id: 'w4', from: 'r1:p2', to: 'u1:adj', color: '#38BDF8' },
      { id: 'w5', from: 'u1:adj', to: 'pot1:wiper', color: '#38BDF8' },
      { id: 'w6', from: 'pot1:in', to: 'pot1:wiper', color: '#38BDF8' },
      { id: 'w7', from: 'pot1:gnd', to: 'gnd1:gnd', color: '#64748B' },
      { id: 'w8', from: 'm1:p2', to: 'gnd1:gnd', color: '#64748B' },
      { id: 'w9', from: 'v12:neg', to: 'gnd1:gnd', color: '#64748B' },
    ],
  },
];

export const STARTER_CIRCUITS = ANALOG_STARTER_CIRCUITS;
