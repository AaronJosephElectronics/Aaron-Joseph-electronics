export interface StarterBuild {
  id: string;
  number: number;
  title: string;
  board: string;
  time: string;
  goal: string;
  parts: string[];
  wiring: Array<{ from: string; to: string; note?: string }>;
  steps: string[];
  snippet: string;
}

export const STARTER_BUILDS: StarterBuild[] = [
  {
    id: 'blink-led',
    number: 1,
    title: 'Blink an LED',
    board: 'ESP32 / Uno / Nano / Pico',
    time: '5 min',
    goal: 'Make your first real circuit blink safely using a resistor.',
    parts: ['1× LED (any color)', '1× 220 Ω – 330 Ω resistor', '2× jumper wires', 'Breadboard'],
    wiring: [
      { from: 'GPIO 2 (ESP32) or D13 (Uno)', to: '220 Ω resistor', note: 'Protects LED from too much current' },
      { from: 'Other side of resistor', to: 'LED long leg (+ Anode)' },
      { from: 'LED short leg (− Cathode)', to: 'Board GND' },
    ],
    steps: [
      'Unplug USB before placing parts on the breadboard.',
      'Check the LED legs: long leg goes to resistor (+), short flat side goes to GND (−).',
      'Plug in USB and upload the sketch below.',
      'Watch it blink once every second — try changing delay(1000) to delay(250)!',
    ],
    snippet: `const int LED_PIN = 2; // Use 13 on Arduino Uno/Nano

void setup() {
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  delay(1000);
  digitalWrite(LED_PIN, LOW);
  delay(1000);
}`,
  },
  {
    id: 'button-switch',
    number: 2,
    title: 'Button Turns LED On',
    board: 'ESP32 / Uno / Nano',
    time: '8 min',
    goal: 'Read a push button reliably using the built-in pull-up resistor.',
    parts: ['1× Tactile push button', '1× LED + 220 Ω resistor', 'Jumper wires', 'Breadboard'],
    wiring: [
      { from: 'GPIO 4 (or D2 on Uno)', to: 'One side of push button' },
      { from: 'Opposite corner of button', to: 'GND', note: 'Using opposite corners avoids guessing pin pairs' },
      { from: 'LED + 220 Ω resistor', to: 'GPIO 2 (or D13) → GND' },
    ],
    steps: [
      'Wire the button between the input pin and GND — no extra resistor needed with INPUT_PULLUP!',
      'Remember: with INPUT_PULLUP, pressing the button reads LOW (0).',
      'Upload the sketch and press the button to light the LED.',
    ],
    snippet: `const int BTN_PIN = 4; // D2 on Uno
const int LED_PIN = 2; // D13 on Uno

void setup() {
  pinMode(BTN_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  bool pressed = (digitalRead(BTN_PIN) == LOW);
  digitalWrite(LED_PIN, pressed ? HIGH : LOW);
}`,
  },
  {
    id: 'dim-knob',
    number: 3,
    title: 'Dim LED with a Knob (Potentiometer)',
    board: 'ESP32 / Uno / Nano',
    time: '10 min',
    goal: 'Turn a knob to smoothly change LED brightness using analog read + PWM.',
    parts: ['1× 10 kΩ potentiometer', '1× LED + 220 Ω resistor', 'Jumper wires'],
    wiring: [
      { from: 'Potentiometer left leg', to: '3.3V (ESP32) or 5V (Uno)' },
      { from: 'Potentiometer middle leg', to: 'GPIO 34 (ESP32) or A0 (Uno)' },
      { from: 'Potentiometer right leg', to: 'GND' },
    ],
    steps: [
      'Connect the middle wiper leg of the knob to the analog pin.',
      'Open Serial Monitor at 115200 baud to watch the numbers change as you turn.',
      'On ESP32, analogRead() goes from 0–4095 (divide by 16 for 0–255 PWM).',
    ],
    snippet: `const int POT_PIN = 34; // A0 on Uno
const int LED_PIN = 2;  // D9 on Uno (PWM)

void setup() {
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  int raw = analogRead(POT_PIN);     // 0..4095 (ESP32) or 0..1023 (Uno)
  int brightness = map(raw, 0, 4095, 0, 255);
  analogWrite(LED_PIN, brightness);
  delay(15);
}`,
  },
  {
    id: 'oled-screen',
    number: 4,
    title: 'Text on an I²C OLED Screen',
    board: 'ESP32 / Uno / Nano',
    time: '12 min',
    goal: 'Connect a 4-wire SSD1306 OLED screen and display live text.',
    parts: ['1× 0.96" SSD1306 I²C OLED', '4× jumper wires'],
    wiring: [
      { from: 'OLED GND', to: 'Board GND' },
      { from: 'OLED VCC', to: '3.3V (ESP32) or 5V (Uno)' },
      { from: 'OLED SCL', to: 'GPIO 22 (ESP32) or A5 (Uno)' },
      { from: 'OLED SDA', to: 'GPIO 21 (ESP32) or A4 (Uno)' },
    ],
    steps: [
      'Install "Adafruit SSD1306" and "Adafruit GFX" in Arduino Library Manager.',
      'Double-check VCC and GND — swapping them can damage the screen.',
      'Most 0.96" OLEDs use I²C address 0x3C (if blank, try 0x3D).',
    ],
    snippet: `#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

Adafruit_SSD1306 display(128, 64, &Wire, -1);

void setup() {
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  display.clearDisplay();
  display.setTextSize(2);
  display.setTextColor(SSD1306_WHITE);
  display.setCursor(0, 16);
  display.println("Hello!");
  display.display();
}
void loop() {}`,
  },
  {
    id: 'esp32-wifi-light',
    number: 5,
    title: 'ESP32 Wi-Fi Phone Switch',
    board: 'ESP32 / NodeMCU-32S / ESP32-S3',
    time: '15 min',
    goal: 'Turn the onboard LED ON and OFF from your phone browser over Wi-Fi.',
    parts: ['1× ESP32 board', 'USB data cable', 'Your home Wi-Fi'],
    wiring: [{ from: 'Onboard LED', to: 'Already built in on GPIO 2!', note: 'No extra wires required' }],
    steps: [
      'Replace YOUR_WIFI and YOUR_PASS with your 2.4 GHz Wi-Fi name and password.',
      'Upload and open Serial Monitor at 115200 baud.',
      'Copy the IP address printed (like http://192.168.1.42) into your phone browser.',
    ],
    snippet: `#include <WiFi.h>
#include <WebServer.h>

WebServer server(80);
const int LED = 2;

void setup() {
  Serial.begin(115200);
  pinMode(LED, OUTPUT);
  WiFi.begin("YOUR_WIFI", "YOUR_PASS");
  while (WiFi.status() != WL_CONNECTED) delay(300);
  Serial.println(WiFi.localIP());
  server.on("/on",  [](){ digitalWrite(LED, HIGH); server.send(200, "text/plain", "LED ON"); });
  server.on("/off", [](){ digitalWrite(LED, LOW);  server.send(200, "text/plain", "LED OFF"); });
  server.begin();
}
void loop() { server.handleClient(); }`,
  },
];

