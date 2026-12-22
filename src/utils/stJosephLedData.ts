export type LedStripId = 'ws2812b' | 'sk6812' | 'ws2813' | 'ws2811' | 'apa102';
export type LedBoardId = 'esp32-wroom' | 'nodemcu-32s' | 'esp32-c3' | 'arduino-nano' | 'arduino-uno';
export type ColorOrder = 'GRB' | 'RGB' | 'RGBW' | 'BRG';
export type FlashMethod = 'usb' | 'ble-ota' | 'wifi-ota';
export type EffectId = 'solid' | 'rainbow' | 'chase' | 'breathe' | 'comet' | 'twinkle';
export type MakerMode = 'frames' | 'segments' | 'gradient' | 'code';
export type SegmentMotion = 'static' | 'right' | 'left' | 'bounce';

export interface LedBoardSpec {
  id: LedBoardId;
  name: string;
  chip: string;
  voltage: string;
  supportsBle: boolean;
  supportsOta: boolean;
  defaultDataPin: string;
  defaultClockPin: string;
  pinOptions: string[];
  strapWarningPins: string[];
  imageUrl: string;
  imageCredit: string;
  summary: string;
}

export interface LedStripSpec {
  id: LedStripId;
  name: string;
  protocol: string;
  voltage: '5V' | '12V';
  channels: 'RGB' | 'RGBW';
  defaultOrder: ColorOrder;
  maPerPixelMax: number;
  clockRequired: boolean;
  backupData: boolean;
  imageUrl: string;
  imageCredit: string;
  summary: string;
}

export interface SegmentBlock {
  id: string;
  label: string;
  color: string;
  weight: number;
}

export interface MakerPreset {
  id: string;
  name: string;
  mode: 'frames' | 'segments' | 'gradient';
  frames: string[][];
  frameDurationMs: number;
  segments: SegmentBlock[];
  segmentMotion: SegmentMotion;
  segmentSpeed: number;
  gradientStops: string[];
  gradientSpeed: number;
  gradientShimmer: number;
}

// Verified Wikimedia Commons photographs (zero AI-generated photos)
export const LED_BOARDS: LedBoardSpec[] = [
  {
    id: 'esp32-wroom',
    name: 'ESP32 WROOM-32',
    chip: 'ESP32 Dual-Core',
    voltage: '3.3V logic · 5V VIN',
    supportsBle: true,
    supportsOta: true,
    defaultDataPin: 'GPIO 16',
    defaultClockPin: 'GPIO 18',
    pinOptions: ['GPIO 16', 'GPIO 4', 'GPIO 5', 'GPIO 18', 'GPIO 21'],
    strapWarningPins: [],
    imageUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/20/ESP32_Espressif_ESP-WROOM-32_Dev_Board.jpg/960px-ESP32_Espressif_ESP-WROOM-32_Dev_Board.jpg',
    imageCredit: 'Wikimedia Commons · ESP-WROOM-32',
    summary: 'Full Bluetooth BLE control, USB flash & wireless OTA.',
  },
  {
    id: 'nodemcu-32s',
    name: 'NodeMCU-32S',
    chip: 'ESP32S DevKit',
    voltage: '3.3V logic · 5V VIN',
    supportsBle: true,
    supportsOta: true,
    defaultDataPin: 'GPIO 16',
    defaultClockPin: 'GPIO 14',
    pinOptions: ['GPIO 16', 'GPIO 2', 'GPIO 4', 'GPIO 14', 'GPIO 23'],
    strapWarningPins: ['GPIO 2'],
    imageUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7e/NodeMCU_DEVKIT_1.0.jpg/960px-NodeMCU_DEVKIT_1.0.jpg',
    imageCredit: 'Wikimedia Commons · NodeMCU DevKit',
    summary: 'Breadboard devkit with Bluetooth & OTA support.',
  },
  {
    id: 'esp32-c3',
    name: 'ESP32-C3 Mini',
    chip: 'ESP32-C3 RISC-V',
    voltage: '3.3V logic · 5V VIN',
    supportsBle: true,
    supportsOta: true,
    defaultDataPin: 'GPIO 6',
    defaultClockPin: 'GPIO 7',
    pinOptions: ['GPIO 4', 'GPIO 5', 'GPIO 6', 'GPIO 7', 'GPIO 10'],
    strapWarningPins: [],
    imageUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c2/ESP32_Dev_Board.jpg/960px-ESP32_Dev_Board.jpg',
    imageCredit: 'Wikimedia Commons · ESP32 Dev Board',
    summary: 'Compact USB-C board with full BLE 5 & OTA.',
  },
  {
    id: 'arduino-nano',
    name: 'Arduino Nano',
    chip: 'ATmega328P',
    voltage: '5V logic · USB/VIN',
    supportsBle: false,
    supportsOta: false,
    defaultDataPin: 'D6',
    defaultClockPin: 'D7',
    pinOptions: ['D5', 'D6', 'D7', 'D9', 'D10'],
    strapWarningPins: [],
    imageUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e4/Arduino_Nano_v3_20140410.jpg/960px-Arduino_Nano_v3_20140410.jpg',
    imageCredit: 'Wikimedia Commons · Arduino Nano v3',
    summary: '5V native data wire; USB wired control only (no BLE/OTA).',
  },
  {
    id: 'arduino-uno',
    name: 'Arduino Uno R3',
    chip: 'ATmega328P',
    voltage: '5V logic · USB/DC',
    supportsBle: false,
    supportsOta: false,
    defaultDataPin: 'D6',
    defaultClockPin: 'D7',
    pinOptions: ['D3', 'D5', 'D6', 'D7', 'D9'],
    strapWarningPins: [],
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/3/38/Arduino_Uno_-_R3.jpg',
    imageCredit: 'Wikimedia Commons · Arduino Uno R3',
    summary: 'Benchtop USB LED tester; switch to ESP32 for BLE & OTA.',
  },
];

