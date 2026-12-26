export type WiringBoardId = 'esp32' | 'esp32s3' | 'uno' | 'pico';
export type WiringModuleId =
  | 'oled'
  | 'bme280'
  | 'dht22'
  | 'hcsr04'
  | 'servo'
  | 'relay'
  | 'ws2812'
  | 'button'
  | 'pot';

export interface BoardWiringSpec {
  id: WiringBoardId;
  name: string;
  logicV: 3.3 | 5;
  hasWifi: boolean;
  i2cSda: string;
  i2cScl: string;
  pwmPins: string[];
  digitalPins: string[];
  analogWifiSafePins: string[];
  powerRailLabel: string;
  bootTrapNote: string;
}

export const BOARD_SPECS: Record<WiringBoardId, BoardWiringSpec> = {
  esp32: {
    id: 'esp32',
    name: 'ESP32 DevKit V1 (30-Pin)',
    logicV: 3.3,
    hasWifi: true,
    i2cSda: 'GPIO 21',
    i2cScl: 'GPIO 22',
    pwmPins: ['GPIO 18', 'GPIO 19', 'GPIO 23', 'GPIO 25', 'GPIO 26', 'GPIO 27'],
    digitalPins: ['GPIO 16', 'GPIO 17', 'GPIO 18', 'GPIO 19', 'GPIO 23', 'GPIO 25', 'GPIO 26', 'GPIO 27', 'GPIO 13', 'GPIO 14'],
    analogWifiSafePins: ['GPIO 34 (ADC1)', 'GPIO 35 (ADC1)', 'GPIO 32 (ADC1)', 'GPIO 33 (ADC1)'],
    powerRailLabel: '3V3 pin (Sensors) / VIN or USB 5V',
    bootTrapNote: 'Auto-avoids strapping pins (GPIO 0, 2, 12, 15), flash pins (6–11), and ADC2 pins while Wi-Fi is ON.',
  },
  esp32s3: {
    id: 'esp32s3',
    name: 'ESP32-S3 DevKitC',
    logicV: 3.3,
    hasWifi: true,
    i2cSda: 'GPIO 8',
    i2cScl: 'GPIO 9',
    pwmPins: ['GPIO 4', 'GPIO 5', 'GPIO 6', 'GPIO 7', 'GPIO 10', 'GPIO 11'],
    digitalPins: ['GPIO 12', 'GPIO 13', 'GPIO 14', 'GPIO 15', 'GPIO 16', 'GPIO 17', 'GPIO 4', 'GPIO 5'],
    analogWifiSafePins: ['GPIO 1 (ADC1)', 'GPIO 2 (ADC1)', 'GPIO 4 (ADC1)', 'GPIO 5 (ADC1)'],
    powerRailLabel: '3V3 pin (Sensors) / 5V USB-OTG',
    bootTrapNote: 'Auto-avoids USB D+/D- (GPIO 19/20), strapping pins (GPIO 0, 3, 45, 46), and ADC2 pins during Wi-Fi.',
  },
  uno: {
    id: 'uno',
    name: 'Arduino Uno / Nano',
    logicV: 5,
    hasWifi: false,
    i2cSda: 'A4 (SDA)',
    i2cScl: 'A5 (SCL)',
    pwmPins: ['D3 (PWM)', 'D5 (PWM)', 'D6 (PWM)', 'D9 (PWM)', 'D10 (PWM)', 'D11 (PWM)'],
    digitalPins: ['D2', 'D4', 'D7', 'D8', 'D12', 'D13', 'D3', 'D5'],
    analogWifiSafePins: ['A0', 'A1', 'A2', 'A3'],
    powerRailLabel: '5V regulated pin',
    bootTrapNote: 'Keeps D0 (RX) and D1 (TX) free so USB Serial Monitor and sketch uploads never jam.',
  },
  pico: {
    id: 'pico',
    name: 'Raspberry Pi Pico (RP2040)',
    logicV: 3.3,
    hasWifi: false,
    i2cSda: 'GP4 (I2C0 SDA)',
    i2cScl: 'GP5 (I2C0 SCL)',
    pwmPins: ['GP2', 'GP3', 'GP6', 'GP7', 'GP8', 'GP9', 'GP10', 'GP11'],
    digitalPins: ['GP6', 'GP7', 'GP8', 'GP9', 'GP10', 'GP11', 'GP12', 'GP13', 'GP14', 'GP15'],
    analogWifiSafePins: ['GP26 (ADC0)', 'GP27 (ADC1)', 'GP28 (ADC2)'],
    powerRailLabel: '3V3(OUT) pin (max ~300mA)',
    bootTrapNote: 'Maps every module strictly to 3.3V-safe GPIOs and flags 5V modules for divider protection.',
  },
};

