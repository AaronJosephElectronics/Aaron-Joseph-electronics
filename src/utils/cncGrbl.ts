import {
  isWebSerialSupported,
  isWebUsbSupported,
  requestWebUsbSerialPort,
  WebUsbSerialPort,
} from './webUsbSerial';

export type CncToolHeadId = 'pen' | 'blade' | '3d-pen' | 'custom';
export type CncPresetId = 'dvd-38' | 'mini-100' | 'cnc-3018' | 'custom';
export type CncDriverType = 'a4988' | 'drv8825';
export type CncConnectionMode = 'sim' | 'usb-serial' | 'webusb-otg';

export interface CncToolHead {
  id: CncToolHeadId;
  label: string;
  shortLabel: string;
  isAccessory?: boolean;
  description: string;
  feedRate: number;
  rapidHint: number;
  zUp: number;
  zDown: number;
  useSpindleRelay: boolean;
  spindleOnCmd: string;
  spindleOffCmd: string;
  safetyNote: string;
}

export const CNC_TOOL_HEADS: CncToolHead[] = [
  {
    id: 'pen',
    label: 'Pen Plotter',
    shortLabel: 'Pen',
    description: 'Fine-tip marker or ballpoint pen for writing, labels, and small PCB layouts.',
    feedRate: 360,
    rapidHint: 500,
    zUp: 3,
    zDown: 0,
    useSpindleRelay: false,
    spindleOnCmd: 'M3 S1000',
    spindleOffCmd: 'M5',
    safetyNote: 'Use a light spring or soft mount so the pen presses gently without bending the sled.',
  },
  {
    id: 'blade',
    label: 'Craft Blade',
    shortLabel: 'Blade',
    description: 'Light drag knife for thin paper, tape, or soft vinyl stickers.',
    feedRate: 240,
    rapidHint: 450,
    zUp: 4,
    zDown: -0.2,
    useSpindleRelay: false,
    spindleOnCmd: 'M3 S1000',
    spindleOffCmd: 'M5',
    safetyNote: 'Keep a cutting mat underneath and make shallow passes so the blade never snags.',
  },
  {
    id: '3d-pen',
    label: '3D Pen (Optional)',
    shortLabel: '3D Pen',
    isAccessory: true,
    description: 'Clip-on 3D printing pen accessory for small PLA shapes (~38 mm). Split bigger parts and glue.',
    feedRate: 180,
    rapidHint: 360,
    zUp: 2,
    zDown: 0,
    useSpindleRelay: true,
    spindleOnCmd: 'M3 S1000',
    spindleOffCmd: 'M5',
    safetyNote: 'Nozzle reaches ~200 °C. Keep away from hot glue and plastic mounts; never leave unattended.',
  },
  {
    id: 'custom',
    label: 'Custom Tool',
    shortLabel: 'Custom',
    description: 'Stylus, soft embosser, or your own mounted tool head with custom feed and Z height.',
    feedRate: 300,
    rapidHint: 500,
    zUp: 3,
    zDown: 0,
    useSpindleRelay: false,
    spindleOnCmd: 'M3 S1000',
    spindleOffCmd: 'M5',
    safetyNote: 'Test with a dry air-pass above the bed before lowering the tool to touch your material.',
  },
];

export interface CncMachineConfig {
  presetId: CncPresetId;
  name: string;
  bedX: number;
  bedY: number;
  bedZ: number;
  stepsX: number;
  stepsY: number;
  stepsZ: number;
  maxRateXY: number;
  maxRateZ: number;
  accelXY: number;
  accelZ: number;
  baudRate: number;
  activeTool: CncToolHeadId;
  toolFeedRate: number;
  zUp: number;
  zDown: number;
  useSpindleRelay: boolean;
}

export const CNC_MACHINE_PRESETS: Array<{
  id: CncPresetId;
  label: string;
  subtitle: string;
  config: Partial<CncMachineConfig>;
}> = [
  {
    id: 'dvd-38',
    label: 'DVD-Drive Mini (38×38)',
    subtitle: '3 salvaged optical drives · metal frame',
    config: {
      presetId: 'dvd-38',
      name: 'DVD-Drive Mini CNC',
      bedX: 38,
      bedY: 38,
      bedZ: 38,
      stepsX: 106.667,
      stepsY: 106.667,
      stepsZ: 106.667,
      maxRateXY: 450,
      maxRateZ: 250,
      accelXY: 20,
      accelZ: 15,
    },
  },
  {
    id: 'mini-100',
    label: 'Mini Frame (100×100)',
    subtitle: 'Small NEMA-17 belt/screw build',
    config: {
      presetId: 'mini-100',
      name: 'Mini 100 CNC',
      bedX: 100,
      bedY: 100,
      bedZ: 50,
      stepsX: 80,
      stepsY: 80,
      stepsZ: 400,
      maxRateXY: 1500,
      maxRateZ: 500,
      accelXY: 80,
      accelZ: 40,
    },
  },
  {
    id: 'cnc-3018',
    label: 'Desktop 3018 (300×180)',
    subtitle: 'Standard hobby lead-screw CNC',
    config: {
      presetId: 'cnc-3018',
      name: 'Desktop 3018 CNC',
      bedX: 300,
      bedY: 180,
      bedZ: 45,
      stepsX: 800,
      stepsY: 800,
      stepsZ: 800,
      maxRateXY: 2000,
      maxRateZ: 600,
      accelXY: 100,
      accelZ: 50,
    },
  },
  {
    id: 'custom',
    label: 'Custom Size',
    subtitle: 'Build your own dimensions',
    config: {
      presetId: 'custom',
      name: 'My Custom CNC',
    },
  },
];

