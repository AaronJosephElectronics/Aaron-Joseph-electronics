/**
 * Deterministic, in-browser Arduino C++ (.ino) -> ESP32 MicroPython transpiler.
 * Also supports converting common libraries (ST7735 TFT, I2C 16x2 LCD, Servo,
 * DHT11/22, NeoPixel, WiFi, HTTPClient, Wire I2C, and Dual-ESP32 Serial2 UART)
 * into self-contained pure MicroPython helper classes inside main.py.
 */

export interface ArduinoPreset {
  id: string;
  title: string;
  subtitle: string;
  code: string;
}

export interface St7735PinConfig {
  sck: number;
  mosi: number;
  cs: number;
  dc: number;
  rst: number;
}

export interface ConversionResult {
  pythonCode: string;
  convertedLibraries: string[];
  warnings: string[];
  usedHardware: string[];
}

export const DEFAULT_ST7735_PINS: St7735PinConfig = {
  sck: 18,
  mosi: 23,
  cs: 5,
  dc: 2,
  rst: 4,
};

export const ARDUINO_PRESETS: ArduinoPreset[] = [
  {
    id: 'blink-serial',
    title: 'ESP32 Blink & Serial (LED ON / OFF)',
    subtitle: 'GPIO 2 LED + live USB Serial LED ON / LED OFF monitor',
    code: `#define LED_PIN 2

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
    id: 'dual-esp-serial2',
    title: 'Dual ESP32 Series (Serial2 UART)',
    subtitle: 'NodeMCU-32S <-> 2nd ESP32 via TX2/RX2 (pins 17/16)',
    code: `// Connect TX2 (GPIO 17) -> Slave RX2 (GPIO 16)
// Connect RX2 (GPIO 16) <- Slave TX2 (GPIO 17) & common GND
#define LED_PIN 2

int pingId = 0;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(115200);
  Serial2.begin(115200, SERIAL_8N1, 16, 17);
  Serial.println("St. Joseph Dual-ESP32 UART Link Started");
}

void loop() {
  if (Serial.available()) {
    String cmd = Serial.readStringUntil('\\n');
    cmd.trim();
    Serial2.println(cmd);
    Serial.println("Sent to ESP2: " + cmd);
  }

  if (Serial2.available()) {
    String reply = Serial2.readStringUntil('\\n');
    reply.trim();
    digitalWrite(LED_PIN, HIGH);
    Serial.println("ESP2 Reply: " + reply);
    delay(60);
    digitalWrite(LED_PIN, LOW);
  }

  if (millis() % 3000 < 40) {
    pingId++;
    Serial2.print("PING:");
    Serial2.println(pingId);
    delay(50);
  }
  delay(20);
}`,
  },
  {
    id: 'st7735-tft',
    title: '1.8" ST7735 SPI TFT Test',
    subtitle: 'Zero-library raw SPI driver (CS=4, DC=16, RST=17, SCK=18, MOSI=23)',
    code: `#include <SPI.h>

// St. Joseph ESP 1.8" ST7735 TFT wiring (160x128 Landscape)
#define TFT_CS   4
#define TFT_DC   16
#define TFT_RST  17
#define TFT_SCK  18
#define TFT_MOSI 23

const int TFT_W = 160;
const int TFT_H = 128;

#define C_BLACK  0x0000
#define C_WHITE  0xFFFF
#define C_NAVY   0x000F
#define C_RED    0xF800
#define C_GREEN  0x07E0
#define C_BLUE   0x001F
#define C_YELLOW 0xFFE0
#define C_CYAN   0x07FF

#define GL(a,b,c,d,e) ((uint16_t)(((a)<<12)|((b)<<9)|((c)<<6)|((d)<<3)|(e)))
static const uint16_t FONT3X5[59] = {
  GL(0,0,0,0,0), GL(2,2,2,0,2), GL(5,5,0,0,0), GL(5,7,5,7,5), GL(3,6,2,3,6), GL(5,1,2,4,5), GL(2,5,2,5,3), GL(2,2,0,0,0),
  GL(1,2,2,2,1), GL(4,2,2,2,4), GL(5,2,7,2,5), GL(0,2,7,2,0), GL(0,0,0,2,4), GL(0,0,7,0,0), GL(0,0,0,0,2), GL(1,1,2,4,4),
  GL(7,5,5,5,7), GL(2,6,2,2,7), GL(7,1,7,4,7), GL(7,1,7,1,7), GL(5,5,7,1,1), GL(7,4,7,1,7), GL(7,4,7,5,7), GL(7,1,1,1,1), GL(7,5,7,5,7), GL(7,5,7,1,7),
  GL(0,2,0,2,0), GL(0,2,0,2,4), GL(1,2,4,2,1), GL(0,7,0,7,0), GL(4,2,1,2,4), GL(7,1,3,0,2), GL(2,5,7,4,3),
  GL(2,5,7,5,5), GL(6,5,6,5,6), GL(3,4,4,4,3), GL(6,5,5,5,6), GL(7,4,6,4,7), GL(7,4,6,4,4), GL(3,4,5,5,3), GL(5,5,7,5,5), GL(7,2,2,2,7), GL(1,1,1,5,2), GL(5,5,6,5,5), GL(4,4,4,4,7), GL(5,7,7,5,5),
  GL(6,5,5,5,5), GL(2,5,5,5,2), GL(6,5,6,4,4), GL(2,5,5,7,3), GL(6,5,6,5,5), GL(3,4,2,1,6), GL(7,2,2,2,2), GL(5,5,5,5,7), GL(5,5,5,5,2), GL(5,5,7,7,5), GL(5,5,2,5,5), GL(5,5,2,2,2), GL(7,1,2,4,7)
};

void tftCmd(uint8_t cmd, const uint8_t* data, int len) {
  digitalWrite(TFT_DC, LOW);
  digitalWrite(TFT_CS, LOW);
  SPI.transfer(cmd);
  if (len > 0) {
    digitalWrite(TFT_DC, HIGH);
    SPI.writeBytes((uint8_t*)data, len);
  }
  digitalWrite(TFT_CS, HIGH);
}

void tftInit() {
  pinMode(TFT_CS, OUTPUT);
  pinMode(TFT_DC, OUTPUT);
  pinMode(TFT_RST, OUTPUT);
  digitalWrite(TFT_CS, HIGH);
  digitalWrite(TFT_RST, HIGH);
  delay(20);
  digitalWrite(TFT_RST, LOW);
  delay(30);
  digitalWrite(TFT_RST, HIGH);
  delay(150);
  SPI.begin(TFT_SCK, -1, TFT_MOSI, TFT_CS);
  SPI.beginTransaction(SPISettings(12000000, MSBFIRST, SPI_MODE0));
  tftCmd(0x01, nullptr, 0);
  delay(150);
  tftCmd(0x11, nullptr, 0);
  delay(150);
  const uint8_t madctl = 0xA0; // Landscape 160x128
  const uint8_t colmod = 0x05; // 16-bit RGB565
  tftCmd(0x20, nullptr, 0);    // Normal color polarity (change to 0x21 if inverted)
  tftCmd(0x36, &madctl, 1);
  tftCmd(0x3A, &colmod, 1);
  tftCmd(0x13, nullptr, 0);
  delay(10);
  tftCmd(0x29, nullptr, 0);
  delay(100);
}

void tftRect(int x, int y, int w, int h, uint16_t color) {
  if (x < 0) { w += x; x = 0; }
  if (y < 0) { h += y; y = 0; }
  if (x + w > TFT_W) w = TFT_W - x;
  if (y + h > TFT_H) h = TFT_H - y;
  if (w <= 0 || h <= 0) return;
  uint8_t xs[4] = {0, (uint8_t)x, 0, (uint8_t)(x + w - 1)};
  uint8_t ys[4] = {0, (uint8_t)y, 0, (uint8_t)(y + h - 1)};
  tftCmd(0x2A, xs, 4);
  tftCmd(0x2B, ys, 4);
  tftCmd(0x2C, nullptr, 0);
  uint8_t rowBuf[320];
  uint8_t hi = color >> 8;
  uint8_t lo = color & 0xFF;
  for (int i = 0; i < w; i++) {
    rowBuf[i * 2] = hi;
    rowBuf[i * 2 + 1] = lo;
  }
  digitalWrite(TFT_DC, HIGH);
  digitalWrite(TFT_CS, LOW);
  for (int r = 0; r < h; r++) {
    SPI.writeBytes(rowBuf, w * 2);
  }
  digitalWrite(TFT_CS, HIGH);
}

void tftText(int x, int y, const char* s, uint16_t fg, uint16_t bg, int sc) {
  for (; *s; s++, x += 4 * sc) {
    int ch = *s;
    if (ch >= 'a' && ch <= 'z') ch -= 32;
    if (ch < 32 || ch > 90) ch = '?';
    uint16_t g = FONT3X5[ch - 32];
    tftRect(x, y, 4 * sc, 5 * sc, bg);
    for (int r = 0; r < 5; r++) {
      int bits = (g >> (12 - 3 * r)) & 7;
      for (int c = 0; c < 3; c++) {
        if (bits & (4 >> c)) tftRect(x + c * sc, y + r * sc, sc, sc, fg);
      }
    }
  }
}

int frameNum = 0;

void setup() {
  Serial.begin(115200);
  delay(200);
  tftInit();
  tftRect(0, 0, TFT_W, TFT_H, C_BLACK);
  tftRect(0, 0, TFT_W, 20, C_NAVY);
  tftText(8, 5, "ST. JOSEPH TFT TEST", C_WHITE, C_NAVY, 2);
  const uint16_t bars[6] = {C_RED, C_GREEN, C_BLUE, C_YELLOW, C_CYAN, C_WHITE};
  for (int i = 0; i < 6; i++) {
    tftRect(8 + i * 24, 28, 22, 30, bars[i]);
  }
  tftText(8, 66, "CS:4 DC:16 RST:17", C_CYAN, C_BLACK, 1);
  tftText(8, 76, "SCK:18 MOSI:23 3V3", C_WHITE, C_BLACK, 1);
  Serial.println("TFT TEST READY (160x128 ST7735)");
}

void loop() {
  frameNum++;
  char msg[24];
  snprintf(msg, sizeof(msg), "FRAME: %d   ", frameNum);
  tftText(8, 92, msg, C_YELLOW, C_BLACK, 2);
  int barW = ((frameNum % 10) + 1) * 14;
  tftRect(8, 112, 144, 10, 0x2104);
  tftRect(8, 112, barW, 10, C_GREEN);
  Serial.print("TFT HEARTBEAT #");
  Serial.println(frameNum);
  delay(500);
}`,
  },
  {
    id: 'tft-joystick-keypad',
    title: 'Joystick & 4x4 Keypad Test in TFT',
    subtitle: 'Live KY-023 thumbstick + 4x4 keypad grid on 1.8" ST7735 TFT',
    code: `#include <SPI.h>

// ST7735 TFT (CS=4, DC=16, RST=17, SCK=18, MOSI=23)
#define TFT_CS   4
#define TFT_DC   16
#define TFT_RST  17
#define TFT_SCK  18
#define TFT_MOSI 23

// KY-023 Joystick (wire module +5V to 3V3!)
const int JOY_X = 34;
const int JOY_Y = 35;
const int JOY_SW = 27;

// 4x4 Keypad matrix
const int ROW_PINS[4] = {32, 33, 21, 22};
const int COL_PINS[4] = {13, 14, 25, 26};
const char KEY_MAP[4][4] = {
  {'1', '2', '3', 'A'},
  {'4', '5', '6', 'B'},
  {'7', '8', '9', 'C'},
  {'*', '0', '#', 'D'}
};

const int TFT_W = 160;
const int TFT_H = 128;

#define C_BLACK  0x0000
#define C_WHITE  0xFFFF
#define C_NAVY   0x000F
#define C_GRAY   0x4208
#define C_RED    0xF800
#define C_GREEN  0x07E0
#define C_CYAN   0x07FF
#define C_YELLOW 0xFFE0

#define GL(a,b,c,d,e) ((uint16_t)(((a)<<12)|((b)<<9)|((c)<<6)|((d)<<3)|(e)))
static const uint16_t FONT3X5[59] = {
  GL(0,0,0,0,0), GL(2,2,2,0,2), GL(5,5,0,0,0), GL(5,7,5,7,5), GL(3,6,2,3,6), GL(5,1,2,4,5), GL(2,5,2,5,3), GL(2,2,0,0,0),
  GL(1,2,2,2,1), GL(4,2,2,2,4), GL(5,2,7,2,5), GL(0,2,7,2,0), GL(0,0,0,2,4), GL(0,0,7,0,0), GL(0,0,0,0,2), GL(1,1,2,4,4),
  GL(7,5,5,5,7), GL(2,6,2,2,7), GL(7,1,7,4,7), GL(7,1,7,1,7), GL(5,5,7,1,1), GL(7,4,7,1,7), GL(7,4,7,5,7), GL(7,1,1,1,1), GL(7,5,7,5,7), GL(7,5,7,1,7),
  GL(0,2,0,2,0), GL(0,2,0,2,4), GL(1,2,4,2,1), GL(0,7,0,7,0), GL(4,2,1,2,4), GL(7,1,3,0,2), GL(2,5,7,4,3),
  GL(2,5,7,5,5), GL(6,5,6,5,6), GL(3,4,4,4,3), GL(6,5,5,5,6), GL(7,4,6,4,7), GL(7,4,6,4,4), GL(3,4,5,5,3), GL(5,5,7,5,5), GL(7,2,2,2,7), GL(1,1,1,5,2), GL(5,5,6,5,5), GL(4,4,4,4,7), GL(5,7,7,5,5),
  GL(6,5,5,5,5), GL(2,5,5,5,2), GL(6,5,6,4,4), GL(2,5,5,7,3), GL(6,5,6,5,5), GL(3,4,2,1,6), GL(7,2,2,2,2), GL(5,5,5,5,7), GL(5,5,5,5,2), GL(5,5,7,7,5), GL(5,5,2,5,5), GL(5,5,2,2,2), GL(7,1,2,4,7)
};

void tftCmd(uint8_t cmd, const uint8_t* data, int len) {
  digitalWrite(TFT_DC, LOW);
  digitalWrite(TFT_CS, LOW);
  SPI.transfer(cmd);
  if (len > 0) {
    digitalWrite(TFT_DC, HIGH);
    SPI.writeBytes((uint8_t*)data, len);
  }
  digitalWrite(TFT_CS, HIGH);
}

void tftInit() {
  pinMode(TFT_CS, OUTPUT);
  pinMode(TFT_DC, OUTPUT);
  pinMode(TFT_RST, OUTPUT);
  digitalWrite(TFT_CS, HIGH);
  digitalWrite(TFT_RST, HIGH);
  delay(20);
  digitalWrite(TFT_RST, LOW);
  delay(30);
  digitalWrite(TFT_RST, HIGH);
  delay(150);
  SPI.begin(TFT_SCK, -1, TFT_MOSI, TFT_CS);
  SPI.beginTransaction(SPISettings(12000000, MSBFIRST, SPI_MODE0));
  tftCmd(0x01, nullptr, 0);
  delay(150);
  tftCmd(0x11, nullptr, 0);
  delay(150);
  const uint8_t madctl = 0xA0;
  const uint8_t colmod = 0x05;
  tftCmd(0x20, nullptr, 0);
  tftCmd(0x36, &madctl, 1);
  tftCmd(0x3A, &colmod, 1);
  tftCmd(0x13, nullptr, 0);
  delay(10);
  tftCmd(0x29, nullptr, 0);
  delay(100);
}

void tftRect(int x, int y, int w, int h, uint16_t color) {
  if (x < 0) { w += x; x = 0; }
  if (y < 0) { h += y; y = 0; }
  if (x + w > TFT_W) w = TFT_W - x;
  if (y + h > TFT_H) h = TFT_H - y;
  if (w <= 0 || h <= 0) return;
  uint8_t xs[4] = {0, (uint8_t)x, 0, (uint8_t)(x + w - 1)};
  uint8_t ys[4] = {0, (uint8_t)y, 0, (uint8_t)(y + h - 1)};
  tftCmd(0x2A, xs, 4);
  tftCmd(0x2B, ys, 4);
  tftCmd(0x2C, nullptr, 0);
  uint8_t rowBuf[320];
  uint8_t hi = color >> 8;
  uint8_t lo = color & 0xFF;
  for (int i = 0; i < w; i++) {
    rowBuf[i * 2] = hi;
    rowBuf[i * 2 + 1] = lo;
  }
  digitalWrite(TFT_DC, HIGH);
  digitalWrite(TFT_CS, LOW);
  for (int r = 0; r < h; r++) {
    SPI.writeBytes(rowBuf, w * 2);
  }
  digitalWrite(TFT_CS, HIGH);
}

void tftText(int x, int y, const char* s, uint16_t fg, uint16_t bg, int sc) {
  for (; *s; s++, x += 4 * sc) {
    int ch = *s;
    if (ch >= 'a' && ch <= 'z') ch -= 32;
    if (ch < 32 || ch > 90) ch = '?';
    uint16_t g = FONT3X5[ch - 32];
    tftRect(x, y, 4 * sc, 5 * sc, bg);
    for (int r = 0; r < 5; r++) {
      int bits = (g >> (12 - 3 * r)) & 7;
      for (int c = 0; c < 3; c++) {
        if (bits & (4 >> c)) tftRect(x + c * sc, y + r * sc, sc, sc, fg);
      }
    }
  }
}

char scanKeypad() {
  char found = 0;
  int count = 0;
  for (int r = 0; r < 4; r++) {
    pinMode(ROW_PINS[r], OUTPUT);
    digitalWrite(ROW_PINS[r], LOW);
    delayMicroseconds(25);
    for (int c = 0; c < 4; c++) {
      if (digitalRead(COL_PINS[c]) == LOW) {
        found = KEY_MAP[r][c];
        count++;
      }
    }
    pinMode(ROW_PINS[r], INPUT);
  }
  return count == 1 ? found : 0;
}

void drawKeyGrid(char activeKey) {
  for (int r = 0; r < 4; r++) {
    for (int c = 0; c < 4; c++) {
      char k = KEY_MAP[r][c];
      bool hit = (k == activeKey);
      int bx = 86 + c * 17;
      int by = 32 + r * 16;
      uint16_t bg = hit ? C_YELLOW : 0x18E3;
      uint16_t fg = hit ? C_BLACK : C_WHITE;
      tftRect(bx, by, 15, 14, bg);
      char s[2] = {k, 0};
      tftText(bx + 5, by + 4, s, fg, bg, 1);
    }
  }
}

int oldDotX = 41, oldDotY = 66;
bool oldSw = false;
char lastKey = 0;
unsigned long lastSerialMs = 0;

void setup() {
  Serial.begin(115200);
  delay(200);
  pinMode(JOY_X, INPUT);
  pinMode(JOY_Y, INPUT);
  pinMode(JOY_SW, INPUT_PULLUP);
  analogReadResolution(12);
  for (int i = 0; i < 4; i++) {
    pinMode(ROW_PINS[i], INPUT);
    pinMode(COL_PINS[i], INPUT_PULLUP);
  }

  tftInit();
  tftRect(0, 0, TFT_W, TFT_H, C_BLACK);
  tftRect(0, 0, TFT_W, 18, C_NAVY);
  tftText(6, 5, "JOYSTICK + KEYPAD TEST", C_WHITE, C_NAVY, 1);

  tftText(12, 22, "JOYSTICK", C_CYAN, C_BLACK, 1);
  tftRect(6, 32, 70, 68, 0x1082);
  tftRect(41, 34, 1, 64, C_GRAY);
  tftRect(8, 66, 66, 1, C_GRAY);

  tftText(88, 22, "KEYPAD 4X4", C_YELLOW, C_BLACK, 1);
  drawKeyGrid(0);
  tftText(86, 100, "KEY: - ", C_GREEN, C_BLACK, 1);
  Serial.println("JOYSTICK & KEYPAD TFT TEST READY");
}

void loop() {
  int rawX = analogRead(JOY_X);
  int rawY = analogRead(JOY_Y);
  bool sw = (digitalRead(JOY_SW) == LOW);
  char key = scanKeypad();

  int dotX = 10 + (4095 - rawX) * 60 / 4095;
  int dotY = 36 + rawY * 58 / 4095;

  if (dotX != oldDotX || dotY != oldDotY || sw != oldSw) {
    tftRect(oldDotX - 3, oldDotY - 3, 7, 7, 0x1082);
    tftRect(41, 34, 1, 64, C_GRAY);
    tftRect(8, 66, 66, 1, C_GRAY);
    tftRect(dotX - 3, dotY - 3, 7, 7, sw ? C_RED : C_CYAN);
    oldDotX = dotX;
    oldDotY = dotY;
    oldSw = sw;
  }

  if (key != lastKey) {
    drawKeyGrid(key);
    char kb[12];
    snprintf(kb, sizeof(kb), "KEY: %c ", key ? key : '-');
    tftText(86, 100, kb, key ? C_YELLOW : C_GREEN, C_BLACK, 1);
    if (key) {
      Serial.print("KEY PRESSED: ");
      Serial.println(key);
    }
    lastKey = key;
  }

  unsigned long now = millis();
  if (now - lastSerialMs >= 180) {
    lastSerialMs = now;
    char info[28];
    snprintf(info, sizeof(info), "X:%4d Y:%4d SW:%s", rawX, rawY, sw ? "DN" : "UP");
    tftText(6, 114, info, C_WHITE, C_BLACK, 1);
    Serial.print("JOY X=");
    Serial.print(rawX);
    Serial.print(" Y=");
    Serial.print(rawY);
    Serial.print(" SW=");
    Serial.println(sw ? "DOWN" : "UP");
  }
  delay(25);
}`,
  },
  {
    id: 'adc-pwm',
    title: 'ADC Sensor + PWM Output',
    subtitle: 'Read pin 34 voltage & fade PWM pin 25',
    code: `#define SENSOR_PIN 34
#define PWM_PIN 25

void setup() {
  pinMode(PWM_PIN, OUTPUT);
  Serial.begin(115200);
  Serial.println("ADC + PWM Monitor Active");
}

void loop() {
  int raw = analogRead(SENSOR_PIN);
  int duty = map(raw, 0, 4095, 0, 255);
  analogWrite(PWM_PIN, duty);
  Serial.print("ADC=");
  Serial.print(raw);
  Serial.print(" PWM=");
  Serial.println(duty);
  delay(250);
}`,
  },
  {
    id: 'wifi-lcd',
    title: 'Wi-Fi + I2C 16x2 LCD',
    subtitle: 'Converted inline PCF8574 LCD + WLAN STA',
    code: `#include <WiFi.h>
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);
const char* ssid = "MyWiFiName";
const char* password = "MyPassword";

