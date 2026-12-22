import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLE_NORDIC_UART,
  EXTENDED_FIRMWARE_PINS,
  FIRMWARE_BOOKMARKS,
  extractFirmwareSlice,
  findFirmwareBookmarkLine,
} from './firmwareGuideData';

test('Firmware bookmarks match expected subsystems and BLE UUIDs are Nordic UART', () => {
  assert.equal(BLE_NORDIC_UART.serviceUuid, '6e400001-b5a3-f393-e0a9-e50e24dcca9e');
  assert.equal(BLE_NORDIC_UART.rxCharacteristicUuid, '6e400002-b5a3-f393-e0a9-e50e24dcca9e');
  assert.equal(BLE_NORDIC_UART.txCharacteristicUuid, '6e400003-b5a3-f393-e0a9-e50e24dcca9e');
  assert.ok(FIRMWARE_BOOKMARKS.length >= 6);
  assert.deepEqual(
    EXTENDED_FIRMWARE_PINS.map((p) => p.gpio),
    ['GPIO36', 'GPIO39', 'GPIO19']
  );
});

test('findFirmwareBookmarkLine locates markers accurately and defaults to line 1', () => {
  const sample = [
    '// header',
    'namespace Sensing {',
    '  constexpr int VOLTAGE_PIN = 36;',
    '}',
    'void setup() {',
    '}',
  ].join('\n');

  assert.equal(findFirmwareBookmarkLine(sample, 'namespace Sensing {'), 2);
  assert.equal(findFirmwareBookmarkLine(sample, 'void setup() {'), 5);
  assert.equal(findFirmwareBookmarkLine(sample, 'nonexistent'), 1);
});

test('extractFirmwareSlice clamps window bounds cleanly', () => {
  const sample = Array.from({ length: 10 }, (_, idx) => `line ${idx + 1}`).join('\n');
  const slice = extractFirmwareSlice(sample, 4, 3);
  assert.equal(slice.startLine, 4);
  assert.equal(slice.endLine, 6);
  assert.equal(slice.totalLines, 10);
  assert.equal(slice.snippet, 'line 4\nline 5\nline 6');

  const endSlice = extractFirmwareSlice(sample, 99, 5);
  assert.equal(endSlice.startLine, 10);
  assert.equal(endSlice.endLine, 10);
  assert.equal(endSlice.snippet, 'line 10');
});
