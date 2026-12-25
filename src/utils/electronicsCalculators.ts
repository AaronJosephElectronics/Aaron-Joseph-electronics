export interface ResistorColorInfo {
  id: string;
  label: string;
  hex: string;
  textHex: string;
  digit: number | null;
  multiplier: number | null;
  tolerancePercent: number | null;
}

export const RESISTOR_COLORS: ResistorColorInfo[] = [
  { id: 'black', label: 'Black', hex: '#18181B', textHex: '#FFFFFF', digit: 0, multiplier: 1, tolerancePercent: null },
  { id: 'brown', label: 'Brown', hex: '#78350F', textHex: '#FFFFFF', digit: 1, multiplier: 10, tolerancePercent: 1 },
  { id: 'red', label: 'Red', hex: '#DC2626', textHex: '#FFFFFF', digit: 2, multiplier: 100, tolerancePercent: 2 },
  { id: 'orange', label: 'Orange', hex: '#EA580C', textHex: '#FFFFFF', digit: 3, multiplier: 1_000, tolerancePercent: null },
  { id: 'yellow', label: 'Yellow', hex: '#EAB308', textHex: '#0F172A', digit: 4, multiplier: 10_000, tolerancePercent: null },
  { id: 'green', label: 'Green', hex: '#16A34A', textHex: '#FFFFFF', digit: 5, multiplier: 100_000, tolerancePercent: 0.5 },
  { id: 'blue', label: 'Blue', hex: '#2563EB', textHex: '#FFFFFF', digit: 6, multiplier: 1_000_000, tolerancePercent: 0.25 },
  { id: 'violet', label: 'Violet', hex: '#7C3AED', textHex: '#FFFFFF', digit: 7, multiplier: 10_000_000, tolerancePercent: 0.1 },
  { id: 'grey', label: 'Grey', hex: '#64748B', textHex: '#FFFFFF', digit: 8, multiplier: null, tolerancePercent: 0.05 },
  { id: 'white', label: 'White', hex: '#F8FAFC', textHex: '#0F172A', digit: 9, multiplier: null, tolerancePercent: null },
  { id: 'gold', label: 'Gold', hex: '#CA8A04', textHex: '#0F172A', digit: null, multiplier: 0.1, tolerancePercent: 5 },
  { id: 'silver', label: 'Silver', hex: '#94A3B8', textHex: '#0F172A', digit: null, multiplier: 0.01, tolerancePercent: 10 },
];

export interface ResistorResult {
  ohms: number;
  formatted: string;
  toleranceText: string;
  minFormatted: string;
  maxFormatted: string;
}

export function formatResistance(ohms: number): string {
  if (!Number.isFinite(ohms) || ohms < 0) return '0 Ω';
  if (ohms >= 1_000_000) {
    return `${Number((ohms / 1_000_000).toFixed(2))} MΩ`;
  }
  if (ohms >= 1_000) {
    return `${Number((ohms / 1_000).toFixed(2))} kΩ`;
  }
  return `${Number(ohms.toFixed(2))} Ω`;
}

export function formatFrequency(hz: number): string {
  if (!Number.isFinite(hz) || hz <= 0) return '0 Hz';
  if (hz >= 1_000_000) return `${(hz / 1_000_000).toFixed(3)} MHz`;
  if (hz >= 1_000) return `${(hz / 1_000).toFixed(3)} kHz`;
  return `${hz.toFixed(2)} Hz`;
}

export function formatTimeMs(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '0 ms';
  if (ms >= 1000) return `${(ms / 1000).toFixed(3)} s`;
  if (ms < 1 && ms > 0) return `${(ms * 1000).toFixed(1)} µs`;
  return `${ms.toFixed(2)} ms`;
}

