import { nearestE24Value } from './proToolsMath';

export function recommendWattage(watts: number): string {
  if (!Number.isFinite(watts) || watts <= 0) return '1/4 W';
  const safe = watts * 2; // 2x thermal safety margin
  if (safe <= 0.125) return '1/8 W';
  if (safe <= 0.25) return '1/4 W';
  if (safe <= 0.5) return '1/2 W';
  if (safe <= 1) return '1 W';
  if (safe <= 2) return '2 W';
  if (safe <= 3) return '3 W';
  if (safe <= 5) return '5 W';
  if (safe <= 10) return '10 W';
  return `${Math.ceil(safe / 5) * 5} W`;
}

export const STANDARD_CAP_UF = [
  100, 220, 330, 470, 680, 1000, 1500, 2200, 3300, 4700, 6800, 10000, 15000, 22000, 33000, 47000,
];

export const STANDARD_CAP_VOLTS = [6.3, 10, 16, 25, 35, 50, 63, 80, 100, 160, 200, 250, 400];

export const STANDARD_INDUCTOR_UH = [
  1, 2.2, 3.3, 4.7, 6.8, 10, 15, 22, 33, 47, 68, 100, 150, 220, 330, 470, 680, 1000,
];

export const STANDARD_TRANSFORMER_VA = [2, 3, 5, 10, 15, 20, 25, 30, 50, 75, 100, 150, 200, 300, 500];

export function nextStandardValue(value: number, list: number[]): number {
  if (!Number.isFinite(value) || value <= 0) return list[0];
  return list.find((item) => item >= value) ?? Math.ceil(value / 100) * 100;
}

// 1. Solar Panel & Battery Sizing
export function calcSolarSizing(params: {
  dailyWh: number;
  sunHours: number;
  autonomyDays: number;
  batteryVoltage: number;
  dodPct: number;
  efficiencyPct: number;
}) {
  const dailyWh = Math.max(0.1, params.dailyWh);
  const sunHours = Math.max(0.5, params.sunHours);
  const autonomyDays = Math.max(0.5, params.autonomyDays);
  const vBat = Math.max(1, params.batteryVoltage);
  const dod = Math.min(1, Math.max(0.1, params.dodPct / 100));
  const eff = Math.min(1, Math.max(0.2, params.efficiencyPct / 100));

  const requiredSolarW = (dailyWh / eff) / sunHours;
  const recommendedPanelW = Math.ceil((requiredSolarW * 1.25) / 5) * 5;
  const requiredBatteryWh = (dailyWh * autonomyDays) / (dod * eff);
  const requiredBatteryAh = requiredBatteryWh / vBat;
  const minControllerA = (recommendedPanelW / vBat) * 1.25;
  const dailyHarvestWh = recommendedPanelW * sunHours * eff;

  return {
    requiredSolarW,
    recommendedPanelW,
    requiredBatteryWh,
    requiredBatteryAh,
    minControllerA,
    dailyHarvestWh,
  };
}

// 2. LiPo / Li-Ion Charge Time & C-Rate
export function calcLipoCharge(params: {
  capacityMah: number;
  cells: number;
  chargeMa: number;
  efficiencyPct: number;
}) {
  const cap = Math.max(10, params.capacityMah);
  const cells = Math.max(1, Math.round(params.cells));
  const chargeMa = Math.max(10, params.chargeMa);
  const eff = Math.min(1, Math.max(0.5, params.efficiencyPct / 100));

  const cRate = chargeMa / cap;
  const ccHours = (cap * 0.8) / chargeMa;
  const fullHours = (cap / chargeMa) * 1.25; // includes CV taper tail
  const fullVoltage = cells * 4.2;
  const nominalVoltage = cells * 3.7;
  const inputWatts = ((chargeMa / 1000) * fullVoltage) / eff;

  const safety: 'safe' | 'fast' | 'danger' =
    cRate <= 1.05 ? 'safe' : cRate <= 2.05 ? 'fast' : 'danger';

  return { cRate, ccHours, fullHours, fullVoltage, nominalVoltage, inputWatts, safety };
}