export const LED_STRIPS: LedStripSpec[] = [
  {
    id: 'ws2812b',
    name: 'WS2812B',
    protocol: '800 kHz 1-Wire',
    voltage: '5V',
    channels: 'RGB',
    defaultOrder: 'GRB',
    maPerPixelMax: 60,
    clockRequired: false,
    backupData: false,
    imageUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d1/Pack1_-_BTF-WS2812B_-_John_McMaster.jpg/960px-Pack1_-_BTF-WS2812B_-_John_McMaster.jpg',
    imageCredit: 'Wikimedia Commons · WS2812B Strip',
    summary: 'Most common 5V RGB strip (usually GRB color order).',
  },
  {
    id: 'sk6812',
    name: 'SK6812',
    protocol: '800 kHz RGBW',
    voltage: '5V',
    channels: 'RGBW',
    defaultOrder: 'RGBW',
    maPerPixelMax: 80,
    clockRequired: false,
    backupData: false,
    imageUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b6/Mini_NeoPixel.jpg/960px-Mini_NeoPixel.jpg',
    imageCredit: 'Wikimedia Commons · RGBW NeoPixel LED',
    summary: '5V strip with a dedicated White diode for clean lighting.',
  },
  {
    id: 'ws2813',
    name: 'WS2813',
    protocol: 'Dual Backup Data',
    voltage: '5V',
    channels: 'RGB',
    defaultOrder: 'GRB',
    maPerPixelMax: 60,
    clockRequired: false,
    backupData: true,
    imageUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/be/Silicone_Sheath_NeoPixel_LED_Strip.jpg/960px-Silicone_Sheath_NeoPixel_LED_Strip.jpg',
    imageCredit: 'Wikimedia Commons · Dual-Line Strip',
    summary: 'Includes backup data line so one dead LED will not break the chain.',
  },
  {
    id: 'ws2811',
    name: 'WS2811',
    protocol: 'External IC 12V',
    voltage: '12V',
    channels: 'RGB',
    defaultOrder: 'RGB',
    maPerPixelMax: 55,
    clockRequired: false,
    backupData: false,
    imageUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f7/LED_strip_closeup.jpg/960px-LED_strip_closeup.jpg',
    imageCredit: 'Wikimedia Commons · 12V LED Strip',
    summary: '12V strip for long runs with minimal voltage drop (share GND).',
  },
  {
    id: 'apa102',
    name: 'APA102',
    protocol: 'Data + Clock SPI',
    voltage: '5V',
    channels: 'RGB',
    defaultOrder: 'BRG',
    maPerPixelMax: 60,
    clockRequired: true,
    backupData: false,
    imageUrl:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8a/WS2812Closeup1.jpg/960px-WS2812Closeup1.jpg',
    imageCredit: 'Wikimedia Commons · High-Rate LED Module',
    summary: '2-wire Data + Clock strip for fast, flicker-free camera filming.',
  },
];

