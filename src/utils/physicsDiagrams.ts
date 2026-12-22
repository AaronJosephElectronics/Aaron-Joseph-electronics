export interface InductorPhysicsInput {
  inductanceUh: number;
  currentAmps: number;
  diDtAmpsPerSec: number;
  frequencyHz: number;
}

export interface InductorPhysicsResult {
  valid: boolean;
  storedEnergyMj: number;
  storedEnergyUj: number;
  backEmfVolts: number;
  reactanceOhms: number;
  fluxLinkageUwb: number;
}

export function calculateInductorPhysics(input: InductorPhysicsInput): InductorPhysicsResult {
  const { inductanceUh, currentAmps, diDtAmpsPerSec, frequencyHz } = input;
  if (
    !Number.isFinite(inductanceUh) ||
    !Number.isFinite(currentAmps) ||
    !Number.isFinite(diDtAmpsPerSec) ||
    !Number.isFinite(frequencyHz) ||
    inductanceUh <= 0 ||
    currentAmps < 0 ||
    frequencyHz < 0
  ) {
    return {
      valid: false,
      storedEnergyMj: 0,
      storedEnergyUj: 0,
      backEmfVolts: 0,
      reactanceOhms: 0,
      fluxLinkageUwb: 0,
    };
  }

  const lHenries = inductanceUh * 1e-6;
  const energyJoules = 0.5 * lHenries * currentAmps * currentAmps;
  const backEmfVolts = lHenries * Math.abs(diDtAmpsPerSec);
  const reactanceOhms = 2 * Math.PI * frequencyHz * lHenries;
  const fluxLinkageUwb = lHenries * currentAmps * 1e6;

  return {
    valid: true,
    storedEnergyMj: Math.round(energyJoules * 1000 * 1000) / 1000,
    storedEnergyUj: Math.round(energyJoules * 1e6 * 100) / 100,
    backEmfVolts: Math.round(backEmfVolts * 1000) / 1000,
    reactanceOhms: Math.round(reactanceOhms * 1000) / 1000,
    fluxLinkageUwb: Math.round(fluxLinkageUwb * 100) / 100,
  };
}

export interface WireMagneticFieldResult {
  valid: boolean;
  bTesla: number;
  bMicroTesla: number;
  bMilliGauss: number;
  formattedField: string;
  earthFieldMultiple: number;
}

export const MU_0 = 4 * Math.PI * 1e-7;

export function calculateWireMagneticField(
  currentAmps: number,
  radiusMm: number
): WireMagneticFieldResult {
  if (!Number.isFinite(currentAmps) || !Number.isFinite(radiusMm) || currentAmps < 0 || radiusMm <= 0) {
    return {
      valid: false,
      bTesla: 0,
      bMicroTesla: 0,
      bMilliGauss: 0,
      formattedField: '0 µT',
      earthFieldMultiple: 0,
    };
  }

  const rMeters = radiusMm * 1e-3;
  const bTesla = (MU_0 * currentAmps) / (2 * Math.PI * rMeters);
  const bMicroTesla = bTesla * 1e6;
  const bMilliGauss = bTesla * 1e7;
  const earthFieldMultiple = bMicroTesla / 50; // Earth magnetic field ~50 µT

  const formattedField =
    bMicroTesla >= 1000
      ? `${(bMicroTesla / 1000).toFixed(3)} mT`
      : `${bMicroTesla.toFixed(2)} µT`;

  return {
    valid: true,
    bTesla,
    bMicroTesla: Math.round(bMicroTesla * 100) / 100,
    bMilliGauss: Math.round(bMilliGauss * 10) / 10,
    formattedField,
    earthFieldMultiple: Math.round(earthFieldMultiple * 100) / 100,
  };
}

export interface CapacitorTransientResult {
  valid: boolean;
  tauMs: number;
  chargeVoltage: number;
  dischargeVoltage: number;
  chargeCurrentMa: number;
  storedEnergyMj: number;
  reactanceOhms: number;
}

