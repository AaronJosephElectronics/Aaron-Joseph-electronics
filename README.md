# Aaron Joseph Electronics — St. Joseph ESP

[![St. Joseph ESP](https://img.shields.io/badge/Aaron%20Joseph%20Electronics-St.%20Joseph%20ESP-orange?style=for-the-badge&logo=espressif)](https://ais-pre-7khq2no5rbb6mqdnysdxnd-719585603636.asia-northeast1.run.app)
[![Live Website](https://img.shields.io/badge/Live%20Website-Visit%20App-blue?style=for-the-badge&logo=googlechrome)](https://ais-pre-7khq2no5rbb6mqdnysdxnd-719585603636.asia-northeast1.run.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

Official open-source repository and companion web platform for the **St. Joseph ESP** smart variable DC benchtop power supply, ESP32 DevKit v1 firmware, analog circuit benchmark simulator, and the **Port City 2** embedded exploration game by Aaron Joseph Electronics (AJE).

---

## 🌐 Live Website Links

You can access and test the full interactive web application directly in your browser:

* **Official St. Joseph ESP Website (Live App):**  
  👉 [https://ais-pre-7khq2no5rbb6mqdnysdxnd-719585603636.asia-northeast1.run.app](https://ais-pre-7khq2no5rbb6mqdnysdxnd-719585603636.asia-northeast1.run.app)

* **Development Preview Link:**  
  👉 [https://ais-dev-7khq2no5rbb6mqdnysdxnd-719585603636.asia-northeast1.run.app](https://ais-dev-7khq2no5rbb6mqdnysdxnd-719585603636.asia-northeast1.run.app)

* **GitHub Repository:**  
  👉 [https://github.com/aaronjoseph-electronics/st-joseph-esp](https://github.com/aaronjoseph-electronics/st-joseph-esp)

---

## ⚡ What is St. Joseph ESP?

**St. Joseph ESP** is a DIY programmable benchtop DC power supply controller designed around an **ESP32 DevKit v1 (30-pin)** microcontroller. It combines high-precision voltage/current regulation with physical controls and wireless telemetry:

1. **Precision Regulation**: Set output from **0.5 V to 30.0 V** with current limiting from **0.1 A to 5.0 A** (150 W peak power).
2. **On-Chassis Controls**: 
   - **4×4 Matrix Keypad**: Direct decimal numerical entry (`V-SET`, `I-LIM`), fast presets, and emergency cutoff (`0` / STOP).
   - **KY-023 2-Axis Joystick**: Incremental voltage/current fine-tuning, lift floor navigation, and game control.
   - **ST7735 1.8" Color TFT Display**: High-contrast real-time telemetry screen (160×128, 16-bit RGB565).
3. **Hardware Protection**:
   - **GPIO19 Relay Cutoff**: Fast tripping for over-voltage (>24.0 V threshold) and over-current conditions.
   - **ACS712 Current Sensing**: Real-time current sensing on GPIO39 (zeroed offset calibration).
   - **Resistor Divider**: Precision voltage sensing on GPIO36 with 11:1 attenuation.
4. **Wireless BLE Companion Link**:
   - Web Bluetooth GATT telemetry stream (10 Hz) reporting live voltage, current, power, and heatsink temperature.
5. **Interactive C++ Code Testing Sandbox**:
   - In-browser Arduino C++ compiler and execution runtime simulating real hardware pins, scanKey(), analogRead(), ST7735 graphics, and Serial Monitor.
6. **Port City 2 Embedded Game**:
   - Full 3D perspective exploration story game designed for ESP32 and ST7735 display with car driving, hotel exploration, and joystick navigation.

---

## 🛠️ Hardware Wiring Map

| Component | Pin | ESP32 GPIO | Description |
|---|---|---|---|
| **ST7735 TFT** | VCC, BLK | `3V3` | 3.3V Logic & Backlight |
| **ST7735 TFT** | GND | `GND` | Common Ground |
| **ST7735 TFT** | SCK | `GPIO18` | Hardware SPI Clock |
| **ST7735 TFT** | MOSI | `GPIO23` | Hardware SPI Data |
| **ST7735 TFT** | CS | `GPIO4` | Chip Select |
| **ST7735 TFT** | DC | `GPIO16` | Data / Command |
| **ST7735 TFT** | RST | `GPIO17` | Hardware Reset |
| **4×4 Keypad** | R1, R2, R3, R4 | `GPIO32`, `GPIO33`, `GPIO21`, `GPIO22` | Row Scanning Pins |
| **4×4 Keypad** | C1, C2, C3, C4 | `GPIO13`, `GPIO14`, `GPIO25`, `GPIO26` | Column Sense Pins |
| **KY-023 Joystick** | +5V (VCC) | `3V3` | Safe 3.3V supply (do NOT connect to 5V) |
| **KY-023 Joystick** | GND | `GND` | Common Ground |
| **KY-023 Joystick** | VRX | `GPIO34` | ADC1 Horizontal Position |
| **KY-023 Joystick** | VRY | `GPIO35` | ADC1 Vertical Position |
| **KY-023 Joystick** | SW | `GPIO27` | Push Button (Active LOW) |
| **Relay Module** | IN | `GPIO19` | Output Cutoff Relay Control |
| **Voltage Sensor** | OUT | `GPIO36` (VP) | Voltage Divider (11:1 ratio) |
| **Current Sensor**| OUT | `GPIO39` (VN) | ACS712 Hall-Effect Sensor |
| **Status LED** | Onboard | `GPIO2` | BLE GATT / Activity Indicator |

---

## 🚀 Running the Web Simulator Locally

Clone the repository and run the local development server:

```bash
# Clone the repository
git clone https://github.com/aaronjoseph-electronics/st-joseph-esp.git
cd st-joseph-esp

# Install dependencies
npm install

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📦 Building for Production

```bash
npm run build
npm start
```

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

© 2026 Aaron Joseph Electronics (AJE). All rights reserved.
