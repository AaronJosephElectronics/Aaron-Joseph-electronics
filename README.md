# Aaron Joseph Electronics — St. Joseph ESP

[![Project: St. Joseph ESP](https://img.shields.io/badge/Aaron%20Joseph%20Electronics-St.%20Joseph%20ESP-075985?style=for-the-badge)](https://ais-pre-7khq2no5rbb6mqdnysdxnd-719585603636.asia-northeast1.run.app)
[![Live Website](https://img.shields.io/badge/Website-Visit%20App-0F172A?style=for-the-badge)](https://ais-pre-7khq2no5rbb6mqdnysdxnd-719585603636.asia-northeast1.run.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

Personal electronics engineering platform by **Aaron Joseph Electronics (AJE)**.  
**St. Joseph ESP** is an original hardware project (not an Espressif product)—a programmable handheld ESP32 enclosure with a built-in screen, keypad, and joystick ready to program and control external electronics.

### 🪙 Two Sides of One Coin (Hardware + Website)
Unlike standalone electronics projects, **St. Joseph ESP** and the **Aaron Joseph Electronics** website depend directly on each other—every version of St. Joseph ESP needs the website to unlock its full capabilities in a simple, easy-to-use interface (USB/BLE/Wi-Fi Serial Hubs, live News & Weather feeds pushed straight to the 1.8" screen, interactive simulator, GPIO/LED control demos, calculators, and companion tools).

---

## 🌐 Website Links

* **Preview App (AI Studio Share):**  
  👉 [https://ais-pre-7khq2no5rbb6mqdnysdxnd-719585603636.asia-northeast1.run.app](https://ais-pre-7khq2no5rbb6mqdnysdxnd-719585603636.asia-northeast1.run.app)

---

## 📟 What is St. Joseph ESP?

**St. Joseph ESP** is a custom handheld/pocket microcontroller project built inside a plastic enclosure so the screen and controls are already wired and ready—like a programmable mini phone for electronics projects:

* **Built-in Display & Controls:**
  * **1.8" ST7735 Color TFT Display** (`160×128`, SPI)
  * **4×4 Membrane Keypad** for numbers, menus, pin toggling, and shortcuts
  * **KY-023 2-Axis Analog Joystick** + push button for games and navigation
* **Latest Hardware — St. Joseph ESP V17:**
  * Upgraded to **2× NodeMCU-32S** boards inside the enclosure
  * **16 exposed GPIOs** broken out so you can directly connect and control LEDs, relays, sensors, motors, and external modules
* **Also Included in This Web Platform:**
  * **Port City 2:** Full 3D raycast story/exploration game playable in browser (Keyboard & Mouse or Touch) and designed for the ST7735 display
  * **St joseph LED:** Phone-first LED strip controller demo (WS2812B, SK6812, WS2813, WS2811, APA102) with pre-flash wiring tests, external 5V safety alerts, USB/OTA upload flow, and Pattern Maker + Custom Code / AI Prompt
  * **Weather Station:** Live city weather (defaulting to Mundur, Thrissur, Kerala, India), live ESP32 Serial JSON sensor streaming, wiring pinouts, and Arduino sketch
  * **Device Hubs & Live News Wire:** Connect boards over USB Serial, BLE, or Wi-Fi and push live local/national/world headlines straight to the ESP32 TFT screen
  * **Calculators & Example Codes:** Everyday electronics calculators, SI unit converters, starter sketches, and simulator tools

---

## 🛠️ Core Enclosure Wiring Reference

| Component | Pin | ESP32 GPIO | Description |
|---|---|---|---|
| **ST7735 TFT** | VCC, BLK | `3V3` | 3.3V Logic & Backlight |
| **ST7735 TFT** | GND | `GND` | Common Ground |
| **ST7735 TFT** | SCK | `GPIO18` | Hardware SPI Clock |
| **ST7735 TFT** | MOSI | `GPIO23` | Hardware SPI Data |
| **ST7735 TFT** | CS | `GPIO4` | Chip Select |
| **ST7735 TFT** | DC | `GPIO16` | Data / Command |
| **ST7735 TFT** | RST | `GPIO17` | Hardware Reset |
| **4×4 Keypad** | R1–R4 | `GPIO32`, `GPIO33`, `GPIO21`, `GPIO22` | Row Scanning Pins |
| **4×4 Keypad** | C1–C4 | `GPIO13`, `GPIO14`, `GPIO25`, `GPIO26` | Column Sense Pins |
| **KY-023 Joystick** | VCC | `3V3` | Safe 3.3V supply |
| **KY-023 Joystick** | GND | `GND` | Common Ground |
| **KY-023 Joystick** | VRX, VRY, SW | `GPIO34`, `GPIO35`, `GPIO27` | Analog Axes & Button |
| **V17 GPIO Expansion** | 16× Breakout | `NodeMCU-32S #2` | 16 Exposed GPIOs for external modules |

---

## 🚀 Running Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## 📦 Building for Production (e.g. Render)

```bash
npm install && npm run build
npm start
```

Set `NODE_ENV=production` and `NODE_VERSION=22.24.0` in your host environment variables.

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

© 2026 Aaron Joseph Electronics (AJE). All rights reserved.