export const DEFAULT_MACHINE_CONFIG: CncMachineConfig = {
  presetId: 'dvd-38',
  name: 'DVD-Drive Mini CNC',
  bedX: 38,
  bedY: 38,
  bedZ: 38,
  stepsX: 106.667,
  stepsY: 106.667,
  stepsZ: 106.667,
  maxRateXY: 450,
  maxRateZ: 250,
  accelXY: 20,
  accelZ: 15,
  baudRate: 115200,
  activeTool: 'pen',
  toolFeedRate: 360,
  zUp: 3,
  zDown: 0,
  useSpindleRelay: false,
};

export interface CncPoint {
  x: number;
  y: number;
  z: number;
}

export interface CncSegment {
  lineIndex: number;
  gcodeLine: string;
  motion: 'rapid' | 'work';
  spindleOn: boolean;
  from: CncPoint;
  to: CncPoint;
  feedRate: number;
  lengthMm: number;
  layerZ: number;
}

export interface ParsedGcode {
  lines: string[];
  segments: CncSegment[];
  bounds: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number };
  totalRapidMm: number;
  totalWorkMm: number;
  estimatedSeconds: number;
  layers: number[];
  commandCount: number;
  exceedsBed: boolean;
  warning?: string;
}

export function stripGcodeComment(line: string): string {
  return line.replace(/\(.*?\)/g, '').split(';')[0].trim();
}

function parseWords(clean: string): Record<string, number> {
  const words: Record<string, number> = {};
  const regex = /([A-Za-z])([+-]?(?:\d+\.?\d*|\.\d+))/g;
  let match: RegExpExecArray | null = null;
  while ((match = regex.exec(clean)) !== null) {
    words[match[1].toUpperCase()] = Number.parseFloat(match[2]);
  }
  return words;
}

export function parseGcodeProgram(
  source: string,
  bedX: number,
  bedY: number,
  bedZ: number,
  defaultFeed = 360
): ParsedGcode {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const segments: CncSegment[] = [];

  let cur: CncPoint = { x: 0, y: 0, z: 0 };
  let isAbsolute = true;
  let unitScale = 1; // 1 = mm, 25.4 = inch
  let feedRate = Math.max(10, defaultFeed);
  let activeMotion: 'G0' | 'G1' | 'G2' | 'G3' = 'G0';
  let spindleOn = false;

  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  let minZ = Number.POSITIVE_INFINITY;
  let maxZ = Number.NEGATIVE_INFINITY;
  let totalRapidMm = 0;
  let totalWorkMm = 0;
  let estimatedSeconds = 0;
  let commandCount = 0;
  const layerSet = new Set<number>();

  const includePoint = (p: CncPoint) => {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  };

  for (let i = 0; i < lines.length; i++) {
    const clean = stripGcodeComment(lines[i]);
    if (!clean) continue;
    commandCount++;

    const words = parseWords(clean);
    const upper = clean.toUpperCase();

    if (upper.includes('G20')) unitScale = 25.4;
    if (upper.includes('G21')) unitScale = 1;
    if (upper.includes('G90')) isAbsolute = true;
    if (upper.includes('G91')) isAbsolute = false;

    if (words.M === 3 || words.M === 4) {
      spindleOn = words.S === undefined || words.S > 0;
    } else if (words.M === 5) {
      spindleOn = false;
    }

    if (words.G === 92) {
      // Work coordinate zeroing preview hint (treat as no physical segment)
      if (words.X !== undefined) cur.x = words.X * unitScale;
      if (words.Y !== undefined) cur.y = words.Y * unitScale;
      if (words.Z !== undefined) cur.z = words.Z * unitScale;
      continue;
    }

    if (words.F !== undefined && Number.isFinite(words.F) && words.F > 0) {
      feedRate = words.F * unitScale;
    }

    if (words.G === 0) activeMotion = 'G0';
    else if (words.G === 1) activeMotion = 'G1';
    else if (words.G === 2) activeMotion = 'G2';
    else if (words.G === 3) activeMotion = 'G3';

    const hasAxis = words.X !== undefined || words.Y !== undefined || words.Z !== undefined;
    if (!hasAxis && words.I === undefined && words.J === undefined) continue;

    const target: CncPoint = {
      x: words.X !== undefined ? (isAbsolute ? words.X * unitScale : cur.x + words.X * unitScale) : cur.x,
      y: words.Y !== undefined ? (isAbsolute ? words.Y * unitScale : cur.y + words.Y * unitScale) : cur.y,
      z: words.Z !== undefined ? (isAbsolute ? words.Z * unitScale : cur.z + words.Z * unitScale) : cur.z,
    };

    if (activeMotion === 'G2' || activeMotion === 'G3') {
      const iOff = (words.I ?? 0) * unitScale;
      const jOff = (words.J ?? 0) * unitScale;
      const cx = cur.x + iOff;
      const cy = cur.y + jOff;
      const rStart = Math.hypot(cur.x - cx, cur.y - cy);
      const rEnd = Math.hypot(target.x - cx, target.y - cy);
      const radius = (rStart + rEnd) / 2;
      if (radius > 0.01) {
        const startA = Math.atan2(cur.y - cy, cur.x - cx);
        let endA = Math.atan2(target.y - cy, target.x - cx);
        const clockwise = activeMotion === 'G2';
        let sweep = endA - startA;
        if (clockwise) {
          if (sweep >= 0) sweep -= Math.PI * 2;
        } else if (sweep <= 0) {
          sweep += Math.PI * 2;
        }
        if (Math.hypot(target.x - cur.x, target.y - cur.y) < 0.001) {
          sweep = clockwise ? -Math.PI * 2 : Math.PI * 2;
        }
        const steps = Math.max(8, Math.min(72, Math.ceil((Math.abs(sweep) * radius) / 0.8)));
        let prev = { ...cur };
        const layerZ = Math.round(target.z * 100) / 100;
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const a = startA + sweep * t;
          const nextPt: CncPoint = {
            x: cx + Math.cos(a) * radius,
            y: cy + Math.sin(a) * radius,
            z: cur.z + (target.z - cur.z) * t,
          };
          const len = Math.hypot(nextPt.x - prev.x, nextPt.y - prev.y, nextPt.z - prev.z);
          segments.push({
            lineIndex: i,
            gcodeLine: clean,
            motion: 'work',
            spindleOn,
            from: prev,
            to: nextPt,
            feedRate,
            lengthMm: len,
            layerZ,
          });
          includePoint(prev);
          includePoint(nextPt);
          totalWorkMm += len;
          estimatedSeconds += (len / Math.max(30, feedRate)) * 60;
          prev = nextPt;
        }
        layerSet.add(layerZ);
        cur = target;
        continue;
      }
    }

    const len = Math.hypot(target.x - cur.x, target.y - cur.y, target.z - cur.z);
    if (len > 0.0001) {
      const motion = activeMotion === 'G0' ? 'rapid' : 'work';
      const layerZ = Math.round(target.z * 100) / 100;
      segments.push({
        lineIndex: i,
        gcodeLine: clean,
        motion,
        spindleOn,
        from: { ...cur },
        to: { ...target },
        feedRate: motion === 'rapid' ? Math.max(450, feedRate) : feedRate,
        lengthMm: len,
        layerZ,
      });
      includePoint(cur);
      includePoint(target);
      if (motion === 'rapid') {
        totalRapidMm += len;
        estimatedSeconds += (len / Math.max(300, feedRate * 1.4)) * 60;
      } else {
        totalWorkMm += len;
        estimatedSeconds += (len / Math.max(30, feedRate)) * 60;
        if (Math.abs(target.z - cur.z) < 0.001 && Math.hypot(target.x - cur.x, target.y - cur.y) > 0.01) {
          layerSet.add(layerZ);
        }
      }
    }
    cur = target;
  }

  if (!Number.isFinite(minX)) {
    minX = maxX = minY = maxY = minZ = maxZ = 0;
  }

  const exceedsBed =
    minX < -0.5 ||
    minY < -0.5 ||
    maxX > bedX + 0.5 ||
    maxY > bedY + 0.5 ||
    maxZ > bedZ + 5;

  const warning = exceedsBed
    ? `Path exceeds bed (${bedX}×${bedY} mm). Range: X ${minX.toFixed(1)}..${maxX.toFixed(1)}, Y ${minY.toFixed(1)}..${maxY.toFixed(1)} mm.`
    : undefined;

  return {
    lines,
    segments,
    bounds: { minX, maxX, minY, maxY, minZ, maxZ },
    totalRapidMm,
    totalWorkMm,
    estimatedSeconds,
    layers: Array.from(layerSet).sort((a, b) => a - b),
    commandCount,
    exceedsBed,
    warning,
  };
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0s';
  const s = Math.round(seconds);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  if (m < 60) return rem > 0 ? `${m}m ${rem}s` : `${m}m`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}

