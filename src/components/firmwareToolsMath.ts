// 1. ESP32 LEDC PWM frequency vs max bit resolution
export function calcEsp32Ledc(params: {
  clockMhz: 80 | 40;
  freqHz: number;
  bits: number;
}) {
  const fclk = params.clockMhz * 1_000_000;
  const freq = Math.max(1, params.freqHz);
  const maxBitsTheoretical = Math.floor(Math.log2(fclk / freq));
  const maxBitsClamped = Math.max(1, Math.min(20, maxBitsTheoretical));
  const chosenBits = Math.max(1, Math.min(16, Math.round(params.bits)));
  const maxDuty = Math.pow(2, chosenBits) - 1;
  const valid = freq * Math.pow(2, chosenBits) <= fclk;
  const maxFreqForChosenBits = fclk / Math.pow(2, chosenBits);
  return { maxBitsClamped, maxDuty, valid, maxFreqForChosenBits };
}

// 2. ESP32 Deep-Sleep Battery Life Estimator
export function calcEsp32DeepSleep(params: {
  batteryMah: number;
  sleepUa: number;
  wakeMa: number;
  wakeSec: number;
  sleepMin: number;
  selfDischargePctMonth: number;
}) {
  const capMah = Math.max(50, params.batteryMah);
  const sleepMa = Math.max(1, params.sleepUa) / 1000;
  const wakeMa = Math.max(1, params.wakeMa);
  const wakeSec = Math.max(0.1, params.wakeSec);
  const sleepSec = Math.max(1, params.sleepMin * 60);
  const totalSec = wakeSec + sleepSec;

  const avgMa = (wakeMa * wakeSec + sleepMa * sleepSec) / totalSec;
  const idealHours = capMah / avgMa;
  const selfLossPerHourMah = (capMah * (params.selfDischargePctMonth / 100)) / (30 * 24);
  const effectiveHours = (capMah * 0.85) / (avgMa + selfLossPerHourMah);
  const days = effectiveHours / 24;
  const wakeSharePct = ((wakeMa * wakeSec) / (wakeMa * wakeSec + sleepMa * sleepSec)) * 100;

  return { avgMa, wakeSharePct, idealDays: idealHours / 24, effectiveDays: days };
}

// 3. ESP32 Safe Pin / Strapping / ADC2 Checker
export interface Esp32PinWarning {
  gpio: number;
  role: 'Classic ESP32' | 'ESP32-S3';
  inputOnly: boolean;
  strapping: string | null;
  adcChannel: string;
  wifiConflict: boolean;
  safeGeneralIo: boolean;
  note: string;
}

