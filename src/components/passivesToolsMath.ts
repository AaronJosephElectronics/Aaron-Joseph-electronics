import { nearestE24Value } from './proToolsMath';

// 1. RC / RL / RLC Time Constant & Cutoff Frequency
export function calcRcRlRlc(params: {
  mode: 'rc' | 'rl' | 'rlc';
  rOhms: number;
  cUf: number;
  lUh: number;
}) {
  const r = Math.max(0.01, params.rOhms);
  const c = Math.max(1e-12, params.cUf * 1e-6);
  const l = Math.max(1e-9, params.lUh * 1e-6);

  if (params.mode === 'rc') {
    const tauMs = r * c * 1000;
    const fcHz = 1 / (2 * Math.PI * r * c);
    return { tauMs, fiveTauMs: tauMs * 5, fcHz, f0Hz: fcHz, qFactor: 0, zeta: 0, damping: 'First-order' };
  }
  if (params.mode === 'rl') {
    const tauMs = (l / r) * 1000;
    const fcHz = r / (2 * Math.PI * l);
    return { tauMs, fiveTauMs: tauMs * 5, fcHz, f0Hz: fcHz, qFactor: 0, zeta: 0, damping: 'First-order' };
  }
  const f0Hz = 1 / (2 * Math.PI * Math.sqrt(l * c));
  const z0 = Math.sqrt(l / c);
  const qFactor = z0 / r;
  const zeta = 1 / (2 * qFactor);
  const damping = zeta > 1.02 ? 'Overdamped' : zeta < 0.98 ? 'Underdamped (rings)' : 'Critically damped';
  return { tauMs: (2 * l / r) * 1000, fiveTauMs: (10 * l / r) * 1000, fcHz: f0Hz, f0Hz, qFactor, zeta, damping };
}

// 2. Capacitor Charge / Discharge & Energy
export function calcCapCharge(params: {
  mode: 'charge' | 'discharge';
  vSource: number;
  rOhms: number;
  cUf: number;
  timeMs: number;
}) {
  const v = Math.max(0.1, params.vSource);
  const r = Math.max(0.1, params.rOhms);
  const c = Math.max(1e-9, params.cUf * 1e-6);
  const t = Math.max(0, params.timeMs / 1000);
  const tau = r * c;
  const frac = params.mode === 'charge' ? 1 - Math.exp(-t / tau) : Math.exp(-t / tau);
  const vcAtT = v * frac;
  const pctAtT = frac * 100;
  const energyJ = 0.5 * c * v * v;
  const chargeMc = c * v * 1000;
  const iPeakMa = (v / r) * 1000;
  const t63Ms = tau * 1000;
  const t95Ms = tau * 3000;
  const t99Ms = tau * 5000;
  return { vcAtT, pctAtT, energyJ, energyMj: energyJ * 1000, chargeMc, iPeakMa, t63Ms, t95Ms, t99Ms };
}

// 3. RC Snubber & Flyback Diode Selector
export function calcSnubber(params: {
  loadV: number;
  loadA: number;
  acOrDc: 'dc' | 'ac';
  inductive: 'relay' | 'motor' | 'solenoid';
}) {
  const v = Math.max(1, params.loadV);
  const i = Math.max(0.01, params.loadA);
  // Classic empirical snubber starting rule for relay contacts:
  // C (uF) ≈ I^2 / 10 (clamped), R (Ω) ≈ V / (10 * I^(1 + 50/V)) simplified to standard safe bench range
  const rawCuf = Math.max(0.01, Math.min(2.2, (i * i) / 10));
  const stdCaps = [0.01, 0.022, 0.047, 0.1, 0.22, 0.47, 1.0, 2.2];
  const cUf = stdCaps.find((c) => c >= rawCuf) ?? 2.2;
  const rawR = Math.max(10, Math.min(470, v / (i * 0.5)));
  const rOhms = nearestE24Value(rawR, 'nearest');
  const capVoltRating = params.acOrDc === 'ac' ? Math.ceil((v * 2.5) / 50) * 50 : Math.ceil((v * 2) / 10) * 10;

  let diode = '1N4007 (1A, 1000V)';
  if (params.acOrDc === 'ac') {
    diode = 'None (use RC snubber or MOV — diode shorts AC!)';
  } else if (params.inductive === 'motor' && i > 1) {
    diode = '1N5408 (3A) or SS34 Schottky (PWM motors)';
  } else if (i <= 0.5 && v <= 40) {
    diode = '1N5819 Schottky (1A, fast) or 1N4007';
  } else if (i > 1) {
    diode = 'UF4007 (fast 1A) or 1N5408 (3A)';
  }

  return { cUf, rOhms, capVoltRating, diode };
}

// 4. Wheatstone Bridge
export function calcWheatstone(params: {
  vin: number;
  r1: number;
  r2: number;
  r3: number;
  r4: number;
}) {
  const vin = params.vin;
  const r1 = Math.max(0.1, params.r1);
  const r2 = Math.max(0.1, params.r2);
  const r3 = Math.max(0.1, params.r3);
  const r4 = Math.max(0.1, params.r4);
  const va = vin * (r2 / (r1 + r2));
  const vb = vin * (r4 / (r3 + r4));
  const vDiff = va - vb;
  const balanceR4 = (r2 * r3) / r1;
  const totalMa = vin * (1 / (r1 + r2) + 1 / (r3 + r4)) * 1000;
  return { va, vb, vDiff, vDiffMv: vDiff * 1000, balanceR4, totalMa, balanced: Math.abs(vDiff) < 0.005 };
}