export function formatMm(n: number, digits = 2): string {
  if (!Number.isFinite(n)) return '0.00';
  return n.toFixed(digits);
}

// Single-stroke geometric vector font (0..1 x 0..1 normalized per glyph)
export type StrokePolyline = Array<[number, number]>;

export const VECTOR_GLYPHS: Record<string, StrokePolyline[]> = {
  A: [[[0, 0], [0.5, 1], [1, 0]], [[0.2, 0.38], [0.8, 0.38]]],
  B: [[[0, 0], [0, 1], [0.7, 1], [0.9, 0.85], [0.9, 0.65], [0.7, 0.52], [0, 0.52]], [[0.7, 0.52], [0.95, 0.38], [0.95, 0.14], [0.7, 0], [0, 0]]],
  C: [[[0.95, 0.85], [0.7, 1], [0.25, 1], [0, 0.78], [0, 0.22], [0.25, 0], [0.7, 0], [0.95, 0.15]]],
  D: [[[0, 0], [0, 1], [0.6, 1], [0.92, 0.78], [0.92, 0.22], [0.6, 0], [0, 0]]],
  E: [[[0.9, 1], [0, 1], [0, 0], [0.9, 0]], [[0, 0.52], [0.7, 0.52]]],
  F: [[[0.9, 1], [0, 1], [0, 0]], [[0, 0.52], [0.7, 0.52]]],
  G: [[[0.95, 0.85], [0.7, 1], [0.25, 1], [0, 0.78], [0, 0.22], [0.25, 0], [0.78, 0], [0.95, 0.2], [0.95, 0.45], [0.55, 0.45]]],
  H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.52], [1, 0.52]]],
  I: [[[0.18, 1], [0.82, 1]], [[0.5, 1], [0.5, 0]], [[0.18, 0], [0.82, 0]]],
  J: [[[0.2, 1], [0.9, 1]], [[0.7, 1], [0.7, 0.2], [0.45, 0], [0.15, 0], [0, 0.2]]],
  K: [[[0, 0], [0, 1]], [[0.92, 1], [0, 0.45]], [[0.28, 0.62], [0.95, 0]]],
  L: [[[0, 1], [0, 0], [0.9, 0]]],
  M: [[[0, 0], [0, 1], [0.5, 0.35], [1, 1], [1, 0]]],
  N: [[[0, 0], [0, 1], [0.95, 0], [0.95, 1]]],
  O: [[[0.25, 1], [0.75, 1], [1, 0.78], [1, 0.22], [0.75, 0], [0.25, 0], [0, 0.22], [0, 0.78], [0.25, 1]]],
  P: [[[0, 0], [0, 1], [0.72, 1], [0.95, 0.82], [0.95, 0.62], [0.72, 0.48], [0, 0.48]]],
  Q: [[[0.25, 1], [0.75, 1], [1, 0.78], [1, 0.22], [0.75, 0], [0.25, 0], [0, 0.22], [0, 0.78], [0.25, 1]], [[0.58, 0.3], [1, -0.05]]],
  R: [[[0, 0], [0, 1], [0.72, 1], [0.95, 0.82], [0.95, 0.62], [0.72, 0.48], [0, 0.48]], [[0.48, 0.48], [0.95, 0]]],
  S: [[[0.92, 0.85], [0.72, 1], [0.25, 1], [0.05, 0.82], [0.05, 0.62], [0.9, 0.38], [0.9, 0.16], [0.7, 0], [0.25, 0], [0.05, 0.16]]],
  T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]],
  U: [[[0, 1], [0, 0.22], [0.25, 0], [0.75, 0], [1, 0.22], [1, 1]]],
  V: [[[0, 1], [0.5, 0], [1, 1]]],
  W: [[[0, 1], [0.2, 0], [0.5, 0.58], [0.8, 0], [1, 1]]],
  X: [[[0, 1], [1, 0]], [[1, 1], [0, 0]]],
  Y: [[[0, 1], [0.5, 0.48], [1, 1]], [[0.5, 0.48], [0.5, 0]]],
  Z: [[[0, 1], [1, 1], [0, 0], [1, 0]]],
  '0': [[[0.25, 1], [0.75, 1], [0.95, 0.78], [0.95, 0.22], [0.75, 0], [0.25, 0], [0.05, 0.22], [0.05, 0.78], [0.25, 1]], [[0.15, 0.2], [0.85, 0.8]]],
  '1': [[[0.25, 0.82], [0.55, 1], [0.55, 0]], [[0.2, 0], [0.9, 0]]],
  '2': [[[0.08, 0.8], [0.3, 1], [0.75, 1], [0.92, 0.8], [0.92, 0.6], [0.05, 0], [0.95, 0]]],
  '3': [[[0.08, 0.85], [0.3, 1], [0.75, 1], [0.92, 0.8], [0.92, 0.6], [0.6, 0.52], [0.35, 0.52]], [[0.6, 0.52], [0.95, 0.36], [0.95, 0.16], [0.75, 0], [0.25, 0], [0.05, 0.16]]],
  '4': [[[0.75, 0], [0.75, 1], [0.05, 0.34], [0.98, 0.34]]],
  '5': [[[0.92, 1], [0.1, 1], [0.1, 0.56], [0.75, 0.56], [0.94, 0.4], [0.94, 0.16], [0.72, 0], [0.25, 0], [0.06, 0.16]]],
  '6': [[[0.88, 0.86], [0.68, 1], [0.28, 1], [0.08, 0.78], [0.08, 0.18], [0.28, 0], [0.72, 0], [0.92, 0.2], [0.92, 0.42], [0.72, 0.56], [0.08, 0.56]]],
  '7': [[[0.06, 1], [0.94, 1], [0.36, 0]]],
  '8': [[[0.28, 0.52], [0.08, 0.66], [0.08, 0.84], [0.28, 1], [0.72, 1], [0.92, 0.84], [0.92, 0.66], [0.72, 0.52], [0.28, 0.52], [0.06, 0.36], [0.06, 0.16], [0.28, 0], [0.72, 0], [0.94, 0.16], [0.94, 0.36], [0.72, 0.52]]],
  '9': [[[0.92, 0.48], [0.28, 0.48], [0.08, 0.62], [0.08, 0.82], [0.28, 1], [0.72, 1], [0.92, 0.82], [0.92, 0.2], [0.72, 0], [0.25, 0], [0.08, 0.14]]],
  '-': [[[0.18, 0.5], [0.82, 0.5]]],
  '+': [[[0.18, 0.5], [0.82, 0.5]], [[0.5, 0.18], [0.5, 0.82]]],
  '.': [[[0.45, 0.06], [0.55, 0.06], [0.55, 0.14], [0.45, 0.14], [0.45, 0.06]]],
  ':': [[[0.45, 0.22], [0.55, 0.22]], [[0.45, 0.72], [0.55, 0.72]]],
  '/': [[[0.1, 0], [0.9, 1]]],
  '!': [[[0.5, 1], [0.5, 0.32]], [[0.5, 0.12], [0.5, 0]]],
};