export function calculate4BandResistor(
  band1Id: string,
  band2Id: string,
  multiplierId: string,
  toleranceId: string
): ResistorResult {
  const b1 = RESISTOR_COLORS.find((c) => c.id === band1Id)?.digit ?? 1;
  const b2 = RESISTOR_COLORS.find((c) => c.id === band2Id)?.digit ?? 0;
  const mult = RESISTOR_COLORS.find((c) => c.id === multiplierId)?.multiplier ?? 100;
  const tol = RESISTOR_COLORS.find((c) => c.id === toleranceId)?.tolerancePercent ?? 5;

  const ohms = (b1 * 10 + b2) * mult;
  return {
    ohms,
    formatted: formatResistance(ohms),
    toleranceText: `±${tol}%`,
    minFormatted: formatResistance(ohms * (1 - tol / 100)),
    maxFormatted: formatResistance(ohms * (1 + tol / 100)),
  };
}

export function calculate5BandResistor(
  band1Id: string,
  band2Id: string,
  band3Id: string,
  multiplierId: string,
  toleranceId: string
): ResistorResult {
  const b1 = RESISTOR_COLORS.find((c) => c.id === band1Id)?.digit ?? 1;
  const b2 = RESISTOR_COLORS.find((c) => c.id === band2Id)?.digit ?? 0;
  const b3 = RESISTOR_COLORS.find((c) => c.id === band3Id)?.digit ?? 0;
  const mult = RESISTOR_COLORS.find((c) => c.id === multiplierId)?.multiplier ?? 10;
  const tol = RESISTOR_COLORS.find((c) => c.id === toleranceId)?.tolerancePercent ?? 1;

  const ohms = (b1 * 100 + b2 * 10 + b3) * mult;
  return {
    ohms,
    formatted: formatResistance(ohms),
    toleranceText: `±${tol}%`,
    minFormatted: formatResistance(ohms * (1 - tol / 100)),
    maxFormatted: formatResistance(ohms * (1 + tol / 100)),
  };
}

export function parseResistanceInput(raw: string): number | null {
  const clean = raw.trim().toLowerCase().replace(/Ω|ohm|ohms|\s+/g, '');
  if (!clean) return null;
  const match = clean.match(/^(\d+(?:\.\d+)?)(m|k|r)?$/i);
  if (!match) return null;
  const num = Number.parseFloat(match[1]);
  if (!Number.isFinite(num) || num <= 0) return null;
  const suffix = (match[2] || '').toLowerCase();
  const factor = suffix === 'm' ? 1_000_000 : suffix === 'k' ? 1_000 : 1;
  return num * factor;
}

export function findResistorBandsFromValue(
  ohmsInput: number,
  bandCount: 4 | 5
): { band1: string; band2: string; band3: string; multiplier: string } | null {
  if (!Number.isFinite(ohmsInput) || ohmsInput < 0.1 || ohmsInput > 999_000_000) {
    return null;
  }

  const multCandidates = RESISTOR_COLORS.filter((c) => c.multiplier !== null);
  let best: { band1: string; band2: string; band3: string; multiplier: string; error: number } | null = null;

  for (const m of multCandidates) {
    const mult = m.multiplier!;
    const scaled = Math.round(ohmsInput / mult);
    const minDigits = bandCount === 4 ? 10 : 100;
    const maxDigits = bandCount === 4 ? 99 : 999;
    if (scaled < minDigits || scaled > maxDigits) continue;

    const str = String(scaled);
    const d1 = Number(str[0]);
    const d2 = Number(str[1]);
    const d3 = bandCount === 5 ? Number(str[2]) : 0;

    const c1 = RESISTOR_COLORS.find((c) => c.digit === d1);
    const c2 = RESISTOR_COLORS.find((c) => c.digit === d2);
    const c3 = RESISTOR_COLORS.find((c) => c.digit === d3);
    if (!c1 || !c2 || !c3) continue;

    const approx = scaled * mult;
    const err = Math.abs(approx - ohmsInput);
    if (!best || err < best.error) {
      best = { band1: c1.id, band2: c2.id, band3: c3.id, multiplier: m.id, error: err };
    }
  }

  return best ? { band1: best.band1, band2: best.band2, band3: best.band3, multiplier: best.multiplier } : null;
}