export interface ErrorFix {
  id: string;
  tag: 'Upload' | 'Compile' | 'Runtime';
  error: string;
  meaning: string;
  fixes: string[];
}

export const ERROR_FIXES: ErrorFix[] = [
  {
    id: 'timed-out',
    tag: 'Upload',
    error: 'A fatal error occurred: Failed to connect to ESP32: Timed out waiting for packet header',
    meaning: 'Your computer could not put the ESP32 into flashing mode.',
    fixes: [
      'Hold the BOOT button on the ESP32 when "Connecting..." appears, then release once % progress starts.',
      'Unplug any wires connected to GPIO 0, GPIO 2, GPIO 12, TX0, or RX0.',
      'Try a different USB cable — many cheap cables only charge and have no data wires.',
    ],
  },
  {
    id: 'stk500',
    tag: 'Upload',
    error: 'avrdude: stk500_recv(): programmer is not responding',
    meaning: 'Arduino Uno/Nano is not replying to the upload tool.',
    fixes: [
      'Check Tools → Board (try "Arduino Nano" with Processor: "ATmega328P (Old Bootloader)").',
      'Check the right COM/USB port is selected.',
      'Disconnect wires from pins D0 (RX) and D1 (TX) during upload.',
    ],
  },
  {
    id: 'brownout',
    tag: 'Runtime',
    error: 'Brownout detector was triggered',
    meaning: 'The power dropped below safe voltage (often when Wi-Fi turns on).',
    fixes: [
      'Swap to a shorter, thicker USB cable or a real 5V 2A power adapter.',
      'Disconnect heavy motors, servos, or LED strips from the ESP32 5V/3.3V pin.',
      'Add a 470 µF – 1000 µF capacitor across 5V and GND.',
    ],
  },
  {
    id: 'no-such-file',
    tag: 'Compile',
    error: 'fatal error: Something.h: No such file or directory',
    meaning: 'A library your sketch uses is not installed yet.',
    fixes: [
      'Open Library Manager (books icon), search for the library name (without ".h"), and install it.',
      'Check spelling and UPPER/lowercase — file names are case-sensitive.',
    ],
  },
  {
    id: 'expected-semicolon',
    tag: 'Compile',
    error: "error: expected ';' before '}' token",
    meaning: 'You forgot a semicolon ";" at the end of a line — usually the line RIGHT ABOVE the error.',
    fixes: [
      'Look one line above the highlighted red line and add ";".',
      'Make sure every opening bracket "{" has a matching closing bracket "}".',
    ],
  },
  {
    id: 'not-declared',
    tag: 'Compile',
    error: "'xyz' was not declared in this scope",
    meaning: 'The code uses a variable or function name the compiler does not recognize.',
    fixes: [
      'Check capitalization ("myLed" and "myled" are different names).',
      'Make sure you declared the variable (e.g. int myLed = 2;) above setup().',
    ],
  },
  {
    id: 'port-busy',
    tag: 'Upload',
    error: 'Access denied / Serial port is busy',
    meaning: 'Another app or tab is already connected to the USB serial port.',
    fixes: [
      'Disconnect the Serial Hub / Serial Monitor in any other browser tab or Arduino IDE window.',
      'Unplug and replug the USB cable, then try uploading again.',
    ],
  },
  {
    id: 'guru-meditation',
    tag: 'Runtime',
    error: 'Guru Meditation Error: Core 1 panic',
    meaning: 'The ESP32 crashed due to a software bug (like using an invalid pointer or dividing by zero).',
    fixes: [
      'Check for array out-of-bounds, divide-by-zero, or missing begin() call before using a display/sensor.',
      'Avoid using String concatenation heavily inside tight loops.',
    ],
  },
  {
    id: 'sketch-too-big',
    tag: 'Compile',
    error: 'Sketch uses X bytes (105%) — text section exceeds available space',
    meaning: 'Your program is larger than the chosen flash partition.',
    fixes: [
      'On ESP32: switch Tools → Partition Scheme to "Huge APP (3MB No OTA)".',
      'Remove unused libraries or shrink large embedded image/font arrays.',
    ],
  },
  {
    id: 'driver-missing',
    tag: 'Upload',
    error: 'No COM port appears when I plug in my board',
    meaning: 'Either the USB cable is charge-only, or the USB chip driver is missing.',
    fixes: [
      'Try another USB cable known to transfer files to your phone.',
      'Check the tiny black chip near the USB port: install CP210x (Silicon Labs) or CH340 driver on PC.',
    ],
  },
];