// 3. Adjustable Voltage Regulator (LM317 / AMS1117-ADJ / XL4015 / LM2596-ADJ)
export function calcAdjustableRegulator(params: {
  vref: number;
  iadjUa: number;
  r1Ohms: number;
  voutTarget: number;
  vin: number;
}) {
  const vref = Math.max(0.1, params.vref);
  const iadjA = Math.max(0, params.iadjUa) * 1e-6;
  const r1 = Math.max(10, params.r1Ohms);
  const voutTarget = Math.max(vref, params.voutTarget);
  const vin = Math.max(0.1, params.vin);

  // Vout = Vref * (1 + R2/R1) + Iadj * R2  =>  R2 = (Vout - Vref) / (Vref/R1 + Iadj)
  const denom = vref / r1 + iadjA;
  const r2Exact = (voutTarget - vref) / denom;
  const r2E24 = r2Exact > 0 ? nearestE24Value(r2Exact, 'nearest') : 0;
  const voutActual = vref * (1 + r2E24 / r1) + iadjA * r2E24;
  const errorPct = voutTarget > 0 ? ((voutActual - voutTarget) / voutTarget) * 100 : 0;
  const dividerMa = (vref / r1) * 1000;
  const headroomV = vin - voutActual;

  return { r2Exact, r2E24, voutActual, errorPct, dividerMa, headroomV };
}

// 4. Buck / Boost Converter Helper
export function calcSwitchingConverter(params: {
  mode: 'buck' | 'boost';
  vin: number;
  vout: number;
  ioutA: number;
  freqKhz: number;
  ripplePct: number;
  efficiencyPct: number;
}) {
  const vin = Math.max(0.5, params.vin);
  const vout = Math.max(0.5, params.vout);
  const iout = Math.max(0.01, params.ioutA);
  const fsw = Math.max(10, params.freqKhz) * 1000;
  const rippleRatio = Math.min(0.8, Math.max(0.05, params.ripplePct / 100));
  const eff = Math.min(0.99, Math.max(0.5, params.efficiencyPct / 100));

  const valid = params.mode === 'buck' ? vin > vout : vout > vin;
  const poutW = vout * iout;
  const pinW = poutW / eff;
  const iinA = pinW / vin;

  if (!valid) {
    return {
      valid: false,
      dutyPct: 0,
      inductorUh: 0,
      recommendedUh: 0,
      deltaIlA: 0,
      iPeakA: 0,
      iinA,
      poutW,
      minDiodeV: Math.max(vin, vout) * 1.3,
    };
  }

  let duty = 0;
  let deltaIlA = 0;
  let inductorH = 0;
  let iPeakA = 0;

  if (params.mode === 'buck') {
    duty = Math.min(0.95, vout / (vin * eff));
    deltaIlA = iout * rippleRatio;
    inductorH = (vout * (1 - duty)) / (fsw * deltaIlA);
    iPeakA = iout + deltaIlA / 2;
  } else {
    duty = Math.min(0.92, 1 - (vin * eff) / vout);
    deltaIlA = iinA * rippleRatio;
    inductorH = (vin * duty) / (fsw * deltaIlA);
    iPeakA = iinA + deltaIlA / 2;
  }

  const inductorUh = inductorH * 1_000_000;
  const recommendedUh = nextStandardValue(inductorUh, STANDARD_INDUCTOR_UH);
  const minDiodeV = Math.max(vin, vout) * 1.35;

  return { valid: true, dutyPct: duty * 100, inductorUh, recommendedUh, deltaIlA, iPeakA, iinA, poutW, minDiodeV };
}