export interface Timer555AstableResult {
  valid: boolean;
  frequencyHz: number;
  formattedFrequency: string;
  periodMs: number;
  highTimeMs: number;
  lowTimeMs: number;
  dutyCyclePercent: number;
}

export function calculate555Astable(
  r1Ohms: number,
  r2Ohms: number,
  capacitanceUf: number
): Timer555AstableResult {
  if (
    !Number.isFinite(r1Ohms) ||
    !Number.isFinite(r2Ohms) ||
    !Number.isFinite(capacitanceUf) ||
    r1Ohms <= 0 ||
    r2Ohms <= 0 ||
    capacitanceUf <= 0
  ) {
    return {
      valid: false,
      frequencyHz: 0,
      formattedFrequency: '0 Hz',
      periodMs: 0,
      highTimeMs: 0,
      lowTimeMs: 0,
      dutyCyclePercent: 0,
    };
  }

  const cFarads = capacitanceUf * 1e-6;
  const highTimeSec = 0.693 * (r1Ohms + r2Ohms) * cFarads;
  const lowTimeSec = 0.693 * r2Ohms * cFarads;
  const periodSec = highTimeSec + lowTimeSec;
  const frequencyHz = 1 / periodSec;
  const dutyCyclePercent = ((r1Ohms + r2Ohms) / (r1Ohms + 2 * r2Ohms)) * 100;

  return {
    valid: true,
    frequencyHz: Math.round(frequencyHz * 100) / 100,
    formattedFrequency: formatFrequency(frequencyHz),
    periodMs: Math.round(periodSec * 1000 * 100) / 100,
    highTimeMs: Math.round(highTimeSec * 1000 * 100) / 100,
    lowTimeMs: Math.round(lowTimeSec * 1000 * 100) / 100,
    dutyCyclePercent: Math.round(dutyCyclePercent * 10) / 10,
  };
}

export interface Timer555MonostableResult {
  valid: boolean;
  pulseWidthSec: number;
  pulseWidthMs: number;
  formattedPulseWidth: string;
}

export function calculate555Monostable(
  rOhms: number,
  capacitanceUf: number
): Timer555MonostableResult {
  if (!Number.isFinite(rOhms) || !Number.isFinite(capacitanceUf) || rOhms <= 0 || capacitanceUf <= 0) {
    return { valid: false, pulseWidthSec: 0, pulseWidthMs: 0, formattedPulseWidth: '0 ms' };
  }
  const cFarads = capacitanceUf * 1e-6;
  const pulseWidthSec = 1.1 * rOhms * cFarads;
  const pulseWidthMs = pulseWidthSec * 1000;
  return {
    valid: true,
    pulseWidthSec: Math.round(pulseWidthSec * 10000) / 10000,
    pulseWidthMs: Math.round(pulseWidthMs * 100) / 100,
    formattedPulseWidth: formatTimeMs(pulseWidthMs),
  };
}

export interface LcResonanceResult {
  valid: boolean;
  resonantFrequencyHz: number;
  formattedFrequency: string;
  reactanceOhms: number;
}

export function calculateLcResonance(inductanceUh: number, capacitanceNf: number): LcResonanceResult {
  if (
    !Number.isFinite(inductanceUh) ||
    !Number.isFinite(capacitanceNf) ||
    inductanceUh <= 0 ||
    capacitanceNf <= 0
  ) {
    return {
      valid: false,
      resonantFrequencyHz: 0,
      formattedFrequency: '0 Hz',
      reactanceOhms: 0,
    };
  }

  const lHenries = inductanceUh * 1e-6;
  const cFarads = capacitanceNf * 1e-9;
  const resonantFrequencyHz = 1 / (2 * Math.PI * Math.sqrt(lHenries * cFarads));
  const reactanceOhms = Math.sqrt(lHenries / cFarads);

  return {
    valid: true,
    resonantFrequencyHz: Math.round(resonantFrequencyHz * 100) / 100,
    formattedFrequency: formatFrequency(resonantFrequencyHz),
    reactanceOhms: Math.round(reactanceOhms * 100) / 100,
  };
}