export type MultimeterTaskId = 'battery' | 'usb-rails' | 'continuity' | 'resistor' | 'current';

export interface MeterTaskConfig {
  dialSetting: string;
  dialPoint: { x: number; y: number };
  redJack: { label: string; x: number; y: number };
  blackJack: { label: string; x: number; y: number };
  extraButtonNote?: string;
  powerState: 'Power ON' | 'Power OFF (Unplugged!)';
  expected: string;
  tip: string;
  warning?: string;
}

export interface MultimeterModel {
  id: 'dt830d' | 'dt9205a' | 'yx360trf' | 'fluke117' | 'ut61d';
  name: string;
  type: 'Digital' | 'Analog';
  imageUrl: string;
  credit: string;
  sourceUrl: string;
  tasks: Record<MultimeterTaskId, MeterTaskConfig>;
}

export const MULTIMETER_TASK_LABELS: Array<{ id: MultimeterTaskId; label: string }> = [
  { id: 'battery', label: 'Check a Battery (AA / LiPo / 9V / 12V)' },
  { id: 'usb-rails', label: 'Check USB 5V or ESP32 3.3V Pin' },
  { id: 'continuity', label: 'Find a Broken Wire or Short (Beep / Zero Test)' },
  { id: 'resistor', label: 'Measure a Resistor Value (Ω)' },
  { id: 'current', label: 'Measure Current Draw (mA / Amps)' },
];