void setup() {
  Serial.begin(115200);
  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0);
  lcd.print("Connecting WiFi");
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(400);
    Serial.print(".");
  }
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("WiFi Connected");
  Serial.println("WiFi Ready!");
}

void loop() {
  delay(2000);
}`,
  },
];

const INLINE_MIN_ST7735_TEMPLATE = (pins: St7735PinConfig) => `# --- Inline ST7735 1.8" (160x128) Pure MicroPython SPI Driver ---
# Pins: SCK=${pins.sck}, MOSI=${pins.mosi}, CS=${pins.cs}, DC=${pins.dc}, RST=${pins.rst}
TFT_BLACK = 0x0000
TFT_NAVY = 0x000F
TFT_DARKGREEN = 0x03E0
TFT_DARKCYAN = 0x03EF
TFT_MAROON = 0x7800
TFT_PURPLE = 0x780F
TFT_OLIVE = 0x7BE0
TFT_LIGHTGREY = 0xD69A
TFT_DARKGREY = 0x7BEF
TFT_BLUE = 0x001F
TFT_GREEN = 0x07E0
TFT_CYAN = 0x07FF
TFT_RED = 0xF800
TFT_MAGENTA = 0xF81F
TFT_YELLOW = 0xFFE0
TFT_WHITE = 0xFFFF
TFT_ORANGE = 0xFDA0
ST77XX_BLACK = TFT_BLACK
ST77XX_WHITE = TFT_WHITE
ST77XX_RED = TFT_RED
ST77XX_GREEN = TFT_GREEN
ST77XX_BLUE = TFT_BLUE
ST77XX_CYAN = TFT_CYAN
ST77XX_YELLOW = TFT_YELLOW
ST77XX_ORANGE = TFT_ORANGE