export function calculateCapacitorTransient(
  supplyVolts: number,
  resistanceOhms: number,
  capacitanceUf: number,
  tauMultiple: number,
  frequencyHz = 1000
): CapacitorTransientResult {
  if (
    !Number.isFinite(supplyVolts) ||
    !Number.isFinite(resistanceOhms) ||
    !Number.isFinite(capacitanceUf) ||
    !Number.isFinite(tauMultiple) ||
    supplyVolts < 0 ||
    resistanceOhms <= 0 ||
    capacitanceUf <= 0 ||
    tauMultiple < 0
  ) {
    return {
      valid: false,
      tauMs: 0,
      chargeVoltage: 0,
      dischargeVoltage: 0,
      chargeCurrentMa: 0,
      storedEnergyMj: 0,
      reactanceOhms: 0,
    };
  }

  const cFarads = capacitanceUf * 1e-6;
  const tauMs = resistanceOhms * cFarads * 1000;
  const expFactor = Math.exp(-tauMultiple);
  const chargeVoltage = supplyVolts * (1 - expFactor);
  const dischargeVoltage = supplyVolts * expFactor;
  const chargeCurrentMa = ((supplyVolts / resistanceOhms) * expFactor) * 1000;
  const storedEnergyMj = 0.5 * cFarads * chargeVoltage * chargeVoltage * 1000;
  const reactanceOhms = frequencyHz > 0 ? 1 / (2 * Math.PI * frequencyHz * cFarads) : 0;

  return {
    valid: true,
    tauMs: Math.round(tauMs * 100) / 100,
    chargeVoltage: Math.round(chargeVoltage * 1000) / 1000,
    dischargeVoltage: Math.round(dischargeVoltage * 1000) / 1000,
    chargeCurrentMa: Math.round(chargeCurrentMa * 100) / 100,
    storedEnergyMj: Math.round(storedEnergyMj * 1000) / 1000,
    reactanceOhms: Math.round(reactanceOhms * 100) / 100,
  };
}

export interface BuckStageResult {
  valid: boolean;
  voutVolts: number;
  loadCurrentAmps: number;
  rippleCurrentAmps: number;
  peakCurrentAmps: number;
  valleyCurrentAmps: number;
  conductionMode: 'CCM' | 'DCM';
}

export function calculateBuckStage(
  vinVolts: number,
  dutyCyclePercent: number,
  inductanceUh: number,
  switchingFreqKhz: number,
  loadResistanceOhms: number
): BuckStageResult {
  if (
    !Number.isFinite(vinVolts) ||
    !Number.isFinite(dutyCyclePercent) ||
    !Number.isFinite(inductanceUh) ||
    !Number.isFinite(switchingFreqKhz) ||
    !Number.isFinite(loadResistanceOhms) ||
    vinVolts <= 0 ||
    dutyCyclePercent <= 0 ||
    dutyCyclePercent >= 100 ||
    inductanceUh <= 0 ||
    switchingFreqKhz <= 0 ||
    loadResistanceOhms <= 0
  ) {
    return {
      valid: false,
      voutVolts: 0,
      loadCurrentAmps: 0,
      rippleCurrentAmps: 0,
      peakCurrentAmps: 0,
      valleyCurrentAmps: 0,
      conductionMode: 'CCM',
    };
  }

  const d = dutyCyclePercent / 100;
  const voutVolts = vinVolts * d;
  const loadCurrentAmps = voutVolts / loadResistanceOhms;
  const lHenries = inductanceUh * 1e-6;
  const fHz = switchingFreqKhz * 1000;
  const rippleCurrentAmps = ((vinVolts - voutVolts) * d) / (fHz * lHenries);
  const peakCurrentAmps = loadCurrentAmps + rippleCurrentAmps / 2;
  const valleyCurrentAmps = Math.max(0, loadCurrentAmps - rippleCurrentAmps / 2);
  const conductionMode = loadCurrentAmps >= rippleCurrentAmps / 2 ? 'CCM' : 'DCM';

  return {
    valid: true,
    voutVolts: Math.round(voutVolts * 100) / 100,
    loadCurrentAmps: Math.round(loadCurrentAmps * 1000) / 1000,
    rippleCurrentAmps: Math.round(rippleCurrentAmps * 1000) / 1000,
    peakCurrentAmps: Math.round(peakCurrentAmps * 1000) / 1000,
    valleyCurrentAmps: Math.round(valleyCurrentAmps * 1000) / 1000,
    conductionMode,
  };
}

export interface CapacitorPhysicsInput {
  capacitanceUf: number;
  voltageVolts: number;
  plateGapMm: number;
  frequencyHz: number;
}

export interface CapacitorPhysicsResult {
  valid: boolean;
  chargeUc: number;
  chargeMc: number;
  energyMj: number;
  energyUj: number;
  electricFieldVPerMm: number;
  reactanceOhms: number;
}

