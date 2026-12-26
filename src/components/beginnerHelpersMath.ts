export interface BreadboardHotspot {
  id: string;
  label: string;
  kind: 'top-rail' | 'bottom-rail' | 'row-top' | 'row-bottom' | 'gap';
  explanation: string;
}

export function getBreadboardTip(kind: BreadboardHotspot['kind']): string {
  switch (kind) {
    case 'top-rail':
      return 'Top + and - power rails run horizontally across the whole strip. Connect + to 5V/3.3V and - to GND.';
    case 'bottom-rail':
      return 'Bottom + and - rails are separate from the top rails unless you add jumper wires bridging top to bottom.';
    case 'row-top':
      return 'Holes A–E in the same numbered column are wired together underneath. Different numbered columns are isolated.';
    case 'row-bottom':
      return 'Holes F–J in the same numbered column connect together, and stay separated from A–E across the center valley.';
    case 'gap':
      return 'The center valley splits A–E from F–J so dual-row ICs (like 555 timers or ESP32 pins) never short across sides.';
  }
}

export interface ButtonModeSpec {
  id: 'pullup' | 'pulldown';
  title: string;
  pressedReads: 'LOW (0)' | 'HIGH (1)';
  releasedReads: 'HIGH (1)' | 'LOW (0)';
  partsNeeded: string;
  wiringSummary: string;
  arduinoSnippet: string;
}

export function getButtonModeSpec(mode: 'pullup' | 'pulldown'): ButtonModeSpec {
  if (mode === 'pullup') {
    return {
      id: 'pullup',
      title: 'Internal Pull-Up (Easiest)',
      pressedReads: 'LOW (0)',
      releasedReads: 'HIGH (1)',
      partsNeeded: 'Button + 2 jumper wires (NO external resistor needed)',
      wiringSummary: 'One side of button → Pin 2, other side → GND.',
      arduinoSnippet: `pinMode(2, INPUT_PULLUP);\n// Button pressed when digitalRead(2) == LOW\nif (digitalRead(2) == LOW) {\n  digitalWrite(LED_BUILTIN, HIGH);\n}`,
    };
  }
  return {
    id: 'pulldown',
    title: 'External 10kΩ Pull-Down',
    pressedReads: 'HIGH (1)',
    releasedReads: 'LOW (0)',
    partsNeeded: 'Button + 10 kΩ resistor + 3 jumper wires',
    wiringSummary: 'Pin 2 → button + 10kΩ to GND; other button leg → 5V (or 3.3V).',
    arduinoSnippet: `pinMode(2, INPUT);\n// Button pressed when digitalRead(2) == HIGH\nif (digitalRead(2) == HIGH) {\n  digitalWrite(LED_BUILTIN, HIGH);\n}`,
  };
}

export interface KnobReadout {
  percent: number;
  volts: number;
  adc10: number;
  adc12: number;
  servoDeg: number;
  pwmByte: number;
}

export function calcKnobMap(percent: number, vRef: 3.3 | 5): KnobReadout {
  const p = Math.min(100, Math.max(0, percent));
  const ratio = p / 100;
  return {
    percent: Math.round(p),
    volts: Number((ratio * vRef).toFixed(2)),
    adc10: Math.round(ratio * 1023),
    adc12: Math.round(ratio * 4095),
    servoDeg: Math.round(ratio * 180),
    pwmByte: Math.round(ratio * 255),
  };
}

export interface LogicCheckResult {
  status: 'safe' | 'divider' | 'shifter';
  badge: string;
  summary: string;
  action: string;
}

