export type BuildSubsystem = 'all' | 'tft' | 'keypad' | 'joystick';

export interface BuildPartItem {
  id: string;
  name: string;
  subsystem: BuildSubsystem | 'core';
  notes: string;
}

export interface WiringRow {
  id: string;
  subsystem: Exclude<BuildSubsystem, 'all'>;
  partLabel: string;
  connectionsText: string;
  pins: { signal: string; gpio: string }[];
  caution?: string;
}

export const PART_ONE_PARTS: BuildPartItem[] = [
  {
    id: 'esp32',
    name: 'ESP32-WROOM DevKit V1 (30-pin)',
    subsystem: 'core',
    notes: 'Main 30-pin DOIT ESP-WROOM-32 board (2×15 header, Wokwi model, 3.3 V logic)',
  },
  {
    id: 'st7735',
    name: 'ST7735 1.8-inch SPI TFT display',
    subsystem: 'tft',
    notes: '128×160 SPI color display powered from 3V3',
  },
  {
    id: 'keypad-4x4',
    name: '4×4 membrane keypad',
    subsystem: 'keypad',
    notes: '4 row pins + 4 column pins (8-pin ribbon) to ESP32 GPIOs',
  },
  {
    id: 'ky023',
    name: 'KY-023 joystick module',
    subsystem: 'joystick',
    notes: 'Dual analog axis (VRX/VRY) + push button switch (SW), wired to 3V3',
  },
  {
    id: 'wires-usb',
    name: 'Jumper wires and a USB data cable',
    subsystem: 'core',
    notes: 'USB data cable for power and flashing',
  },
];

export const PART_ONE_WIRING: WiringRow[] = [
  {
    id: 'tft-power',
    subsystem: 'tft',
    partLabel: 'TFT power',
    connectionsText: 'VCC → 3V3, GND → GND, BLK → 3V3',
    pins: [
      { signal: 'VCC', gpio: '3V3' },
      { signal: 'GND', gpio: 'GND' },
      { signal: 'BLK', gpio: '3V3' },
    ],
  },
  {
    id: 'tft-signals',
    subsystem: 'tft',
    partLabel: 'TFT signals',
    connectionsText: 'SCK → GPIO18, MOSI → GPIO23, CS → GPIO4, DC → GPIO16, RST → GPIO17',
    pins: [
      { signal: 'SCK', gpio: 'GPIO18' },
      { signal: 'MOSI', gpio: 'GPIO23' },
      { signal: 'CS', gpio: 'GPIO4' },
      { signal: 'DC', gpio: 'GPIO16' },
      { signal: 'RST', gpio: 'GPIO17' },
    ],
  },
  {
    id: 'keypad-rows',
    subsystem: 'keypad',
    partLabel: 'Keypad rows',
    connectionsText: 'R1 → GPIO32, R2 → GPIO33, R3 → GPIO21, R4 → GPIO22',
    pins: [
      { signal: 'R1', gpio: 'GPIO32' },
      { signal: 'R2', gpio: 'GPIO33' },
      { signal: 'R3', gpio: 'GPIO21' },
      { signal: 'R4', gpio: 'GPIO22' },
    ],
  },
  {
    id: 'keypad-cols',
    subsystem: 'keypad',
    partLabel: 'Keypad columns',
    connectionsText: 'C1 → GPIO13, C2 → GPIO14, C3 → GPIO25, C4 → GPIO26',
    pins: [
      { signal: 'C1', gpio: 'GPIO13' },
      { signal: 'C2', gpio: 'GPIO14' },
      { signal: 'C3', gpio: 'GPIO25' },
      { signal: 'C4', gpio: 'GPIO26' },
    ],
  },
  {
    id: 'joystick-power',
    subsystem: 'joystick',
    partLabel: 'Joystick power',
    connectionsText: '+5V pin → 3V3 (not 5 V), GND → GND',
    pins: [
      { signal: '+5V pin', gpio: '3V3' },
      { signal: 'GND', gpio: 'GND' },
    ],
    caution: 'Use 3V3 (not 5 V) so VRX/VRY stay safe for ESP32 3.3 V ADC inputs.',
  },
  {
    id: 'joystick-signals',
    subsystem: 'joystick',
    partLabel: 'Joystick signals',
    connectionsText: 'VRX → GPIO34, VRY → GPIO35, SW → GPIO27',
    pins: [
      { signal: 'VRX', gpio: 'GPIO34' },
      { signal: 'VRY', gpio: 'GPIO35' },
      { signal: 'SW', gpio: 'GPIO27' },
    ],
  },
];

export function filterWiringBySubsystem(subsystem: BuildSubsystem): WiringRow[] {
  if (subsystem === 'all') {
    return PART_ONE_WIRING;
  }
  return PART_ONE_WIRING.filter((row) => row.subsystem === subsystem);
}

export function formatPartOneWiringText(): string {
  const lines = [
    'St. Joseph ESP — How to Make (Part 1: USB-only setup)',
    'SAFETY: Unplug USB before connecting or moving wires.',
    '',
    'Parts:',
    ...PART_ONE_PARTS.map((p, idx) => `${idx + 1}. ${p.name}`),
    '',
    'Wiring:',
    ...PART_ONE_WIRING.map((row) => `- ${row.partLabel}: ${row.connectionsText}`),
  ];
  return lines.join('\n');
}

export interface PowerSidePartItem {
  id: string;
  part: string;
  purpose: string;
  disconnectedWarning?: boolean;
}

export const POWER_SIDE_PARTS: PowerSidePartItem[] = [
  {
    id: 'dc-input-adapter',
    part: 'DC input adapter',
    purpose: 'Powered the old prototype',
  },
  {
    id: 'buck-5v-converter',
    part: '5 V buck converter',
    purpose: 'Stepped the input voltage down to 5 V for the control side',
  },
  {
    id: 'adjustable-dc-converter',
    part: 'Adjustable DC converter',
    purpose: 'Set the load output voltage',
  },
  {
    id: 'acs712-5a',
    part: 'ACS712 5 A current sensor',
    purpose: 'Measured load current. Included in the list, but not working—leave it disconnected.',
    disconnectedWarning: true,
  },
  {
    id: 'current-sense-divider',
    part: 'Two resistors for the current-sense divider',
    purpose: 'Reduced the ACS712 signal before it reached the ESP32',
  },
  {
    id: 'voltage-sense-divider',
    part: 'Two resistors for the voltage-sense divider',
    purpose: 'Reduced the output voltage before it reached the ESP32',
  },
  {
    id: 'relay-5v-module',
    part: '5 V relay module',
    purpose: 'Switched the load output',
  },
  {
    id: 'independent-physical-stop',
    part: 'Independent physical Stop',
    purpose: 'Intended to cut load power without relying on the ESP32 or phone',
  },
];

export function formatPowerSidePartsText(): string {
  const lines = [
    'St. Joseph ESP — Power-Side Parts List',
    'NOTE: Leave the ACS712 5 A current sensor disconnected (included in list, not working).',
    '',
    ...POWER_SIDE_PARTS.map((item, idx) => `${idx + 1}. ${item.part} — ${item.purpose}`),
  ];
  return lines.join('\n');
}

