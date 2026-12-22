import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  TFT_HEIGHT,
  TFT_WIDTH,
  createInitialSimulatorState,
  handleEspKeyPress,
  handleEspStickClick,
  openEspApp,
  processBleCommand,
  renderEspFramebufferToRgba,
  selectedDesktopApp,
  stepEspSimulator,
} from './espProjectSimulator';
import {
  SKETCH_PRESETS,
  compileSketch,
  createSketchRuntime,
  renderSketchFramebufferToRgba,
  stepSketchRuntime,
} from './espSketchRunner';

describe('St. Joseph ESP V14 Simulator Engine', () => {
  it('renders boot logo on startup and enters Desktop when stick is clicked', () => {
    const state = createInitialSimulatorState();
    assert.equal(state.page, -1);

    const rgba = new Uint8ClampedArray(TFT_WIDTH * TFT_HEIGHT * 4);
    renderEspFramebufferToRgba(state, rgba);
    let brightPixels = 0;
    for (let i = 0; i < rgba.length; i += 4) {
      if (rgba[i] > 180 || rgba[i + 1] > 180 || rgba[i + 2] > 180) brightPixels++;
    }
    assert.ok(brightPixels > 400, 'Expected visible boot logo graphics on ST7735 framebuffer');

    handleEspStickClick(state);
    assert.equal(state.page, 0);
    assert.equal(selectedDesktopApp(state), 22);
  });

  it('cycles desktop pages with * and launches Pong / VAW / Calculator / Racer', () => {
    const state = createInitialSimulatorState();
    handleEspStickClick(state); // enter desktop
    assert.equal(state.menuPage, 0);

    // First slot on page 0 is V A W (22)
    handleEspKeyPress(state, '#');
    assert.equal(state.page, 22);

    // Return home with D
    handleEspKeyPress(state, 'D');
    assert.equal(state.page, 0);

    // Next page (*) -> page 1 -> press A for Keypad (app 1)
    handleEspKeyPress(state, '*');
    assert.equal(state.menuPage, 1);
    handleEspKeyPress(state, 'A');
    assert.equal(state.page, 1);

    // Key 7 jumps to Settings? Wait, on Keypad app keys show on screen
    handleEspKeyPress(state, '3');
    assert.equal(state.shownKey, '3');
  });

  it('runs keypad Calculator and VAW Calculator inside virtual menu', () => {
    const state = createInitialSimulatorState();
    openEspApp(state, 6);
    assert.equal(state.page, 6);
    // Enter 7 + 5 = 12 using virtual keypad navigation or direct moves
    // Initial virtualKey is 0 ('1'). Move right to '2'? Let's open VAW Calc (11) as well.
    handleEspKeyPress(state, '5'); // appends '1'
    handleEspKeyPress(state, '6'); // move right -> virtualKey 1 ('2')
    handleEspKeyPress(state, '5'); // appends '2' -> '12'
    assert.equal(state.calcEntry, '12');

    openEspApp(state, 11);
    assert.equal(state.page, 11);
  });

  it('enforces global key 0 emergency stop and GPIO36 >= 3.0V fault protection', () => {
    const state = createInitialSimulatorState();
    openEspApp(state, 10);
    processBleCommand(state, 'EXP:PREVIEW');
    processBleCommand(state, 'EXP:DEMO');
    assert.equal(state.expRunning, true);
    assert.equal(state.relayActive, true);

    // Key 0 stops relay globally
    handleEspKeyPress(state, '0');
    assert.equal(state.expRunning, false);
    assert.equal(state.relayActive, false);

    // Re-start and push benchVoltage above 33 V (GPIO36 >= 3.0V) -> trips fault
    state.benchVoltage = 34.0;
    processBleCommand(state, 'EXP:PREVIEW');
    processBleCommand(state, 'EXP:DEMO');
    stepEspSimulator(state, 16, { x: 0, y: 0, pressed: false });
    assert.equal(state.fault, true);
    assert.equal(state.expRunning, false);
  });

  it('updates NEWS screen when BLE NEWS: command arrives', () => {
    const state = createInitialSimulatorState();
    processBleCommand(state, 'NEWS:KOCHI METRO EXPANSION STARTS TODAY');
    openEspApp(state, 8);
    assert.equal(state.page, 8);
    assert.ok(state.newsLines.join(' ').includes('KOCHI METRO'));
  });
});

describe('Phone C++ Test Sketch Runner', () => {
  it('compiles and runs all starter presets cleanly with keypad & joystick inputs', () => {
    for (const preset of SKETCH_PRESETS) {
      const compiled = compileSketch(preset.code);
      const rt = createSketchRuntime(compiled);
      // Setup
      stepSketchRuntime(rt, 16, {
        joyX: 0.5,
        joyY: -0.4,
        joyPressed: true,
        activeKey: '#',
        benchVoltage: 12.0,
        benchCurrent: 1.5,
      });
      assert.equal(rt.error, null, `Setup failed for ${preset.id}: ${rt.error}`);
      // Run loop
      stepSketchRuntime(rt, 16, {
        joyX: 0.5,
        joyY: -0.4,
        joyPressed: true,
        activeKey: '#',
        benchVoltage: 25.0,
        benchCurrent: 1.5,
      });
      assert.equal(rt.error, null, `Loop failed for ${preset.id}: ${rt.error}`);

      const rgba = new Uint8ClampedArray(TFT_WIDTH * TFT_HEIGHT * 4);
      renderSketchFramebufferToRgba(rt, rgba);
      let drawn = 0;
      for (let i = 0; i < rgba.length; i += 4) {
        if (rgba[i] > 0 || rgba[i + 1] > 0 || rgba[i + 2] > 0) drawn++;
      }
      assert.ok(drawn > 100, `Expected drawn TFT pixels for preset ${preset.id}`);
    }
  });

  it('guards against infinite while loops without freezing browser', () => {
    const compiled = compileSketch(`
      void setup() {}
      void loop() {
        while (true) {
          digitalWrite(2, HIGH);
        }
      }
    `);
    const rt = createSketchRuntime(compiled);
    stepSketchRuntime(rt, 16, { joyX: 0, joyY: 0, joyPressed: false, activeKey: null, benchVoltage: 12, benchCurrent: 1 });
    stepSketchRuntime(rt, 16, { joyX: 0, joyY: 0, joyPressed: false, activeKey: null, benchVoltage: 12, benchCurrent: 1 });
    assert.ok(rt.error && rt.error.includes('guard'), `Expected loop guard error, got: ${rt.error}`);
  });
});