export const ESP32_CLASSIC_PIN_RULES: Record<number, Omit<Esp32PinWarning, 'gpio' | 'role'>> = {
  0: { inputOnly: false, strapping: 'Boot mode (LOW = Download/Flash)', adcChannel: 'ADC2_CH1', wifiConflict: true, safeGeneralIo: false, note: 'Must float/HIGH at boot; avoid heavy pull-downs.' },
  2: { inputOnly: false, strapping: 'Boot strapping (must be LOW/floating to flash)', adcChannel: 'ADC2_CH2', wifiConflict: true, safeGeneralIo: false, note: 'Often tied to onboard blue LED; fails ADC when Wi-Fi is ON.' },
  4: { inputOnly: false, strapping: null, adcChannel: 'ADC2_CH0', wifiConflict: true, safeGeneralIo: true, note: 'Great digital GPIO/PWM; ADC2 blocked during Wi-Fi.' },
  5: { inputOnly: false, strapping: 'Controls SDIO timing (HIGH at boot)', adcChannel: 'None', wifiConflict: false, safeGeneralIo: true, note: 'Safe for SPI CS or LEDs after boot; outputs brief PWM pulse at reset.' },
  12: { inputOnly: false, strapping: 'Flash voltage (HIGH = 1.8V crash on 3.3V flash!)', adcChannel: 'ADC2_CH5', wifiConflict: true, safeGeneralIo: false, note: 'DANGER: pulling HIGH at boot causes brownout/boot loop!' },
  13: { inputOnly: false, strapping: null, adcChannel: 'ADC2_CH4', wifiConflict: true, safeGeneralIo: true, note: 'Good digital/PWM pin; ADC2 blocked when Wi-Fi active.' },
  14: { inputOnly: false, strapping: null, adcChannel: 'ADC2_CH6', wifiConflict: true, safeGeneralIo: true, note: 'Outputs brief PWM glitches during boot.' },
  15: { inputOnly: false, strapping: 'Silences ROM boot log if pulled LOW', adcChannel: 'ADC2_CH3', wifiConflict: true, safeGeneralIo: true, note: 'Safe if no strong pull-down prevents boot.' },
  16: { inputOnly: false, strapping: null, adcChannel: 'None', wifiConflict: false, safeGeneralIo: true, note: 'UART2 RX; avoid on PSRAM modules (WROVER uses GPIO16/17).' },
  17: { inputOnly: false, strapping: null, adcChannel: 'None', wifiConflict: false, safeGeneralIo: true, note: 'UART2 TX; avoid on PSRAM WROVER modules.' },
  18: { inputOnly: false, strapping: null, adcChannel: 'None', wifiConflict: false, safeGeneralIo: true, note: 'Cleanest general GPIO / VSPI SCK.' },
  19: { inputOnly: false, strapping: null, adcChannel: 'None', wifiConflict: false, safeGeneralIo: true, note: 'Cleanest general GPIO / VSPI MISO.' },
  21: { inputOnly: false, strapping: null, adcChannel: 'None', wifiConflict: false, safeGeneralIo: true, note: 'Default I2C SDA — super clean!' },
  22: { inputOnly: false, strapping: null, adcChannel: 'None', wifiConflict: false, safeGeneralIo: true, note: 'Default I2C SCL — super clean!' },
  23: { inputOnly: false, strapping: null, adcChannel: 'None', wifiConflict: false, safeGeneralIo: true, note: 'Cleanest general GPIO / VSPI MOSI.' },
  25: { inputOnly: false, strapping: null, adcChannel: 'ADC2_CH8 / DAC1', wifiConflict: true, safeGeneralIo: true, note: 'True analog DAC1 out; ADC2 disabled with Wi-Fi.' },
  26: { inputOnly: false, strapping: null, adcChannel: 'ADC2_CH9 / DAC2', wifiConflict: true, safeGeneralIo: true, note: 'True analog DAC2 out; ADC2 disabled with Wi-Fi.' },
  27: { inputOnly: false, strapping: null, adcChannel: 'ADC2_CH7', wifiConflict: true, safeGeneralIo: true, note: 'Good digital GPIO; ADC2 disabled during Wi-Fi.' },
  32: { inputOnly: false, strapping: null, adcChannel: 'ADC1_CH4', wifiConflict: false, safeGeneralIo: true, note: 'Best analog ADC pin (ADC1 works with Wi-Fi) & full output.' },
  33: { inputOnly: false, strapping: null, adcChannel: 'ADC1_CH5', wifiConflict: false, safeGeneralIo: true, note: 'Best analog ADC pin (ADC1 works with Wi-Fi) & full output.' },
  34: { inputOnly: true, strapping: null, adcChannel: 'ADC1_CH6', wifiConflict: false, safeGeneralIo: false, note: 'INPUT ONLY! No output driver and NO internal pull-up/down.' },
  35: { inputOnly: true, strapping: null, adcChannel: 'ADC1_CH7', wifiConflict: false, safeGeneralIo: false, note: 'INPUT ONLY! No output driver and NO internal pull-up/down.' },
  36: { inputOnly: true, strapping: null, adcChannel: 'ADC1_CH0 (VP)', wifiConflict: false, safeGeneralIo: false, note: 'INPUT ONLY! Ideal for Wi-Fi-safe analog battery reading.' },
  39: { inputOnly: true, strapping: null, adcChannel: 'ADC1_CH3 (VN)', wifiConflict: false, safeGeneralIo: false, note: 'INPUT ONLY! Ideal for Wi-Fi-safe analog sensors.' },
};

// 5. OLED 16x16 Bitmap -> C byte array (Adafruit_GFX horizontal MSB)
export function bitmapToCArray(pixels: boolean[], width: number, height: number, name: string): string {
  const safeName = name.replace(/[^a-zA-Z0-9_]/g, '_') || 'icon_bmp';
  const bytesPerRow = Math.ceil(width / 8);
  const rows: string[] = [];
  for (let y = 0; y < height; y++) {
    const rowHex: string[] = [];
    for (let bx = 0; bx < bytesPerRow; bx++) {
      let byteVal = 0;
      for (let bit = 0; bit < 8; bit++) {
        const x = bx * 8 + bit;
        if (x < width && pixels[y * width + x]) {
          byteVal |= 1 << (7 - bit);
        }
      }
      rowHex.push(`0x${byteVal.toString(16).toUpperCase().padStart(2, '0')}`);
    }
    rows.push(`  ${rowHex.join(', ')},`);
  }
  return `// ${width}x${height} px for display.drawBitmap(x, y, ${safeName}, ${width}, ${height}, 1)\nconst unsigned char PROGMEM ${safeName}[] = {\n${rows.join('\n')}\n};`;
}