// 5. Zener Diode Shunt Regulator
export function calcZenerRegulator(params: {
  vinMin: number;
  vinMax: number;
  vz: number;
  iloadMinMa: number;
  iloadMaxMa: number;
  izMinMa: number;
}) {
  const vinMin = Math.max(0.5, params.vinMin);
  const vinMax = Math.max(vinMin, params.vinMax);
  const vz = Math.max(1.2, params.vz);
  const ilMin = Math.max(0, params.iloadMinMa) / 1000;
  const ilMax = Math.max(ilMin, params.iloadMaxMa / 1000);
  const izMin = Math.max(0.001, params.izMinMa / 1000);

  if (vinMin <= vz) {
    return { valid: false, rsMax: 0, rsE24: 0, izMaxMa: 0, pRsW: 0, pZenerW: 0, rsWatt: '—', zenerWatt: '—' };
  }

  const rsMax = (vinMin - vz) / (ilMax + izMin);
  const rsE24 = nearestE24Value(rsMax, 'down');
  const iSupplyMax = (vinMax - vz) / rsE24;
  const izMax = Math.max(0, iSupplyMax - ilMin);
  const pRsW = Math.pow(vinMax - vz, 2) / rsE24;
  const pZenerW = vz * izMax;

  return {
    valid: true,
    rsMax,
    rsE24,
    izMaxMa: izMax * 1000,
    pRsW,
    pZenerW,
    rsWatt: recommendWattage(pRsW),
    zenerWatt: recommendWattage(pZenerW),
  };
}

// 6. Shunt Resistor Current-Sense Calculator
export function calcShuntResistor(params: {
  maxCurrentA: number;
  targetDropMv: number;
  gain: number;
  adcVref: number;
  adcBits: number;
  measuredMv: number;
}) {
  const iMax = Math.max(0.01, params.maxCurrentA);
  const vDropV = Math.max(0.001, params.targetDropMv / 1000);
  const gain = Math.max(1, params.gain);
  const adcVref = Math.max(0.5, params.adcVref);
  const counts = Math.pow(2, Math.max(8, Math.round(params.adcBits))) - 1;

  const rOhms = vDropV / iMax;
  const powerW = iMax * iMax * rOhms;
  const ampOutputV = vDropV * gain;
  const maPerStep = ((adcVref / counts) / (rOhms * gain)) * 1000;
  const measuredCurrentA = (Math.max(0, params.measuredMv) / 1000) / rOhms;

  return {
    rOhms,
    rMilliohms: rOhms * 1000,
    powerW,
    wattRating: recommendWattage(powerW),
    ampOutputV,
    overVref: ampOutputV > adcVref,
    maPerStep,
    measuredCurrentA,
  };
}

// 7. Bridge Rectifier & Smoothing Capacitor
export function calcRectifierCap(params: {
  vrms: number;
  mainsHz: 50 | 60;
  topology: 'bridge' | 'schottky' | 'centertap' | 'halfwave';
  loadA: number;
  maxRippleVpp: number;
}) {
  const vrms = Math.max(1, params.vrms);
  const loadA = Math.max(0.01, params.loadA);
  const rippleVpp = Math.max(0.05, params.maxRippleVpp);

  const diodeDrop =
    params.topology === 'bridge' ? 1.4 : params.topology === 'schottky' ? 0.7 : 0.7;
  const fRipple = params.topology === 'halfwave' ? params.mainsHz : params.mainsHz * 2;
  const vPeakNoLoad = vrms * Math.SQRT2 - diodeDrop;
  const vMin = Math.max(0, vPeakNoLoad - rippleVpp);
  const vAvg = Math.max(0, vPeakNoLoad - rippleVpp / 2);
  const capF = loadA / (fRipple * rippleVpp);
  const capUf = capF * 1_000_000;
  const standardCapUf = nextStandardValue(capUf, STANDARD_CAP_UF);
  const minCapVolts = nextStandardValue(Math.max(5, vPeakNoLoad * 1.5), STANDARD_CAP_VOLTS);

  return { fRipple, diodeDrop, vPeakNoLoad, vMin, vAvg, capUf, standardCapUf, minCapVolts };
}

