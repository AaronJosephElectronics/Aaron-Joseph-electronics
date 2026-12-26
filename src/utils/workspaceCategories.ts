import { ExperienceMode } from '../context/ExperienceModeContext';

export type LayoutStyle = 'workbench' | 'tabbed';

export type WorkspaceCategoryId =
  | 'hubs-wiring'
  | 'guides-helpers'
  | 'calculators-parts'
  | 'leds-motors'
  | 'pro-power-passives'
  | 'firmware-rf'
  | 'bench-scope'
  | 'code-apps';

export interface WorkspaceSubLink {
  label: string;
  sectionId: string;
}

export interface WorkspaceCategoryMeta {
  id: WorkspaceCategoryId;
  label: string;
  short: string;
  sectionIds: string[];
  subLinks: WorkspaceSubLink[];
}

export interface BeginnerGoalCard {
  id: string;
  title: string;
  description: string;
  toolId: string;
  actionLabel: string;
}

const BEGINNER_CATEGORIES: WorkspaceCategoryMeta[] = [
  {
    id: 'guides-helpers',
    label: 'Start Here & Guides',
    short: 'First 30-min builds, error fixer, breadboard & smoke test',
    sectionIds: ['beginner-guide', 'beginner-helpers'],
    subLinks: [
      { label: 'Starter Builds & Errors', sectionId: 'beginner-guide' },
      { label: 'Breadboard & Logic Checks', sectionId: 'beginner-helpers' },
    ],
  },
  {
    id: 'hubs-wiring',
    label: 'Pinouts & Safe Wiring',
    short: 'Pick ESP32/Uno + sensors safely, check pins & USB serial',
    sectionIds: ['wiring-builder', 'pinouts', 'hubs', 'uploader'],
    subLinks: [
      { label: 'Safe Pin & Auto-Wiring', sectionId: 'wiring-builder' },
      { label: 'Board Pinouts', sectionId: 'pinouts' },
      { label: 'USB / BLE / Wi-Fi Hubs', sectionId: 'hubs' },
      { label: 'USB Firmware Flasher', sectionId: 'uploader' },
    ],
  },
  {
    id: 'calculators-parts',
    label: 'Resistors, Math & Parts',
    short: "Ohm's law, LED resistor, color bands, SMD & IC finder",
    sectionIds: ['calculators', 'part-finders', 'bench-tools'],
    subLinks: [
      { label: 'Circuit Calculators', sectionId: 'calculators' },
      { label: 'Resistor, Cap & IC Finder', sectionId: 'part-finders' },
      { label: 'Wire, Battery & BOM', sectionId: 'bench-tools' },
    ],
  },
  {
    id: 'leds-motors',
    label: 'LEDs, Audio & Motors',
    short: 'Easy RGB LED, buzzer piano, servo arm & relay helpers',
    sectionIds: ['leds-motors-tools'],
    subLinks: [
      { label: 'LEDs, Buzzers & Motors', sectionId: 'leds-motors-tools' },
    ],
  },
  {
    id: 'bench-scope',
    label: 'Signal Gen & Stock',
    short: 'Audio test tones, PWM preview, cap codes & parts stock',
    sectionIds: ['interactive-bench'],
    subLinks: [
      { label: 'Interactive Bench Utilities', sectionId: 'interactive-bench' },
    ],
  },
  {
    id: 'code-apps',
    label: 'Code, Apps & Projects',
    short: 'Arduino/ESP32 sketches, weather station, apps & news',
    sectionIds: ['codes', 'compilers', 'apps', 'weather-station', 'projects', 'news', 'demos'],
    subLinks: [
      { label: 'Example Sketches', sectionId: 'codes' },
      { label: 'Compilers & IDE Guide', sectionId: 'compilers' },
      { label: 'Standalone Apps', sectionId: 'apps' },
      { label: 'Weather & Projects', sectionId: 'weather-station' },
    ],
  },
];