export function polylinesToGcode(
  polylines: StrokePolyline[],
  cfg: Pick<CncMachineConfig, 'bedX' | 'bedY' | 'toolFeedRate' | 'zUp' | 'zDown' | 'useSpindleRelay'>,
  title: string
): string {
  const header = [
    `; ${title} — St. Joseph CNC`,
    'G21 ; millimeters',
    'G90 ; absolute positioning',
    `G0 Z${cfg.zUp.toFixed(2)}`,
  ];
  const body: string[] = [];
  for (const line of polylines) {
    if (line.length < 2) continue;
    const [sx, sy] = line[0];
    body.push(`G0 X${sx.toFixed(2)} Y${sy.toFixed(2)}`);
    body.push(`G1 Z${cfg.zDown.toFixed(2)} F${Math.max(60, Math.round(cfg.toolFeedRate * 0.6))}`);
    if (cfg.useSpindleRelay) body.push('M3 S1000');
    for (let i = 1; i < line.length; i++) {
      const [px, py] = line[i];
      body.push(`G1 X${px.toFixed(2)} Y${py.toFixed(2)} F${Math.round(cfg.toolFeedRate)}`);
    }
    if (cfg.useSpindleRelay) body.push('M5');
    body.push(`G0 Z${cfg.zUp.toFixed(2)}`);
  }
  const footer = ['G0 X0.00 Y0.00', 'M5', '; End of job'];
  return [...header, ...body, ...footer].join('\n');
}

