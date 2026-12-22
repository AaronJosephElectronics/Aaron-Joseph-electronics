import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculate4BandResistor,
  calculate555Astable,
  calculate555Monostable,
  calculateCurrentFromPR,
  calculateCurrentFromPV,
  calculateLcResonance,
  calculateLedResistor,
  calculateOhmsLawFromVI,
  calculateOhmsLawFromVR,
  calculateRcTimeConstant,
  calculateVoltageDivider,
  calculateVoltageFromIR,
  calculateVoltageFromPI,
} from './electronicsCalculators';

test('4-band resistor color code computes standard values accurately', () => {
  const res1k = calculate4BandResistor('brown', 'black', 'red', 'gold');
  assert.equal(res1k.ohms, 1000);
  assert.equal(res1k.formatted, '1 kΩ');
  assert.equal(res1k.toleranceText, '±5%');

  const res47k = calculate4BandResistor('yellow', 'violet', 'orange', 'brown');
  assert.equal(res47k.ohms, 47000);
  assert.equal(res47k.formatted, '47 kΩ');
  assert.equal(res47k.toleranceText, '±1%');
});

test('555 astable and monostable timer math calculates accurately', () => {
  const astable = calculate555Astable(1000, 10000, 10);
  assert.equal(astable.valid, true);
  assert.ok(astable.frequencyHz > 6.5 && astable.frequencyHz < 7.2);
  assert.ok(astable.dutyCyclePercent > 52 && astable.dutyCyclePercent < 53);
  assert.equal(calculate555Astable(0, 1000, 10).valid, false);

  const mono = calculate555Monostable(10000, 100); // 1.1 * 10000 * 100e-6 = 1.1 s = 1100 ms
  assert.equal(mono.valid, true);
  assert.equal(mono.pulseWidthSec, 1.1);
  assert.equal(mono.pulseWidthMs, 1100);
});

test('LC resonance math calculates resonant frequency and impedance', () => {
  const res = calculateLcResonance(47, 100);
  assert.equal(res.valid, true);
  assert.ok(res.resonantFrequencyHz > 73000 && res.resonantFrequencyHz < 74000);
  assert.ok(res.reactanceOhms > 21 && res.reactanceOhms < 22);
});

test('Voltage, Current, Power, and Ohm law solvers compute accurately', () => {
  const fromVR = calculateOhmsLawFromVR(12, 10);
  assert.equal(fromVR.valid, true);
  assert.equal(fromVR.current, 1.2);
  assert.equal(fromVR.power, 14.4);

  const fromVI = calculateOhmsLawFromVI(5, 2);
  assert.equal(fromVI.valid, true);
  assert.equal(fromVI.resistance, 2.5);
  assert.equal(fromVI.power, 10);

  const vFromIR = calculateVoltageFromIR(2.5, 4);
  assert.equal(vFromIR.voltage, 10);
  assert.equal(vFromIR.power, 25);

  const vFromPI = calculateVoltageFromPI(60, 5);
  assert.equal(vFromPI.voltage, 12);
  assert.equal(vFromPI.resistance, 2.4);

  const iFromPV = calculateCurrentFromPV(36, 12);
  assert.equal(iFromPV.current, 3);
  assert.equal(iFromPV.resistance, 4);

  const iFromPR = calculateCurrentFromPR(100, 4);
  assert.equal(iFromPR.current, 5);
  assert.equal(iFromPR.voltage, 20);
});

test('Voltage divider, RC time constant, and LED resistor calculators compute accurately', () => {
  const div = calculateVoltageDivider(12, 10000, 5000);
  assert.equal(div.valid, true);
  assert.equal(div.voutVolts, 4);
  assert.equal(div.dividerCurrentMa, 0.8);

  const rc = calculateRcTimeConstant(1000, 100, 10); // tau = 100ms
  assert.equal(rc.valid, true);
  assert.equal(rc.tauMs, 100);
  assert.equal(rc.fiveTauMs, 500);
  assert.ok(rc.capacitorVoltsAtTau > 6.3 && rc.capacitorVoltsAtTau < 6.35);

  const led = calculateLedResistor(12, 2, 20); // (12 - 2) / 0.02 = 500 ohms
  assert.equal(led.valid, true);
  assert.equal(led.exactOhms, 500);
  assert.equal(led.resistorPowerMw, 200);

  const badLed = calculateLedResistor(2, 3.3, 20);
  assert.equal(badLed.valid, false);
});
