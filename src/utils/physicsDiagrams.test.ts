import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBatteryPhysics,
  calculateBuckStage,
  calculateCapacitorPhysics,
  calculateCapacitorTransient,
  calculateDcMotorPhysics,
  calculateInductorPhysics,
  calculateLedPhysics,
  calculateWireMagneticField,
} from './physicsDiagrams';

test('Inductor physics computes energy, back-EMF, reactance, and flux linkage', () => {
  const res = calculateInductorPhysics({
    inductanceUh: 1000, // 1 mH
    currentAmps: 2,
    diDtAmpsPerSec: 5000,
    frequencyHz: 1000,
  });
  assert.equal(res.valid, true);
  assert.equal(res.storedEnergyMj, 2);
  assert.equal(res.backEmfVolts, 5);
  assert.ok(res.reactanceOhms > 6.28 && res.reactanceOhms < 6.29);
  assert.equal(res.fluxLinkageUwb, 2000);
});

test('Wire magnetic field computes Biot-Savart / Ampere law accurately', () => {
  const res = calculateWireMagneticField(10, 10);
  assert.equal(res.valid, true);
  assert.equal(res.bMicroTesla, 200);
  assert.equal(res.formattedField, '200.00 µT');
  assert.equal(res.earthFieldMultiple, 4);
  assert.equal(calculateWireMagneticField(10, 0).valid, false);
});

test('Capacitor transient computes tau, charge/discharge voltages, and energy', () => {
  const res = calculateCapacitorTransient(10, 1000, 100, 1, 1000);
  assert.equal(res.valid, true);
  assert.equal(res.tauMs, 100);
  assert.ok(res.chargeVoltage > 6.32 && res.chargeVoltage < 6.33);
  assert.ok(res.dischargeVoltage > 3.67 && res.dischargeVoltage < 3.69);
});

test('Buck stage calculates Vout, load current, ripple current, and CCM/DCM', () => {
  const res = calculateBuckStage(24, 50, 47, 100, 6);
  assert.equal(res.valid, true);
  assert.equal(res.voutVolts, 12);
  assert.equal(res.loadCurrentAmps, 2);
  assert.ok(res.rippleCurrentAmps > 1.27 && res.rippleCurrentAmps < 1.28);
  assert.equal(res.conductionMode, 'CCM');
});

test('Capacitor physics computes charge Q=CV, energy 0.5CV^2, E-field, and Xc', () => {
  const res = calculateCapacitorPhysics({
    capacitanceUf: 100,
    voltageVolts: 10,
    plateGapMm: 0.5,
    frequencyHz: 1000,
  });
  assert.equal(res.valid, true);
  assert.equal(res.chargeUc, 1000);
  assert.equal(res.chargeMc, 1);
  assert.equal(res.energyMj, 5);
  assert.equal(res.electricFieldVPerMm, 20);
  assert.ok(res.reactanceOhms >= 1.59 && res.reactanceOhms <= 1.6);
});

test('LED physics handles forward bias and reverse bias blocking', () => {
  const fwd = calculateLedPhysics({
    supplyVolts: 5,
    forwardVolts: 2.0,
    seriesResistanceOhms: 150,
    wavelengthNm: 625,
    forwardBias: true,
  });
  assert.equal(fwd.valid, true);
  assert.equal(fwd.isLit, true);
  assert.equal(fwd.currentMa, 20);
  assert.equal(fwd.ledPowerMw, 40);
  assert.ok(fwd.photonEnergyEv >= 1.98 && fwd.photonEnergyEv <= 1.99);

  const rev = calculateLedPhysics({
    supplyVolts: 5,
    forwardVolts: 2.0,
    seriesResistanceOhms: 150,
    wavelengthNm: 625,
    forwardBias: false,
  });
  assert.equal(rev.isLit, false);
  assert.equal(rev.currentMa, 0);
});

test('Battery physics computes terminal voltage sag during discharge and rise during charge', () => {
  const dis = calculateBatteryPhysics({
    openCircuitVolts: 3.7,
    capacityMah: 2000,
    currentAmps: 2,
    internalResistanceMohms: 100,
    mode: 'discharge',
  });
  assert.equal(dis.terminalVolts, 3.5);
  assert.equal(dis.runtimeHours, 1);
  assert.equal(dis.internalHeatLossMw, 400);

  const chg = calculateBatteryPhysics({
    openCircuitVolts: 3.7,
    capacityMah: 2000,
    currentAmps: 2,
    internalResistanceMohms: 100,
    mode: 'charge',
  });
  assert.equal(chg.terminalVolts, 3.9);
});

test('DC Motor physics computes current, RPM, back-EMF, mechanical power, and brake stop', () => {
  const run = calculateDcMotorPhysics({
    supplyVolts: 12,
    armatureResistanceOhms: 2,
    loadTorqueMnm: 40,
    ktNmPerAmp: 0.02,
    reversed: false,
    braked: false,
  });
  assert.equal(run.valid, true);
  assert.equal(run.armatureCurrentAmps, 2);
  assert.equal(run.backEmfVolts, 8);
  assert.ok(run.rpm > 3810 && run.rpm < 3830);
  assert.equal(run.mechPowerWatts, 16);

  const brake = calculateDcMotorPhysics({
    supplyVolts: 12,
    armatureResistanceOhms: 2,
    loadTorqueMnm: 40,
    ktNmPerAmp: 0.02,
    reversed: false,
    braked: true,
  });
  assert.equal(brake.rpm, 0);
  assert.equal(brake.armatureCurrentAmps, 0);
});