export const MULTIMETER_MODELS: MultimeterModel[] = [
  {
    id: 'dt830d',
    name: 'DT830D',
    type: 'Digital',
    imageUrl: '/multimeters/dt830d.jpg',
    credit: 'Real DT830D faceplate photo',
    sourceUrl: 'https://robu.in/',
    tasks: {
      battery: {
        dialSetting: 'V⎓ → 20 (left side, DC Volts)',
        dialPoint: { x: 38, y: 40 },
        redJack: { label: 'VΩmA (middle)', x: 63, y: 72 },
        blackJack: { label: 'COM (bottom)', x: 63, y: 78 },
        powerState: 'Power ON',
        expected: 'AA: 1.4–1.6V · 1S LiPo: 3.7–4.2V · 12V: 12.2–12.8V',
        tip: 'On DT830D, use the 20 position inside the V⎓ (straight+dashed line) box on the left — NOT V~ on the right!',
      },
      'usb-rails': {
        dialSetting: 'V⎓ → 20 (left side, DC Volts)',
        dialPoint: { x: 38, y: 40 },
        redJack: { label: 'VΩmA (middle)', x: 63, y: 72 },
        blackJack: { label: 'COM (bottom)', x: 63, y: 78 },
        powerState: 'Power ON',
        expected: '5V pin: 4.75–5.25V · 3V3 pin: 3.20–3.38V',
        tip: 'Black probe on GND, carefully touch Red probe to 3V3 or 5V pin. Switch dial back to OFF when done.',
      },
      continuity: {
        dialSetting: '•))) / Diode symbol (bottom right)',
        dialPoint: { x: 54, y: 62 },
        redJack: { label: 'VΩmA (middle)', x: 63, y: 72 },
        blackJack: { label: 'COM (bottom)', x: 63, y: 78 },
        powerState: 'Power OFF (Unplugged!)',
        expected: 'Good wire = BEEP (000) · Broken wire = Silent (1 .)',
        tip: 'On DT830D the buzzer/diode mark sits at the bottom-right just left of the square-wave icon. Touch probes together first to hear the beep!',
        warning: 'Always unplug power before testing continuity — live power can damage the DT830D.',
      },
      resistor: {
        dialSetting: 'Ω → 2000 (or 20k for 2k–20k resistors)',
        dialPoint: { x: 45, y: 63 },
        redJack: { label: 'VΩmA (middle)', x: 63, y: 72 },
        blackJack: { label: 'COM (bottom)', x: 63, y: 78 },
        powerState: 'Power OFF (Unplugged!)',
        expected: '220 Ω → pick 2000 · 10 kΩ → pick 20k',
        tip: 'If the screen shows "1 ." on the left, the resistor is bigger than your range — turn the dial up one step (200 → 2000 → 20k → 200k → 2000k).',
      },
      current: {
        dialSetting: '10A⎓ (orange box, right side)',
        dialPoint: { x: 63, y: 52 },
        redJack: { label: '10A⎓ (TOP jack)', x: 63, y: 65 },
        blackJack: { label: 'COM (bottom)', x: 63, y: 78 },
        powerState: 'Power ON',
        expected: 'Use 200mA for ESP32/LEDs (in VΩmA jack) or 10A for motors/strips (in TOP 10A jack)',
        tip: 'Put the meter IN SERIES inside the wire path — break the + wire and connect probes across the break.',
        warning: 'The DT830D 10A jack is UNFUSED (max 10 sec every 15 min)! Never touch + and − directly. Move red plug back to VΩmA immediately after.',
      },
    },
  },
  {
    id: 'dt9205a',
    name: 'DT9205A',
    type: 'Digital',
    imageUrl: '/multimeters/dt9205a.jpg',
    credit: 'Flat 2D DT9205A faceplate',
    sourceUrl: 'https://quartzcomponents.com/',
    tasks: {
      battery: {
        dialSetting: 'V⎓ → 20 (right side, white marks)',
        dialPoint: { x: 60.5, y: 55.2 },
        redJack: { label: 'VΩ (far right)', x: 62.2, y: 81.2 },
        blackJack: { label: 'COM (3rd jack)', x: 53.8, y: 81.2 },
        extraButtonNote: 'Press the orange POWER button (upper left) to turn ON.',
        powerState: 'Power ON',
        expected: 'AA: 1.4–1.6V · 1S LiPo: 3.7–4.2V · 12V: 12.2–12.8V',
        tip: 'The DT9205A has a dedicated POWER button above the dial — dial points right to 20 under V⎓ (DC Volts).',
      },
      'usb-rails': {
        dialSetting: 'V⎓ → 20 (right side, white marks)',
        dialPoint: { x: 60.5, y: 55.2 },
        redJack: { label: 'VΩ (far right)', x: 62.2, y: 81.2 },
        blackJack: { label: 'COM (3rd jack)', x: 53.8, y: 81.2 },
        powerState: 'Power ON',
        expected: '5V pin: 4.75–5.25V · 3V3 pin: 3.20–3.38V',
        tip: 'Black probe in COM, Red probe in VΩ (far right hole). Avoid the orange V~ markings below 1000.',
      },
      continuity: {
        dialSetting: '•))) / Diode (blue mark, upper left)',
        dialPoint: { x: 39.2, y: 52.0 },
        redJack: { label: 'VΩ (far right)', x: 62.2, y: 81.2 },
        blackJack: { label: 'COM (3rd jack)', x: 53.8, y: 81.2 },
        powerState: 'Power OFF (Unplugged!)',
        expected: 'Good wire = BEEP (000) · Broken wire = Silent (1)',
        tip: 'On DT9205A, continuity sits at the upper-left between 200 Ω and A~ 2m. Red probe stays in VΩ!',
        warning: 'Never check continuity on a live battery or powered PCB.',
      },
      resistor: {
        dialSetting: 'Ω → 2k or 20k (blue top arc)',
        dialPoint: { x: 45.8, y: 48.8 },
        redJack: { label: 'VΩ (far right)', x: 62.2, y: 81.2 },
        blackJack: { label: 'COM (3rd jack)', x: 53.8, y: 81.2 },
        powerState: 'Power OFF (Unplugged!)',
        expected: '220 Ω → 2k · 10 kΩ → 20k · 100 kΩ → 200k',
        tip: 'DT9205A measures all the way from 200 Ω up to 200M Ω along the blue top arc.',
      },
      current: {
        dialSetting: 'A⎓ → 10 (white dot, left side) or 200m',
        dialPoint: { x: 37.5, y: 62.5 },
        redJack: { label: '10A MAX (far left) or mA (2nd)', x: 36.2, y: 81.2 },
        blackJack: { label: 'COM (3rd jack)', x: 53.8, y: 81.2 },
        powerState: 'Power ON',
        expected: 'LED/ESP32: use mA jack + 200m · Motors/strips: use 10A MAX jack + white 10 dot',
        tip: 'Always notice the difference between A⎓ (white dots, DC) and A~ (orange dots, AC) on the left side of DT9205A.',
        warning: 'The 10A MAX jack is UNFUSED (10 sec max every 15 min). Plug the meter in series only — never across + and −!',
      },
    },
  },
  {
    id: 'yx360trf',
    name: 'Sanwa YX360TRF',
    type: 'Analog',
    imageUrl: '/multimeters/yx360trf.jpg',
    credit: 'Flat 2D Sanwa YX360TRF front view',
    sourceUrl: 'https://robu.in/product/sanwa-japan-yx360trf-analog-battery-powered-multimeter/',
    tasks: {
      battery: {
        dialSetting: 'DCV⎓ → 10 (or 50 for >10V battery)',
        dialPoint: { x: 29.8, y: 64.8 },
        redJack: { label: 'Built-in Red probe (+)', x: 62.2, y: 65.5 },
        blackJack: { label: 'Built-in Black probe (−)', x: 59.7, y: 65.5 },
        powerState: 'Power ON',
        expected: 'Read the black DCV 0–10 scale directly (e.g. 1.5V, 3.7V, 9V)',
        tip: 'Classic analog needle meter! Pick a DCV⎓ range BIGGER than your battery voltage so you don’t slam the needle.',
      },
      'usb-rails': {
        dialSetting: 'DCV⎓ → 10 (left side)',
        dialPoint: { x: 29.8, y: 64.8 },
        redJack: { label: 'Built-in Red probe (+)', x: 62.2, y: 65.5 },
        blackJack: { label: 'Built-in Black probe (−)', x: 59.7, y: 65.5 },
        powerState: 'Power ON',
        expected: 'Read the middle V·A 0–10 arc (3.3V or 5.0V)',
        tip: 'Look straight down so the needle lines up with its reflection in the mirror strip (stops reading error!).',
      },
      continuity: {
        dialSetting: 'Ω → ×1 (bottom — no buzzer)',
        dialPoint: { x: 43.2, y: 79.0 },
        redJack: { label: 'Built-in Red probe (+)', x: 62.2, y: 65.5 },
        blackJack: { label: 'Built-in Black probe (−)', x: 59.7, y: 65.5 },
        extraButtonNote: 'Touch probes together and spin the 0Ω ADJ wheel so the needle hits 0 on the right.',
        powerState: 'Power OFF (Unplugged!)',
        expected: 'Good wire = needle swings ALL the way to 0 Ω (right) · Broken = stays at ∞ (left)',
        tip: 'Analog YX360TRF meters have no beep — you watch the needle swing all the way to the right.',
        warning: 'ALWAYS unplug circuit power before selecting ×1 / ×10 / ×100 / ×1k Ω.',
      },
      resistor: {
        dialSetting: 'Ω → ×1 / ×10 / ×100 / ×1k (yellow marks)',
        dialPoint: { x: 43.2, y: 79.0 },
        redJack: { label: 'Built-in Red probe (+)', x: 62.2, y: 65.5 },
        blackJack: { label: 'Built-in Black probe (−)', x: 59.7, y: 65.5 },
        extraButtonNote: 'Zero the needle using 0Ω ADJ wheel every time you change × range!',
        powerState: 'Power OFF (Unplugged!)',
        expected: 'Top Ω scale (reads RIGHT→LEFT!) × dial multiplier',
        tip: 'Example: needle on "22" with dial on ×10 = 220 Ω. Needle on "10" with dial on ×1k = 10 kΩ.',
      },
      current: {
        dialSetting: 'DCA⎓ → 0.25 (250mA) or 25m (bottom left)',
        dialPoint: { x: 37.0, y: 78.6 },
        redJack: { label: 'Built-in Red probe (+)', x: 62.2, y: 65.5 },
        blackJack: { label: 'Built-in Black probe (−)', x: 59.7, y: 65.5 },
        powerState: 'Power ON',
        expected: 'Up to 250mA max! (For LEDs use 25m, for ESP32 use 0.25)',
        tip: 'Read carefully: the YX360TRF only measures up to 250 mA DC — there is NO 10A range on this meter!',
        warning: 'Never measure motors, LED strips, or wall current with a YX360TRF — it will blow the internal fuse immediately.',
      },
    },
  },
  {
    id: 'fluke117',
    name: 'Fluke 117',
    type: 'Digital',
    imageUrl: '/multimeters/fluke117.jpg',
    credit: 'Real Fluke 117 True RMS photo',
    sourceUrl: 'https://robu.in/',
    tasks: {
      battery: {
        dialSetting: 'V⎓ (DC Volts, top right — auto-ranging!)',
        dialPoint: { x: 51, y: 46 },
        redJack: { label: 'V Ω )))) (right)', x: 55, y: 76 },
        blackJack: { label: 'COM (middle)', x: 47.5, y: 76 },
        powerState: 'Power ON',
        expected: 'Auto-ranges automatically: 1.5V, 3.7V, 9.0V, 12.6V',
        tip: 'No range guessing needed on Fluke 117 — just turn to V⎓ (straight+dashed line) and read the screen.',
      },
      'usb-rails': {
        dialSetting: 'V⎓ (DC Volts)',
        dialPoint: { x: 51, y: 46 },
        redJack: { label: 'V Ω )))) (right)', x: 55, y: 76 },
        blackJack: { label: 'COM (middle)', x: 47.5, y: 76 },
        powerState: 'Power ON',
        expected: '5V pin: 4.75–5.25V · 3V3 pin: 3.20–3.38V',
        tip: 'Auto-V LoZ on the left is for electricians checking mains ghosts — use regular V⎓ for electronics boards.',
      },
      continuity: {
        dialSetting: ')))) (dedicated Continuity beep, right side)',
        dialPoint: { x: 54, y: 59 },
        redJack: { label: 'V Ω )))) (right)', x: 55, y: 76 },
        blackJack: { label: 'COM (middle)', x: 47.5, y: 76 },
        powerState: 'Power OFF (Unplugged!)',
        expected: 'Instant loud beep on short/good wire · OL if open',
        tip: 'Fluke 117 gives a dedicated instant continuity setting right below Ω.',
        warning: 'Always disconnect power before checking continuity.',
      },
      resistor: {
        dialSetting: 'Ω (right middle — auto-ranging)',
        dialPoint: { x: 54, y: 55 },
        redJack: { label: 'V Ω )))) (right)', x: 55, y: 76 },
        blackJack: { label: 'COM (middle)', x: 47.5, y: 76 },
        powerState: 'Power OFF (Unplugged!)',
        expected: 'Shows Ω, kΩ, or MΩ automatically',
        tip: 'No need to twist between 200 / 2k / 20k — the screen picks the best range automatically.',
      },
      current: {
        dialSetting: 'A⎓ (bottom left, DC Amps)',
        dialPoint: { x: 43, y: 67 },
        redJack: { label: 'A (LEFT jack · 10A FUSED)', x: 40, y: 76 },
        blackJack: { label: 'COM (middle)', x: 47.5, y: 76 },
        powerState: 'Power ON',
        expected: 'Reads in Amps (e.g. 0.020 A = 20 mA, 0.250 A = 250 mA)',
        tip: 'Break the + wire and connect the meter in series. The 10A jack on Fluke 117 is safely fused.',
        warning: 'Still never touch probes directly across + and − — that blows the expensive internal 10A fuse!',
      },
    },
  },
  {
    id: 'ut61d',
    name: 'UNI-T UT61D+',
    type: 'Digital',
    imageUrl: '/multimeters/ut61d.jpg',
    credit: 'Official UNI-T UT61D+ front view',
    sourceUrl: 'https://meters.uni-trend.com/product/ut61plus-series/',
    tasks: {
      battery: {
        dialSetting: 'V~/⎓ (left middle — auto-ranging)',
        dialPoint: { x: 39.8, y: 59.5 },
        redJack: { label: 'VΩ•)))Hz°C (far right)', x: 59.8, y: 78.5 },
        blackJack: { label: 'COM (lower right)', x: 54.4, y: 84.2 },
        extraButtonNote: 'Tap the yellow SELECT button if screen shows AC (~) so it displays DC!',
        powerState: 'Power ON',
        expected: 'AA: 1.4–1.6V · 1S LiPo: 3.7–4.2V · 12V: 12.2–12.8V',
        tip: 'On UNI-T UT61D+, turn one click up from OFF to V and confirm "DC" shows on the screen.',
      },
      'usb-rails': {
        dialSetting: 'V~/⎓ (left middle — auto-ranging)',
        dialPoint: { x: 39.8, y: 59.5 },
        redJack: { label: 'VΩ•)))Hz°C (far right)', x: 59.8, y: 78.5 },
        blackJack: { label: 'COM (lower right)', x: 54.4, y: 84.2 },
        extraButtonNote: 'Make sure screen reads DC (tap yellow SELECT if it shows AC).',
        powerState: 'Power ON',
        expected: '5V pin: 4.75–5.25V · 3V3 pin: 3.20–3.38V',
        tip: 'Use the 6000-count screen for extra precision when calibrating ESP32 battery dividers!',
      },
      continuity: {
        dialSetting: '•))) / Diode / Ω (upper left)',
        dialPoint: { x: 43.8, y: 53.5 },
        redJack: { label: 'VΩ•)))Hz°C (far right)', x: 59.8, y: 78.5 },
        blackJack: { label: 'COM (lower right)', x: 54.4, y: 84.2 },
        extraButtonNote: 'Tap the yellow SELECT button until the •))) sound-wave icon appears on screen!',
        powerState: 'Power OFF (Unplugged!)',
        expected: 'BEEP on good wire · OL if broken',
        tip: 'UT61D+ shares Diode, Continuity, Capacitance, and Ω on this spot — tap yellow SELECT to switch to Beep.',
        warning: 'Unplug circuit power before testing continuity.',
      },
      resistor: {
        dialSetting: '•))) / Diode / Ω (upper left)',
        dialPoint: { x: 43.8, y: 53.5 },
        redJack: { label: 'VΩ•)))Hz°C (far right)', x: 59.8, y: 78.5 },
        blackJack: { label: 'COM (lower right)', x: 54.4, y: 84.2 },
        extraButtonNote: 'Tap yellow SELECT if it starts in Diode/Beep instead of Ω.',
        powerState: 'Power OFF (Unplugged!)',
        expected: 'Auto-ranges Ω, kΩ, or MΩ automatically',
        tip: 'Hold probes steady for 1 second so auto-ranging settles cleanly.',
      },
      current: {
        dialSetting: 'mA~/⎓ (upper right) or A~/⎓ (right)',
        dialPoint: { x: 58.6, y: 55.8 },
        redJack: { label: 'mAµA (upper left) or A (lower left)', x: 39.5, y: 78.5 },
        blackJack: { label: 'COM (lower right)', x: 54.4, y: 84.2 },
        extraButtonNote: 'Tap yellow SELECT until "DC" shows (not AC) on the LCD!',
        powerState: 'Power ON',
        expected: 'Use mAµA jack for LEDs/ESP32 · bottom A jack for high current (up to 20A, 10s max)',
        tip: 'Both current jacks are fused on the UT61D+ — great for ESP32 current checks too!',
        warning: 'Always connect in series only — never across + and − directly.',
      },
    },
  },
];

