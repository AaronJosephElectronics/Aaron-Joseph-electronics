import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ANALOG_COMPONENT_CATALOG } from './analogCatalog.ts';
import {
  ANALOG_STARTER_CIRCUITS,
  AnalogSimComponentType,
  CircuitComponent,
  CircuitWire,
  DEFAULT_ESP_GPIO_STATES,
  getBreadboardNetId,
  getComponentPins,
  getResistorColorBands,
  resolveAllPins,
  solveCircuit,
  validateWireConnection,
} from './circuitSimulator.ts';

describe('2D Circuit Simulator Solver', () => {
  it('solves ESP32 GPIO2 -> 220 Ohm -> Red LED -> GND accurately', () => {
    const comps: CircuitComponent[] = [
      {
        id: 'esp1',
        type: 'esp32',
        label: 'ESP32',
        x: 200,
        y: 220,
        gpioStates: {
          ...DEFAULT_ESP_GPIO_STATES,
          GPIO2: { mode: 'OUTPUT', high: true, pwmPercent: 100 },
        },
      },
      { id: 'r1', type: 'resistor', label: 'R1', x: 400, y: 180, resistanceOhms: 220 },
      { id: 'led1', type: 'led', label: 'D1', x: 560, y: 180, ledColor: 'red' },
      { id: 'gnd1', type: 'ground', label: 'GND', x: 660, y: 240 },
    ];
    const wires: CircuitWire[] = [
      { id: 'w1', from: 'esp1:GPIO2', to: 'r1:p1', color: '#F59E0B' },
      { id: 'w2', from: 'r1:p2', to: 'led1:a', color: '#EF4444' },
      { id: 'w3', from: 'led1:k', to: 'gnd1:gnd', color: '#64748B' },
    ];

    const res = solveCircuit(comps, wires);
    assert.equal(res.converged, true);
    // (3.3 - 2.0) / (40 + 220 + 8) = 1.3 / 268 ≈ 4.85 mA
    const ledM = res.componentMetrics['led1'];
    assert.equal(ledM.isActive, true);
    assert.ok(ledM.currentMa > 4.6 && ledM.currentMa < 5.1, `got ${ledM.currentMa} mA`);
  });

  it('flags overcurrent warning when 5V drives an LED without a resistor', () => {
    const comps: CircuitComponent[] = [
      { id: 'v1', type: 'dc_source', label: '5V', x: 160, y: 200, voltage: 5 },
      { id: 'led1', type: 'led', label: 'D1', x: 360, y: 200, ledColor: 'red' },
    ];
    const wires: CircuitWire[] = [
      { id: 'w1', from: 'v1:pos', to: 'led1:a', color: '#EF4444' },
      { id: 'w2', from: 'led1:k', to: 'v1:neg', color: '#64748B' },
    ];
    const res = solveCircuit(comps, wires);
    assert.ok(res.warnings.length > 0);
    assert.ok(res.componentMetrics['led1'].currentMa > 100);
  });

  it('stops current when switch is open and cuts LED off when reversed', () => {
    const comps: CircuitComponent[] = [
      { id: 'v1', type: 'dc_source', label: '5V', x: 160, y: 200, voltage: 5 },
      { id: 'sw1', type: 'switch', label: 'SW1', x: 280, y: 200, closed: false },
      { id: 'r1', type: 'resistor', label: 'R1', x: 400, y: 200, resistanceOhms: 220 },
      { id: 'led1', type: 'led', label: 'D1', x: 520, y: 200, ledColor: 'green' },
    ];
    const wires: CircuitWire[] = [
      { id: 'w1', from: 'v1:pos', to: 'sw1:p1', color: '#EF4444' },
      { id: 'w2', from: 'sw1:p2', to: 'r1:p1', color: '#F59E0B' },
      { id: 'w3', from: 'r1:p2', to: 'led1:a', color: '#22C55E' },
      { id: 'w4', from: 'led1:k', to: 'v1:neg', color: '#64748B' },
    ];

    const openRes = solveCircuit(comps, wires);
    assert.equal(openRes.componentMetrics['led1'].isActive, false);
    assert.equal(openRes.componentMetrics['led1'].currentMa, 0);

    comps[1].closed = true;
    const closedRes = solveCircuit(comps, wires);
    assert.equal(closedRes.componentMetrics['led1'].isActive, true);
    assert.ok(closedRes.componentMetrics['led1'].currentMa > 8);
  });

  it('reads accurate ESP32 GPIO34 ADC voltage from a potentiometer divider', () => {
    const comps: CircuitComponent[] = [
      { id: 'esp1', type: 'esp32', label: 'ESP32', x: 400, y: 220, gpioStates: { ...DEFAULT_ESP_GPIO_STATES } },
      { id: 'pot1', type: 'potentiometer', label: 'RV1', x: 200, y: 220, resistanceOhms: 10000, wiper: 0.5 },
    ];
    const wires: CircuitWire[] = [
      { id: 'w1', from: 'esp1:3V3', to: 'pot1:in', color: '#EF4444' },
      { id: 'w2', from: 'pot1:wiper', to: 'esp1:GPIO34', color: '#38BDF8' },
      { id: 'w3', from: 'pot1:gnd', to: 'esp1:GND', color: '#64748B' },
    ];
    const res = solveCircuit(comps, wires);
    const adc = res.componentMetrics['esp1'].adcReadings?.['GPIO34'];
    assert.ok(adc);
    assert.ok(Math.abs(adc.volts - 1.65) < 0.05, `got ${adc.volts}V`);
    assert.ok(adc.raw12Bit > 1990 && adc.raw12Bit < 2100);
  });

  it('connects pins automatically across shared vertical breadboard strips when breadboard mode is on', () => {
    // R1 pin 2 at (300, 140) and LED anode at (300, 200) share BB_TOP_COL_300 without an explicit wire
    assert.equal(getBreadboardNetId(300, 140), getBreadboardNetId(300, 200));
    const comps: CircuitComponent[] = [
      { id: 'v1', type: 'dc_source', label: '5V', x: 140, y: 50, voltage: 5 },
      { id: 'r1', type: 'resistor', label: 'R1', x: 260, y: 140, resistanceOhms: 220 }, // p1=220,140 p2=300,140
      { id: 'led1', type: 'led', label: 'D1', x: 340, y: 200, ledColor: 'red' }, // a=300,200 k=380,200
    ];
    const wires: CircuitWire[] = [
      { id: 'w1', from: 'v1:pos', to: 'r1:p1', color: '#EF4444' },
      { id: 'w2', from: 'led1:k', to: 'v1:neg', color: '#64748B' },
    ];

    const freeRes = solveCircuit(comps, wires, { breadboardEnabled: false });
    assert.equal(freeRes.componentMetrics['led1'].isActive, false);

    const bbRes = solveCircuit(comps, wires, { breadboardEnabled: true });
    assert.equal(bbRes.componentMetrics['led1'].isActive, true);
    assert.ok(bbRes.componentMetrics['led1'].currentMa > 10);
  });

  it('computes accurate 4-band resistor color codes', () => {
    // 220 Ohm => Red, Red, Brown, Gold
    const b220 = getResistorColorBands(220);
    assert.deepEqual(b220, ['#DC2626', '#DC2626', '#78350F', '#D4AF37']);
    // 4.7k Ohm => Yellow, Violet, Red, Gold
    const b4k7 = getResistorColorBands(4700);
    assert.deepEqual(b4k7, ['#EAB308', '#9333EA', '#DC2626', '#D4AF37']);
  });

  it('models 1N4007 silicon diode 0.7V drop when forward-biased and blocks reverse current', () => {
    const forwardComps: CircuitComponent[] = [
      { id: 'v1', type: 'dc_source', label: 'B1', x: 100, y: 100, voltage: 5 },
      { id: 'd1', type: 'diode', label: 'D1', x: 260, y: 100 },
      { id: 'r1', type: 'resistor', label: 'R1', x: 420, y: 100, resistanceOhms: 100 },
    ];
    const forwardWires: CircuitWire[] = [
      { id: 'w1', from: 'v1:pos', to: 'd1:a', color: '#EF4444' },
      { id: 'w2', from: 'd1:k', to: 'r1:p1', color: '#F59E0B' },
      { id: 'w3', from: 'r1:p2', to: 'v1:neg', color: '#64748B' },
    ];
    const fwdRes = solveCircuit(forwardComps, forwardWires);
    assert.equal(fwdRes.componentMetrics['d1'].isActive, true);
    // (5 - 0.7) / (100 + 1.5) ≈ 42.3 mA
    assert.ok(fwdRes.componentMetrics['d1'].currentMa > 40 && fwdRes.componentMetrics['d1'].currentMa < 45);

    const revWires: CircuitWire[] = [
      { id: 'w1', from: 'v1:pos', to: 'd1:k', color: '#EF4444' },
      { id: 'w2', from: 'd1:a', to: 'r1:p1', color: '#F59E0B' },
      { id: 'w3', from: 'r1:p2', to: 'v1:neg', color: '#64748B' },
    ];
    const revRes = solveCircuit(forwardComps, revWires);
    assert.equal(revRes.componentMetrics['d1'].isActive, false);
    assert.equal(revRes.componentMetrics['d1'].currentMa, 0);
  });

  it('charges an electrolytic capacitor through a resistor over transient dt steps', () => {
    const comps: CircuitComponent[] = [
      { id: 'v1', type: 'dc_source', label: 'B1', x: 100, y: 100, voltage: 10 },
      { id: 'r1', type: 'resistor', label: 'R1', x: 260, y: 100, resistanceOhms: 100 },
      { id: 'c1', type: 'capacitor', label: 'C1', x: 420, y: 200, capacitanceUf: 1000, capVoltage: 0 },
    ];
    const wires: CircuitWire[] = [
      { id: 'w1', from: 'v1:pos', to: 'r1:p1', color: '#EF4444' },
      { id: 'w2', from: 'r1:p2', to: 'c1:pos', color: '#F59E0B' },
      { id: 'w3', from: 'c1:neg', to: 'v1:neg', color: '#64748B' },
    ];
    // RC = 100 * 1000e-6 = 0.1s. After 5 steps of 0.04s (0.2s = 2*tau), Vc ≈ 10*(1 - e^-2) ≈ 8.6V
    for (let step = 0; step < 5; step++) {
      const res = solveCircuit(comps, wires, { dtSeconds: 0.04 });
      comps[2].capVoltage = res.componentMetrics['c1'].capVoltage ?? 0;
    }
    const vc = comps[2].capVoltage ?? 0;
    assert.ok(vc > 7.5 && vc < 9.5, `expected ~8.2-8.7V after 2 tau, got ${vc}V`);
  });

  it('closes 5V Relay COM-NO contacts to run a 12V motor only when coil is energized', () => {
    const comps: CircuitComponent[] = [
      { id: 'v5', type: 'dc_source', label: 'B1', x: 100, y: 100, voltage: 5 },
      { id: 'sw1', type: 'switch', label: 'SW1', x: 220, y: 100, closed: false },
      { id: 'k1', type: 'relay_module', label: 'K1', x: 360, y: 180 },
      { id: 'v12', type: 'dc_source', label: 'B2', x: 100, y: 300, voltage: 12 },
      { id: 'm1', type: 'motor', label: 'M1', x: 540, y: 220, motorOhms: 12 },
      { id: 'g1', type: 'ground', label: 'GND', x: 100, y: 400 },
    ];
    const wires: CircuitWire[] = [
      { id: 'w1', from: 'v5:pos', to: 'sw1:p1', color: '#EF4444' },
      { id: 'w2', from: 'sw1:p2', to: 'k1:coil_p', color: '#F59E0B' },
      { id: 'w3', from: 'k1:coil_n', to: 'g1:gnd', color: '#64748B' },
      { id: 'w4', from: 'v5:neg', to: 'g1:gnd', color: '#64748B' },
      { id: 'w5', from: 'v12:pos', to: 'k1:com', color: '#EF4444' },
      { id: 'w6', from: 'k1:no', to: 'm1:p1', color: '#22C55E' },
      { id: 'w7', from: 'm1:p2', to: 'g1:gnd', color: '#64748B' },
      { id: 'w8', from: 'v12:neg', to: 'g1:gnd', color: '#64748B' },
    ];

    const offRes = solveCircuit(comps, wires);
    assert.equal(offRes.componentMetrics['k1'].relayClosed, false);
    assert.equal(offRes.componentMetrics['m1'].isActive, false);

    comps[1].closed = true;
    const onRes = solveCircuit(comps, wires);
    assert.equal(onRes.componentMetrics['k1'].relayClosed, true);
    assert.equal(onRes.componentMetrics['m1'].isActive, true);
    assert.ok((onRes.componentMetrics['m1'].motorRpm ?? 0) > 2500);
  });

  it('converges on all zero-code ANALOG_STARTER_CIRCUITS including LM317 module', () => {
    for (const preset of ANALOG_STARTER_CIRCUITS) {
      assert.equal(
        preset.components.some((c) => c.type === 'esp32'),
        false,
        `Preset ${preset.id} must not include MCU components`
      );
      const res = solveCircuit(preset.components, preset.wires, { breadboardEnabled: preset.breadboardDefault });
      assert.equal(res.converged, true, `Preset ${preset.id} failed to converge`);
    }

    const lmPreset = ANALOG_STARTER_CIRCUITS.find((p) => p.id === 'analog_lm317_reg')!;
    const lmRes = solveCircuit(lmPreset.components, lmPreset.wires);
    const vOut = lmRes.pinVoltages['u1:vout'];
    assert.ok(vOut >= 4.0 && vOut <= 10.5, `expected regulated LM317 output between 4V and 10.5V, got ${vOut}V`);
  });

  it('provides 70+ pure-analog components with valid pin layouts and zero MCU/coding parts', () => {
    assert.ok(
      ANALOG_COMPONENT_CATALOG.length >= 70,
      `Expected at least 70 analog parts, got ${ANALOG_COMPONENT_CATALOG.length}`
    );
    const seen = new Set<string>();
    for (const item of ANALOG_COMPONENT_CATALOG) {
      assert.equal(seen.has(item.type), false, `Duplicate catalog type: ${item.type}`);
      seen.add(item.type);
      assert.notEqual(item.type as string, 'esp32');
      const pins = getComponentPins({
        id: 't',
        type: item.type as AnalogSimComponentType,
        label: 'T',
        x: 0,
        y: 0,
      });
      const minPins = item.type === 'ground' ? 1 : 2;
      assert.ok(pins.length >= minPins, `${item.type} must expose at least ${minPins} terminal(s)`);
    }
  });

  it('places + (pos) at top (0,-40) and - (neg) at bottom (0,+40) on all batteries and sources', () => {
    const sourceTypes: AnalogSimComponentType[] = [
      'dc_source',
      'battery_aa',
      'battery_9v',
      'battery_18650',
      'battery_12v',
      'ac_source',
      'solar_cell',
    ];
    for (const sType of sourceTypes) {
      const pins = resolveAllPins([{ id: 'bat', type: sType, label: 'B1', x: 200, y: 200 }]);
      const pos = pins.find((p) => p.pinId === 'pos');
      const neg = pins.find((p) => p.pinId === 'neg');
      assert.ok(pos && neg, `${sType} must have pos and neg pins`);
      assert.equal(pos.x, 200);
      assert.equal(pos.y, 160);
      assert.equal(neg.x, 200);
      assert.equal(neg.y, 240);
      assert.ok(neg.y - pos.y >= 80, `${sType} terminals must be cleanly separated vertically`);
    }
  });

  it('clamps reverse voltage across Zener diode (diode_zener)', () => {
    const comps: CircuitComponent[] = [
      { id: 'b1', type: 'battery_12v', label: 'B1', x: 100, y: 200, voltage: 12 },
      { id: 'r1', type: 'resistor', label: 'R1', x: 240, y: 140, resistanceOhms: 470 },
      { id: 'dz1', type: 'diode_zener', label: 'DZ1', x: 380, y: 220, zenerVolts: 5.1 },
      { id: 'g1', type: 'ground', label: 'GND', x: 100, y: 340 },
    ];
    const wires: CircuitWire[] = [
      { id: 'w1', from: 'b1:pos', to: 'r1:p1', color: '#EF4444' },
      { id: 'w2', from: 'r1:p2', to: 'dz1:k', color: '#F59E0B' },
      { id: 'w3', from: 'dz1:a', to: 'g1:gnd', color: '#64748B' },
      { id: 'w4', from: 'b1:neg', to: 'g1:gnd', color: '#64748B' },
    ];
    const res = solveCircuit(comps, wires);
    const vZ = res.pinVoltages['dz1:k'];
    assert.ok(vZ >= 4.7 && vZ <= 5.5, `Expected Zener clamp near 5.1V, got ${vZ}V`);
  });

  it('switches N-MOSFET conduction via gate voltage and blows fuse on overcurrent', () => {
    const fetComps: CircuitComponent[] = [
      { id: 'v1', type: 'battery_12v', label: 'B1', x: 100, y: 200, voltage: 12 },
      { id: 'vg', type: 'dc_source', label: 'VG', x: 100, y: 340, voltage: 0 },
      { id: 'r1', type: 'resistor', label: 'R1', x: 260, y: 120, resistanceOhms: 100 },
      { id: 'q1', type: 'nmos_fet', label: 'Q1', x: 360, y: 220 },
      { id: 'g1', type: 'ground', label: 'GND', x: 260, y: 380 },
    ];
    const fetWires: CircuitWire[] = [
      { id: 'w1', from: 'v1:pos', to: 'r1:p1', color: '#EF4444' },
      { id: 'w2', from: 'r1:p2', to: 'q1:c', color: '#F59E0B' },
      { id: 'w3', from: 'q1:e', to: 'g1:gnd', color: '#64748B' },
      { id: 'w4', from: 'v1:neg', to: 'g1:gnd', color: '#64748B' },
      { id: 'w5', from: 'vg:pos', to: 'q1:b', color: '#3B82F6' },
      { id: 'w6', from: 'vg:neg', to: 'g1:gnd', color: '#64748B' },
    ];

    const offRes = solveCircuit(fetComps, fetWires);
    assert.ok((offRes.componentMetrics['r1'].currentMa ?? 0) < 0.1, 'NMOS should be off at Vg=0V');

    fetComps[1].voltage = 5;
    const onRes = solveCircuit(fetComps, fetWires);
    assert.ok((onRes.componentMetrics['r1'].currentMa ?? 0) > 100, 'NMOS should conduct at Vg=5V');

    const fuseComps: CircuitComponent[] = [
      { id: 'v1', type: 'battery_12v', label: 'B1', x: 100, y: 200, voltage: 12 },
      { id: 'f1', type: 'fuse', label: 'F1', x: 220, y: 120, maxCurrentMa: 500 },
      { id: 'r1', type: 'resistor', label: 'R1', x: 340, y: 120, resistanceOhms: 5 },
      { id: 'g1', type: 'ground', label: 'GND', x: 100, y: 340 },
    ];
    const fuseWires: CircuitWire[] = [
      { id: 'w1', from: 'v1:pos', to: 'f1:p1', color: '#EF4444' },
      { id: 'w2', from: 'f1:p2', to: 'r1:p1', color: '#F59E0B' },
      { id: 'w3', from: 'r1:p2', to: 'g1:gnd', color: '#64748B' },
      { id: 'w4', from: 'v1:neg', to: 'g1:gnd', color: '#64748B' },
    ];
    const blownRes = solveCircuit(fuseComps, fuseWires);
    assert.equal(blownRes.componentMetrics['f1'].fuseBlown, true, '12V / 5ohm = 2.4A should blow 500mA fuse');
  });

  it('regulates 9V input down to ~5V via LM7805 and responds to LDR light level', () => {
    const regComps: CircuitComponent[] = [
      { id: 'b1', type: 'battery_9v', label: 'B1', x: 100, y: 200, voltage: 9 },
      { id: 'u1', type: 'lm7805', label: 'U1', x: 240, y: 180 },
      { id: 'r1', type: 'ldr', label: 'LDR1', x: 400, y: 180, lightPercent: 10 },
      { id: 'g1', type: 'ground', label: 'GND', x: 240, y: 340 },
    ];
    const regWires: CircuitWire[] = [
      { id: 'w1', from: 'b1:pos', to: 'u1:vin', color: '#EF4444' },
      { id: 'w2', from: 'u1:gnd', to: 'g1:gnd', color: '#64748B' },
      { id: 'w3', from: 'b1:neg', to: 'g1:gnd', color: '#64748B' },
      { id: 'w4', from: 'u1:vout', to: 'r1:p1', color: '#F59E0B' },
      { id: 'w5', from: 'r1:p2', to: 'g1:gnd', color: '#64748B' },
    ];
    const darkRes = solveCircuit(regComps, regWires);
    assert.ok(darkRes.pinVoltages['u1:vout'] >= 4.7 && darkRes.pinVoltages['u1:vout'] <= 5.3);
    const darkCurrent = darkRes.componentMetrics['r1'].currentMa ?? 0;

    regComps[2].lightPercent = 95;
    const brightRes = solveCircuit(regComps, regWires);
    const brightCurrent = brightRes.componentMetrics['r1'].currentMa ?? 0;
    assert.ok(brightCurrent > darkCurrent * 5, 'Bright light must lower LDR resistance and increase current');
  });

  it('prevents + and - wires from meeting on the same pin/node and halts shorted sources', () => {
    const comps: CircuitComponent[] = [
      { id: 'b1', type: 'battery_9v', label: 'B1', x: 160, y: 200, voltage: 9 },
      { id: 'm1', type: 'motor', label: 'M1', x: 360, y: 200, motorOhms: 12 },
    ];
    // Connect + to motor + pin cleanly
    const step1Check = validateWireConnection(comps, [], 'b1:pos', 'm1:p1');
    assert.equal(step1Check.ok, true);
    const w1: CircuitWire = { id: 'w1', from: 'b1:pos', to: 'm1:p1', color: '#EF4444' };

    // Connecting - to the SAME m1:p1 pin (leaving m1:p2 empty!) must be rejected
    const badSamePin = validateWireConnection(comps, [w1], 'b1:neg', 'm1:p1');
    assert.equal(badSamePin.ok, false);
    assert.match(badSamePin.reason ?? '', /Short-circuit prevented/i);

    // Direct battery self-short b1:pos <-> b1:neg must also be rejected
    const selfShort = validateWireConnection(comps, [], 'b1:pos', 'b1:neg');
    assert.equal(selfShort.ok, false);

    // Proper connection b1:neg -> m1:p2 (the free - pin) must succeed
    const goodMinusPin = validateWireConnection(comps, [w1], 'b1:neg', 'm1:p2');
    assert.equal(goodMinusPin.ok, true);

    // If a shorted state somehow exists in solver, solver must halt instead of showing it "working"
    const forcedShortWires: CircuitWire[] = [
      w1,
      { id: 'w2_bad', from: 'b1:neg', to: 'm1:p1', color: '#64748B' },
    ];
    const shortRes = solveCircuit(comps, forcedShortWires);
    assert.equal(shortRes.shortCircuit, true);
    assert.equal(shortRes.componentMetrics['b1'].isActive, false);
    assert.equal(shortRes.componentMetrics['b1'].shortCircuit, true);
    assert.equal(shortRes.componentMetrics['m1'].isActive, false);
    assert.equal(shortRes.shortedWireIds['w1'], true);
    assert.equal(shortRes.shortedWireIds['w2_bad'], true);
    assert.equal(shortRes.wireCurrentsMa['w1'], 0);
    assert.ok(shortRes.warnings.some((w) => /SHORT CIRCUIT/i.test(w)));
  });

  it('exposes IN+/IN-/OUT+/OUT- module pin labels and regulates LM2596 Buck output', () => {
    const buckPins = getComponentPins({ id: 'u1', type: 'lm2596_buck', label: 'MOD1', x: 0, y: 0 });
    assert.deepEqual(
      buckPins.map((p) => p.label),
      ['IN+', 'IN−', 'OUT+', 'OUT−']
    );

    const comps: CircuitComponent[] = [
      { id: 'b1', type: 'battery_12v', label: 'B1', x: 100, y: 200, voltage: 12 },
      { id: 'u1', type: 'lm2596_buck', label: 'MOD1', x: 280, y: 200, voltage: 5 },
      { id: 'r1', type: 'resistor', label: 'R1', x: 460, y: 200, resistanceOhms: 100 },
    ];
    const wires: CircuitWire[] = [
      { id: 'w1', from: 'b1:pos', to: 'u1:vin', color: '#EF4444' },
      { id: 'w2', from: 'b1:neg', to: 'u1:gnd', color: '#64748B' },
      { id: 'w3', from: 'u1:vout', to: 'r1:p1', color: '#F59E0B' },
      { id: 'w4', from: 'r1:p2', to: 'u1:gnd_out', color: '#64748B' },
    ];
    const res = solveCircuit(comps, wires);
    assert.equal(res.converged, true);
    assert.ok(Math.abs((res.pinVoltages['u1:vout'] ?? 0) - 5.0) < 0.3, `got ${res.pinVoltages['u1:vout']}`);
    assert.ok((res.componentMetrics['r1'].currentMa ?? 0) > 45 && (res.componentMetrics['r1'].currentMa ?? 0) < 55);
  });

  it('computes DC source voltage and resistor current accurately', () => {
    const comps: CircuitComponent[] = [
      { id: 'v1', type: 'dc_source', label: 'PS1', x: 100, y: 200, voltage: 10 },
      { id: 'r1', type: 'resistor', label: 'R1', x: 280, y: 200, resistanceOhms: 100 },
    ];
    const wires: CircuitWire[] = [
      { id: 'w1', from: 'v1:pos', to: 'r1:p1', color: '#EF4444' },
      { id: 'w2', from: 'r1:p2', to: 'v1:neg', color: '#64748B' },
    ];
    const res = solveCircuit(comps, wires);
    const loadMa = res.componentMetrics['r1'].currentMa;
    assert.ok(loadMa <= 101 && loadMa >= 99, `expected ~100mA current, got ${loadMa}mA`);
  });
});