export function fitPolylinesIntoBed(polylines: StrokePolyline[], bedX: number, bedY: number, marginMm: number): StrokePolyline[] {
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const line of polylines) {
    for (const [x, y] of line) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (!Number.isFinite(minX)) return [];
  const rawW = Math.max(0.01, maxX - minX);
  const rawH = Math.max(0.01, maxY - minY);
  const availW = Math.max(4, bedX - marginMm * 2);
  const availH = Math.max(4, bedY - marginMm * 2);
  const scale = Math.min(availW / rawW, availH / rawH);
  const offsetX = (bedX - rawW * scale) / 2 - minX * scale;
  const offsetY = (bedY - rawH * scale) / 2 - minY * scale;
  return polylines.map((line) => line.map(([x, y]) => [x * scale + offsetX, y * scale + offsetY]));
}

export function generateTextGcode(text: string, cfg: CncMachineConfig): string {
  const safeText = (text.trim() || 'AJ CNC').toUpperCase();
  const rows = safeText.split(/\r?\n/).slice(0, 4);
  const raw: StrokePolyline[] = [];
  const lineSpacing = 1.55;
  const charAdvance = 1.32;

  rows.forEach((row, rowIdx) => {
    const yBase = (rows.length - 1 - rowIdx) * lineSpacing;
    let xCursor = 0;
    for (const ch of row) {
      if (ch === ' ') {
        xCursor += 0.8;
        continue;
      }
      const glyph = VECTOR_GLYPHS[ch];
      if (glyph) {
        for (const stroke of glyph) {
          raw.push(stroke.map(([gx, gy]) => [xCursor + gx, yBase + gy]));
        }
      }
      xCursor += charAdvance;
    }
  });

  const margin = Math.max(2, Math.min(6, Math.min(cfg.bedX, cfg.bedY) * 0.1));
  const fitted = fitPolylinesIntoBed(raw, cfg.bedX, cfg.bedY, margin);
  return polylinesToGcode(fitted, cfg, `Text "${safeText.replace(/\n/g, ' ')}"`);
}

export type TestPatternId = 'square' | 'cross' | 'circles' | 'spiral' | 'star';

export function generateTestPatternGcode(pattern: TestPatternId, cfg: CncMachineConfig): string {
  const raw: StrokePolyline[] = [];
  const s = Math.max(10, Math.min(cfg.bedX, cfg.bedY) * 0.72);
  const cx = cfg.bedX / 2;
  const cy = cfg.bedY / 2;
  const r = s / 2;

  if (pattern === 'square') {
    raw.push([
      [cx - r, cy - r],
      [cx + r, cy - r],
      [cx + r, cy + r],
      [cx - r, cy + r],
      [cx - r, cy - r],
    ]);
    raw.push([[cx - r, cy - r], [cx + r, cy + r]]);
    raw.push([[cx - r, cy + r], [cx + r, cy - r]]);
  } else if (pattern === 'cross') {
    raw.push([[cx - r, cy], [cx + r, cy]]);
    raw.push([[cx, cy - r], [cx, cy + r]]);
    const tick = r * 0.12;
    for (const frac of [-0.66, -0.33, 0.33, 0.66]) {
      raw.push([[cx + r * frac, cy - tick], [cx + r * frac, cy + tick]]);
      raw.push([[cx - tick, cy + r * frac], [cx + tick, cy + r * frac]]);
    }
  } else if (pattern === 'circles') {
    for (const frac of [1, 0.68, 0.36]) {
      const pts: StrokePolyline = [];
      const rad = r * frac;
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
      }
      raw.push(pts);
    }
  } else if (pattern === 'spiral') {
    const pts: StrokePolyline = [];
    const turns = 4;
    const total = 140;
    for (let i = 0; i <= total; i++) {
      const t = i / total;
      const a = t * turns * Math.PI * 2;
      const rad = r * t;
      pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
    }
    raw.push(pts);
  } else if (pattern === 'star') {
    const pts: StrokePolyline = [];
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const rad = i % 2 === 0 ? r : r * 0.42;
      pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
    }
    raw.push(pts);
  }

  return polylinesToGcode(raw, cfg, `Calibration pattern (${pattern})`);
}

export type StackShapeId = 'box' | 'cylinder' | 'pyramid';