export interface RealComponentCard {
  id: string;
  name: string;
  imageUrl: string;
  credit: string;
  sourceUrl: string;
  tip: string;
  polarityNote: string;
}

export const REAL_COMPONENT_CARDS: RealComponentCard[] = [
  {
    id: 'led',
    name: '5mm LED (Light-Emitting Diode)',
    imageUrl: '/components/led-red.jpg',
    credit: 'Wikimedia Commons · CC BY-SA 2.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:5mm_Red_LED.jpg',
    polarityNote: 'Long leg = + (Anode) · Short leg / flat edge = − (GND)',
    tip: 'One-way light! Always put a 220 Ω – 330 Ω resistor in series so it doesn’t burn out immediately.',
  },
  {
    id: 'resistor',
    name: 'Axial Resistor',
    imageUrl: '/components/resistors.jpg',
    credit: 'Wikimedia Commons · CC BY-SA 2.5',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:3_Resistors.jpg',
    polarityNote: 'No polarity — works either direction!',
    tip: 'Read the color stripes using the Resistor Finder above, or verify with your multimeter on Ω.',
  },
  {
    id: 'capacitor',
    name: 'Electrolytic & Ceramic Capacitors',
    imageUrl: '/components/electrolytic-cap.jpg',
    credit: 'Wikimedia Commons',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Electrolytic_capacitors-P1090328.JPG',
    polarityNote: 'Barrel caps: stripe side = − (GND) · Tiny ceramic = no polarity',
    tip: 'Smooths power spikes on ESP32/LED strips (470 µF–1000 µF). Backwards electrolytic caps can pop!',
  },
  {
    id: 'diode',
    name: '1N4007 Diode',
    imageUrl: '/components/diode-1n4007.jpg',
    credit: 'Wikimedia Commons · CC0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Diode_1N4007.jpg',
    polarityNote: 'Silver band = − (Cathode)',
    tip: 'One-way current valve. For relay or motor flyback protection, point the silver band toward +VCC.',
  },
  {
    id: 'button',
    name: 'Tactile Push Button (4-Pin)',
    imageUrl: '/components/tactile-button.jpg',
    credit: 'Wikimedia Commons',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Tactile_switches.jpg',
    polarityNote: 'No polarity — wire diagonal opposite corners!',
    tip: 'Pairs of legs on opposite sides are already connected inside, so diagonal corners always switch properly.',
  },
  {
    id: 'breadboard',
    name: '400-Point Solderless Breadboard',
    imageUrl: '/components/breadboard.jpg',
    credit: 'Wikimedia Commons · oomlout (CC BY-SA 2.0)',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:400_points_breadboard.jpg',
    polarityNote: 'Red (+) & Blue (−) side rails run lengthwise',
    tip: 'Middle rows (a–e and f–j) connect in groups of 5 holes across, separated by the center gap for ICs.',
  },
];