export const PRECOMPILED_FIRMWARE = {
  filename: 'st-joseph-led-universal-v1.4.bin',
  sizeKb: 814,
  version: 'v1.4 Universal Engine',
  description:
    'One pre-compiled binary works for all supported boards and LED strips. Pixel count, GPIO pin, color order, and amp limits are saved straight to flash memory—no Arduino IDE or C++ compiler required.',
};

export const BUILTIN_EFFECTS: Array<{ id: EffectId; name: string; caption: string }> = [
  { id: 'solid', name: 'Solid Color', caption: 'Steady single hue + White' },
  { id: 'rainbow', name: 'Rainbow Flow', caption: 'Full-spectrum gentle cycle' },
  { id: 'chase', name: 'Theater Chase', caption: 'Crisp stepping marquee' },
  { id: 'breathe', name: 'Soft Breathe', caption: 'Slow night & desk pulse' },
  { id: 'comet', name: 'Comet Tail', caption: 'Flying head + fading trail' },
  { id: 'twinkle', name: 'Warm Twinkle', caption: 'Sparkling ambient shimmer' },
];

export const PRESET_SWATCHES = [
  '#0EA5E9',
  '#38BDF8',
  '#F59E0B',
  '#EF4444',
  '#10B981',
  '#F97316',
  '#EC4899',
  '#FFFFFF',
];

export const INITIAL_CUSTOM_COLORS = ['#075985', '#F59E0B', '#EF4444', '#10B981'];

export const MAKER_PIXEL_SLOTS = 16;

function makeBlankFrame(color = '#0EA5E9'): string[] {
  return Array.from({ length: MAKER_PIXEL_SLOTS }, () => color);
}

export const DEFAULT_MAKER_PRESETS: MakerPreset[] = [
  {
    id: 'preset-aje-sky',
    name: 'AJE Sky & Warm Gold',
    mode: 'segments',
    frames: [
      makeBlankFrame('#0EA5E9').map((c, idx) => (idx % 2 === 0 ? c : '#F59E0B')),
      makeBlankFrame('#F59E0B').map((c, idx) => (idx % 2 === 0 ? c : '#0EA5E9')),
    ],
    frameDurationMs: 450,
    segments: [
      { id: 's1', label: 'Sky Blue Wash', color: '#0EA5E9', weight: 2 },
      { id: 's2', label: 'Warm Gold', color: '#F59E0B', weight: 1 },
      { id: 's3', label: 'Deep Cobalt', color: '#0369A1', weight: 2 },
    ],
    segmentMotion: 'right',
    segmentSpeed: 55,
    gradientStops: ['#075985', '#38BDF8', '#F59E0B'],
    gradientSpeed: 45,
    gradientShimmer: 25,
  },
  {
    id: 'preset-amber-pulse',
    name: 'Workbench Knight Sweep',
    mode: 'frames',
    frames: [
      Array.from({ length: MAKER_PIXEL_SLOTS }, (_, i) => (i < 4 ? '#EF4444' : '#1E293B')),
      Array.from({ length: MAKER_PIXEL_SLOTS }, (_, i) => (i >= 4 && i < 8 ? '#F97316' : '#1E293B')),
      Array.from({ length: MAKER_PIXEL_SLOTS }, (_, i) => (i >= 8 && i < 12 ? '#F59E0B' : '#1E293B')),
      Array.from({ length: MAKER_PIXEL_SLOTS }, (_, i) => (i >= 12 ? '#EF4444' : '#1E293B')),
    ],
    frameDurationMs: 260,
    segments: [
      { id: 's1', label: 'Signal Red', color: '#EF4444', weight: 1 },
      { id: 's2', label: 'Amber', color: '#F59E0B', weight: 1 },
    ],
    segmentMotion: 'bounce',
    segmentSpeed: 70,
    gradientStops: ['#EF4444', '#F59E0B'],
    gradientSpeed: 60,
    gradientShimmer: 10,
  },
];