// 6. 2-Point Sensor Curve Linearizer
export function calcLinearCalibration(x1: number, y1: number, x2: number, y2: number, testX: number) {
  const dx = x2 - x1;
  const slope = Math.abs(dx) > 1e-9 ? (y2 - y1) / dx : 0;
  const offset = y1 - slope * x1;
  const predictedY = slope * testX + offset;
  return { slope, offset, predictedY, valid: Math.abs(dx) > 1e-9 };
}

// 7. UART Baud Rate Error & Transfer Time
export function calcUartTiming(params: {
  cpuMhz: number;
  baud: number;
  payloadBytes: number;
  bitsPerFrame: number; // e.g. 10 for 8N1
}) {
  const fosc = Math.max(1, params.cpuMhz) * 1_000_000;
  const targetBaud = Math.max(300, params.baud);
  // Classic 16x oversampling divider (Arduino / AVR / STM32 style)
  const ubrr = Math.max(0, Math.round(fosc / (16 * targetBaud) - 1));
  const actualBaud = fosc / (16 * (ubrr + 1));
  const errorPct = ((actualBaud - targetBaud) / targetBaud) * 100;
  const bytesPerSec = targetBaud / params.bitsPerFrame;
  const txTimeMs = (Math.max(1, params.payloadBytes) / bytesPerSec) * 1000;
  return { ubrr, actualBaud, errorPct, bytesPerSec, txTimeMs, risky: Math.abs(errorPct) > 2.0 };
}

// 8. SPI Clock & Frame Transfer Time
export function calcSpiTransfer(params: {
  baseClockMhz: number;
  divider: number;
  bytes: number;
  overheadUs: number;
}) {
  const spiMhz = Math.max(0.01, params.baseClockMhz / Math.max(1, params.divider));
  const spiHz = spiMhz * 1_000_000;
  const wireUs = ((Math.max(1, params.bytes) * 8) / spiHz) * 1_000_000;
  const totalMs = (wireUs + Math.max(0, params.overheadUs)) / 1000;
  const maxFps = totalMs > 0 ? 1000 / totalMs : 0;
  return { spiMhz, wireUs, totalMs, maxFps };
}

// 9. CAN Bus / RS-485 Termination & Bit-Timing
export function calcFieldBus(params: {
  busType: 'can' | 'rs485';
  kbps: number;
  cableMeters: number;
  nodes: number;
  busOhms: 120 | 100;
}) {
  const rTotal = params.busOhms / 2; // two terminators in parallel
  const bitTimeUs = 1000 / Math.max(1, params.kbps);
  const maxRecommendedMeters =
    params.busType === 'can'
      ? params.kbps <= 50
        ? 1000
        : params.kbps <= 125
          ? 500
          : params.kbps <= 250
            ? 250
            : params.kbps <= 500
              ? 100
              : 40
      : params.kbps <= 100
        ? 1200
        : params.kbps <= 500
          ? 300
          : 100;

  return {
    rTermEach: params.busOhms,
    rParallelBus: rTotal,
    bitTimeUs,
    maxRecommendedMeters,
    lengthOk: params.cableMeters <= maxRecommendedMeters,
    nodesOk: params.busType === 'rs485' ? params.nodes <= 32 : params.nodes <= 110,
  };
}

// 10. IEEE-754 Float32 <-> Hex
export function float32ToHex(val: number): { hexBe: string; hexLe: string; bin: string; roundTrip: number } {
  const buf = new ArrayBuffer(4);
  const view = new DataView(buf);
  view.setFloat32(0, val, false);
  const u32 = view.getUint32(0, false);
  const b = [view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3)];
  const hexBe = b.map((x) => x.toString(16).toUpperCase().padStart(2, '0')).join(' ');
  const hexLe = [...b].reverse().map((x) => x.toString(16).toUpperCase().padStart(2, '0')).join(' ');
  const bin = `${(u32 >>> 31) & 1} ${((u32 >>> 23) & 0xff).toString(2).padStart(8, '0')} ${(u32 & 0x7fffff).toString(2).padStart(23, '0')}`;
  return { hexBe, hexLe, bin, roundTrip: view.getFloat32(0, false) };
}

export function hexToFloat32(hexStr: string): number | null {
  const clean = hexStr.replace(/0x/gi, '').replace(/[^0-9a-fA-F]/g, '');
  if (clean.length !== 8) return null;
  const u32 = Number.parseInt(clean, 16);
  const buf = new ArrayBuffer(4);
  const view = new DataView(buf);
  view.setUint32(0, u32 >>> 0, false);
  return view.getFloat32(0, false);
}
