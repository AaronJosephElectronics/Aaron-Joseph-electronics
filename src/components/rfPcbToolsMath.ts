export interface PcbTraceInput {
  currentA: number;
  copperOz: number;
  tempRiseC: number;
  lengthMm: number;
  layer: 'external' | 'internal';
}

export function calcPcbTrace(input: PcbTraceInput) {
  const amps = Math.max(0.01, input.currentA);
  const oz = Math.max(0.5, input.copperOz);
  const dT = Math.max(1, input.tempRiseC);
  const lenMm = Math.max(1, input.lengthMm);

  // IPC-2221 constants
  const k = input.layer === 'external' ? 0.048 : 0.024;
  const b = 0.44;
  const c = 0.725;

  const areaMils2 = Math.pow(amps / (k * Math.pow(dT, b)), 1 / c);
  const thicknessMils = oz * 1.378;
  const widthMils = areaMils2 / thicknessMils;
  const widthMm = widthMils * 0.0254;

  // Copper resistivity ~ 1.68e-8 * (1 + 0.00393*(T-20))
  const rho = 1.68e-8 * (1 + 0.00393 * (25 + dT - 20));
  const areaM2 = areaMils2 * 6.4516e-10;
  const lenM = lenMm / 1000;
  const resistanceOhms = areaM2 > 0 ? (rho * lenM) / areaM2 : 0;
  const voltageDropMv = amps * resistanceOhms * 1000;
  const powerLossMw = amps * amps * resistanceOhms * 1000;

  return {
    widthMm,
    widthMils,
    areaMils2,
    resistanceMilliohms: resistanceOhms * 1000,
    voltageDropMv,
    powerLossMw,
  };
}

export interface ViaCurrentInput {
  holeMm: number;
  platingMm: number;
  boardThicknessMm: number;
  tempRiseC: number;
  parallelCount: number;
}

export function calcViaCurrent(input: ViaCurrentInput) {
  const dMm = Math.max(0.15, input.holeMm);
  const pMm = Math.max(0.01, input.platingMm);
  const hMm = Math.max(0.4, input.boardThicknessMm);
  const dT = Math.max(1, input.tempRiseC);
  const count = Math.max(1, Math.round(input.parallelCount));

  // Cross-section area of plated copper cylinder wall: pi * ((d/2 + p)^2 - (d/2)^2) -> approx pi * p * (d + p)
  const areaMm2 = Math.PI * pMm * (dMm + pMm);
  const areaMils2 = areaMm2 * 1550.0031;

  // IPC-2221 external-equivalent conservative rating for via barrel
  const k = 0.048;
  const maxAmpsSingle = k * Math.pow(dT, 0.44) * Math.pow(areaMils2, 0.725);
  const totalAmps = maxAmpsSingle * count;

  const rho = 1.68e-8 * (1 + 0.00393 * dT);
  const singleResOhms = (rho * (hMm / 1000)) / (areaMm2 * 1e-6);
  const arrayResOhms = singleResOhms / count;

  return {
    areaMils2,
    maxAmpsSingle,
    totalAmps,
    singleMilliohms: singleResOhms * 1000,
    arrayMilliohms: arrayResOhms * 1000,
  };
}

export interface MicrostripInput {
  widthMm: number;
  heightMm: number;
  copperOz: number;
  er: number;
}

export function calcMicrostrip(input: MicrostripInput) {
  const W = Math.max(0.05, input.widthMm);
  const H = Math.max(0.05, input.heightMm);
  const T = Math.max(0.01, input.copperOz * 0.035);
  const er = Math.max(1.0, input.er);

  // Effective width accounting for copper thickness
  const we = W + (T / Math.PI) * (1 + Math.log((2 * H) / T));
  const u = we / H;

  const eEff =
    (er + 1) / 2 +
    ((er - 1) / 2) * (1 / Math.sqrt(1 + 12 / u) + (u < 1 ? 0.04 * Math.pow(1 - u, 2) : 0));

  let z0: number;
  if (u <= 1) {
    z0 = (60 / Math.sqrt(eEff)) * Math.log(8 / u + u / 4);
  } else {
    z0 = (120 * Math.PI) / (Math.sqrt(eEff) * (u + 1.393 + 0.667 * Math.log(u + 1.444)));
  }

  // Propagation delay in ps/cm: 33.356 * sqrt(eEff)
  const propDelayPsPerCm = 33.356 * Math.sqrt(eEff);

  // Estimate width for 50 ohms via quick binary search
  let low = 0.05;
  let high = H * 10;
  for (let i = 0; i < 24; i++) {
    const mid = (low + high) / 2;
    const weMid = mid + (T / Math.PI) * (1 + Math.log((2 * H) / T));
    const uMid = weMid / H;
    const eMid = (er + 1) / 2 + ((er - 1) / 2) * (1 / Math.sqrt(1 + 12 / uMid) + (uMid < 1 ? 0.04 * Math.pow(1 - uMid, 2) : 0));
    const zMid =
      uMid <= 1
        ? (60 / Math.sqrt(eMid)) * Math.log(8 / uMid + uMid / 4)
        : (120 * Math.PI) / (Math.sqrt(eMid) * (uMid + 1.393 + 0.667 * Math.log(uMid + 1.444)));
    if (zMid > 50) low = mid;
    else high = mid;
  }

  return {
    z0,
    eEff,
    propDelayPsPerCm,
    suggested50OhmMm: (low + high) / 2,
  };
}