export function generate3dPenStackGcode(
  shape: StackShapeId,
  sizeMm: number,
  heightMm: number,
  layerHeightMm: number,
  pauseEachLayer: boolean,
  cfg: CncMachineConfig
): string {
  const clampedSize = Math.max(4, Math.min(Math.min(cfg.bedX, cfg.bedY) - 4, sizeMm));
  const clampedH = Math.max(0.4, Math.min(cfg.bedZ - 2, heightMm));
  const lh = Math.max(0.2, Math.min(1.5, layerHeightMm));
  const layers = Math.max(1, Math.round(clampedH / lh));
  const cx = cfg.bedX / 2;
  const cy = cfg.bedY / 2;
  const feed = Math.max(90, Math.min(240, cfg.toolFeedRate));

  const out: string[] = [
    `; Optional 3D Pen Accessory — ${shape} ${clampedSize.toFixed(1)}mm × ${clampedH.toFixed(1)}mm (${layers} layers)`,
    'G21 ; millimeters',
    'G90 ; absolute positioning',
    'G0 Z2.00',
  ];

  for (let l = 0; l < layers; l++) {
    const z = (l + 1) * lh;
    const t = layers > 1 ? l / (layers - 1) : 0;
    const r = (clampedSize / 2) * (shape === 'pyramid' ? Math.max(0.18, 1 - t * 0.85) : 1);
    const pts: StrokePolyline = [];

    if (shape === 'cylinder') {
      const segs = 32;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
      }
    } else {
      pts.push(
        [cx - r, cy - r],
        [cx + r, cy - r],
        [cx + r, cy + r],
        [cx - r, cy + r],
        [cx - r, cy - r]
      );
    }

    out.push(`; Layer ${l + 1}/${layers} (Z=${z.toFixed(2)} mm)`);
    if (pauseEachLayer && l > 0) {
      out.push('M5');
      out.push('G0 Z' + (z + 2).toFixed(2));
      out.push(`M0 ; Layer ${l + 1} ready — resume & hold 3D pen`);
    }
    const [sx, sy] = pts[0];
    out.push(`G0 X${sx.toFixed(2)} Y${sy.toFixed(2)}`);
    out.push(`G1 Z${z.toFixed(2)} F120`);
    out.push('M3 S1000 ; 3D pen extrude ON');
    for (let i = 1; i < pts.length; i++) {
      out.push(`G1 X${pts[i][0].toFixed(2)} Y${pts[i][1].toFixed(2)} F${Math.round(feed)}`);
    }
    out.push('M5 ; 3D pen extrude OFF');
  }

  out.push(`G0 Z${(clampedH + 4).toFixed(2)}`);
  out.push('G0 X0.00 Y0.00');
  out.push('; End of 3D pen stack');
  return out.join('\n');
}