export function evaluateLogicMatch(
  boardV: 3.3 | 5,
  partV: 3.3 | 5,
  direction: 'board-to-part' | 'part-to-board' | 'bidirectional'
): LogicCheckResult {
  if (boardV === partV) {
    return {
      status: 'safe',
      badge: 'SAFE DIRECT',
      summary: `Both use ${boardV}V logic. Connect signal pins directly (always share GND).`,
      action: 'No resistors or level shifter needed.',
    };
  }
  if (boardV === 3.3 && partV === 5) {
    if (direction === 'board-to-part') {
      return {
        status: 'shifter',
        badge: 'USE LEVEL SHIFTER (RECOMMENDED)',
        summary: '3.3V HIGH sometimes fails to reliably trigger 5V CMOS inputs (like WS2812B LEDs).',
        action: 'Use a 74AHCT125 / BSS138 shifter (or test at short wire length with a 1N4148 diode trick).',
      };
    }
    return {
      status: 'divider',
      badge: 'DANGER WITHOUT PROTECTION',
      summary: '5V signals into a 3.3V ESP32/Pico pin can permanently damage the chip.',
      action:
        direction === 'part-to-board'
          ? 'Step 5V down to 3.3V with a 1 kΩ + 2 kΩ resistor voltage divider.'
          : 'Use a bidirectional BSS138 I²C/SPI logic level shifter.',
    };
  }
  // boardV === 5 && partV === 3.3
  if (direction === 'part-to-board') {
    return {
      status: 'safe',
      badge: 'USUALLY READS OK',
      summary: 'A 3.3V HIGH (~3.3V) exceeds the 5V Arduino Uno 3.0V HIGH threshold, though margin is tight.',
      action: 'Check the sensor VCC pin first: never feed 5V into a 3.3V-only sensor VCC!',
    };
  }
  return {
    status: 'divider',
    badge: 'STEP DOWN 5V → 3.3V',
    summary: '5V Arduino outputs will over-voltage a 3.3V sensor/SD card input pin.',
    action:
      direction === 'board-to-part'
        ? 'Put 1 kΩ in series + 2 kΩ to GND on each 5V output line (TX, MOSI, SCK, CS).'
        : 'Use a bidirectional 4-channel I²C logic level shifter.',
  };
}

export interface BatteryPickItem {
  id: 'led-badge' | 'uno-sensor' | 'esp-wifi' | 'robot-car';
  label: string;
  recommended: string;
  avoid: string;
  estRuntime: string;
  why: string;
}

export const BATTERY_PICKS: BatteryPickItem[] = [
  {
    id: 'led-badge',
    label: 'Small LED Badge / Coin Project',
    recommended: 'CR2032 (3V) or 2×AA Alkaline (3V)',
    avoid: '9V rectangular battery (wastes 70% power as heat in a regulator)',
    estRuntime: '~12–40 hours (for 1–2 low-current LEDs)',
    why: 'A 3V red/green LED + coin cell works directly without bulky regulators.',
  },
  {
    id: 'uno-sensor',
    label: 'Arduino Uno + Sensors',
    recommended: '5V USB Power Bank or 6×AA NiMH (7.2V) to Barrel Jack',
    avoid: 'Tiny 9V zinc-carbon battery (only ~300 mAh, dies in 2 hours)',
    estRuntime: '~18–35 hours on 10,000 mAh USB bank',
    why: 'USB power banks supply regulated 5V efficiently into the USB port.',
  },
  {
    id: 'esp-wifi',
    label: 'ESP32 / ESP8266 Wi-Fi Project',
    recommended: '5V USB Wall/Bank or Single 18650 Li-Ion + TP4056/Boost',
    avoid: '9V battery (cannot deliver 350–500 mA Wi-Fi spikes; causes brownout reboots)',
    estRuntime: '~12–24 hours active; weeks in Deep Sleep',
    why: 'Wi-Fi transmits draw sharp current bursts that sag weak batteries below 3.0V.',
  },
  {
    id: 'robot-car',
    label: '2–4 Wheel DC Motor / Servo Car',
    recommended: '2× 18650 Li-Ion (7.4V) or 4–6×AA NiMH Pack',
    avoid: 'USB Power Bank (often shuts off or browns out on motor stall spikes)',
    estRuntime: '~45–90 minutes continuous driving',
    why: 'Motors need 1–3 A surge current; AA NiMH or Li-Ion cells handle high amps safely.',
  },
];

export interface SensorGuideItem {
  id: 'distance' | 'temp' | 'light' | 'motion' | 'tilt' | 'soil';
  goal: string;
  bestPart: string;
  voltage: string;
  pins: string;
  library: string;
  pitfall: string;
}