export function calculateCapacitorPhysics(input: CapacitorPhysicsInput): CapacitorPhysicsResult {
  const { capacitanceUf, voltageVolts, plateGapMm, frequencyHz } = input;
  if (
    !Number.isFinite(capacitanceUf) ||
    !Number.isFinite(voltageVolts) ||
    !Number.isFinite(plateGapMm) ||
    !Number.isFinite(frequencyHz) ||
    capacitanceUf <= 0 ||
    voltageVolts < 0 ||
    plateGapMm <= 0 ||
    frequencyHz < 0
  ) {
    return {
      valid: false,
      chargeUc: 0,
      chargeMc: 0,
      energyMj: 0,
      energyUj: 0,
      electricFieldVPerMm: 0,
      reactanceOhms: 0,
    };
  }

  const cFarads = capacitanceUf * 1e-6;
  const chargeCoulombs = cFarads * voltageVolts;
  const energyJoules = 0.5 * cFarads * voltageVolts * voltageVolts;
  const reactanceOhms = frequencyHz > 0 ? 1 / (2 * Math.PI * frequencyHz * cFarads) : 0;
  const electricFieldVPerMm = voltageVolts / plateGapMm;

  return {
    valid: true,
    chargeUc: Math.round(chargeCoulombs * 1e6 * 100) / 100,
    chargeMc: Math.round(chargeCoulombs * 1e3 * 1000) / 1000,
    energyMj: Math.round(energyJoules * 1e3 * 1000) / 1000,
    energyUj: Math.round(energyJoules * 1e6 * 100) / 100,
    electricFieldVPerMm: Math.round(electricFieldVPerMm * 100) / 100,
    reactanceOhms: Math.round(reactanceOhms * 100) / 100,
  };
}

export interface LedPhysicsInput {
  supplyVolts: number;
  forwardVolts: number;
  seriesResistanceOhms: number;
  wavelengthNm: number;
  forwardBias: boolean;
}

export interface LedPhysicsResult {
  valid: boolean;
  currentMa: number;
  ledPowerMw: number;
  resistorPowerMw: number;
  photonEnergyEv: number;
  isLit: boolean;
}

export function calculateLedPhysics(input: LedPhysicsInput): LedPhysicsResult {
  const { supplyVolts, forwardVolts, seriesResistanceOhms, wavelengthNm, forwardBias } = input;
  if (
    !Number.isFinite(supplyVolts) ||
    !Number.isFinite(forwardVolts) ||
    !Number.isFinite(seriesResistanceOhms) ||
    !Number.isFinite(wavelengthNm) ||
    supplyVolts < 0 ||
    forwardVolts <= 0 ||
    seriesResistanceOhms <= 0 ||
    wavelengthNm <= 0
  ) {
    return {
      valid: false,
      currentMa: 0,
      ledPowerMw: 0,
      resistorPowerMw: 0,
      photonEnergyEv: 0,
      isLit: false,
    };
  }

  // Photon energy E = h*c / lambda ≈ 1239.84 eV·nm / lambda(nm)
  const photonEnergyEv = 1239.84193 / wavelengthNm;

  if (!forwardBias || supplyVolts <= forwardVolts) {
    return {
      valid: true,
      currentMa: 0,
      ledPowerMw: 0,
      resistorPowerMw: 0,
      photonEnergyEv: Math.round(photonEnergyEv * 100) / 100,
      isLit: false,
    };
  }

  const currentAmps = (supplyVolts - forwardVolts) / seriesResistanceOhms;
  const currentMa = currentAmps * 1000;
  const ledPowerMw = forwardVolts * currentMa;
  const resistorPowerMw = (supplyVolts - forwardVolts) * currentMa;

  return {
    valid: true,
    currentMa: Math.round(currentMa * 100) / 100,
    ledPowerMw: Math.round(ledPowerMw * 100) / 100,
    resistorPowerMw: Math.round(resistorPowerMw * 100) / 100,
    photonEnergyEv: Math.round(photonEnergyEv * 100) / 100,
    isLit: currentMa >= 0.2,
  };
}

export interface BatteryPhysicsInput {
  openCircuitVolts: number;
  capacityMah: number;
  currentAmps: number;
  internalResistanceMohms: number;
  mode: 'discharge' | 'charge';
}

export interface BatteryPhysicsResult {
  valid: boolean;
  terminalVolts: number;
  powerWatts: number;
  internalHeatLossMw: number;
  runtimeHours: number;
  storedEnergyWh: number;
}