export interface OhmsLawResult {
  valid: boolean;
  voltage: number;
  current: number;
  resistance: number;
  power: number;
}

export function calculateOhmsLawFromVI(voltage: number, current: number): OhmsLawResult {
  if (!Number.isFinite(voltage) || !Number.isFinite(current) || voltage < 0 || current <= 0) {
    return { valid: false, voltage: 0, current: 0, resistance: 0, power: 0 };
  }
  const resistance = Math.round((voltage / current) * 1000) / 1000;
  const power = Math.round(voltage * current * 1000) / 1000;
  return { valid: true, voltage, current, resistance, power };
}

export function calculateOhmsLawFromVR(voltage: number, resistance: number): OhmsLawResult {
  if (!Number.isFinite(voltage) || !Number.isFinite(resistance) || voltage < 0 || resistance <= 0) {
    return { valid: false, voltage: 0, current: 0, resistance: 0, power: 0 };
  }
  const current = voltage / resistance;
  const power = voltage * current;
  return {
    valid: true,
    voltage,
    current: Math.round(current * 1000) / 1000,
    resistance,
    power: Math.round(power * 1000) / 1000,
  };
}

export function calculateVoltageFromIR(currentAmps: number, resistanceOhms: number): OhmsLawResult {
  if (!Number.isFinite(currentAmps) || !Number.isFinite(resistanceOhms) || currentAmps < 0 || resistanceOhms <= 0) {
    return { valid: false, voltage: 0, current: 0, resistance: 0, power: 0 };
  }
  const voltage = currentAmps * resistanceOhms;
  const power = voltage * currentAmps;
  return {
    valid: true,
    voltage: Math.round(voltage * 1000) / 1000,
    current: currentAmps,
    resistance: resistanceOhms,
    power: Math.round(power * 1000) / 1000,
  };
}

export function calculateVoltageFromPI(powerWatts: number, currentAmps: number): OhmsLawResult {
  if (!Number.isFinite(powerWatts) || !Number.isFinite(currentAmps) || powerWatts < 0 || currentAmps <= 0) {
    return { valid: false, voltage: 0, current: 0, resistance: 0, power: 0 };
  }
  const voltage = powerWatts / currentAmps;
  const resistance = voltage / currentAmps;
  return {
    valid: true,
    voltage: Math.round(voltage * 1000) / 1000,
    current: currentAmps,
    resistance: Math.round(resistance * 1000) / 1000,
    power: powerWatts,
  };
}

export function calculateCurrentFromPV(powerWatts: number, voltageVolts: number): OhmsLawResult {
  if (!Number.isFinite(powerWatts) || !Number.isFinite(voltageVolts) || powerWatts < 0 || voltageVolts <= 0) {
    return { valid: false, voltage: 0, current: 0, resistance: 0, power: 0 };
  }
  const current = powerWatts / voltageVolts;
  const resistance = current > 0 ? voltageVolts / current : 0;
  return {
    valid: true,
    voltage: voltageVolts,
    current: Math.round(current * 1000) / 1000,
    resistance: Math.round(resistance * 1000) / 1000,
    power: powerWatts,
  };
}

export function calculateCurrentFromPR(powerWatts: number, resistanceOhms: number): OhmsLawResult {
  if (!Number.isFinite(powerWatts) || !Number.isFinite(resistanceOhms) || powerWatts < 0 || resistanceOhms <= 0) {
    return { valid: false, voltage: 0, current: 0, resistance: 0, power: 0 };
  }
  const current = Math.sqrt(powerWatts / resistanceOhms);
  const voltage = current * resistanceOhms;
  return {
    valid: true,
    voltage: Math.round(voltage * 1000) / 1000,
    current: Math.round(current * 1000) / 1000,
    resistance: resistanceOhms,
    power: powerWatts,
  };
}