export const SAFETY_RULES = [
  {
    title: 'Never put 5V directly into an ESP32 or Pico pin',
    detail: 'ESP32 and Raspberry Pi Pico pins only handle 3.3V max. Use a voltage divider or level shifter for 5V sensors.',
  },
  {
    title: 'Always connect all GNDs together (Common Ground)',
    detail: 'If your LED strip or motor uses a separate power supply, connect its − (GND) wire to your board GND or signals will fail.',
  },
  {
    title: 'Never power motors, relays, or servos from GPIO pins',
    detail: 'A GPIO pin gives only ~12–20 mA. Always drive motors/relays through a transistor, MOSFET, or driver board with external power.',
  },
  {
    title: 'Always use a resistor with a plain LED',
    detail: 'Without a 220 Ω – 330 Ω resistor, an LED draws too much current and burns out instantly (or harms the board pin).',
  },
  {
    title: 'Unplug power before rewiring',
    detail: 'One accidental slip of a jumper wire while powered can short 5V to 3.3V or GND and kill the regulator.',
  },
  {
    title: 'Check capacitor & LED polarity before powering on',
    detail: 'Electrolytic capacitor stripe = negative (−). Diode band = cathode (−). Backwards electrolytic caps can pop!',
  },
];

export interface GlossaryTerm {
  term: string;
  short: string;
  example: string;
}

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  { term: 'Voltage (V)', short: 'Electrical "pressure" pushing current through a circuit.', example: 'USB is 5V; ESP32 logic is 3.3V.' },
  { term: 'Current (A / mA)', short: 'How much electricity flows every second (1 A = 1000 mA).', example: 'One LED uses ~20 mA; an LED strip can use 3 A.' },
  { term: 'Resistance (Ω)', short: 'How strongly a part slows down current flow.', example: '220 Ω protects an LED; 10 kΩ is a common pull-up.' },
  { term: 'Power (W)', short: 'Total energy per second (Volts × Amps). Also tells you heat.', example: '5V × 2A = 10W power supply.' },
  { term: 'Ground (GND)', short: 'The 0V reference wire that every circuit returns back to.', example: 'Connect all module GNDs together.' },
  { term: 'GPIO', short: 'General Purpose Input/Output — a pin you can control with code.', example: 'digitalWrite(2, HIGH) turns GPIO 2 ON.' },
  { term: 'PWM', short: 'Turning a pin ON/OFF super fast to simulate dimming or motor speed.', example: 'analogWrite(pin, 128) is ~50% brightness.' },
  { term: 'ADC', short: 'Reads a real voltage and turns it into a number for your code.', example: 'ESP32 ADC reads 0–3.3V as 0–4095.' },
  { term: 'Pull-up / Pull-down', short: 'A weak resistor that stops a button pin from randomly "floating".', example: 'pinMode(4, INPUT_PULLUP) avoids false presses.' },
  { term: 'I²C (SDA / SCL)', short: 'A 2-wire bus that lets many sensors/screens share the same pins.', example: 'ESP32 uses SDA=21, SCL=22.' },
  { term: 'SPI (MOSI/MISO/SCK/CS)', short: 'A faster 4-wire bus used for color TFT screens and SD cards.', example: 'Great for ST7735 / ILI9341 displays.' },
  { term: 'UART / Serial (TX / RX)', short: 'Two-wire chat line for USB logs, GPS, and Bluetooth modules.', example: 'Connect board TX to module RX.' },
  { term: 'Baud Rate', short: 'Speed of Serial messages — sender and monitor must match.', example: 'Most ESP32 sketches use 115200 baud.' },
  { term: 'Anode / Cathode', short: 'Positive (+) and negative (−) sides of an LED or diode.', example: 'LED long leg = Anode (+), flat side = Cathode (−).' },
  { term: 'Short Circuit', short: 'VCC directly touching GND with no load — causes heat or instant shutoff.', example: 'Always test continuity if your board gets hot.' },
  { term: 'Brownout', short: 'A sudden voltage dip that resets the microcontroller.', example: 'Fix with a stronger 5V cable or capacitor.' },
  { term: 'Flyback Diode', short: 'A safety diode across relays/motors that eats voltage spikes.', example: '1N4007 with silver band facing +VCC.' },
  { term: 'Decoupling Cap', short: 'A small 100 nF capacitor placed right next to a chip to smooth noise.', example: 'Keeps sensors and ESP32 stable.' },
];