_FONT5X7 = {
  ' ':(0,0,0,0,0),'!':(0,0,95,0,0),'"':(0,7,0,7,0),'#':(20,127,20,127,20),
  '%':(35,19,8,100,98),'&':(54,73,85,34,80),"'":(0,5,3,0,0),'(':(0,28,34,65,0),
  ')':(0,65,34,28,0),'*':(20,8,62,8,20),'+':(8,8,62,8,8),',':(0,80,48,0,0),
  '-':(8,8,8,8,8),'.':(0,96,96,0,0),'/':(32,16,8,4,2),'0':(62,81,73,69,62),
  '1':(0,66,127,64,0),'2':(66,97,81,73,70),'3':(33,65,69,75,49),'4':(24,20,18,127,16),
  '5':(39,69,69,69,57),'6':(60,74,73,73,48),'7':(1,113,9,5,3),'8':(54,73,73,73,54),
  '9':(6,73,73,41,30),':':(0,54,54,0,0),';':(0,86,54,0,0),'<':(8,20,34,65,0),
  '=':(20,20,20,20,20),'>':(0,65,34,20,8),'?':(2,1,81,9,6),'@':(50,73,121,65,62),
  'A':(126,17,17,17,126),'B':(127,73,73,73,54),'C':(62,65,65,65,34),'D':(127,65,65,34,28),
  'E':(127,73,73,73,65),'F':(127,9,9,9,1),'G':(62,65,73,73,122),'H':(127,8,8,8,127),
  'I':(0,65,127,65,0),'J':(32,64,65,63,1),'K':(127,8,20,34,65),'L':(127,64,64,64,64),
  'M':(127,2,12,2,127),'N':(127,4,8,16,127),'O':(62,65,65,65,62),'P':(127,9,9,9,6),
  'Q':(62,65,81,33,94),'R':(127,9,25,41,70),'S':(70,73,73,73,49),'T':(1,1,127,1,1),
  'U':(63,64,64,64,63),'V':(31,32,64,32,31),'W':(63,64,56,64,63),'X':(99,20,8,20,99),
  'Y':(7,8,112,8,7),'Z':(97,81,73,69,67),'[':(0,127,65,65,0),']':(0,65,65,127,0),
  '_':(64,64,64,64,64),'a':(32,84,84,84,120),'b':(127,72,68,68,56),'c':(56,68,68,68,32),
  'd':(56,68,68,72,127),'e':(56,84,84,84,24),'f':(8,126,9,1,2),'g':(12,82,82,82,62),
  'h':(127,8,4,4,120),'i':(0,68,125,64,0),'j':(32,64,68,61,0),'k':(127,16,40,68,0),
  'l':(0,65,127,64,0),'m':(124,4,24,4,120),'n':(124,8,4,4,120),'o':(56,68,68,68,56),
  'p':(124,20,20,20,8),'q':(8,20,20,24,124),'r':(124,8,4,4,8),'s':(72,84,84,84,32),
  't':(4,63,68,64,32),'u':(60,64,64,32,124),'v':(28,32,64,32,28),'w':(60,64,48,64,60),
  'x':(68,40,16,40,68),'y':(12,80,80,80,60),'z':(68,100,84,76,68)
}