export const EXAMPLE_CUSTOM_CODE = `{
  "name": "Campfire Ember Glow",
  "mode": "gradient",
  "stops": ["#DC2626", "#F97316", "#FACC15"],
  "speed": 40,
  "shimmer": 65
}`;

export function buildAiPatternPrompt(userIdea: string, pixelCount: number): string {
  const cleanIdea = userIdea.trim() || 'Cozy ocean blue and warm gold gentle wave';
  return `Create a custom LED strip pattern in JSON for St joseph LED (${pixelCount} LEDs).
Idea: "${cleanIdea}"

Return ONLY a valid JSON object matching ONE of these three shapes (no extra explanation needed):

1) Gradient wave:
{
  "name": "Pattern Name",
  "mode": "gradient",
  "stops": ["#075985", "#38BDF8", "#F59E0B"],
  "speed": 45,
  "shimmer": 25
}

2) Moving color blocks:
{
  "name": "Pattern Name",
  "mode": "segments",
  "motion": "right",
  "speed": 55,
  "segments": [
    { "color": "#0EA5E9", "weight": 2 },
    { "color": "#F59E0B", "weight": 1 }
  ]
}

3) Step-by-step pixel frames (each frame is an array of 16 #RRGGBB hex colors; use "#1E293B" for off):
{
  "name": "Pattern Name",
  "mode": "frames",
  "fps": 4,
  "frames": [
    ["#EF4444", "#EF4444", "#1E293B", "#1E293B", "#EF4444", "#EF4444", "#1E293B", "#1E293B", "#EF4444", "#EF4444", "#1E293B", "#1E293B", "#EF4444", "#EF4444", "#1E293B", "#1E293B"]
  ]
}

Rules: Use uppercase 6-digit hex codes like #FF5500. motion can be "static", "right", "left", or "bounce".`;
}