export function calcAntennaLengths(freqMhz: number, velocityFactor: number) {
  const f = Math.max(1, freqMhz);
  const vf = Math.min(1.0, Math.max(0.3, velocityFactor));
  const c = 299792.458; // mm * MHz
  const fullWaveMm = (c / f) * vf;
  const quarterWaveMm = fullWaveMm / 4;
  const halfWaveMm = fullWaveMm / 2;
  const fiveEighthsMm = fullWaveMm * 0.625;

  return {
    fullWaveMm,
    quarterWaveMm,
    quarterWaveIn: quarterWaveMm / 25.4,
    halfWaveMm,
    dipoleLegMm: quarterWaveMm,
    fiveEighthsMm,
  };
}

export interface LinkBudgetInput {
  txDbm: number;
  txGainDbi: number;
  rxGainDbi: number;
  cableLossDb: number;
  freqMhz: number;
  distanceKm: number;
  rxSensitivityDbm: number;
}

export function calcLinkBudget(input: LinkBudgetInput) {
  const f = Math.max(1, input.freqMhz);
  const dKm = Math.max(0.001, input.distanceKm);
  const fsplDb = 32.44 + 20 * Math.log10(dKm) + 20 * Math.log10(f);
  const rxPowerDbm = input.txDbm + input.txGainDbi + input.rxGainDbi - input.cableLossDb - fsplDb;
  const marginDb = rxPowerDbm - input.rxSensitivityDbm;

  // Max line-of-sight theoretical range at 0 dB margin
  const maxAllowedFspl =
    input.txDbm + input.txGainDbi + input.rxGainDbi - input.cableLossDb - input.rxSensitivityDbm;
  const maxRangeKm = Math.pow(10, (maxAllowedFspl - 32.44 - 20 * Math.log10(f)) / 20);

  return {
    fsplDb,
    rxPowerDbm,
    marginDb,
    maxRangeKm,
    status: marginDb >= 15 ? 'strong' : marginDb >= 0 ? 'marginal' : 'lost',
  } as const;
}

export function convertRfPower(mode: 'dbm' | 'mw', value: number, impedanceOhms: number) {
  const z = Math.max(1, impedanceOhms);
  const dbm = mode === 'dbm' ? value : 10 * Math.log10(Math.max(1e-12, value));
  const mw = mode === 'mw' ? Math.max(0, value) : Math.pow(10, dbm / 10);
  const watts = mw / 1000;
  const dbw = dbm - 30;
  const vrms = Math.sqrt(watts * z);
  const vpp = vrms * 2 * Math.SQRT2;
  return { dbm, mw, watts, dbw, vrms, vpp };
}

export function calcSwrFromPower(forwardW: number, reflectedW: number) {
  const fwd = Math.max(0.01, forwardW);
  const ref = Math.min(fwd * 0.999, Math.max(0, reflectedW));
  const gamma = Math.sqrt(ref / fwd);
  const vswr = (1 + gamma) / Math.max(1e-6, 1 - gamma);
  const returnLossDb = ref > 0 ? -10 * Math.log10(ref / fwd) : 99;
  const deliveredPct = ((fwd - ref) / fwd) * 100;
  const reflectedPct = (ref / fwd) * 100;
  return { gamma, vswr, returnLossDb, deliveredPct, reflectedPct };
}

export function calcLcRfFilter(freqMhz: number, impedanceOhms: number, topology: 'lowpass' | 'highpass') {
  const fHz = Math.max(1000, freqMhz * 1_000_000);
  const r = Math.max(1, impedanceOhms);
  const omega = 2 * Math.PI * fHz;

  // 2nd-order Butterworth L-section matching / filter values
  const lH = topology === 'lowpass' ? (Math.SQRT2 * r) / omega : r / (Math.SQRT2 * omega);
  const cF = topology === 'lowpass' ? Math.SQRT2 / (omega * r) : 1 / (Math.SQRT2 * omega * r);

  const lUh = lH * 1e6;
  const lNh = lH * 1e9;
  const cPf = cF * 1e12;
  const cNf = cF * 1e9;

  return { lUh, lNh, cPf, cNf };
}