class _AjeST7735:
    def __init__(self, cs=${pins.cs}, dc=${pins.dc}, rst=${pins.rst}, sck=${pins.sck}, mosi=${pins.mosi}):
        self.spi = SPI(2, baudrate=20000000, polarity=0, phase=0, sck=Pin(sck), mosi=Pin(mosi))
        self.cs = Pin(cs, Pin.OUT, value=1)
        self.dc = Pin(dc, Pin.OUT, value=0)
        self.rst = Pin(rst, Pin.OUT, value=1)
        self.w = 128
        self.h = 160
        self.cx = 0
        self.cy = 0
        self.fg = TFT_WHITE
        self.bg = TFT_BLACK
        self.sz = 1
    def _wcmd(self, c):
        self.dc.value(0); self.cs.value(0); self.spi.write(bytes([c])); self.cs.value(1)
    def _wdat(self, d):
        self.dc.value(1); self.cs.value(0); self.spi.write(d if isinstance(d, (bytes, bytearray)) else bytes([d])); self.cs.value(1)
    def init(self, *args):
        self.rst.value(1); time.sleep_ms(20); self.rst.value(0); time.sleep_ms(40); self.rst.value(1); time.sleep_ms(120)
        self._wcmd(0x01); time.sleep_ms(120)
        self._wcmd(0x11); time.sleep_ms(120)
        self._wcmd(0x3A); self._wdat(0x05)
        self._wcmd(0x36); self._wdat(0xC0)
        self._wcmd(0x29); time.sleep_ms(20)
    initR = init
    begin = init
    def setRotation(self, r):
        m = (0xC0, 0xA0, 0x00, 0x60)[int(r) & 3]
        self._wcmd(0x36); self._wdat(m)
        if int(r) & 1: self.w, self.h = 160, 128
        else: self.w, self.h = 128, 160
    def _win(self, x0, y0, x1, y1):
        self._wcmd(0x2A); self._wdat(bytes([0, x0, 0, x1]))
        self._wcmd(0x2B); self._wdat(bytes([0, y0, 0, y1]))
        self._wcmd(0x2C)
    def fillRect(self, x, y, w, h, c):
        x = int(x); y = int(y); w = int(w); h = int(h)
        if w <= 0 or h <= 0 or x >= self.w or y >= self.h: return
        x2 = min(self.w - 1, x + w - 1); y2 = min(self.h - 1, y + h - 1)
        x = max(0, x); y = max(0, y)
        self._win(x, y, x2, y2)
        hi = (int(c) >> 8) & 0xFF; lo = int(c) & 0xFF
        row = bytes([hi, lo]) * (x2 - x + 1)
        self.dc.value(1); self.cs.value(0)
        for _ in range(y2 - y + 1): self.spi.write(row)
        self.cs.value(1)
    def fillScreen(self, c): self.fillRect(0, 0, self.w, self.h, c)
    def drawPixel(self, x, y, c): self.fillRect(x, y, 1, 1, c)
    def drawFastHLine(self, x, y, w, c): self.fillRect(x, y, w, 1, c)
    def drawFastVLine(self, x, y, h, c): self.fillRect(x, y, 1, h, c)
    def drawRect(self, x, y, w, h, c):
        self.drawFastHLine(x, y, w, c); self.drawFastHLine(x, y + h - 1, w, c)
        self.drawFastVLine(x, y, h, c); self.drawFastVLine(x + w - 1, y, h, c)
    def setCursor(self, x, y): self.cx = int(x); self.cy = int(y)
    def setTextColor(self, fg, bg=None): self.fg = int(fg); self.bg = int(bg) if bg is not None else self.bg
    def setTextSize(self, s): self.sz = max(1, int(s))
    def _draw_char(self, x, y, ch):
        cols = _FONT5X7.get(ch, (0,0,0,0,0))
        s = self.sz
        fhi, flo = (self.fg >> 8) & 0xFF, self.fg & 0xFF
        bhi, blo = (self.bg >> 8) & 0xFF, self.bg & 0xFF
        buf = bytearray(6 * 8 * s * s * 2)
        idx = 0
        for row in range(8):
            for _ in range(s):
                for col in range(6):
                    on = (cols[col] >> row) & 1 if col < 5 and row < 7 else 0
                    hi, lo = (fhi, flo) if on else (bhi, blo)
                    for _ in range(s): buf[idx] = hi; buf[idx+1] = lo; idx += 2
        self._win(x, y, min(self.w - 1, x + 6 * s - 1), min(self.h - 1, y + 8 * s - 1))
        self.dc.value(1); self.cs.value(0); self.spi.write(buf); self.cs.value(1)
    def print(self, *vals):
        txt = ''.join(str(v) for v in vals)
        for ch in txt:
            if ch == '\\n': self.cx = 0; self.cy += 8 * self.sz
            elif ch == '\\r': pass
            else:
                if self.cx + 6 * self.sz > self.w: self.cx = 0; self.cy += 8 * self.sz
                if self.cy + 8 * self.sz <= self.h: self._draw_char(self.cx, self.cy, ch)
                self.cx += 6 * self.sz
    def println(self, *vals):
        self.print(*vals); self.cx = 0; self.cy += 8 * self.sz
    def drawString(self, txt, x, y):
        self.setCursor(x, y); self.print(txt)