export function normalizeHex(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim().toUpperCase();
  if (/^#[0-9A-F]{6}$/.test(trimmed)) return trimmed;
  if (/^#[0-9A-F]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return null;
}

export function extractColorsFromPreset(preset: MakerPreset): string[] {
  const found = new Set<string>();
  const add = (hex: string) => {
    const norm = normalizeHex(hex);
    if (norm && norm !== '#1E293B' && norm !== '#0F172A' && norm !== '#000000') {
      found.add(norm);
    }
  };
  if (preset.mode === 'frames') {
    preset.frames.forEach((f) => f.forEach(add));
  } else if (preset.mode === 'segments') {
    preset.segments.forEach((s) => add(s.color));
  } else {
    preset.gradientStops.forEach(add);
  }
  return Array.from(found);
}

export function parseCustomLedPatternCode(raw: string):
  | { ok: true; preset: MakerPreset; extractedColors: string[] }
  | { ok: false; error: string } {
  let cleaned = raw.trim();
  if (!cleaned) {
    return { ok: false, error: 'Paste JSON pattern code from your AI assistant first.' };
  }

  // Strip optional ```json ... ``` markdown fences
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    return {
      ok: false,
      error: 'Could not read that JSON. Make sure you copied the whole { ... } block from the AI reply.',
    };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Pattern code must be a JSON object starting with { and ending with }.' };
  }

  const name =
    typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim().slice(0, 48) : 'AI Custom Pattern';
  const modeRaw = typeof parsed.mode === 'string' ? parsed.mode.toLowerCase().trim() : '';

  const basePreset: MakerPreset = {
    ...DEFAULT_MAKER_PRESETS[0],
    id: `ai-${Date.now()}`,
    name,
  };

  if (modeRaw === 'gradient') {
    const rawStops = Array.isArray(parsed.stops) ? parsed.stops : Array.isArray(parsed.colors) ? parsed.colors : [];
    const stops = rawStops.map(normalizeHex).filter((c): c is string => Boolean(c)).slice(0, 6);
    if (stops.length < 2) {
      return {
        ok: false,
        error: 'Gradient mode needs at least 2 valid hex colors in "stops" (example: ["#0EA5E9", "#F59E0B"]).',
      };
    }
    const speedNum = typeof parsed.speed === 'number' ? Math.max(0, Math.min(100, parsed.speed)) : 45;
    const shimmerNum = typeof parsed.shimmer === 'number' ? Math.max(0, Math.min(100, parsed.shimmer)) : 25;
    const preset: MakerPreset = {
      ...basePreset,
      mode: 'gradient',
      gradientStops: stops,
      gradientSpeed: speedNum,
      gradientShimmer: shimmerNum,
    };
    return { ok: true, preset, extractedColors: extractColorsFromPreset(preset) };
  }

  if (modeRaw === 'segments') {
    const rawSegs = Array.isArray(parsed.segments) ? parsed.segments : [];
    const segments: SegmentBlock[] = [];
    rawSegs.slice(0, 6).forEach((item, idx) => {
      if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>;
        const col = normalizeHex(obj.color);
        if (col) {
          segments.push({
            id: `ai-seg-${idx}`,
            label: typeof obj.label === 'string' ? obj.label : `Zone ${idx + 1}`,
            color: col,
            weight: typeof obj.weight === 'number' ? Math.max(1, Math.min(4, Math.round(obj.weight))) : 1,
          });
        }
      }
    });
    if (segments.length === 0) {
      return { ok: false, error: 'Segments mode needs a "segments" list with at least one valid "color" hex.' };
    }
    const motionRaw = typeof parsed.motion === 'string' ? parsed.motion.toLowerCase() : 'right';
    const motion: SegmentMotion =
      motionRaw === 'static' || motionRaw === 'left' || motionRaw === 'bounce' ? motionRaw : 'right';
    const speedNum = typeof parsed.speed === 'number' ? Math.max(10, Math.min(100, parsed.speed)) : 55;
    const preset: MakerPreset = {
      ...basePreset,
      mode: 'segments',
      segments,
      segmentMotion: motion,
      segmentSpeed: speedNum,
    };
    return { ok: true, preset, extractedColors: extractColorsFromPreset(preset) };
  }

  if (modeRaw === 'frames') {
    const rawFrames = Array.isArray(parsed.frames) ? parsed.frames : [];
    const frames: string[][] = [];
    rawFrames.slice(0, 12).forEach((f) => {
      if (Array.isArray(f)) {
        const row: string[] = [];
        for (let i = 0; i < MAKER_PIXEL_SLOTS; i++) {
          const srcColor = f[i % Math.max(1, f.length)];
          row.push(normalizeHex(srcColor) || '#1E293B');
        }
        frames.push(row);
      }
    });
    if (frames.length === 0) {
      return { ok: false, error: 'Frames mode needs a "frames" list containing arrays of hex colors.' };
    }
    const fps = typeof parsed.fps === 'number' && parsed.fps > 0 ? Math.min(20, parsed.fps) : 4;
    const durationMs = Math.max(80, Math.min(1500, Math.round(1000 / fps)));
    const preset: MakerPreset = {
      ...basePreset,
      mode: 'frames',
      frames,
      frameDurationMs: durationMs,
    };
    return { ok: true, preset, extractedColors: extractColorsFromPreset(preset) };
  }

  return {
    ok: false,
    error: 'Missing or unknown "mode". Supported modes are "gradient", "segments", or "frames".',
  };
}