const PRO_CATEGORIES: WorkspaceCategoryMeta[] = [
  {
    id: 'calculators-parts',
    label: 'Core Math & Part Finders',
    short: 'Ohm/555/LC, SMD/EIA-96, I²C addresses, AWG & BOM CSV',
    sectionIds: ['calculators', 'part-finders', 'bench-tools'],
    subLinks: [
      { label: 'Calculators', sectionId: 'calculators' },
      { label: 'Part Finders & I²C', sectionId: 'part-finders' },
      { label: 'Wire, Faults & BOM', sectionId: 'bench-tools' },
    ],
  },
  {
    id: 'hubs-wiring',
    label: 'Hubs, Pinouts & Wiring',
    short: 'USB/BLE/Wi-Fi telemetry, pinout refs, safe GPIO matrix & flasher',
    sectionIds: ['hubs', 'pinouts', 'wiring-builder', 'uploader'],
    subLinks: [
      { label: 'Serial Telemetry Hubs', sectionId: 'hubs' },
      { label: 'Board Pinouts', sectionId: 'pinouts' },
      { label: 'Safe Pin Matrix Builder', sectionId: 'wiring-builder' },
      { label: 'USB Firmware Flasher', sectionId: 'uploader' },
    ],
  },
  {
    id: 'pro-power-passives',
    label: 'Pro Lab, Power & Passives',
    short: 'Thermal heatsink, CRC, Buck/Boost, LM317, RC/RLC & NTC',
    sectionIds: ['pro-tools', 'power-tools', 'passives-tools'],
    subLinks: [
      { label: 'Thermal, CRC, ADC & Flash', sectionId: 'pro-tools' },
      { label: 'Power, Solar & Regulators', sectionId: 'power-tools' },
      { label: 'Passives, Snubber & Timers', sectionId: 'passives-tools' },
    ],
  },
  {
    id: 'firmware-rf',
    label: 'Firmware, RF & PCB',
    short: 'ESP32 LEDC, deep sleep, PCB trace width, 50Ω Z₀ & VSWR',
    sectionIds: ['firmware-tools', 'rf-pcb-tools'],
    subLinks: [
      { label: 'MCU, UART, SPI & IEEE-754', sectionId: 'firmware-tools' },
      { label: 'RF, Antennas & PCB Trace', sectionId: 'rf-pcb-tools' },
    ],
  },
  {
    id: 'bench-scope',
    label: 'Bench Scope & Stock',
    short: 'Signal generator, PWM/SPI timing, reflow curve & inventory',
    sectionIds: ['interactive-bench'],
    subLinks: [
      { label: 'Signal Gen, Scope & Reflow', sectionId: 'interactive-bench' },
    ],
  },
  {
    id: 'code-apps',
    label: 'Code, Apps & Showcase',
    short: 'Firmware snippets, compilers, companion PWAs & weather telemetry',
    sectionIds: ['codes', 'compilers', 'apps', 'weather-station', 'projects', 'news', 'demos'],
    subLinks: [
      { label: 'Example Sketches', sectionId: 'codes' },
      { label: 'Compilers Reference', sectionId: 'compilers' },
      { label: 'Standalone Apps & Weather', sectionId: 'apps' },
      { label: 'Projects & News', sectionId: 'projects' },
    ],
  },
];

export function getCategoriesForMode(mode: ExperienceMode): WorkspaceCategoryMeta[] {
  return mode === 'beginner' ? BEGINNER_CATEGORIES : PRO_CATEGORIES;
}

export function getDefaultCategoryId(mode: ExperienceMode): WorkspaceCategoryId {
  return mode === 'beginner' ? 'guides-helpers' : 'calculators-parts';
}

export function findCategoryIdForSection(
  sectionId: string,
  mode: ExperienceMode
): WorkspaceCategoryId | null {
  const normalized = sectionId.replace(/^#/, '');
  const list = getCategoriesForMode(mode);
  const direct = list.find((cat) => cat.sectionIds.includes(normalized));
  if (direct) return direct.id;
  // Also search the opposite list in case a mode switch is pending
  const altList = mode === 'beginner' ? PRO_CATEGORIES : BEGINNER_CATEGORIES;
  const altMatch = altList.find((cat) => cat.sectionIds.includes(normalized));
  return altMatch ? altMatch.id : null;
}

export const BEGINNER_GOAL_CARDS: BeginnerGoalCard[] = [
  {
    id: 'goal-wire',
    title: 'Wire Sensors Safely',
    description: 'Pick your ESP32, Uno, or Pico and sensors to get safe pins + sketch.',
    toolId: 'wiring:builder',
    actionLabel: 'Open Wiring Builder',
  },
  {
    id: 'goal-led',
    title: 'Light an LED Safely',
    description: 'Calculate exact current resistor plus nearest E12/E24 kit part.',
    toolId: 'calc:rc_led',
    actionLabel: 'Pick LED Resistor',
  },
  {
    id: 'goal-resistor',
    title: 'Read a Resistor Color',
    description: 'Tap color bands or 3-digit SMD numbers to read exact Ohms.',
    toolId: 'part:resistor',
    actionLabel: 'Decode Resistor',
  },
  {
    id: 'goal-error',
    title: 'Fix an Upload Error',
    description: 'Solve COM port, boot-button, or compile mistakes step by step.',
    toolId: 'guide:errors',
    actionLabel: 'Fix Error',
  },
  {
    id: 'goal-breadboard',
    title: 'See Breadboard Connections',
    description: 'Tap any hole or power rail to visualize what connects underneath.',
    toolId: 'bh:breadboard',
    actionLabel: 'Open Breadboard Map',
  },
  {
    id: 'goal-servo',
    title: 'Move a Servo or Buzzer',
    description: 'Drag slider angles or play notes and copy working Arduino code.',
    toolId: 'media:servo',
    actionLabel: 'Try Motors & Audio',
  },
];