export function convertSvgToGcode(svgText: string, cfg: CncMachineConfig): { gcode: string; count: number; error?: string } {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgText, 'image/svg+xml');
    if (doc.querySelector('parsererror')) {
      return { gcode: '', count: 0, error: 'Could not read SVG file. Make sure it is valid XML SVG markup.' };
    }
    const polylines: StrokePolyline[] = [];

    const parseNums = (raw: string | null): number[] =>
      (raw || '')
        .trim()
        .split(/[\s,]+/)
        .map(Number)
        .filter((n) => Number.isFinite(n));

    doc.querySelectorAll('line').forEach((el) => {
      const x1 = Number(el.getAttribute('x1') ?? 0);
      const y1 = Number(el.getAttribute('y1') ?? 0);
      const x2 = Number(el.getAttribute('x2') ?? 0);
      const y2 = Number(el.getAttribute('y2') ?? 0);
      polylines.push([[x1, -y1], [x2, -y2]]);
    });

    doc.querySelectorAll('rect').forEach((el) => {
      const x = Number(el.getAttribute('x') ?? 0);
      const y = Number(el.getAttribute('y') ?? 0);
      const w = Number(el.getAttribute('width') ?? 0);
      const h = Number(el.getAttribute('height') ?? 0);
      if (w > 0 && h > 0) {
        polylines.push([[x, -y], [x + w, -y], [x + w, -(y + h)], [x, -(y + h)], [x, -y]]);
      }
    });

    doc.querySelectorAll('circle, ellipse').forEach((el) => {
      const cx = Number(el.getAttribute('cx') ?? 0);
      const cy = Number(el.getAttribute('cy') ?? 0);
      const rx = Number(el.getAttribute(el.tagName === 'circle' ? 'r' : 'rx') ?? 0);
      const ry = Number(el.getAttribute(el.tagName === 'circle' ? 'r' : 'ry') ?? 0);
      if (rx > 0 && ry > 0) {
        const pts: StrokePolyline = [];
        for (let i = 0; i <= 40; i++) {
          const a = (i / 40) * Math.PI * 2;
          pts.push([cx + Math.cos(a) * rx, -(cy + Math.sin(a) * ry)]);
        }
        polylines.push(pts);
      }
    });

    doc.querySelectorAll('polyline, polygon').forEach((el) => {
      const nums = parseNums(el.getAttribute('points'));
      const pts: StrokePolyline = [];
      for (let i = 0; i + 1 < nums.length; i += 2) {
        pts.push([nums[i], -nums[i + 1]]);
      }
      if (el.tagName.toLowerCase() === 'polygon' && pts.length > 2) pts.push([...pts[0]]);
      if (pts.length > 1) polylines.push(pts);
    });

    doc.querySelectorAll('path').forEach((el) => {
      const d = el.getAttribute('d') || '';
      const tokens = d.match(/[A-Za-z]|[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/g);
      if (!tokens) return;
      let idx = 0;
      let cmd = '';
      let cx = 0;
      let cy = 0;
      let sx = 0;
      let sy = 0;
      let curPoly: StrokePolyline = [];
      const flush = () => {
        if (curPoly.length > 1) polylines.push(curPoly);
        curPoly = [];
      };
      const nextNum = () => Number.parseFloat(tokens[idx++] || '0');
      const isNum = () => idx < tokens.length && !/^[A-Za-z]$/.test(tokens[idx]);

      while (idx < tokens.length) {
        if (/^[A-Za-z]$/.test(tokens[idx])) cmd = tokens[idx++];
        if (cmd === 'M' || cmd === 'm') {
          flush();
          const x = nextNum();
          const y = nextNum();
          cx = cmd === 'm' ? cx + x : x;
          cy = cmd === 'm' ? cy + y : y;
          sx = cx;
          sy = cy;
          curPoly.push([cx, -cy]);
          cmd = cmd === 'm' ? 'l' : 'L';
        } else if (cmd === 'L' || cmd === 'l') {
          while (isNum()) {
            const x = nextNum();
            const y = nextNum();
            cx = cmd === 'l' ? cx + x : x;
            cy = cmd === 'l' ? cy + y : y;
            curPoly.push([cx, -cy]);
          }
        } else if (cmd === 'H' || cmd === 'h') {
          while (isNum()) {
            const x = nextNum();
            cx = cmd === 'h' ? cx + x : x;
            curPoly.push([cx, -cy]);
          }
        } else if (cmd === 'V' || cmd === 'v') {
          while (isNum()) {
            const y = nextNum();
            cy = cmd === 'v' ? cy + y : y;
            curPoly.push([cx, -cy]);
          }
        } else if (cmd === 'Z' || cmd === 'z') {
          curPoly.push([sx, -sy]);
          cx = sx;
          cy = sy;
          flush();
        } else if (cmd === 'C' || cmd === 'c') {
          while (isNum()) {
            const x1 = (cmd === 'c' ? cx : 0) + nextNum();
            const y1 = (cmd === 'c' ? cy : 0) + nextNum();
            const x2 = (cmd === 'c' ? cx : 0) + nextNum();
            const y2 = (cmd === 'c' ? cy : 0) + nextNum();
            const x3 = (cmd === 'c' ? cx : 0) + nextNum();
            const y3 = (cmd === 'c' ? cy : 0) + nextNum();
            for (let t = 1; t <= 8; t++) {
              const u = t / 8;
              const mu = 1 - u;
              const px = mu ** 3 * cx + 3 * mu ** 2 * u * x1 + 3 * mu * u ** 2 * x2 + u ** 3 * x3;
              const py = mu ** 3 * cy + 3 * mu ** 2 * u * y1 + 3 * mu * u ** 2 * y2 + u ** 3 * y3;
              curPoly.push([px, -py]);
            }
            cx = x3;
            cy = y3;
          }
        } else if (cmd === 'Q' || cmd === 'q') {
          while (isNum()) {
            const x1 = (cmd === 'q' ? cx : 0) + nextNum();
            const y1 = (cmd === 'q' ? cy : 0) + nextNum();
            const x2 = (cmd === 'q' ? cx : 0) + nextNum();
            const y2 = (cmd === 'q' ? cy : 0) + nextNum();
            for (let t = 1; t <= 6; t++) {
              const u = t / 6;
              const mu = 1 - u;
              const px = mu ** 2 * cx + 2 * mu * u * x1 + u ** 2 * x2;
              const py = mu ** 2 * cy + 2 * mu * u * y1 + u ** 2 * y2;
              curPoly.push([px, -py]);
            }
            cx = x2;
            cy = y2;
          }
        } else {
          if (isNum()) idx++;
        }
      }
      flush();
    });

    if (polylines.length === 0) {
      return {
        gcode: '',
        count: 0,
        error: 'No shapes found. Export text/curves as SVG paths, lines, circles, or rectangles.',
      };
    }

    const margin = Math.max(2, Math.min(5, Math.min(cfg.bedX, cfg.bedY) * 0.08));
    const fitted = fitPolylinesIntoBed(polylines, cfg.bedX, cfg.bedY, margin);
    return { gcode: polylinesToGcode(fitted, cfg, 'Imported SVG'), count: fitted.length };
  } catch {
    return { gcode: '', count: 0, error: 'Failed to parse SVG file.' };
  }
}

export function generateGrblConfigCommands(cfg: CncMachineConfig): string[] {
  return [
    `$100=${cfg.stepsX.toFixed(3)} ; X steps/mm`,
    `$101=${cfg.stepsY.toFixed(3)} ; Y steps/mm`,
    `$102=${cfg.stepsZ.toFixed(3)} ; Z steps/mm`,
    `$110=${Math.round(cfg.maxRateXY)} ; X max rate mm/min`,
    `$111=${Math.round(cfg.maxRateXY)} ; Y max rate mm/min`,
    `$112=${Math.round(cfg.maxRateZ)} ; Z max rate mm/min`,
    `$120=${Math.round(cfg.accelXY)} ; X accel mm/sec^2`,
    `$121=${Math.round(cfg.accelXY)} ; Y accel mm/sec^2`,
    `$122=${Math.round(cfg.accelZ)} ; Z accel mm/sec^2`,
    `$130=${cfg.bedX.toFixed(1)} ; X max travel mm`,
    `$131=${cfg.bedY.toFixed(1)} ; Y max travel mm`,
    `$132=${cfg.bedZ.toFixed(1)} ; Z max travel mm`,
  ];
}