export function calculatePowerFromIR(currentAmps: number, resistanceOhms: number): OhmsLawResult {
  return calculateVoltageFromIR(currentAmps, resistanceOhms);
}

export function calculatePowerFromVR(voltageVolts: number, resistanceOhms: number): OhmsLawResult {
  return calculateOhmsLawFromVR(voltageVolts, resistanceOhms);
}

export function calculateResistanceFromVP(voltageVolts: number, powerWatts: number): OhmsLawResult {
  if (!Number.isFinite(voltageVolts) || !Number.isFinite(powerWatts) || voltageVolts <= 0 || powerWatts <= 0) {
    return { valid: false, voltage: 0, current: 0, resistance: 0, power: 0 };
  }
  const resistance = (voltageVolts * voltageVolts) / powerWatts;
  const current = powerWatts / voltageVolts;
  return {
    valid: true,
    voltage: voltageVolts,
    current: Math.round(current * 1000) / 1000,
    resistance: Math.round(resistance * 1000) / 1000,
    power: powerWatts,
  };
}

export function calculateResistanceFromPI(powerWatts: number, currentAmps: number): OhmsLawResult {
  if (!Number.isFinite(powerWatts) || !Number.isFinite(currentAmps) || powerWatts < 0 || currentAmps <= 0) {
    return { valid: false, voltage: 0, current: 0, resistance: 0, power: 0 };
  }
  const resistance = powerWatts / (currentAmps * currentAmps);
  const voltage = powerWatts / currentAmps;
  return {
    valid: true,
    voltage: Math.round(voltage * 1000) / 1000,
    current: currentAmps,
    resistance: Math.round(resistance * 1000) / 1000,
    power: powerWatts,
  };
}

const E24_SERIES = [1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1];

export function nearestE24Up(ohms: number): number {
  if (!Number.isFinite(ohms) || ohms <= 0) return 0;
  const exp = Math.floor(Math.log10(ohms));
  const scaled = ohms / Math.pow(10, exp);
  const match = E24_SERIES.find((v) => v >= scaled - 1e-9);
  if (match !== undefined) return Number((match * Math.pow(10, exp)).toPrecision(3));
  return Number((1.0 * Math.pow(10, exp + 1)).toPrecision(3));
}

export function recommendResistorWattage(powerWatts: number): string {
  const safe = powerWatts * 2;
  if (safe <= 0.125) return '1/8 W (0.125 W)';
  if (safe <= 0.25) return '1/4 W (0.25 W)';
  if (safe <= 0.5) return '1/2 W (0.5 W)';
  if (safe <= 1) return '1 W';
  if (safe <= 2) return '2 W';
  if (safe <= 5) return '5 W';
  return `${Math.ceil(safe)} W power resistor`;
}

export interface VoltageDividerResult {
  valid: boolean;
  voutVolts: number;
  dividerCurrentMa: number;
  attenuationRatio: number;
  totalResistanceOhms: number;
}

export function calculateVoltageDivider(
  vinVolts: number,
  r1Ohms: number,
  r2Ohms: number
): VoltageDividerResult {
  if (
    !Number.isFinite(vinVolts) ||
    !Number.isFinite(r1Ohms) ||
    !Number.isFinite(r2Ohms) ||
    vinVolts < 0 ||
    r1Ohms < 0 ||
    r2Ohms < 0 ||
    r1Ohms + r2Ohms <= 0
  ) {
    return { valid: false, voutVolts: 0, dividerCurrentMa: 0, attenuationRatio: 0, totalResistanceOhms: 0 };
  }
  const total = r1Ohms + r2Ohms;
  const ratio = r2Ohms / total;
  const vout = vinVolts * ratio;
  const currentMa = (vinVolts / total) * 1000;
  return {
    valid: true,
    voutVolts: Math.round(vout * 1000) / 1000,
    dividerCurrentMa: Math.round(currentMa * 1000) / 1000,
    attenuationRatio: Math.round(ratio * 10000) / 10000,
    totalResistanceOhms: total,
  };
}

