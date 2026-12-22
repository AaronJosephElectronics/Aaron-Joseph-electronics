export interface FirmwareSectionBookmark {
  id: string;
  label: string;
  marker: string;
  summary: string;
}

export interface FirmwareBleCommand {
  command: string;
  purpose: string;
  responseExample: string;
}

export interface ExtendedFirmwarePin {
  gpio: string;
  signal: string;
  subsystem: string;
  notes: string;
}

export const FIRMWARE_ASSET_URL = '/assets/aistudio/default-app.cpp__2__46a3ae68.txt';
export const FIRMWARE_DOWNLOAD_NAME = 'st_joseph_esp_v14.cpp';
export const FIRMWARE_VERSION_LABEL = 'ST JOSEPH ESP V14';
export const FIRMWARE_BLE_DEVICE_NAME = 'ST JOSEPH ESP32';

export const BLE_NORDIC_UART = {
  serviceUuid: '6e400001-b5a3-f393-e0a9-e50e24dcca9e',
  rxCharacteristicUuid: '6e400002-b5a3-f393-e0a9-e50e24dcca9e',
  txCharacteristicUuid: '6e400003-b5a3-f393-e0a9-e50e24dcca9e',
};

export const FIRMWARE_BOOKMARKS: FirmwareSectionBookmark[] = [
  {
    id: 'sensing',
    label: 'Sensing ADC (GPIO36/39)',
    marker: 'namespace Sensing {',
    summary: '12-bit ADC1 32-sample voltage/current estimator with GPIO>=3000 mV fault cutoff.',
  },
  {
    id: 'ble',
    label: 'BLE Nordic UART',
    marker: 'const char *BLE_SERVICE=',
    summary: 'BLE server "ST JOSEPH ESP32" advertising Nordic UART RX/TX characteristics.',
  },
  {
    id: 'display',
    label: 'TFT & Boot Logo',
    marker: 'const int CS=4, DC=16',
    summary: 'ST7735 160x128 SPI driver, 5-col bitmap font, and Aaron Joseph Electronics boot screen.',
  },
  {
    id: 'relay',
    label: 'Relay Cycle Timer',
    marker: 'constexpr int RELAY_TEST_PIN = 19;',
    summary: 'Timer scheduler, NVS preferences, and physical key 0 / disconnect fail-safe stop.',
  },
  {
    id: 'apps',
    label: 'Desktop & 22 Apps',
    marker: 'const int desktopApps[]=',
    summary: '6-page desktop launcher, 160x128 partial-row renderer, V/A/W meter, calculators, and manual.',
  },
  {
    id: 'setup-loop',
    label: 'setup() & loop()',
    marker: 'void setup() {',
    summary: 'Joystick resting calibration, keypad debouncing, BLE queue parser, and frame scheduler.',
  },
  {
    id: 'racer',
    label: 'Nokia Racer',
    marker: 'namespace NokiaRacer {',
    summary: 'Built-in pseudo-3D road racer across City Day, Desert, and Night City themes.',
  },
  {
    id: 'portcity',
    label: 'Port City 3D',
    marker: 'namespace PortCity {',
    summary: 'Embedded 128x128 tile raycaster game sharing the dashboard framebuffer.',
  },
];

export const FIRMWARE_BLE_COMMANDS: FirmwareBleCommand[] = [
  {
    command: 'SENSE:RAW',
    purpose: 'Reads voltage divider (GPIO36) and ACS712 zeroed current (GPIO39) diagnostics.',
    responseExample: 'ESTIMATES; 36:0.00 39:1.65V; V: 0.00 EST; A: ZERO REQUIRED',
  },
  {
    command: 'EXP:SAVE:<on>,<off>,<cycles>',
    purpose: 'Stores cycle timer durations (1-3600 s) and repeats (0-100) into ESP32 NVS memory.',
    responseExample: 'SAVED: DEMO routine',
  },
  {
    command: 'EXP:PREVIEW',
    purpose: 'Arms phone start gate and reports currently saved relay cycle parameters.',
    responseExample: 'DEMO PREVIEW: 5s ON, 5s OFF, 3 cycles; REAL RELAY SWITCHES',
  },
  {
    command: 'EXP:DEMO',
    purpose: 'Starts the timed relay cycle on GPIO19 (requires a fresh EXP:PREVIEW first).',
    responseExample: 'TIMER STARTED: REAL RELAY',
  },
  {
    command: 'STOP',
    purpose: 'Immediately halts active timer cycles, releases GPIO19 LOW, and prints status.',
    responseExample: 'DEMO ONLY; RELAY CONTROL ACTIVE; STOPPED BY PHONE',
  },
  {
    command: 'STATUS',
    purpose: 'Returns current relay cycle count, elapsed seconds, and latest ADC sensing values.',
    responseExample: 'DEMO ONLY; RELAY CONTROL ACTIVE; CYCLE=0/3; ELAPSED=0s',
  },
  {
    command: 'NEWS:<item1|item2>',
    purpose: 'Sends pipe-separated headlines (up to 600 ASCII chars) to the built-in News reader app.',
    responseExample: 'NEWS RECEIVED',
  },
];

export const EXTENDED_FIRMWARE_PINS: ExtendedFirmwarePin[] = [
  {
    gpio: 'GPIO36',
    signal: 'VOLTAGE_PIN',
    subsystem: 'ADC1 Voltage Sense (Later Stage)',
    notes: 'Input-only 11:1 passive divider input. Fault cutoff triggers if pin >= 3000 mV.',
  },
  {
    gpio: 'GPIO39',
    signal: 'CURRENT_PIN',
    subsystem: 'ADC1 Current Sense (Later Stage)',
    notes: 'ACS712 5A sensor (0.185 V/A, 1.5x scaling). Must be zeroed with no load (1300-2000 mV).',
  },
  {
    gpio: 'GPIO19',
    signal: 'RELAY_TEST_PIN',
    subsystem: 'Relay Cycle Output (Later Stage)',
    notes: 'Driven LOW on boot, key 0, BLE disconnect, or ADC fault cutoff.',
  },
];

export interface FirmwareCodeSlice {
  startLine: number;
  endLine: number;
  totalLines: number;
  snippet: string;
}

/**
 * Finds the 1-indexed line number for a marker string inside firmware source code.
 */
export function findFirmwareBookmarkLine(source: string, marker: string): number {
  if (!source || !marker) return 1;
  const lines = source.split('\n');
  const idx = lines.findIndex((line) => line.includes(marker));
  return idx >= 0 ? idx + 1 : 1;
}

/**
 * Extracts a bounded line window around a target 1-indexed line for crisp reading in the UI.
 */
export function extractFirmwareSlice(
  source: string,
  startLine: number,
  windowSize = 140
): FirmwareCodeSlice {
  const lines = source.split('\n');
  const totalLines = lines.length;
  const clampedStart = Math.max(1, Math.min(startLine, totalLines));
  const clampedEnd = Math.min(totalLines, clampedStart + Math.max(1, windowSize) - 1);
  return {
    startLine: clampedStart,
    endLine: clampedEnd,
    totalLines,
    snippet: lines.slice(clampedStart - 1, clampedEnd).join('\n'),
  };
}