`;

const INLINE_LCD_DRIVER = `# --- Inline I2C 16x2 LCD (PCF8574) Pure MicroPython Driver ---
class _AjeLcdI2C:
    def __init__(self, addr=0x27, cols=16, rows=2, sda=21, scl=22):
        self.i2c = I2C(0, scl=Pin(scl), sda=Pin(sda), freq=100000)
        self.addr = addr; self.cols = cols; self.rows = rows; self.bl = 0x08
    def _w4(self, d):
        self.i2c.writeto(self.addr, bytes([d | self.bl | 0x04]))
        time.sleep_us(450)
        self.i2c.writeto(self.addr, bytes([(d | self.bl) & ~0x04]))
        time.sleep_us(450)
    def _cmd(self, c):
        self._w4(c & 0xF0); self._w4((c << 4) & 0xF0)
    def _chr(self, c):
        self._w4((c & 0xF0) | 1); self._w4(((c << 4) & 0xF0) | 1)
    def init(self, *args):
        time.sleep_ms(50)
        for v in (0x30, 0x30, 0x30, 0x20): self._w4(v); time.sleep_ms(5)
        self._cmd(0x28); self._cmd(0x0C); self._cmd(0x06); self.clear()
    begin = init
    def backlight(self): self.bl = 0x08; self._cmd(0x00)
    def noBacklight(self): self.bl = 0x00; self._cmd(0x00)
    def clear(self): self._cmd(0x01); time.sleep_ms(2)
    def home(self): self._cmd(0x02); time.sleep_ms(2)
    def setCursor(self, col, row):
        offs = (0x00, 0x40, 0x14, 0x54)
        self._cmd(0x80 | (int(col) + offs[int(row) % len(offs)]))
    def print(self, *vals):
        for ch in ''.join(str(v) for v in vals): self._chr(ord(ch))
    def println(self, *vals): self.print(*vals)
`;

const INLINE_SERVO_DRIVER = `# --- Inline 50 Hz PWM Servo Helper ---
class _AjeServo:
    def __init__(self): self.pwm = None
    def attach(self, pin): self.pwm = PWM(Pin(int(pin)), freq=50)
    def write(self, angle):
        if self.pwm is None: return
        a = max(0, min(180, float(angle)))
        duty_us = 500 + (a / 180.0) * 2000
        self.pwm.duty_u16(int((duty_us / 20000.0) * 65535))
`;

const INLINE_ARDUINO_RUNTIME = `# --- Arduino Compatibility Runtime Helpers ---
_start_ticks_ms = time.ticks_ms()
_start_ticks_us = time.ticks_us()
_pin_cache = {}
_pwm_cache = {}
_adc_cache = {}
_serial_poll = uselect.poll()
_serial_poll.register(sys.stdin, uselect.POLLIN)
_serial2 = None

def millis(): return time.ticks_diff(time.ticks_ms(), _start_ticks_ms)
def micros(): return time.ticks_diff(time.ticks_us(), _start_ticks_us)
def delay(ms): time.sleep_ms(int(ms))
def delayMicroseconds(us): time.sleep_us(int(us))

def pinMode(pin, mode):
    p = int(pin)
    if mode == 1:
        _pin_cache[p] = Pin(p, Pin.OUT)
    elif mode == 2:
        _pin_cache[p] = Pin(p, Pin.IN, Pin.PULL_UP)
    else:
        _pin_cache[p] = Pin(p, Pin.IN)

def digitalWrite(pin, val):
    p = int(pin)
    if p not in _pin_cache: _pin_cache[p] = Pin(p, Pin.OUT)
    _pin_cache[p].value(1 if val else 0)

def digitalRead(pin):
    p = int(pin)
    if p not in _pin_cache: _pin_cache[p] = Pin(p, Pin.IN)
    return _pin_cache[p].value()

def analogRead(pin):
    p = int(pin)
    if p not in _adc_cache:
        a = ADC(Pin(p))
        a.atten(ADC.ATTN_11DB)
        _adc_cache[p] = a
    return _adc_cache[p].read()

def analogWrite(pin, val):
    p = int(pin)
    if p not in _pwm_cache: _pwm_cache[p] = PWM(Pin(p), freq=1000)
    v = max(0, min(255, int(val)))
    _pwm_cache[p].duty_u16(int((v / 255.0) * 65535))

def tone(pin, freq, duration_ms=0):
    p = int(pin)
    if p not in _pwm_cache: _pwm_cache[p] = PWM(Pin(p), freq=max(20, int(freq)))
    _pwm_cache[p].freq(max(20, int(freq)))
    _pwm_cache[p].duty_u16(32768)
    if duration_ms > 0:
        time.sleep_ms(int(duration_ms))
        _pwm_cache[p].duty_u16(0)

def noTone(pin):
    p = int(pin)
    if p in _pwm_cache: _pwm_cache[p].duty_u16(0)

def pulseIn(pin, state=1, timeout_us=30000):
    p = int(pin)
    if p not in _pin_cache: _pin_cache[p] = Pin(p, Pin.IN)
    res = time_pulse_us(_pin_cache[p], 1 if state else 0, int(timeout_us))
    return max(0, res)

def arduino_map(x, in_min, in_max, out_min, out_max):
    return int((x - in_min) * (out_max - out_min) / (in_max - in_min) + out_min) if in_max != in_min else out_min

def constrain(x, a, b): return max(a, min(b, x))

class _UsbSerialHelper:
    def begin(self, baud=115200): pass
    def print(self, *vals): sys.stdout.write(''.join(str(v) for v in vals))
    def println(self, *vals): print(''.join(str(v) for v in vals))
    def available(self): return 1 if _serial_poll.poll(0) else 0
    def read(self): return ord(sys.stdin.read(1)) if self.available() else -1
    def readStringUntil(self, sep='\\n'):
        if not self.available(): return ''
        line = sys.stdin.readline()
        return line.rstrip('\\r\\n') if line else ''

Serial = _UsbSerialHelper()

class _Uart2Helper:
    def __init__(self): self.uart = None
    def begin(self, baud=115200, config=None, rx=16, tx=17):
        self.uart = UART(2, baudrate=int(baud), rx=int(rx), tx=int(tx))
    def print(self, *vals):
        if self.uart: self.uart.write(''.join(str(v) for v in vals))
    def println(self, *vals):
        if self.uart: self.uart.write(''.join(str(v) for v in vals) + '\\n')
    def available(self):
        return self.uart.any() if self.uart else 0
    def read(self):
        if not self.uart or not self.uart.any(): return -1
        b = self.uart.read(1)
        return b[0] if b else -1
    def readStringUntil(self, sep='\\n'):
        if not self.uart or not self.uart.any(): return ''
        raw = self.uart.readline()
        if not raw: return ''
        try: return raw.decode('utf-8', 'ignore').rstrip('\\r\\n')
        except Exception: return ''

