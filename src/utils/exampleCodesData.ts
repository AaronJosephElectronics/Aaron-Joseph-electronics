import { ARDUINO_PRESETS } from './arduinoToMicropython';

export type CodeCategory = 'all' | 'basics' | 'sensors' | 'comms';

export interface ExampleSketch {
  id: string;
  title: string;
  category: Exclude<CodeCategory, 'all'>;
  board: string;
  filename: string;
  summary: string;
  wiring: string;
  code: string;
}

const presetCode = (id: string) => ARDUINO_PRESETS.find((p) => p.id === id)?.code ?? '';

export const EXAMPLE_SKETCHES: ExampleSketch[] = [
  {
    id: 'led-blink',
    title: 'LED Blink & Serial (LED ON / OFF)',
    category: 'basics',
    board: 'Arduino / ESP32 / Pico',
    filename: 'led_blink.ino',
    summary: 'Turn the built-in LED on and off every half second and print LED ON / LED OFF to the Serial Monitor.',
    wiring: 'Built-in LED on GPIO 2 (ESP32) or pin 13 (Arduino Uno).',
    code: `const int LED_PIN = 2; // Use 13 on Arduino Uno

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(115200);
  delay(200);
  Serial.println("ESP32 Blink Ready!");
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  Serial.println("LED ON");
  delay(500);
  digitalWrite(LED_PIN, LOW);
  Serial.println("LED OFF");
  delay(500);
}`,
  },
  {
    id: 'tft-test',
    title: 'ST7735 1.8" SPI TFT Color Test',
    category: 'basics',
    board: 'ESP32',
    filename: 'tft_test.ino',
    summary: 'Zero-library raw SPI test for the 1.8" ST7735 TFT (color bars, pin check, animated progress bar, and Serial heartbeat).',
    wiring: 'SCK→18, MOSI→23, CS→4, DC→16, RST→17, VCC/BLK→3V3, GND→GND.',
    code: presetCode('st7735-tft'),
  },
  {
    id: 'tft-joystick-keypad',
    title: 'Joystick & 4x4 Keypad Test in TFT',
    category: 'sensors',
    board: 'ESP32',
    filename: 'tft_joystick_keypad.ino',
    summary: 'Live KY-023 thumbstick radar dot + 4x4 keypad highlight grid rendered directly on the 1.8" ST7735 TFT screen and Serial Monitor.',
    wiring: 'TFT: CS4/DC16/RST17/SCK18/MOSI23 · Joystick: VRX34/VRY35/SW27/3V3 · Keypad Rows:32,33,21,22 Cols:13,14,25,26.',
    code: presetCode('tft-joystick-keypad'),
  },
  {
    id: 'button-led',
    title: 'Button Toggle LED',
    category: 'basics',
    board: 'Arduino / ESP32',
    filename: 'button_toggle.ino',
    summary: 'Press a push button wired to ground to switch an LED on or off with simple debounce.',
    wiring: 'Button between GPIO 4 and GND. LED + 220 Ω resistor on GPIO 2.',
    code: `const int BTN_PIN = 4;
const int LED_PIN = 2;
bool ledState = false;
bool lastPressed = false;

void setup() {
  pinMode(BTN_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  bool pressed = (digitalRead(BTN_PIN) == LOW);
  if (pressed && !lastPressed) {
    ledState = !ledState;
    digitalWrite(LED_PIN, ledState ? HIGH : LOW);
    delay(40); // debounce
  }
  lastPressed = pressed;
}`,
  },
  {
    id: 'pwm-fade',
    title: 'PWM Breathing LED',
    category: 'basics',
    board: 'Arduino / ESP32',
    filename: 'pwm_fade.ino',
    summary: 'Smoothly dim and brighten an LED using PWM duty cycle control.',
    wiring: 'LED + 220 Ω resistor connected to a PWM-capable pin (e.g., GPIO 2 or pin 9).',
    code: `const int LED_PIN = 2; // Use PWM pin 9 on Arduino Uno
int level = 0;
int step = 5;

void setup() {
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  analogWrite(LED_PIN, level);
  level += step;
  if (level <= 0 || level >= 255) {
    step = -step;
  }
  delay(20);
}`,
  },
  {
    id: 'analog-read',
    title: 'Analog Voltage Reader',
    category: 'sensors',
    board: 'ESP32 / Arduino',
    filename: 'analog_voltage.ino',
    summary: 'Read a potentiometer or sensor voltage and print it cleanly to the USB Serial Monitor.',
    wiring: 'Signal to GPIO 34 (ESP32, max 3.3 V) or A0 (Arduino, max 5 V).',
    code: `const int ADC_PIN = 34;       // Use A0 on Arduino Uno
const float V_REF = 3.3;      // Use 5.0 on Arduino Uno
const float ADC_MAX = 4095.0; // Use 1023.0 on Arduino Uno

void setup() {
  Serial.begin(115200);
}

void loop() {
  int raw = analogRead(ADC_PIN);
  float volts = (raw / ADC_MAX) * V_REF;
  Serial.print("ADC: ");
  Serial.print(raw);
  Serial.print("  Voltage: ");
  Serial.print(volts, 2);
  Serial.println(" V");
  delay(500);
}`,
  },
  {
    id: 'serial-echo',
    title: 'USB Serial Command Echo',
    category: 'comms',
    board: 'Arduino / ESP32 / Pico',
    filename: 'serial_commands.ino',
    summary: 'Works right away with this website’s USB Serial Hub. Type ON, OFF, PING, or NEWS:...',
    wiring: 'USB data cable only. Built-in LED on GPIO 2 (or 13 on Uno).',
    code: `const int LED_PIN = 2;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(115200);
  Serial.println("READY - SEND PING, ON, OFF, OR NEWS:TEXT");
}

void loop() {
  if (Serial.available()) {
    String cmd = Serial.readStringUntil('\\n');
    cmd.trim();
    if (cmd.equalsIgnoreCase("PING")) {
      Serial.println("PONG");
    } else if (cmd.equalsIgnoreCase("ON")) {
      digitalWrite(LED_PIN, HIGH);
      Serial.println("LED IS ON");
    } else if (cmd.equalsIgnoreCase("OFF")) {
      digitalWrite(LED_PIN, LOW);
      Serial.println("LED IS OFF");
    } else if (cmd.startsWith("NEWS:")) {
      Serial.println("RECEIVED NEWS PACKET");
      Serial.println(cmd.substring(5));
    } else {
      Serial.print("ECHO: ");
      Serial.println(cmd);
    }
  }
}`,
  },
  {
    id: 'ble-uart-news',
    title: 'ESP32 BLE Serial News Receiver',
    category: 'comms',
    board: 'ESP32',
    filename: 'esp32_ble_uart.ino',
    summary: 'Receive commands and News headlines from this website’s BLE Serial Hub (Nordic UART).',
    wiring: 'ESP32 board only — no extra wiring needed.',
    code: `#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>

#define SERVICE_UUID "6E400001-B5A3-F393-E0A9-E50E24DCCA9E"
#define RX_UUID      "6E400002-B5A3-F393-E0A9-E50E24DCCA9E"
#define TX_UUID      "6E400003-B5A3-F393-E0A9-E50E24DCCA9E"

BLECharacteristic *txChar;

class RxCallbacks : public BLECharacteristicCallbacks {
  void onWrite(BLECharacteristic *c) override {
    String msg = c->getValue().c_str();
    msg.trim();
    if (msg.length() == 0) return;
    Serial.println("BLE RX: " + msg);
    if (txChar) {
      String reply = "ACK: " + msg.substring(0, 14) + "\\n";
      txChar->setValue(reply.c_str());
      txChar->notify();
    }
  }
};

void setup() {
  Serial.begin(115200);
  BLEDevice::init("AJE-ESP32");
  BLEServer *server = BLEDevice::createServer();
  BLEService *service = server->createService(SERVICE_UUID);
  txChar = service->createCharacteristic(TX_UUID, BLECharacteristic::PROPERTY_NOTIFY);
  txChar->addDescriptor(new BLE2902());
  BLECharacteristic *rxChar = service->createCharacteristic(
    RX_UUID, BLECharacteristic::PROPERTY_WRITE | BLECharacteristic::PROPERTY_WRITE_NR
  );
  rxChar->setCallbacks(new RxCallbacks());
  service->start();
  server->getAdvertising()->start();
  Serial.println("BLE UART ADVERTISING: AJE-ESP32");
}

void loop() {
  delay(20);
}`,
  },
  {
    id: 'wifi-ws-echo',
    title: 'ESP32 Wi-Fi WebSocket Hub Sketch',
    category: 'comms',
    board: 'ESP32',
    filename: 'esp32_wifi_ws.ino',
    summary: 'Host a simple WebSocket endpoint on your LAN for the Wi-Fi Serial Hub.',
    wiring: 'ESP32 connected to the same Wi-Fi network. Install WebSockets library by Markus Sattler.',
    code: `#include <WiFi.h>
#include <WebSocketsServer.h>

const char* SSID = "YOUR_WIFI_NAME";
const char* PASS = "YOUR_WIFI_PASSWORD";

WebSocketsServer webSocket(81);

void onWsEvent(uint8_t num, WStype_t type, uint8_t *payload, size_t len) {
  if (type == WStype_TEXT) {
    String msg = String((char*)payload).substring(0, len);
    Serial.println("WIFI RX: " + msg);
    webSocket.sendTXT(num, "OK: " + msg);
  }
}

void setup() {
  Serial.begin(115200);
  WiFi.begin(SSID, PASS);
  while (WiFi.status() != WL_CONNECTED) delay(300);
  Serial.print("WS URL: ws://");
  Serial.print(WiFi.localIP());
  Serial.println(":81/");
  webSocket.begin();
  webSocket.onEvent(onWsEvent);
}

void loop() {
  webSocket.loop();
}`,
  },
];