export interface WiringModuleOption {
  id: WiringModuleId;
  label: string;
  short: string;
  powerV: '3.3V' | '5V' | '3.3–5V';
}

export const MODULE_OPTIONS: WiringModuleOption[] = [
  { id: 'oled', label: '0.96" OLED (SSD1306)', short: 'I²C 0x3C screen', powerV: '3.3–5V' },
  { id: 'bme280', label: 'BME280 Temp/Hum', short: 'I²C 0x76 sensor', powerV: '3.3V' },
  { id: 'dht22', label: 'DHT22 Temp/Hum', short: '1-wire digital', powerV: '3.3–5V' },
  { id: 'hcsr04', label: 'HC-SR04 Ultrasonic', short: 'Distance TRIG/ECHO', powerV: '5V' },
  { id: 'servo', label: 'SG90 Micro Servo', short: 'PWM 50Hz arm', powerV: '5V' },
  { id: 'relay', label: '5V Relay Module', short: 'Digital switch', powerV: '5V' },
  { id: 'ws2812', label: 'WS2812B LED Strip', short: 'Addressable DIN', powerV: '5V' },
  { id: 'button', label: 'Push Button', short: 'INPUT_PULLUP', powerV: '3.3–5V' },
  { id: 'pot', label: 'Potentiometer Knob', short: 'Analog ADC input', powerV: '3.3–5V' },
];

export interface WireConnectionRow {
  moduleName: string;
  modulePin: string;
  boardPin: string;
  wireColor: string;
  note: string;
}

export interface WiringBuildOutput {
  connections: WireConnectionRow[];
  warnings: string[];
  sketch: string;
}

function cleanPinToken(pinLabel: string): string {
  // Turns "GPIO 18" -> "18", "A4 (SDA)" -> "A4", "D9 (PWM)" -> "9", "GP26 (ADC0)" -> "26"
  const raw = pinLabel.split(' ')[0];
  if (raw === 'GPIO') {
    const m = pinLabel.match(/GPIO\s+(\d+)/);
    return m ? m[1] : '2';
  }
  if (raw.startsWith('D') && /^D\d+$/.test(raw)) return raw.slice(1);
  if (raw.startsWith('GP') && /^GP\d+$/.test(raw)) return raw.slice(2);
  return raw;
}