Serial2 = _Uart2Helper()
OUTPUT = 1
INPUT = 0
INPUT_PULLUP = 2
HIGH = 1
LOW = 0
WL_CONNECTED = 3
SERIAL_8N1 = 0
`;

function stripCommentsAndExtractDirectives(source: string): {
  includes: string[];
  defines: Array<{ name: string; value: string }>;
  cleanCode: string;
} {
  const includes: string[] = [];
  const defines: Array<{ name: string; value: string }> = [];

  // Remove /* ... */ block comments outside string literals
  const withoutBlock = source.replace(/\/\*[\s\S]*?\*\//g, '');
  const lines = withoutBlock.split(/\r?\n/);
  const keptLines: string[] = [];

  for (const rawLine of lines) {
    // Strip // line comments safely (respecting quotes)
    let inSingle = false;
    let inDouble = false;
    let cutIdx = -1;
    for (let i = 0; i < rawLine.length; i++) {
      const ch = rawLine[i];
      const prev = i > 0 ? rawLine[i - 1] : '';
      if (ch === "'" && !inDouble && prev !== '\\') inSingle = !inSingle;
      else if (ch === '"' && !inSingle && prev !== '\\') inDouble = !inDouble;
      else if (ch === '/' && rawLine[i + 1] === '/' && !inSingle && !inDouble) {
        cutIdx = i;
        break;
      }
    }
    const noComment = (cutIdx >= 0 ? rawLine.slice(0, cutIdx) : rawLine).trim();
    if (!noComment) continue;

    const incMatch = noComment.match(/^#include\s*[<"]([^>"]+)[>"]/);
    if (incMatch) {
      includes.push(incMatch[1]);
      continue;
    }

    const defMatch = noComment.match(/^#define\s+([A-Za-z_]\w*)\s+(.+)$/);
    if (defMatch) {
      defines.push({ name: defMatch[1], value: defMatch[2].trim() });
      continue;
    }

    if (noComment.startsWith('#')) {
      continue;
    }
    keptLines.push(noComment);
  }

  return { includes, defines, cleanCode: keptLines.join('\n') };
}

function translateExpression(expr: string): string {
  let out = expr.trim();

  // Protect strings while rewriting C++ operators
  const strings: string[] = [];
  out = out.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, (m) => {
    const idx = strings.length;
    strings.push(m);
    return `__STR_${idx}__`;
  });

  out = out
    .replace(/\btrue\b/g, 'True')
    .replace(/\bfalse\b/g, 'False')
    .replace(/\bNULL\b|\bnullptr\b/g, 'None')
    .replace(/&&/g, ' and ')
    .replace(/\|\|/g, ' or ')
    .replace(/!([^=])/g, 'not $1')
    .replace(/\bString\s*\(/g, 'str(')
    .replace(/\bmap\s*\(/g, 'arduino_map(')
    .replace(/\babs\s*\(/g, 'abs(')
    .replace(/\bsqrt\s*\(/g, 'math.sqrt(')
    .replace(/\bpow\s*\(/g, 'pow(')
    .replace(/(\w+)\.toInt\(\)/g, 'int($1)')
    .replace(/(\w+)\.toFloat\(\)/g, 'float($1)')
    .replace(/(\w+)\.trim\(\)/g, '$1 = $1.strip()')
    .replace(/(\w+)\.length\(\)/g, 'len($1)')
    .replace(/(\w+)\.startsWith\(([^)]+)\)/g, '$1.startswith($2)')
    .replace(/(\w+)\.equals\(([^)]+)\)/g, '($1 == $2)')
    .replace(/(\w+)\.indexOf\(([^)]+)\)/g, '$1.find($2)')
    .replace(/random\s*\(\s*([^,)]+)\s*,\s*([^)]+)\s*\)/g, 'random.randint(int($1), max(int($1), int($2) - 1))')
    .replace(/random\s*\(\s*([^,)]+)\s*\)/g, 'random.randint(0, max(0, int($1) - 1))')
    .replace(/\+\+/g, ' += 1')
    .replace(/--/g, ' -= 1');

  // Restore string literals
  out = out.replace(/__STR_(\d+)__/g, (_, i) => strings[Number(i)] ?? '""');
  return out;
}

function splitTopLevelArgs(argStr: string): string[] {
  const args: string[] = [];
  let cur = '';
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < argStr.length; i++) {
    const ch = argStr[i];
    const prev = i > 0 ? argStr[i - 1] : '';
    if (ch === "'" && !inDouble && prev !== '\\') inSingle = !inSingle;
    else if (ch === '"' && !inSingle && prev !== '\\') inDouble = !inDouble;
    else if (!inSingle && !inDouble) {
      if (ch === '(' || ch === '[' || ch === '{') depth++;
      else if (ch === ')' || ch === ']' || ch === '}') depth--;
      else if (ch === ',' && depth === 0) {
        if (cur.trim()) args.push(cur.trim());
        cur = '';
        continue;
      }
    }
    cur += ch;
  }
  if (cur.trim()) args.push(cur.trim());
  return args;
}

function translateStatement(raw: string): string {
  const stmt = raw.replace(/;+$/, '').trim();
  if (!stmt) return '';

  // Handle C++ standalone x.trim()
  const trimMatch = stmt.match(/^([A-Za-z_]\w*)\.trim\(\)$/);
  if (trimMatch) {
    return `${trimMatch[1]} = ${trimMatch[1]}.strip()`;
  }

  // Handle variable declarations like: const int x = 5, const char* s = "hi", String name = "", int arr[] = {1,2}
  const typePrefix = /^(?:const\s+|static\s+|volatile\s+|unsigned\s+)*(?:int|long|float|double|bool|boolean|byte|uint8_t|uint16_t|uint32_t|int32_t|char\s*\*|String)\s+(.+)$/;
  const declMatch = stmt.match(typePrefix);
  if (declMatch) {
    const rest = declMatch[1].trim();
    const arrMatch = rest.match(/^([A-Za-z_]\w*)\s*\[\s*\d*\s*\]\s*=\s*\{([\s\S]+)\}$/);
    if (arrMatch) {
      return `${arrMatch[1]} = [${translateExpression(arrMatch[2])}]`;
    }
    const eqMatch = rest.match(/^([A-Za-z_]\w*)\s*=\s*([\s\S]+)$/);
    if (eqMatch) {
      return `${eqMatch[1]} = ${translateExpression(eqMatch[2])}`;
    }
    const uninitMatch = rest.match(/^([A-Za-z_]\w*)$/);
    if (uninitMatch) {
      return `${uninitMatch[1]} = 0`;
    }
  }

  // Library constructors: LiquidCrystal_I2C lcd(0x27, 16, 2);
  const lcdMatch = stmt.match(/^LiquidCrystal_I2C\s+([A-Za-z_]\w*)\s*\(([^)]*)\)$/);
  if (lcdMatch) {
    return `${lcdMatch[1]} = _AjeLcdI2C(${translateExpression(lcdMatch[2])})`;
  }

  // TFT_eSPI tft = TFT_eSPI(); or TFT_eSPI tft;
  const tftEspiMatch = stmt.match(/^(?:TFT_eSPI|Adafruit_ST7735)\s+([A-Za-z_]\w*)(?:\s*=\s*TFT_eSPI\([^)]*\)|\s*\([^)]*\))?$/);
  if (tftEspiMatch) {
    return `${tftEspiMatch[1]} = _AjeST7735()`;
  }

  // Servo s;
  const servoMatch = stmt.match(/^(?:ESP32)?Servo\s+([A-Za-z_]\w*)$/);
  if (servoMatch) {
    return `${servoMatch[1]} = _AjeServo()`;
  }

  // DHT dht(pin, DHT11/DHT22)
  const dhtMatch = stmt.match(/^DHT\s+([A-Za-z_]\w*)\s*\(\s*([^,]+)\s*,\s*([^)]+)\s*\)$/);
  if (dhtMatch) {
    const cls = /11/.test(dhtMatch[3]) ? 'DHT11' : 'DHT22';
    return `${dhtMatch[1]} = dht.${cls}(Pin(int(${translateExpression(dhtMatch[2])})))`;
  }

  // Adafruit_NeoPixel strip(count, pin, ...)
  const neoMatch = stmt.match(/^Adafruit_NeoPixel\s+([A-Za-z_]\w*)\s*\(([^)]+)\)$/);
  if (neoMatch) {
    const args = splitTopLevelArgs(neoMatch[2]);
    const count = translateExpression(args[0] || '8');
    const pin = translateExpression(args[1] || '4');
    return `${neoMatch[1]} = neopixel.NeoPixel(Pin(int(${pin})), int(${count}))`;
  }

  // Standalone x++ / x--
  const incMatch = stmt.match(/^([A-Za-z_]\w*)\s*\+\+$/);
  if (incMatch) return `${incMatch[1]} += 1`;
  const decMatch = stmt.match(/^([A-Za-z_]\w*)\s*--$/);
  if (decMatch) return `${decMatch[1]} -= 1`;

  if (stmt === 'break' || stmt === 'continue' || stmt === 'return') {
    return stmt;
  }
  if (stmt.startsWith('return ')) {
    return `return ${translateExpression(stmt.slice(7))}`;
  }

  return translateExpression(stmt);
}

interface ParsedBlockNode {
  type: 'stmt' | 'func' | 'if' | 'elseIf' | 'else' | 'while' | 'for';
  header?: string;
  body?: ParsedBlockNode[];
  stmt?: string;
}

function parseCppBlocks(code: string): ParsedBlockNode[] {
  let pos = 0;
  const len = code.length;

  function parseList(stopAtBrace: boolean): ParsedBlockNode[] {
    const nodes: ParsedBlockNode[] = [];
    let buf = '';

    const flushStmt = () => {
      const trimmed = buf.trim();
      if (trimmed) nodes.push({ type: 'stmt', stmt: trimmed });
      buf = '';
    };

    while (pos < len) {
      const ch = code[pos];

      if (ch === '"' || ch === "'") {
        const quote = ch;
        buf += ch;
        pos++;
        while (pos < len) {
          const c = code[pos];
          buf += c;
          pos++;
          if (c === '\\' && pos < len) {
            buf += code[pos];
            pos++;
          } else if (c === quote) {
            break;
          }
        }
        continue;
      }

      if (stopAtBrace && ch === '}') {
        flushStmt();
        pos++;
        return nodes;
      }

      if (ch === ';') {
        pos++;
        flushStmt();
        continue;
      }

      if (ch === '{') {
        const header = buf.trim();
        buf = '';
        pos++; // consume '{'
        const body = parseList(true);

        if (/^if\s*\(/.test(header)) {
          nodes.push({ type: 'if', header, body });
        } else if (/^else\s+if\s*\(/.test(header)) {
          nodes.push({ type: 'elseIf', header, body });
        } else if (/^else\b/.test(header)) {
          nodes.push({ type: 'else', body });
        } else if (/^while\s*\(/.test(header)) {
          nodes.push({ type: 'while', header, body });
        } else if (/^for\s*\(/.test(header)) {
          nodes.push({ type: 'for', header, body });
        } else if (/\)\s*$/.test(header)) {
          nodes.push({ type: 'func', header, body });
        } else if (header.includes('=') && body.every((b) => b.type === 'stmt')) {
          // Array initializer fallback
          nodes.push({ type: 'stmt', stmt: `${header} { ${body.map((b) => b.stmt).join(', ')} }` });
        } else {
          nodes.push(...body);
        }
        continue;
      }

      buf += ch;
      pos++;
    }

    flushStmt();
    return nodes;
  }

  return parseList(false);
}

function parseForHeader(header: string): { headLine: string } {
  const innerMatch = header.match(/^for\s*\(([\s\S]*)\)$/);
  if (!innerMatch) return { headLine: `while True: # ${header}` };
  const parts = innerMatch[1].split(';').map((s) => s.trim());
  if (parts.length !== 3) return { headLine: `while True: # ${header}` };

  const init = parts[0].replace(/^(?:int|long|uint\d+_t|size_t)\s+/, '').trim();
  const initMatch = init.match(/^([A-Za-z_]\w*)\s*=\s*(.+)$/);
  const cond = parts[1];
  const step = parts[2].trim();

  if (initMatch) {
    const varName = initMatch[1];
    const startExpr = translateExpression(initMatch[2]);
    const ltMatch = cond.match(new RegExp(`^${varName}\\s*<\\s*(.+)$`));
    const lteMatch = cond.match(new RegExp(`^${varName}\\s*<=\\s*(.+)$`));
    const gtMatch = cond.match(new RegExp(`^${varName}\\s*>\\s*(.+)$`));

    if (ltMatch && (step === `${varName}++` || step === `++${varName}` || step === `${varName} += 1`)) {
      return { headLine: `for ${varName} in range(int(${startExpr}), int(${translateExpression(ltMatch[1])})):` };
    }
    if (lteMatch && (step === `${varName}++` || step === `++${varName}` || step === `${varName} += 1`)) {
      return { headLine: `for ${varName} in range(int(${startExpr}), int(${translateExpression(lteMatch[1])}) + 1):` };
    }
    if (gtMatch && (step === `${varName}--` || step === `--${varName}` || step === `${varName} -= 1`)) {
      return { headLine: `for ${varName} in range(int(${startExpr}), int(${translateExpression(gtMatch[1])}), -1):` };
    }
  }

  return { headLine: `while ${translateExpression(cond || 'True')}:` };
}