export function calculateBatteryPhysics(input: BatteryPhysicsInput): BatteryPhysicsResult {
  const { openCircuitVolts, capacityMah, currentAmps, internalResistanceMohms, mode } = input;
  if (
    !Number.isFinite(openCircuitVolts) ||
    !Number.isFinite(capacityMah) ||
    !Number.isFinite(currentAmps) ||
    !Number.isFinite(internalResistanceMohms) ||
    openCircuitVolts <= 0 ||
    capacityMah <= 0 ||
    currentAmps < 0 ||
    internalResistanceMohms < 0
  ) {
    return {
      valid: false,
      terminalVolts: 0,
      powerWatts: 0,
      internalHeatLossMw: 0,
      runtimeHours: 0,
      storedEnergyWh: 0,
    };
  }

  const rOhms = internalResistanceMohms / 1000;
  const terminalVolts =
    mode === 'discharge'
      ? Math.max(0, openCircuitVolts - currentAmps * rOhms)
      : openCircuitVolts + currentAmps * rOhms;
  const powerWatts = terminalVolts * currentAmps;
  const internalHeatLossMw = currentAmps * currentAmps * rOhms * 1000;
  const runtimeHours = currentAmps > 0 ? capacityMah / 1000 / currentAmps : 0;
  const storedEnergyWh = openCircuitVolts * (capacityMah / 1000);

  return {
    valid: true,
    terminalVolts: Math.round(terminalVolts * 1000) / 1000,
    powerWatts: Math.round(powerWatts * 100) / 100,
    internalHeatLossMw: Math.round(internalHeatLossMw * 10) / 10,
    runtimeHours: Math.round(runtimeHours * 100) / 100,
    storedEnergyWh: Math.round(storedEnergyWh * 100) / 100,
  };
}

export interface DcMotorPhysicsInput {
  supplyVolts: number;
  armatureResistanceOhms: number;
  loadTorqueMnm: number;
  ktNmPerAmp: number;
  reversed: boolean;
  braked: boolean;
}

export interface DcMotorPhysicsResult {
  valid: boolean;
  armatureCurrentAmps: number;
  torqueMnm: number;
  rpm: number;
  backEmfVolts: number;
  mechPowerWatts: number;
  efficiencyPercent: number;
}

export function calculateDcMotorPhysics(input: DcMotorPhysicsInput): DcMotorPhysicsResult {
  const { supplyVolts, armatureResistanceOhms, loadTorqueMnm, ktNmPerAmp, braked } = input;
  if (
    !Number.isFinite(supplyVolts) ||
    !Number.isFinite(armatureResistanceOhms) ||
    !Number.isFinite(loadTorqueMnm) ||
    !Number.isFinite(ktNmPerAmp) ||
    supplyVolts < 0 ||
    armatureResistanceOhms <= 0 ||
    loadTorqueMnm < 0 ||
    ktNmPerAmp <= 0
  ) {
    return {
      valid: false,
      armatureCurrentAmps: 0,
      torqueMnm: 0,
      rpm: 0,
      backEmfVolts: 0,
      mechPowerWatts: 0,
      efficiencyPercent: 0,
    };
  }

  if (braked) {
    return {
      valid: true,
      armatureCurrentAmps: 0,
      torqueMnm: 0,
      rpm: 0,
      backEmfVolts: 0,
      mechPowerWatts: 0,
      efficiencyPercent: 0,
    };
  }

  const stallTorqueMnm = (supplyVolts / armatureResistanceOhms) * ktNmPerAmp * 1000;
  const clampedTorqueMnm = Math.min(loadTorqueMnm, stallTorqueMnm);
  const armatureCurrentAmps = clampedTorqueMnm / 1000 / ktNmPerAmp;
  const backEmfVolts = Math.max(0, supplyVolts - armatureCurrentAmps * armatureResistanceOhms);
  const omegaRadPerSec = backEmfVolts / ktNmPerAmp;
  const rpm = (omegaRadPerSec * 60) / (2 * Math.PI);
  const mechPowerWatts = backEmfVolts * armatureCurrentAmps;
  const elecPowerWatts = supplyVolts * armatureCurrentAmps;
  const efficiencyPercent = elecPowerWatts > 0 ? (mechPowerWatts / elecPowerWatts) * 100 : 0;

  return {
    valid: true,
    armatureCurrentAmps: Math.round(armatureCurrentAmps * 100) / 100,
    torqueMnm: Math.round(clampedTorqueMnm * 10) / 10,
    rpm: Math.round(rpm),
    backEmfVolts: Math.round(backEmfVolts * 100) / 100,
    mechPowerWatts: Math.round(mechPowerWatts * 100) / 100,
    efficiencyPercent: Math.round(efficiencyPercent * 10) / 10,
  };
}