// 5. Pull-Up / Pull-Down & Button Debounce
export function calcButtonDebounce(params: {
  vcc: number;
  rOhms: number;
  cNf: number;
  vThreshPct: number;
}) {
  const vcc = Math.max(1, params.vcc);
  const r = Math.max(100, params.rOhms);
  const c = Math.max(0.1, params.cNf) * 1e-9;
  const thresh = Math.min(0.95, Math.max(0.1, params.vThreshPct / 100));
  const tauMs = r * c * 1000;
  const debounceMs = -tauMs * Math.log(1 - thresh);
  const holdMa = (vcc / r) * 1000;
  const rating = debounceMs < 3 ? 'Too fast (may double-click)' : debounceMs <= 25 ? 'Sweet spot for tactile buttons!' : 'Slow / sluggish response';
  return { tauMs, debounceMs, holdMa, rating };
}

// 6. Crystal Load Capacitor Calculator
export function calcCrystalCaps(params: {
  clPf: number;
  cStrayPf: number;
}) {
  const cl = Math.max(1, params.clPf);
  const cs = Math.max(0, params.cStrayPf);
  const cExact = Math.max(0, 2 * (cl - cs));
  const stdPf = [4.7, 6.8, 8.2, 10, 12, 15, 18, 20, 22, 27, 30, 33, 39, 47];
  const cStd = stdPf.reduce((best, cur) => (Math.abs(cur - cExact) < Math.abs(best - cExact) ? cur : best), stdPf[0]);
  return { cExact, cStd };
}

// 7. NTC Thermistor Temp <-> Resistance (Beta equation)
export function calcNtcThermistor(params: {
  r25Ohms: number;
  beta: number;
  tempC: number;
  rSeriesOhms: number;
  vcc: number;
}) {
  const r25 = Math.max(10, params.r25Ohms);
  const beta = Math.max(500, params.beta);
  const tK = params.tempC + 273.15;
  const t0K = 25 + 273.15;
  const rNtc = r25 * Math.exp(beta * (1 / tK - 1 / t0K));
  const vOut = params.vcc * (rNtc / (params.rSeriesOhms + rNtc));
  const adc12 = Math.round((vOut / params.vcc) * 4095);
  const adc10 = Math.round((vOut / params.vcc) * 1023);
  return { rNtc, vOut, adc12, adc10 };
}

export function ntcResistanceToTempC(rMeasured: number, r25Ohms: number, beta: number): number {
  const r = Math.max(1, rMeasured);
  const r25 = Math.max(10, r25Ohms);
  const invT = 1 / (25 + 273.15) + Math.log(r / r25) / Math.max(500, beta);
  return 1 / invT - 273.15;
}

// 8. LDR Divider Brightness Helper
export function calcLdrDivider(params: {
  vcc: number;
  rFixedOhms: number;
  rLdrDark: number;
  rLdrBright: number;
  ldrOnTop: boolean;
}) {
  const vcc = Math.max(1, params.vcc);
  const rf = Math.max(100, params.rFixedOhms);
  const div = (rLdr: number) =>
    params.ldrOnTop ? vcc * (rf / (rLdr + rf)) : vcc * (rLdr / (rf + rLdr));
  const vDark = div(Math.max(10, params.rLdrDark));
  const vBright = div(Math.max(10, params.rLdrBright));
  const vMid = (vDark + vBright) / 2;
  return {
    vDark,
    vBright,
    vMid,
    adc12Dark: Math.round((vDark / vcc) * 4095),
    adc12Bright: Math.round((vBright / vcc) * 4095),
    adc12Mid: Math.round((vMid / vcc) * 4095),
  };
}

// 9. Air-Core Coil Inductance (Wheeler's Formula)
export function calcAirCoreCoil(params: {
  turns: number;
  diameterMm: number;
  lengthMm: number;
}) {
  const n = Math.max(1, params.turns);
  const dIn = Math.max(0.1, params.diameterMm) / 25.4;
  const lIn = Math.max(0.1, params.lengthMm) / 25.4;
  // Wheeler: L(uH) = (r^2 * N^2) / (9r + 10l) where r, l in inches
  const rIn = dIn / 2;
  const lUh = (rIn * rIn * n * n) / (9 * rIn + 10 * lIn);
  const wireLenM = (n * Math.PI * params.diameterMm) / 1000;
  return { lUh, wireLenM, pitchMm: params.lengthMm / n };
}

// 10. Inductor Energy & AC Reactance / Impedance
export function calcReactanceImpedance(params: {
  freqHz: number;
  rOhms: number;
  lUh: number;
  cUf: number;
  currentA: number;
}) {
  const f = Math.max(0.1, params.freqHz);
  const r = Math.max(0, params.rOhms);
  const l = Math.max(0, params.lUh) * 1e-6;
  const c = Math.max(1e-12, params.cUf * 1e-6);
  const xl = 2 * Math.PI * f * l;
  const xc = 1 / (2 * Math.PI * f * c);
  const xNet = xl - xc;
  const z = Math.sqrt(r * r + xNet * xNet);
  const phaseDeg = (Math.atan2(xNet, r) * 180) / Math.PI;
  const energyMj = 0.5 * l * params.currentA * params.currentA * 1000;
  const fResHz = l > 0 ? 1 / (2 * Math.PI * Math.sqrt(l * c)) : 0;
  return { xl, xc, xNet, z, phaseDeg, energyMj, fResHz, type: xNet > 0.01 ? 'Inductive' : xNet < -0.01 ? 'Capacitive' : 'Resonant' };
}

export function formatFreq(hz: number): string {
  if (!Number.isFinite(hz) || hz <= 0) return '—';
  if (hz >= 1_000_000) return `${(hz / 1_000_000).toFixed(3)} MHz`;
  if (hz >= 1_000) return `${(hz / 1_000).toFixed(2)} kHz`;
  if (hz >= 1) return `${hz.toFixed(2)} Hz`;
  return `${(hz * 1000).toFixed(2)} mHz`;
}