export function calcCalibratedSteps(currentSteps: number, commandedMm: number, measuredMm: number): number {
  if (currentSteps <= 0 || commandedMm <= 0 || measuredMm <= 0) return currentSteps;
  return Number(((currentSteps * commandedMm) / measuredMm).toFixed(3));
}

export function calcDriverVref(driver: CncDriverType, targetCurrentAmps: number, rSenseOhm: number): number {
  if (targetCurrentAmps <= 0 || rSenseOhm <= 0) return 0;
  // Standard Pololu formulas:
  // A4988: I_max = Vref / (8 * R_sense) -> Vref = I_max * 8 * R_sense
  // DRV8825: I_max = Vref * 2 -> Vref = I_max / 2
  if (driver === 'drv8825') {
    return Number((targetCurrentAmps / 2).toFixed(3));
  }
  return Number((targetCurrentAmps * 8 * rSenseOhm).toFixed(3));
}

export interface SplitPlan {
  colsX: number;
  rowsY: number;
  layersZ: number;
  totalParts: number;
  partX: number;
  partY: number;
  partZ: number;
}

export function calcPartSplitPlan(
  objX: number,
  objY: number,
  objZ: number,
  maxBedX: number,
  maxBedY: number,
  maxBedZ: number
): SplitPlan {
  const safeX = Math.max(5, maxBedX);
  const safeY = Math.max(5, maxBedY);
  const safeZ = Math.max(5, maxBedZ);
  const colsX = Math.max(1, Math.ceil(Math.max(1, objX) / safeX));
  const rowsY = Math.max(1, Math.ceil(Math.max(1, objY) / safeY));
  const layersZ = Math.max(1, Math.ceil(Math.max(1, objZ) / safeZ));
  return {
    colsX,
    rowsY,
    layersZ,
    totalParts: colsX * rowsY * layersZ,
    partX: Number((Math.max(1, objX) / colsX).toFixed(1)),
    partY: Number((Math.max(1, objY) / rowsY).toFixed(1)),
    partZ: Number((Math.max(1, objZ) / layersZ).toFixed(1)),
  };
}

export function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Unified Desktop Web Serial + Android WebUSB OTG connection helper
export interface GrblSerialLink {
  mode: 'usb-serial' | 'webusb-otg';
  label: string;
  sendLine: (line: string) => Promise<void>;
  sendRaw: (bytes: string) => Promise<void>;
  close: () => Promise<void>;
}

interface NativeSerialPort {
  open: (options: { baudRate: number }) => Promise<void>;
  close: () => Promise<void>;
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
}

export function detectPreferredCncUsbMode(): 'usb-serial' | 'webusb-otg' | 'none' {
  const isAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);
  const hasSerial = isWebSerialSupported();
  const hasUsb = isWebUsbSupported();
  if (isAndroid && hasUsb) return 'webusb-otg';
  if (hasSerial) return 'usb-serial';
  if (hasUsb) return 'webusb-otg';
  return 'none';
}

export async function connectGrblOverUsb(
  mode: 'auto' | 'usb-serial' | 'webusb-otg',
  baudRate: number,
  onLine: (line: string) => void,
  onDisconnect: () => void,
  showAllDevices = false
): Promise<GrblSerialLink> {
  const chosen =
    mode === 'auto'
      ? detectPreferredCncUsbMode()
      : mode;

  if (chosen === 'none') {
    throw new Error('Open this page in Chrome or Edge over HTTPS to connect via USB or Android OTG.');
  }

  let readable: ReadableStream<Uint8Array> | null = null;
  let writable: WritableStream<Uint8Array> | null = null;
  let closeFn: () => Promise<void> = async () => undefined;
  let label = 'USB Serial';

  if (chosen === 'webusb-otg') {
    const port: WebUsbSerialPort = await requestWebUsbSerialPort(showAllDevices ? 'all' : 'serial-chips');
    await port.open({ baudRate });
    readable = port.readable;
    writable = port.writable;
    closeFn = () => port.close();
    label = `OTG · ${port.deviceName}`;
  } else {
    const serial = (navigator as Navigator & { serial: { requestPort: () => Promise<NativeSerialPort> } }).serial;
    const port = await serial.requestPort();
    await port.open({ baudRate });
    readable = port.readable;
    writable = port.writable;
    closeFn = () => port.close();
    label = `USB · ${baudRate} baud`;
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let closed = false;
  let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  const writer = writable?.getWriter() ?? null;

  if (readable) {
    reader = readable.getReader();
    let buffer = '';
    void (async () => {
      try {
        while (!closed && reader) {
          const { value, done } = await reader.read();
          if (done) break;
          if (!value) continue;
          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split(/\r?\n/);
          buffer = parts.pop() || '';
          for (const part of parts) {
            const trimmed = part.trim();
            if (trimmed) onLine(trimmed);
          }
        }
      } catch {
        // Disconnect or abort
      } finally {
        if (!closed) {
          closed = true;
          onDisconnect();
        }
      }
    })();
  }

  const sendRaw = async (text: string) => {
    if (closed || !writer) return;
    await writer.write(encoder.encode(text));
  };

  const sendLine = async (line: string) => {
    await sendRaw(`${line.trim()}\n`);
  };

  const close = async () => {
    if (closed) return;
    closed = true;
    try {
      await reader?.cancel();
    } catch {
      // ignore
    }
    try {
      reader?.releaseLock();
    } catch {
      // ignore
    }
    try {
      writer?.releaseLock();
    } catch {
      // ignore
    }
    await closeFn().catch(() => undefined);
  };

  return { mode: chosen, label, sendLine, sendRaw, close };
}