export function buildSafeWiringPlan(
  boardId: WiringBoardId,
  selectedModules: WiringModuleId[],
  wifiActive: boolean
): WiringBuildOutput {
  const board = BOARD_SPECS[boardId];
  const usedPins = new Set<string>();
  const connections: WireConnectionRow[] = [];
  const warnings: string[] = [];
  const defines: string[] = [];
  const setupLines: string[] = ['  Serial.begin(115200);'];
  const loopLines: string[] = [];

  const takePin = (pool: string[]): string => {
    for (const p of pool) {
      if (!usedPins.has(p)) {
        usedPins.add(p);
        return p;
      }
    }
    return 'Check Board Pinouts';
  };

  if (board.hasWifi && wifiActive) {
    warnings.push('Wi-Fi ON: ADC2 pins are locked out by the Wi-Fi radio, so analog parts are automatically routed to ADC1.');
  }

  let hasI2c = false;
  let needsExternal5V = false;

  for (const modId of selectedModules) {
    if (modId === 'oled') {
      hasI2c = true;
      connections.push(
        { moduleName: 'SSD1306 OLED', modulePin: 'VCC', boardPin: board.logicV === 3.3 ? '3V3' : '5V', wireColor: 'Red', note: 'Matches board logic' },
        { moduleName: 'SSD1306 OLED', modulePin: 'GND', boardPin: 'GND', wireColor: 'Black', note: 'Common ground' },
        { moduleName: 'SSD1306 OLED', modulePin: 'SDA', boardPin: board.i2cSda, wireColor: 'Blue', note: 'Shared I²C data (0x3C)' },
        { moduleName: 'SSD1306 OLED', modulePin: 'SCL', boardPin: board.i2cScl, wireColor: 'Yellow', note: 'Shared I²C clock' }
      );
      setupLines.push('  Wire.begin(); // OLED ready at 0x3C');
    } else if (modId === 'bme280') {
      hasI2c = true;
      connections.push(
        { moduleName: 'BME280 Sensor', modulePin: 'VCC', boardPin: '3V3', wireColor: 'Red', note: '3.3V ONLY (never 5V on bare BME280)' },
        { moduleName: 'BME280 Sensor', modulePin: 'GND', boardPin: 'GND', wireColor: 'Black', note: 'Common ground' },
        { moduleName: 'BME280 Sensor', modulePin: 'SDA', boardPin: board.i2cSda, wireColor: 'Blue', note: 'Shared I²C data (0x76)' },
        { moduleName: 'BME280 Sensor', modulePin: 'SCL', boardPin: board.i2cScl, wireColor: 'Yellow', note: 'Shared I²C clock' }
      );
      if (board.logicV === 5) {
        warnings.push('BME280 is 3.3V only: power from Arduino 3V3 pin and use an I²C level shifter on A4/A5 if your module lacks onboard regulator/shifter.');
      }
    } else if (modId === 'dht22') {
      const pin = takePin(board.digitalPins);
      const token = cleanPinToken(pin);
      defines.push(`#define DHT_PIN ${token}`);
      connections.push(
        { moduleName: 'DHT22 Temp/Hum', modulePin: 'VCC', boardPin: board.logicV === 3.3 ? '3V3' : '5V', wireColor: 'Red', note: 'Power' },
        { moduleName: 'DHT22 Temp/Hum', modulePin: 'DATA', boardPin: pin, wireColor: 'Green', note: 'Add 10 kΩ pull-up to VCC if bare 4-pin sensor' },
        { moduleName: 'DHT22 Temp/Hum', modulePin: 'GND', boardPin: 'GND', wireColor: 'Black', note: 'Ground' }
      );
      setupLines.push(`  pinMode(DHT_PIN, INPUT);`);
    } else if (modId === 'hcsr04') {
      const trig = takePin(board.digitalPins);
      const echo = takePin(board.digitalPins);
      defines.push(`#define TRIG_PIN ${cleanPinToken(trig)}`);
      defines.push(`#define ECHO_PIN ${cleanPinToken(echo)}`);
      connections.push(
        { moduleName: 'HC-SR04 Ultrasonic', modulePin: 'VCC', boardPin: '5V / VIN', wireColor: 'Red', note: 'Needs 5V supply' },
        { moduleName: 'HC-SR04 Ultrasonic', modulePin: 'TRIG', boardPin: trig, wireColor: 'Orange', note: '3.3V/5V trigger OK' },
        {
          moduleName: 'HC-SR04 Ultrasonic',
          modulePin: 'ECHO',
          boardPin: echo,
          wireColor: 'Purple',
          note: board.logicV === 3.3 ? 'USE 1kΩ + 2kΩ DIVIDER (5V→3.3V)' : 'Direct 5V echo OK',
        },
        { moduleName: 'HC-SR04 Ultrasonic', modulePin: 'GND', boardPin: 'GND', wireColor: 'Black', note: 'Ground' }
      );
      if (board.logicV === 3.3) {
        warnings.push(`HC-SR04 ECHO outputs 5V! Step down before ${echo} using 1 kΩ in series + 2 kΩ to GND so your ${board.name} pin stays safe.`);
      }
      setupLines.push('  pinMode(TRIG_PIN, OUTPUT);', '  pinMode(ECHO_PIN, INPUT);');
      loopLines.push('  // Trigger HC-SR04 pulse cleanly every 60ms+');
    } else if (modId === 'servo') {
      const pin = takePin(board.pwmPins);
      needsExternal5V = true;
      defines.push(`#define SERVO_PIN ${cleanPinToken(pin)}`);
      connections.push(
        { moduleName: 'SG90 Servo', modulePin: 'Signal (Orange)', boardPin: pin, wireColor: 'Orange', note: '50 Hz PWM signal' },
        { moduleName: 'SG90 Servo', modulePin: 'VCC (Red)', boardPin: 'External 5V (+)', wireColor: 'Red', note: 'Never power servos from 3V3/USB pins' },
        { moduleName: 'SG90 Servo', modulePin: 'GND (Brown)', boardPin: 'Common GND', wireColor: 'Black', note: 'Tie external (-) to board GND' }
      );
      setupLines.push('  // Attach servo on SERVO_PIN (ESP32Servo or Servo.h)');
    } else if (modId === 'relay') {
      const pin = takePin(board.digitalPins);
      defines.push(`#define RELAY_PIN ${cleanPinToken(pin)}`);
      connections.push(
        { moduleName: '5V Relay Module', modulePin: 'VCC', boardPin: '5V / VIN', wireColor: 'Red', note: 'Coil needs 5V (~70–80 mA)' },
        { moduleName: '5V Relay Module', modulePin: 'IN', boardPin: pin, wireColor: 'Green', note: 'Trigger signal (check active LOW jumper)' },
        { moduleName: '5V Relay Module', modulePin: 'GND', boardPin: 'GND', wireColor: 'Black', note: 'Common ground' }
      );
      setupLines.push('  pinMode(RELAY_PIN, OUTPUT);');
    } else if (modId === 'ws2812') {
      const pin = takePin(board.digitalPins);
      needsExternal5V = true;
      defines.push(`#define LED_DATA_PIN ${cleanPinToken(pin)}`);
      connections.push(
        { moduleName: 'WS2812B Strip', modulePin: 'DIN', boardPin: pin, wireColor: 'Green', note: 'Add 330 Ω resistor near strip + 74AHCT125 if 3.3V' },
        { moduleName: 'WS2812B Strip', modulePin: '+5V', boardPin: 'External 5V 2A+ (+)', wireColor: 'Red', note: 'Add 470–1000 µF cap across +5V/GND' },
        { moduleName: 'WS2812B Strip', modulePin: 'GND', boardPin: 'Common GND', wireColor: 'Black', note: 'Must share GND with board' }
      );
      if (board.logicV === 3.3) {
        warnings.push(`WS2812B strips expect 5V data logic; on ${board.name}, keep the data wire under 15 cm or use a 74AHCT125 level shifter on ${pin}.`);
      }
    } else if (modId === 'button') {
      const pin = takePin(board.digitalPins);
      defines.push(`#define BTN_PIN ${cleanPinToken(pin)}`);
      connections.push(
        { moduleName: 'Push Button', modulePin: 'Leg 1', boardPin: pin, wireColor: 'Blue', note: 'Uses internal INPUT_PULLUP (no extra resistor)' },
        { moduleName: 'Push Button', modulePin: 'Leg 2', boardPin: 'GND', wireColor: 'Black', note: 'Reads LOW when pressed' }
      );
      setupLines.push('  pinMode(BTN_PIN, INPUT_PULLUP);');
      loopLines.push('  bool pressed = (digitalRead(BTN_PIN) == LOW);');
    } else if (modId === 'pot') {
      const pin = takePin(board.analogWifiSafePins);
      defines.push(`#define POT_PIN ${cleanPinToken(pin)}`);
      connections.push(
        { moduleName: 'Potentiometer', modulePin: 'Outer Left', boardPin: board.logicV === 3.3 ? '3V3' : '5V', wireColor: 'Red', note: 'Top of knob' },
        { moduleName: 'Potentiometer', modulePin: 'Middle Wiper', boardPin: pin, wireColor: 'Yellow', note: 'Analog voltage output' },
        { moduleName: 'Potentiometer', modulePin: 'Outer Right', boardPin: 'GND', wireColor: 'Black', note: 'Bottom of knob' }
      );
      loopLines.push('  int knobRaw = analogRead(POT_PIN);');
    }
  }

  if (needsExternal5V) {
    warnings.push('Power Servo / WS2812B strips from an external 5V supply, and ALWAYS connect external supply (-) to board GND.');
  }
  if (hasI2c) {
    warnings.push(`All I²C modules safely share ${board.i2cSda} (SDA) and ${board.i2cScl} (SCL) in parallel.`);
  }

  const sketchParts: string[] = [];
  if (hasI2c) sketchParts.push('#include <Wire.h>');
  if (defines.length > 0) sketchParts.push('', ...defines);
  sketchParts.push('', 'void setup() {', ...setupLines, '}', '', 'void loop() {');
  if (loopLines.length > 0) {
    sketchParts.push(...loopLines);
  } else {
    sketchParts.push('  // Your sensor and output logic goes here');
  }
  sketchParts.push('  delay(50);', '}');

  return {
    connections,
    warnings,
    sketch: sketchParts.join('\n'),
  };
}