export interface RcTimeConstantResult {
  valid: boolean;
  tauMs: number;
  fiveTauMs: number;
  cutoffHz: number;
  formattedTau: string;
  formattedCutoff: string;
  capacitorVoltsAtTau: number;
}

export function calculateRcTimeConstant(
  resistanceOhms: number,
  capacitanceUf: number,
  supplyVolts = 5
): RcTimeConstantResult {
  if (
    !Number.isFinite(resistanceOhms) ||
    !Number.isFinite(capacitanceUf) ||
    !Number.isFinite(supplyVolts) ||
    resistanceOhms <= 0 ||
    capacitanceUf <= 0 ||
    supplyVolts < 0
  ) {
    return {
      valid: false,
      tauMs: 0,
      fiveTauMs: 0,
      cutoffHz: 0,
      formattedTau: '0 ms',
      formattedCutoff: '0 Hz',
      capacitorVoltsAtTau: 0,
    };
  }
  const cFarads = capacitanceUf * 1e-6;
  const tauSec = resistanceOhms * cFarads;
  const tauMs = tauSec * 1000;
  const cutoffHz = 1 / (2 * Math.PI * tauSec);
  const capacitorVoltsAtTau = supplyVolts * (1 - Math.exp(-1));
  return {
    valid: true,
    tauMs: Math.round(tauMs * 100) / 100,
    fiveTauMs: Math.round(tauMs * 5 * 100) / 100,
    cutoffHz: Math.round(cutoffHz * 100) / 100,
    formattedTau: formatTimeMs(tauMs),
    formattedCutoff: formatFrequency(cutoffHz),
    capacitorVoltsAtTau: Math.round(capacitorVoltsAtTau * 1000) / 1000,
  };
}

export interface LedResistorResult {
  valid: boolean;
  error?: string;
  exactOhms: number;
  resistorPowerMw: number;
  ledPowerMw: number;
  recommendedWattRating: string;
}

export function calculateLedResistor(
  supplyVolts: number,
  forwardVolts: number,
  forwardCurrentMa: number
): LedResistorResult {
  if (
    !Number.isFinite(supplyVolts) ||
    !Number.isFinite(forwardVolts) ||
    !Number.isFinite(forwardCurrentMa) ||
    supplyVolts <= 0 ||
    forwardVolts < 0 ||
    forwardCurrentMa <= 0
  ) {
    return {
      valid: false,
      error: 'Enter positive supply voltage and LED current.',
      exactOhms: 0,
      resistorPowerMw: 0,
      ledPowerMw: 0,
      recommendedWattRating: '—',
    };
  }
  if (supplyVolts <= forwardVolts) {
    return {
      valid: false,
      error: 'Supply voltage must exceed LED forward voltage.',
      exactOhms: 0,
      resistorPowerMw: 0,
      ledPowerMw: 0,
      recommendedWattRating: '—',
    };
  }

  const currentAmps = forwardCurrentMa / 1000;
  const dropVolts = supplyVolts - forwardVolts;
  const exactOhms = dropVolts / currentAmps;
  const resistorPowerWatts = dropVolts * currentAmps;
  const resistorPowerMw = resistorPowerWatts * 1000;
  const ledPowerMw = forwardVolts * currentAmps * 1000;

  let recommendedWattRating = '1/4 W (0.25 W)';
  if (resistorPowerWatts > 0.125 && resistorPowerWatts <= 0.25) {
    recommendedWattRating = '1/2 W (0.5 W)';
  } else if (resistorPowerWatts > 0.25 && resistorPowerWatts <= 0.5) {
    recommendedWattRating = '1 W';
  } else if (resistorPowerWatts > 0.5) {
    recommendedWattRating = `${Math.ceil(resistorPowerWatts * 2)} W+`;
  }

  return {
    valid: true,
    exactOhms: Math.round(exactOhms * 10) / 10,
    resistorPowerMw: Math.round(resistorPowerMw * 10) / 10,
    ledPowerMw: Math.round(ledPowerMw * 10) / 10,
    recommendedWattRating,
  };
}