export const SENSOR_GUIDES: SensorGuideItem[] = [
  {
    id: 'distance',
    goal: 'Measure Distance / Detect Obstacles',
    bestPart: 'HC-SR04 Ultrasonic (or VL53L0X Laser ToF)',
    voltage: '5V (HC-SR04) / 3.3–5V (VL53L0X)',
    pins: 'TRIG + ECHO (2 digital pins)',
    library: 'NewPing or pulseIn() built-in',
    pitfall: 'Soft cloth or angled walls bounce ultrasound away; echo pin outputs 5V (use divider on ESP32).',
  },
  {
    id: 'temp',
    goal: 'Read Temperature & Humidity',
    bestPart: 'BME280 (I²C) or DHT22 (1-Wire)',
    voltage: '3.3V (BME280) / 3.3–5V (DHT22)',
    pins: 'SDA + SCL (I²C) or 1 Data pin',
    library: 'Adafruit BME280 / DHT sensor library',
    pitfall: 'DHT11/DHT22 need a 2-second wait between reads; BME280 fails if I²C address is 0x76 vs 0x77.',
  },
  {
    id: 'light',
    goal: 'Detect Room Light vs Darkness',
    bestPart: 'LDR Photoresistor + 10 kΩ Resistor (or BH1750 I²C)',
    voltage: '3.3V or 5V',
    pins: '1 Analog pin (A0 / GPIO34)',
    library: 'analogRead() — no library needed',
    pitfall: 'Forgetting the second 10 kΩ pull-down resistor gives a stuck reading.',
  },
  {
    id: 'motion',
    goal: 'Detect People / Room Motion',
    bestPart: 'HC-SR501 PIR Motion Sensor',
    voltage: '5V (signal pin is 3.3V safe!)',
    pins: '1 Digital input pin',
    library: 'digitalRead() — no library needed',
    pitfall: 'Takes 30–60s after power-on to calibrate; adjust orange sensitivity & delay pots slowly.',
  },
  {
    id: 'tilt',
    goal: 'Measure Tilt, Angle & Shake',
    bestPart: 'MPU6050 6-Axis IMU (or SW-520D ball switch for simple shake)',
    voltage: '3.3V–5V (onboard regulator on GY-521)',
    pins: 'SDA + SCL (I²C)',
    library: 'Adafruit MPU6050',
    pitfall: 'Keep breadboard still during calibration; AD0 pin changes I²C address between 0x68 and 0x69.',
  },
  {
    id: 'soil',
    goal: 'Check Plant Soil Moisture',
    bestPart: 'Capacitive Soil Moisture Sensor v1.2',
    voltage: '3.3V–5V',
    pins: '1 Analog pin',
    library: 'analogRead() calibrated dry vs wet',
    pitfall: 'Avoid cheap resistive fork sensors — they corrode and dissolve copper in wet soil within weeks.',
  },
];

export interface WireSafetyResult {
  safeWire: string;
  dupontSafe: boolean;
  reason: string;
}

export function pickSafeWire(amps: number): WireSafetyResult {
  if (amps <= 0.4) {
    return {
      safeWire: '26–28 AWG (Standard Dupont Jumpers OK)',
      dupontSafe: true,
      reason: 'Low signal/LED current stays cool with minimal voltage drop over short jumper wires.',
    };
  }
  if (amps <= 1.2) {
    return {
      safeWire: '22 AWG Solid/Stranded Hookup Wire',
      dupontSafe: false,
      reason: 'Cheap thin Dupont jumpers can drop voltage or overheat on continuous 1A loads; use 22 AWG.',
    };
  }
  if (amps <= 3.0) {
    return {
      safeWire: '18–20 AWG Stranded Silicone Wire',
      dupontSafe: false,
      reason: 'Motors, servos, and LED strips need 18–20 AWG and direct power routing (never through a breadboard!).',
    };
  }
  return {
    safeWire: '14–16 AWG Heavy Silicone Wire + Inline Fuse',
    dupontSafe: false,
    reason: 'Above 3 A, use thick 14–16 AWG wire, solder/XT60 connectors, and fuse near the battery positive terminal.',
  };
}