// 8. Power Supply Ripple & Transformer VA
export function calcRippleAndVa(params: {
  capUf: number;
  loadA: number;
  mainsHz: 50 | 60;
  halfWave: boolean;
  dcOutV: number;
}) {
  const capF = Math.max(1, params.capUf) * 1e-6;
  const loadA = Math.max(0.01, params.loadA);
  const fRipple = params.halfWave ? params.mainsHz : params.mainsHz * 2;
  const dcV = Math.max(1, params.dcOutV);

  const rippleVpp = loadA / (fRipple * capF);
  const rippleVrms = rippleVpp / (2 * Math.SQRT2);
  const ripplePct = (rippleVrms / dcV) * 100;
  const vaFactor = params.halfWave ? 2.4 : 1.8;
  const minVa = dcV * loadA * vaFactor;
  const recommendedVa = nextStandardValue(minVa, STANDARD_TRANSFORMER_VA);

  return { fRipple, rippleVpp, rippleVrms, ripplePct, minVa, recommendedVa };
}

// 9. USB PD / Fast-Charge Cable Voltage Drop
export const AWG_OHM_PER_METER: Record<string, number> = {
  '28': 0.2129,
  '26': 0.1339,
  '24': 0.0842,
  '22': 0.053,
  '20': 0.0333,
  '18': 0.021,
};

export function calcUsbCableDrop(params: {
  sourceV: number;
  currentA: number;
  lengthM: number;
  awg: string;
  contactOhms: number;
}) {
  const vSrc = Math.max(1, params.sourceV);
  const i = Math.max(0.05, params.currentA);
  const len = Math.max(0.1, params.lengthM);
  const rPerM = AWG_OHM_PER_METER[params.awg] ?? AWG_OHM_PER_METER['24'];
  const rContact = Math.max(0, params.contactOhms);

  const loopOhms = 2 * len * rPerM + rContact;
  const dropV = i * loopOhms;
  const loadV = Math.max(0, vSrc - dropV);
  const lossW = i * i * loopOhms;
  const dropPct = (dropV / vSrc) * 100;
  const efficiencyPct = Math.max(0, (loadV / vSrc) * 100);
  const deliveredW = loadV * i;

  const grade: 'good' | 'fair' | 'poor' =
    dropPct <= 4 ? 'good' : dropPct <= 8 ? 'fair' : 'poor';

  return { loopOhms, dropV, loadV, lossW, dropPct, efficiencyPct, deliveredW, grade };
}

// 10. Electricity Cost & Standby Power
export function calcEnergyCost(params: {
  activeWatts: number;
  activeHoursPerDay: number;
  standbyWatts: number;
  ratePerKwh: number;
  daysPerMonth: number;
}) {
  const activeW = Math.max(0, params.activeWatts);
  const activeH = Math.min(24, Math.max(0, params.activeHoursPerDay));
  const standbyW = Math.max(0, params.standbyWatts);
  const standbyH = Math.max(0, 24 - activeH);
  const rate = Math.max(0, params.ratePerKwh);
  const days = Math.max(1, params.daysPerMonth);

  const activeKwhMonth = (activeW * activeH * days) / 1000;
  const standbyKwhMonth = (standbyW * standbyH * days) / 1000;
  const totalKwhMonth = activeKwhMonth + standbyKwhMonth;
  const totalKwhYear = (totalKwhMonth / days) * 365;
  const monthlyCost = totalKwhMonth * rate;
  const yearlyCost = totalKwhYear * rate;
  const standbyCostYear = ((standbyKwhMonth / days) * 365) * rate;

  return {
    standbyH,
    activeKwhMonth,
    standbyKwhMonth,
    totalKwhMonth,
    totalKwhYear,
    monthlyCost,
    yearlyCost,
    standbyCostYear,
  };
}
