import { nearestE24Value } from './proToolsMath';

// 1. LED Array Helper
export const LED_COLORS = [
  { id: 'red', label: 'Red', vf: 1.9, hex: '#EF4444' },
  { id: 'yellow', label: 'Yellow', vf: 2.1, hex: '#FACC15' },
  { id: 'green', label: 'Green', vf: 2.2, hex: '#22C55E' },
  { id: 'blue', label: 'Blue', vf: 3.1, hex: '#3B82F6' },
  { id: 'white', label: 'White', vf: 3.2, hex: '#F1F5F9' },
];

export function calcSimpleLedArray(params: {
  supplyV: number;
  ledVf: number;
  ledMa: number;
  count: number;
}) {
  const vs = Math.max(2, params.supplyV);
  const vf = Math.max(1.2, params.ledVf);
  const ma = Math.max(1, params.ledMa);
  const count = Math.max(1, Math.min(100, Math.round(params.count)));

  // Leave at least ~1V headroom for resistor stability
  const perRow = Math.max(1, Math.floor((vs - 0.8) / vf));
  const rows = Math.ceil(count / perRow);
  const ledsInLastRow = count - perRow * (rows - 1);
  const resistorForRow = (rowCount: number) => {
    const drop = Math.max(0.1, vs - rowCount * vf);
    const raw = drop / (ma / 1000);
    return nearestE24Value(raw, 'up');
  };
  const rMain = resistorForRow(perRow);
  const totalMa = rows * ma;
  const totalW = (vs * totalMa) / 1000;
  return { perRow, rows, ledsInLastRow, rMain, totalMa, totalW, resistorTooSmall: vs <= vf + 0.3 };
}

// 2. Hex -> RGB
export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { r: 7, g: 89, b: 133 };
  return {
    r: Number.parseInt(clean.slice(0, 2), 16),
    g: Number.parseInt(clean.slice(2, 4), 16),
    b: Number.parseInt(clean.slice(4, 6), 16),
  };
}

// 3. Speaker Ohms Combiner
export function calcSpeakers(params: {
  ohmsEach: number;
  count: 2 | 4;
  wiring: 'series' | 'parallel';
}) {
  const total =
    params.wiring === 'series'
      ? params.ohmsEach * params.count
      : params.ohmsEach / params.count;
  const status: 'safe' | 'careful' | 'low' =
    total >= 4 ? 'safe' : total >= 2 ? 'careful' : 'low';
  const note =
    status === 'safe'
      ? 'Safe for almost all home amps and mini audio boards!'
      : status === 'careful'
        ? 'Low load — only use if your amplifier says 2 Ω stable.'
        : 'Too low! Can overheat small amps. Try Series wiring instead.';
  return { total, status, note };
}

// 4. Musical notes for Buzzer Player
export const BUZZER_NOTES = [
  { note: 'C4', freq: 262, black: false },
  { note: 'D4', freq: 294, black: false },
  { note: 'E4', freq: 330, black: false },
  { note: 'F4', freq: 349, black: false },
  { note: 'G4', freq: 392, black: false },
  { note: 'A4', freq: 440, black: false },
  { note: 'B4', freq: 494, black: false },
  { note: 'C5', freq: 523, black: false },
  { note: 'D5', freq: 587, black: false },
  { note: 'E5', freq: 659, black: false },
  { note: 'F5', freq: 698, black: false },
  { note: 'G5', freq: 784, black: false },
  { note: 'A5', freq: 880, black: false },
  { note: 'C6', freq: 1047, black: false },
];

// 5. Simple Volume / dB helper
export function calcSimpleDb(voltageRatio: number) {
  const ratio = Math.max(0.01, voltageRatio);
  const dbVoltage = 20 * Math.log10(ratio);
  const powerRatio = ratio * ratio;
  const feel =
    dbVoltage < -3
      ? 'Quieter / weaker signal'
      : dbVoltage < 1
        ? 'Almost the same volume'
        : dbVoltage < 4
          ? 'Slightly louder'
          : dbVoltage < 12
            ? 'Clearly louder (~2× perceived at +10 dB)'
            : 'Much louder / much stronger!';
  return { dbVoltage, powerRatio, feel };
}

// 6. Stepper Motor helper
export function calcStepper(params: {
  stepsPerRev: number;
  microstep: number;
  rpm: number;
}) {
  const totalSteps = Math.max(1, params.stepsPerRev * params.microstep);
  const stepsPerSec = (totalSteps * Math.max(1, params.rpm)) / 60;
  const delayUs = Math.round(1_000_000 / Math.max(1, stepsPerSec));
  return { totalSteps, stepsPerSec, delayUs };
}

// 7. Servo helper
export function angleToPulseUs(angle: number): number {
  const clamped = Math.max(0, Math.min(180, angle));
  return Math.round(500 + (clamped / 180) * 2000);
}

// 8. DC Motor Gear & Wheel Speed
export function calcMotorGear(params: {
  motorRpm: number;
  gearRatio: number;
  wheelDiameterMm: number;
}) {
  const ratio = Math.max(1, params.gearRatio);
  const outRpm = params.motorRpm / ratio;
  const circumferenceCm = (Math.PI * Math.max(5, params.wheelDiameterMm)) / 10;
  const speedCmPerSec = (outRpm * circumferenceCm) / 60;
  return { outRpm, speedCmPerSec, torqueBoost: ratio };
}

// 9. Relay / Transistor Switch Helper
export function calcSimpleSwitch(params: {
  pinV: 3.3 | 5;
  loadMa: number;
  isInductive: boolean;
}) {
  const ma = Math.max(1, params.loadMa);
  let part = '2N2222 / BC547 (NPN Transistor)';
  let resistor = params.pinV === 3.3 ? 330 : 470;
  let note = 'Connect Emitter to GND, load between +V and Collector.';

  if (ma > 500 && ma <= 1500) {
    part = 'TIP120 (Darlington) or IRLZ44N (Logic MOSFET)';
    resistor = params.pinV === 3.3 ? 220 : 330;
    note = 'For MOSFET (IRLZ44N), add a 10 kΩ pull-down from Gate to GND.';
  } else if (ma > 1500) {
    part = 'IRLZ44N / AOD4184 Logic-Level MOSFET';
    resistor = 220;
    note = 'Use a logic-level MOSFET (stays cool!) + 10 kΩ Gate-to-GND resistor.';
  } else {
    resistor = nearestE24Value(Math.max(220, (params.pinV - 0.7) / ((ma / 10) / 1000)), 'nearest');
  }

  return {
    part,
    resistor,
    note,
    diodeNote: params.isInductive
      ? 'Add a 1N4007 flyback diode across the relay/motor (silver band toward +V)!'
      : 'No flyback diode needed for LEDs or resistive loads.',
  };
}

// 10. Heater / Nichrome Wire Helper
export function calcSimpleHeater(params: {
  volts: number;
  targetWatts: number;
}) {
  const v = Math.max(1, params.volts);
  const w = Math.max(0.5, params.targetWatts);
  const amps = w / v;
  const ohms = (v * v) / w;
  return { amps, ohms, isHighCurrent: amps >= 5 };
}