function extractBalancedParenContent(header: string, keywordRegex: RegExp): string {
  const m = header.match(keywordRegex);
  if (!m) return 'True';
  const startIdx = (m.index ?? 0) + m[0].length - 1;
  let depth = 0;
  for (let i = startIdx; i < header.length; i++) {
    if (header[i] === '(') depth++;
    else if (header[i] === ')') {
      depth--;
      if (depth === 0) return header.slice(startIdx + 1, i);
    }
  }
  return header;
}

export function convertArduinoToMicropython(
  sourceCode: string,
  tftPins: St7735PinConfig = DEFAULT_ST7735_PINS
): ConversionResult {
  const { includes, defines, cleanCode } = stripCommentsAndExtractDirectives(sourceCode);
  const convertedLibraries: string[] = [];
  const warnings: string[] = [];
  const usedHardware: string[] = [];

  const usesTft =
    includes.some((i) => /TFT_eSPI|Adafruit_ST7735/i.test(i)) ||
    /\b(?:TFT_eSPI|Adafruit_ST7735)\b/.test(cleanCode);
  const usesLcd =
    includes.some((i) => /LiquidCrystal_I2C/i.test(i)) ||
    /\bLiquidCrystal_I2C\b/.test(cleanCode);
  const usesServo =
    includes.some((i) => /Servo/i.test(i)) || /\b(?:ESP32)?Servo\b/.test(cleanCode);
  const usesDht = includes.some((i) => /DHT/i.test(i)) || /\bDHT\b/.test(cleanCode);
  const usesNeo =
    includes.some((i) => /NeoPixel/i.test(i)) || /\bAdafruit_NeoPixel\b/.test(cleanCode);
  const usesWifi =
    includes.some((i) => /WiFi/i.test(i)) || /\bWiFi\./.test(cleanCode);
  const usesSerial2 = /\bSerial2\b/.test(cleanCode);
  const usesI2c = includes.some((i) => /Wire\.h/i.test(i)) || /\bWire\./.test(cleanCode) || usesLcd;

  if (usesTft) {
    convertedLibraries.push('ST7735 1.8" SPI TFT (inline driver)');
    usedHardware.push('SPI TFT Display');
  }
  if (usesLcd) {
    convertedLibraries.push('LiquidCrystal_I2C (inline driver)');
    usedHardware.push('I2C 16x2 LCD');
  }
  if (usesServo) {
    convertedLibraries.push('Servo (50 Hz PWM helper)');
    usedHardware.push('Servo PWM');
  }
  if (usesDht) {
    convertedLibraries.push('DHT11/22 (built-in dht)');
    usedHardware.push('DHT Sensor');
  }
  if (usesNeo) {
    convertedLibraries.push('NeoPixel (built-in neopixel)');
    usedHardware.push('NeoPixel RGB');
  }
  if (usesWifi) {
    convertedLibraries.push('WiFi (network.WLAN)');
    usedHardware.push('Wi-Fi');
  }
  if (usesSerial2) {
    convertedLibraries.push('Dual ESP32 Serial2 (UART 2)');
    usedHardware.push('UART2 TX17/RX16');
  }

  for (const inc of includes) {
    if (/BluetoothSerial|BLEDevice|BluetoothA2DP|ESPAsyncWebServer|SPIFFS|LittleFS|SD\.h/i.test(inc)) {
      warnings.push(
        `Library <${inc}> uses C++ ESP-IDF internals. Simple sketches convert, while full BLE/TFT_eSPI firmware like St. Joseph ESP v17 is best flashed as a compiled .bin in the Web Flasher tab.`
      );
    }
  }
  if (/TFT_eSPI/.test(cleanCode) && /pushSprite|createSprite|drawSmooth|loadFont/.test(cleanCode)) {
    warnings.push(
      'Detected advanced TFT_eSPI sprite/font calls. Basic TFT rectangles, lines, and text convert automatically; for full sprites/fonts, export .bin and use the Web Flasher.'
    );
  }

  const ast = parseCppBlocks(cleanCode);
  const globalDecls: string[] = [];
  const funcNodes: ParsedBlockNode[] = [];

  for (const node of ast) {
    if (node.type === 'func') {
      funcNodes.push(node);
    } else if (node.type === 'stmt' && node.stmt) {
      globalDecls.push(translateStatement(node.stmt));
    }
  }

  // Track global variable names assigned outside functions so MicroPython functions can declare `global x`
  const globalVarNames = new Set<string>();
  for (const def of defines) globalVarNames.add(def.name);
  for (const decl of globalDecls) {
    const m = decl.match(/^([A-Za-z_]\w*)\s*=/);
    if (m) globalVarNames.add(m[1]);
  }

  const emitBody = (nodes: ParsedBlockNode[], indentLevel: number): string[] => {
    const pad = '    '.repeat(indentLevel);
    const out: string[] = [];
    for (const n of nodes) {
      if (n.type === 'stmt' && n.stmt) {
        let pyLine = translateStatement(n.stmt);
        if (usesWifi && /WiFi\.begin\(([^)]+)\)/.test(pyLine)) {
          const m = pyLine.match(/WiFi\.begin\(([^)]+)\)/);
          if (m) {
            out.push(`${pad}_wlan.active(True)`);
            out.push(`${pad}_wlan.connect(${m[1]})`);
            continue;
          }
        }
        if (usesWifi) {
          pyLine = pyLine
            .replace(/WiFi\.status\(\)/g, '(WL_CONNECTED if _wlan.isconnected() else 0)')
            .replace(/WiFi\.localIP\(\)/g, '_wlan.ifconfig()[0]')
            .replace(/WiFi\.RSSI\(\)/g, "_wlan.status('rssi')");
        }
        if (pyLine) out.push(`${pad}${pyLine}`);
      } else if (n.type === 'if') {
        let cond = translateExpression(extractBalancedParenContent(n.header || '', /if\s*\(/));
        if (usesWifi) cond = cond.replace(/WiFi\.status\(\)/g, '(WL_CONNECTED if _wlan.isconnected() else 0)');
        out.push(`${pad}if ${cond}:`);
        const inner = emitBody(n.body || [], indentLevel + 1);
        out.push(...(inner.length ? inner : [`${pad}    pass`]));
      } else if (n.type === 'elseIf') {
        let cond = translateExpression(extractBalancedParenContent(n.header || '', /else\s+if\s*\(/));
        if (usesWifi) cond = cond.replace(/WiFi\.status\(\)/g, '(WL_CONNECTED if _wlan.isconnected() else 0)');
        out.push(`${pad}elif ${cond}:`);
        const inner = emitBody(n.body || [], indentLevel + 1);
        out.push(...(inner.length ? inner : [`${pad}    pass`]));
      } else if (n.type === 'else') {
        out.push(`${pad}else:`);
        const inner = emitBody(n.body || [], indentLevel + 1);
        out.push(...(inner.length ? inner : [`${pad}    pass`]));
      } else if (n.type === 'while') {
        let cond = translateExpression(extractBalancedParenContent(n.header || '', /while\s*\(/));
        if (usesWifi) cond = cond.replace(/WiFi\.status\(\)/g, '(WL_CONNECTED if _wlan.isconnected() else 0)');
        out.push(`${pad}while ${cond}:`);
        const inner = emitBody(n.body || [], indentLevel + 1);
        out.push(...(inner.length ? inner : [`${pad}    pass`]));
      } else if (n.type === 'for') {
        const { headLine } = parseForHeader(n.header || '');
        out.push(`${pad}${headLine}`);
        const inner = emitBody(n.body || [], indentLevel + 1);
        out.push(...(inner.length ? inner : [`${pad}    pass`]));
      }
    }
    return out;
  };

  const parts: string[] = [];
  parts.push('# Auto-converted from Arduino C++ for ESP32 MicroPython');
  parts.push('# Generated by Aaron Joseph Electronics — C++ to MicroPython Studio');
  parts.push('from machine import Pin, PWM, ADC, UART, time_pulse_us');
  if (usesTft) parts[parts.length - 1] += ', SPI';
  if (usesI2c) parts[parts.length - 1] += ', I2C';
  parts.push('import time, sys, uselect, math, random');
  if (usesDht) parts.push('import dht');
  if (usesNeo) parts.push('import neopixel');
  if (usesWifi) parts.push('import network');
  parts.push('');
  parts.push(INLINE_ARDUINO_RUNTIME);

  if (usesWifi) {
    parts.push('_wlan = network.WLAN(network.STA_IF)');
    parts.push('');
  }
  if (usesTft) parts.push(INLINE_MIN_ST7735_TEMPLATE(tftPins));
  if (usesLcd) parts.push(INLINE_LCD_DRIVER);
  if (usesServo) parts.push(INLINE_SERVO_DRIVER);

  if (defines.length > 0) {
    parts.push('# --- #define constants ---');
    for (const d of defines) {
      parts.push(`${d.name} = ${translateExpression(d.value)}`);
    }
    parts.push('');
  }

  if (globalDecls.length > 0) {
    parts.push('# --- Global variables & hardware objects ---');
    for (const g of globalDecls) {
      parts.push(g);
    }
    parts.push('');
  }

  let hasSetup = false;
  let hasLoop = false;

  for (const fn of funcNodes) {
    const sigMatch = (fn.header || '').match(/([A-Za-z_]\w*)\s*\(([^)]*)\)\s*$/);
    if (!sigMatch) continue;
    const fnName = sigMatch[1];
    if (fnName === 'setup') hasSetup = true;
    if (fnName === 'loop') hasLoop = true;

    const rawParams = splitTopLevelArgs(sigMatch[2]);
    const cleanParams = rawParams
      .filter((p) => p && p !== 'void')
      .map((p) => {
        const words = p.trim().split(/\s+/);
        return words[words.length - 1].replace(/[*&[\]]/g, '');
      });

    parts.push(`def ${fnName}(${cleanParams.join(', ')}):`);
    const bodyLines = emitBody(fn.body || [], 1);

    // Emit `global ...` for globals modified inside this function
    const assignedLocals = new Set<string>();
    for (const line of bodyLines) {
      const m = line.match(/^\s+([A-Za-z_]\w*)\s*(?:\+|-|\*|\/)?=/);
      if (m && globalVarNames.has(m[1])) {
        assignedLocals.add(m[1]);
      }
    }
    if (assignedLocals.size > 0) {
      parts.push(`    global ${Array.from(assignedLocals).join(', ')}`);
    }

    if (bodyLines.length > 0) {
      parts.push(...bodyLines);
    } else {
      parts.push('    pass');
    }
    parts.push('');
  }

  parts.push('# --- Main Runner ---');
  if (hasSetup) {
    parts.push('setup()');
  }
  if (hasLoop) {
    parts.push('while True:');
    parts.push('    loop()');
  }

  return {
    pythonCode: parts.join('\n').trim() + '\n',
    convertedLibraries,
    warnings,
    usedHardware,
  };
}
