import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  UNIT_CATEGORIES,
  convertToAllUnits,
  convertUnit,
  formatConvertedValue,
} from './unitConverters.ts';

describe('SI and Electronics Unit Converters', () => {
  it('converts voltage mV <-> V and µV', () => {
    assert.equal(convertUnit('voltage', 3300, 'mV', 'V').result, 3.3);
    assert.equal(convertUnit('voltage', 5, 'V', 'mV').result, 5000);
    assert.equal(convertUnit('voltage', 1, 'V', 'uV').result, 1_000_000);
  });

  it('converts current mA <-> A (SI Base)', () => {
    assert.equal(convertUnit('current', 1500, 'mA', 'A').result, 1.5);
    assert.equal(convertUnit('current', 2.4, 'A', 'mA').result, 2400);
  });

  it('converts length cm <-> mm <-> m (SI Base)', () => {
    assert.equal(convertUnit('length', 12, 'cm', 'mm').result, 120);
    assert.equal(convertUnit('length', 250, 'mm', 'm').result, 0.25);
    assert.ok(Math.abs(convertUnit('length', 1, 'in', 'mm').result - 25.4) < 1e-9);
  });

  it('converts temperature between Celsius, Fahrenheit, and Kelvin accurately', () => {
    assert.equal(convertUnit('temperature', 0, 'C', 'F').result, 32);
    assert.equal(convertUnit('temperature', 100, 'C', 'F').result, 212);
    assert.equal(convertUnit('temperature', -40, 'C', 'F').result, -40);
    assert.ok(Math.abs(convertUnit('temperature', 0, 'C', 'K').result - 273.15) < 1e-9);
    assert.ok(Math.abs(convertUnit('temperature', 273.15, 'K', 'C').result - 0) < 1e-9);
    assert.ok(Math.abs(convertUnit('temperature', 212, 'F', 'K').result - 373.15) < 1e-9);
    assert.ok(Math.abs(convertUnit('temperature', 373.15, 'K', 'F').result - 212) < 1e-9);
  });

  it('includes all 7 SI base units across categories (m, kg, s, A, K, mol, cd)', () => {
    const baseSymbols = new Set<string>();
    for (const cat of UNIT_CATEGORIES) {
      for (const u of cat.units) {
        if (u.isSiBase) baseSymbols.add(u.symbol);
      }
    }
    for (const requiredSi of ['m', 'kg', 's', 'A', 'K', 'mol', 'cd']) {
      assert.ok(baseSymbols.has(requiredSi), `Missing SI base unit: ${requiredSi}`);
    }
  });

  it('converts mol, cd, mass, and time units cleanly', () => {
    assert.equal(convertUnit('substance', 2, 'mol', 'mmol').result, 2000);
    assert.equal(convertUnit('luminous', 2.5, 'cd', 'mcd').result, 2500);
    assert.equal(convertUnit('mass', 1.5, 'kg', 'g').result, 1500);
    assert.equal(convertUnit('time', 2, 'min', 's').result, 120);
  });

  it('returns all unit equivalents and formats cleanly', () => {
    const all = convertToAllUnits('temperature', 25, 'C');
    const kelvinRow = all.find((r) => r.unit.id === 'K');
    assert.ok(kelvinRow);
    assert.equal(kelvinRow.formatted, '298.15');
    assert.equal(formatConvertedValue(0), '0');
  });
});