export function estimatePowerDraw(
  pixelCount: number,
  strip: LedStripSpec,
  brightnessPct: number,
  capMa: number
) {
  const safePixels = Math.max(1, pixelCount);
  const fullWhiteMa = safePixels * strip.maPerPixelMax;
  const typicalMa = Math.round(fullWhiteMa * (Math.max(5, brightnessPct) / 100) * 0.58);
  const cappedTypicalMa = Math.min(typicalMa, capMa);
  const exceedsPhoneUsb = fullWhiteMa > 500;
  const voltageNum = strip.voltage === '12V' ? 12 : 5;
  const recommendedSupplyAmps = Math.max(1, Math.ceil((fullWhiteMa / 1000) * 1.25 * 10) / 10);

  return {
    fullWhiteMa,
    fullWhiteAmps: +(fullWhiteMa / 1000).toFixed(2),
    typicalMa: cappedTypicalMa,
    typicalAmps: +(cappedTypicalMa / 1000).toFixed(2),
    recommendedSupplyAmps,
    voltageLabel: strip.voltage,
    voltageNum,
    exceedsPhoneUsb,
    isCapped: typicalMa > capMa,
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [14, 165, 233];
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [Number.isNaN(r) ? 14 : r, Number.isNaN(g) ? 165 : g, Number.isNaN(b) ? 233 : b];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = s / 100;
  const lit = l / 100;
  const c = (1 - Math.abs(2 * lit - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lit - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

function lerpHex(hexA: string, hexB: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

function blendWhite(hex: string, whiteLevel: number): string {
  if (whiteLevel <= 0) return hex;
  return lerpHex(hex, '#FFF7E6', Math.min(0.85, whiteLevel / 115));
}

export interface RenderStripParams {
  displayCount: number;
  powerOn: boolean;
  isTesting: boolean;
  testStage: number;
  tick: number;
  source: 'effect' | 'custom';
  effectId: EffectId;
  solidColor: string;
  whiteChannel: number;
  speed: number;
  customPreset?: MakerPreset;
  makerDraft?: MakerPreset;
  activeTab: 'setup' | 'upload' | 'control' | 'maker';
}

export function evaluateVirtualStripColors(params: RenderStripParams): string[] {
  const {
    displayCount,
    powerOn,
    isTesting,
    testStage,
    tick,
    source,
    effectId,
    solidColor,
    whiteChannel,
    speed,
    customPreset,
    makerDraft,
    activeTab,
  } = params;

  const offColor = '#1E293B';

  if (isTesting) {
    if (testStage === 0) return Array.from({ length: displayCount }, () => '#EF4444');
    if (testStage === 1) return Array.from({ length: displayCount }, () => '#22C55E');
    if (testStage === 2) return Array.from({ length: displayCount }, () => '#3B82F6');
    return Array.from({ length: displayCount }, (_, idx) => {
      const pulseOn = tick % 4 < 2;
      if (!pulseOn) return offColor;
      if (idx === 0) return '#22C55E';
      if (idx === displayCount - 1) return '#F59E0B';
      return '#334155';
    });
  }

  if (!powerOn) {
    return Array.from({ length: displayCount }, () => offColor);
  }

  const presetToRender = activeTab === 'maker' && makerDraft ? makerDraft : customPreset;

  if ((source === 'custom' || activeTab === 'maker') && presetToRender) {
    if (presetToRender.mode === 'frames') {
      const frames = presetToRender.frames.length > 0 ? presetToRender.frames : [makeBlankFrame('#0EA5E9')];
      const stepDivider = Math.max(1, Math.round(presetToRender.frameDurationMs / 90));
      const frameIdx = Math.floor(tick / stepDivider) % frames.length;
      const frame = frames[frameIdx] || frames[0];
      return Array.from({ length: displayCount }, (_, idx) => {
        const mapped = Math.floor((idx / displayCount) * frame.length);
        return frame[Math.min(frame.length - 1, mapped)] || '#0EA5E9';
      });
    }

    if (presetToRender.mode === 'segments') {
      const segs =
        presetToRender.segments.length > 0
          ? presetToRender.segments
          : [{ id: 'fallback', label: 'Default', color: '#0EA5E9', weight: 1 }];
      const totalWeight = segs.reduce((sum, s) => sum + Math.max(1, s.weight), 0);
      const speedFactor = Math.max(0.15, presetToRender.segmentSpeed / 55);
      let shift = 0;
      if (presetToRender.segmentMotion === 'right') {
        shift = Math.floor(tick * speedFactor * 0.45) % displayCount;
      } else if (presetToRender.segmentMotion === 'left') {
        shift = (displayCount - (Math.floor(tick * speedFactor * 0.45) % displayCount)) % displayCount;
      } else if (presetToRender.segmentMotion === 'bounce') {
        const period = Math.max(2, displayCount * 2);
        const pos = Math.floor(tick * speedFactor * 0.5) % period;
        shift = pos < displayCount ? pos : period - pos;
      }

      return Array.from({ length: displayCount }, (_, idx) => {
        const shiftedIdx = (idx - shift + displayCount * 4) % displayCount;
        const norm = (shiftedIdx + 0.5) / displayCount;
        let acc = 0;
        for (const seg of segs) {
          acc += Math.max(1, seg.weight) / totalWeight;
          if (norm <= acc + 0.0001) return seg.color;
        }
        return segs[segs.length - 1].color;
      });
    }

    const stops =
      presetToRender.gradientStops.length >= 2
        ? presetToRender.gradientStops
        : ['#075985', '#38BDF8', '#F59E0B'];
    const drift = (tick * (presetToRender.gradientSpeed / 400)) % 1;
    return Array.from({ length: displayCount }, (_, idx) => {
      const pos = (idx / Math.max(1, displayCount - 1) + drift) % 1;
      const scaled = pos * stops.length;
      const i0 = Math.floor(scaled) % stops.length;
      const i1 = (i0 + 1) % stops.length;
      const frac = scaled - Math.floor(scaled);
      let col = lerpHex(stops[i0], stops[i1], frac);
      if (presetToRender.gradientShimmer > 0) {
        const wave = 0.5 + 0.5 * Math.sin(tick * 0.35 + idx * 0.9);
        const boost = (presetToRender.gradientShimmer / 100) * wave * 0.45;
        col = lerpHex(col, '#FFFFFF', boost);
      }
      return col;
    });
  }

  const rate = Math.max(0.25, speed / 50);

  if (effectId === 'solid') {
    const col = blendWhite(solidColor, whiteChannel);
    return Array.from({ length: displayCount }, () => col);
  }

  if (effectId === 'rainbow') {
    return Array.from({ length: displayCount }, (_, idx) =>
      hslToHex((idx * (360 / displayCount) + tick * 7 * rate) % 360, 92, 56)
    );
  }

  if (effectId === 'chase') {
    const step = Math.floor(tick * 0.45 * rate) % 3;
    const base = blendWhite(solidColor, whiteChannel);
    return Array.from({ length: displayCount }, (_, idx) => (idx % 3 === step ? base : offColor));
  }

  if (effectId === 'breathe') {
    const level = 0.2 + 0.8 * (0.5 + 0.5 * Math.sin(tick * 0.16 * rate));
    const col = lerpHex('#0F172A', blendWhite(solidColor, whiteChannel), level);
    return Array.from({ length: displayCount }, () => col);
  }

  if (effectId === 'comet') {
    const head = Math.floor(tick * 0.65 * rate) % displayCount;
    const base = blendWhite(solidColor, whiteChannel);
    return Array.from({ length: displayCount }, (_, idx) => {
      const dist = (head - idx + displayCount) % displayCount;
      if (dist === 0) return '#FFFFFF';
      if (dist <= 5) return lerpHex(base, '#0F172A', dist / 6);
      return offColor;
    });
  }

  const base = blendWhite(solidColor, whiteChannel);
  return Array.from({ length: displayCount }, (_, idx) => {
    const hash = Math.abs(Math.sin((idx + 1) * 19.31 + Math.floor(tick * 0.35 * rate) * 7.13));
    if (hash > 0.78) return '#FFFFFF';
    if (hash > 0.45) return base;
    return lerpHex(base, '#0F172A', 0.78);
  });
}
