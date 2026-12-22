import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendKeypadDecimal,
  appendKeypadDigit,
  backspaceKeypadBuffer,
  calculateSupplyTelemetry,
  commitKeypadEntry,
  encodeBleTelemetryPacket,
  validateReservationForm,
} from './powerSupplyLogic';

test('keypad buffer entry formats voltage decimals and respects limits', () => {
  let buf = '';
  buf = appendKeypadDigit(buf, '1');
  buf = appendKeypadDigit(buf, '2');
  buf = appendKeypadDecimal(buf);
  buf = appendKeypadDigit(buf, '5');
  buf = appendKeypadDigit(buf, '0');
  assert.equal(buf, '12.50');

  // Extra decimal digit or second decimal point is ignored
  assert.equal(appendKeypadDigit(buf, '9'), '12.50');
  assert.equal(appendKeypadDecimal(buf), '12.50');

  assert.equal(commitKeypadEntry(buf, 'voltage', 5), 12.5);
  assert.equal(commitKeypadEntry('45', 'voltage', 5), 30.0);
  assert.equal(commitKeypadEntry('0.1', 'voltage', 5), 0.5);
  assert.equal(backspaceKeypadBuffer('12.5'), '12.');
});

test('supply telemetry computes CV and CC regulation accurately', () => {
  const offState = calculateSupplyTelemetry({
    setVoltage: 12,
    currentLimit: 2,
    outputEnabled: false,
    loadOhms: 10,
  });
  assert.equal(offState.mode, 'OFF');
  assert.equal(offState.actualVoltage, 0);
  assert.equal(offState.powerWatts, 0);

  const cvState = calculateSupplyTelemetry({
    setVoltage: 12,
    currentLimit: 2,
    outputEnabled: true,
    loadOhms: 10,
  });
  assert.equal(cvState.mode, 'CV');
  assert.equal(cvState.actualVoltage, 12);
  assert.equal(cvState.actualCurrent, 1.2);
  assert.equal(cvState.powerWatts, 14.4);

  const ccState = calculateSupplyTelemetry({
    setVoltage: 24,
    currentLimit: 3,
    outputEnabled: true,
    loadOhms: 4.7,
  });
  assert.equal(ccState.mode, 'CC');
  assert.equal(ccState.actualCurrent, 3);
  assert.equal(ccState.actualVoltage, 14.1);
  assert.equal(ccState.powerWatts, 42.3);
});

test('BLE packet encoding produces valid 8-byte hex frame', () => {
  const telemetry = calculateSupplyTelemetry({
    setVoltage: 5.0,
    currentLimit: 2.0,
    outputEnabled: true,
    loadOhms: 10,
  });
  const packet = encodeBleTelemetryPacket(telemetry);
  assert.equal(packet.byteCount, 8);
  assert.equal(packet.hex.split(' ').length, 8);
  assert.match(packet.hex, /^A7 01 /);
});

test('reservation form validation rejects empty or invalid inputs', () => {
  const invalid = validateReservationForm({
    fullName: '',
    email: 'not-an-email',
    application: '',
    quantity: 0,
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.fullName);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.quantity);

  const valid = validateReservationForm({
    fullName: 'Aaron Joseph',
    email: 'lab@aaronjosephelectronics.com',
    application: 'Motor testing',
    quantity: 2,
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});
