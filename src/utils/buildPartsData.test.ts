import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PART_ONE_PARTS,
  PART_ONE_WIRING,
  POWER_SIDE_PARTS,
  filterWiringBySubsystem,
  formatPartOneWiringText,
  formatPowerSidePartsText,
} from './buildPartsData';

test('Part 1 parts list contains all 5 required USB-only setup components', () => {
  assert.equal(PART_ONE_PARTS.length, 5);
  assert.deepEqual(
    PART_ONE_PARTS.map((p) => p.name),
    [
      'ESP32-WROOM DevKit V1 (30-pin)',
      'ST7735 1.8-inch SPI TFT display',
      '4×4 membrane keypad',
      'KY-023 joystick module',
      'Jumper wires and a USB data cable',
    ]
  );
});

test('Part 1 wiring rows match exact ESP32 GPIO assignments', () => {
  assert.equal(PART_ONE_WIRING.length, 6);

  const tftSignals = PART_ONE_WIRING.find((r) => r.id === 'tft-signals');
  assert.equal(
    tftSignals?.connectionsText,
    'SCK → GPIO18, MOSI → GPIO23, CS → GPIO4, DC → GPIO16, RST → GPIO17'
  );

  const joystickPower = PART_ONE_WIRING.find((r) => r.id === 'joystick-power');
  assert.equal(joystickPower?.connectionsText, '+5V pin → 3V3 (not 5 V), GND → GND');

  assert.equal(filterWiringBySubsystem('all').length, 6);
  assert.equal(filterWiringBySubsystem('tft').length, 2);
  assert.equal(filterWiringBySubsystem('keypad').length, 2);
  assert.equal(filterWiringBySubsystem('joystick').length, 2);
});

test('Formatted Part 1 wiring summary includes safety notice and all rows', () => {
  const txt = formatPartOneWiringText();
  assert.ok(txt.includes('Unplug USB before connecting or moving wires.'));
  assert.ok(txt.includes('GPIO34'));
  assert.ok(txt.includes('ST7735 1.8-inch SPI TFT display'));
});

test('Power-side parts list contains all 8 parts and marks ACS712 disconnected', () => {
  assert.equal(POWER_SIDE_PARTS.length, 8);
  assert.deepEqual(
    POWER_SIDE_PARTS.map((p) => p.part),
    [
      'DC input adapter',
      '5 V buck converter',
      'Adjustable DC converter',
      'ACS712 5 A current sensor',
      'Two resistors for the current-sense divider',
      'Two resistors for the voltage-sense divider',
      '5 V relay module',
      'Independent physical Stop',
    ]
  );

  const acs = POWER_SIDE_PARTS.find((p) => p.id === 'acs712-5a');
  assert.equal(acs?.disconnectedWarning, true);
  assert.equal(
    acs?.purpose,
    'Measured load current. Included in the list, but not working—leave it disconnected.'
  );

  const summary = formatPowerSidePartsText();
  assert.ok(summary.includes('Independent physical Stop'));
  assert.ok(summary.includes('leave it disconnected'));
});

