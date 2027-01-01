import {
  CncMachineConfig,
  polylinesToGcode,
  StrokePolyline,
  VECTOR_GLYPHS,
} from './cncGrbl';

export interface Point2D {
  x: number;
  y: number;
}

export type Cad2dItem =
  | {
      id: string;
      type: 'line';
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      thickness: number;
      color: string;
    }
  | {
      id: string;
      type: 'angle';
      vx: number;
      vy: number;
      arm1: number;
      arm2: number;
      bendAngleDeg: number;
      rotDeg: number;
      jointStyle?: 'angle' | 'curve';
      jointRadius?: number;
      thickness: number;
      color: string;
    }
  | {
      id: string;
      type: 'arc';
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      bulge: number; // perpendicular offset at midpoint in mm
      thickness: number;
      color: string;
    }
  | {
      id: string;
      type: 'rect';
      cx: number;
      cy: number;
      w: number;
      h: number;
      rotDeg: number;
      cornerRadius: number;
      thickness: number;
      color: string;
    }
  | {
      id: string;
      type: 'circle';
      cx: number;
      cy: number;
      r: number;
      thickness: number;
      color: string;
    }
  | {
      id: string;
      type: 'text';
      x: number;
      y: number;
      text: string;
      sizeMm: number;
      rotDeg: number;
      thickness: number;
      color: string;
    };

export const CAD2D_COLORS = [
  '#075985',
  '#1F2328',
  '#DC2626',
  '#0D9488',
  '#D97706',
  '#4F46E5',
];

export function create2dId(prefix = 'p2d'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function getLineMetrics(item: Extract<Cad2dItem, { type: 'line' }>): {
  length: number;
  angleDeg: number;
} {
  const dx = item.x2 - item.x1;
  const dy = item.y2 - item.y1;
  const length = round2(Math.hypot(dx, dy));
  const angleDeg = round2((Math.atan2(dy, dx) * 180) / Math.PI);
  return { length, angleDeg };
}

export function applyLineMetrics(
  item: Extract<Cad2dItem, { type: 'line' }>,
  length: number,
  angleDeg: number
): Extract<Cad2dItem, { type: 'line' }> {
  const len = Math.max(0.5, length);
  const rad = (angleDeg * Math.PI) / 180;
  return {
    ...item,
    x2: round2(item.x1 + Math.cos(rad) * len),
    y2: round2(item.y1 + Math.sin(rad) * len),
  };
}

export function getAnglePoints(item: Extract<Cad2dItem, { type: 'angle' }>): {
  p1: Point2D;
  v: Point2D;
  p2: Point2D;
} {
  const rad1 = (item.rotDeg * Math.PI) / 180;
  const rad2 = ((item.rotDeg + item.bendAngleDeg) * Math.PI) / 180;
  return {
    p1: {
      x: round2(item.vx + Math.cos(rad1) * item.arm1),
      y: round2(item.vy + Math.sin(rad1) * item.arm1),
    },
    v: { x: item.vx, y: item.vy },
    p2: {
      x: round2(item.vx + Math.cos(rad2) * item.arm2),
      y: round2(item.vy + Math.sin(rad2) * item.arm2),
    },
  };
}

function normAngleRad(a: number): number {
  let out = a;
  while (out > Math.PI) out -= Math.PI * 2;
  while (out < -Math.PI) out += Math.PI * 2;
  return out;
}

export function sampleAnglePoints(
  item: Extract<Cad2dItem, { type: 'angle' }>,
  segs = 18
): Point2D[] {
  const { p1, v, p2 } = getAnglePoints(item);
  if (item.jointStyle !== 'curve') {
    return [p1, v, p2];
  }

  const rad1 = (item.rotDeg * Math.PI) / 180;
  const rad2 = ((item.rotDeg + item.bendAngleDeg) * Math.PI) / 180;
  const u1 = { x: Math.cos(rad1), y: Math.sin(rad1) };
  const u2 = { x: Math.cos(rad2), y: Math.sin(rad2) };

  const bendRad = Math.abs(normAngleRad(rad2 - rad1));
  if (bendRad < 0.08 || bendRad > Math.PI - 0.08) {
    return [p1, v, p2];
  }

  const desiredR = Math.max(0.5, item.jointRadius ?? 3);
  const tanHalf = Math.tan(bendRad / 2);
  const maxT = Math.max(0.25, Math.min(item.arm1, item.arm2) * 0.85);
  const t = Math.min(maxT, desiredR / tanHalf);
  const effR = t * tanHalf;
  if (effR < 0.15) return [p1, v, p2];

  const t1 = { x: v.x + u1.x * t, y: v.y + u1.y * t };
  const t2 = { x: v.x + u2.x * t, y: v.y + u2.y * t };

  const bx = u1.x + u2.x;
  const by = u1.y + u2.y;
  const bLen = Math.hypot(bx, by) || 1;
  const distVC = effR / Math.sin(bendRad / 2);
  const center = {
    x: v.x + (bx / bLen) * distVC,
    y: v.y + (by / bLen) * distVC,
  };

  const a1 = Math.atan2(t1.y - center.y, t1.x - center.x);
  const a2 = Math.atan2(t2.y - center.y, t2.x - center.x);
  const da = normAngleRad(a2 - a1);

  const pts: Point2D[] = [p1];
  for (let i = 0; i <= segs; i++) {
    const a = a1 + (da * i) / segs;
    pts.push({
      x: center.x + Math.cos(a) * effR,
      y: center.y + Math.sin(a) * effR,
    });
  }
  pts.push(p2);
  return pts;
}

export function getAngleCurveHandle(item: Extract<Cad2dItem, { type: 'angle' }>): Point2D {
  if (item.jointStyle !== 'curve') {
    return { x: item.vx, y: item.vy };
  }
  const pts = sampleAnglePoints(item, 18);
  if (pts.length <= 3) return { x: item.vx, y: item.vy };
  const mid = pts[Math.floor(pts.length / 2)];
  return { x: round2(mid.x), y: round2(mid.y) };
}

export function getArcMidPeak(item: Extract<Cad2dItem, { type: 'arc' }>): Point2D {
  const mx = (item.x1 + item.x2) / 2;
  const my = (item.y1 + item.y2) / 2;
  const dx = item.x2 - item.x1;
  const dy = item.y2 - item.y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  return { x: round2(mx + nx * item.bulge), y: round2(my + ny * item.bulge) };
}

export function sampleArcPoints(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  bulge: number,
  segs = 28
): Point2D[] {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  // Quadratic Bezier control point so curve peak at t=0.5 reaches bulge
  const ctrlX = mx + nx * (bulge * 2);
  const ctrlY = my + ny * (bulge * 2);
  const pts: Point2D[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const omt = 1 - t;
    pts.push({
      x: omt * omt * x1 + 2 * omt * t * ctrlX + t * t * x2,
      y: omt * omt * y1 + 2 * omt * t * ctrlY + t * t * y2,
    });
  }
  return pts;
}

export function sampleRectPoints(item: Extract<Cad2dItem, { type: 'rect' }>): Point2D[] {
  const hw = Math.max(0.5, item.w / 2);
  const hh = Math.max(0.5, item.h / 2);
  const cr = Math.max(0, Math.min(item.cornerRadius || 0, hw - 0.1, hh - 0.1));
  const local: Point2D[] = [];

  if (cr <= 0.15) {
    local.push(
      { x: -hw, y: -hh },
      { x: hw, y: -hh },
      { x: hw, y: hh },
      { x: -hw, y: hh },
      { x: -hw, y: -hh }
    );
  } else {
    const corners: Array<{ cx: number; cy: number; a0: number; a1: number }> = [
      { cx: hw - cr, cy: -hh + cr, a0: -Math.PI / 2, a1: 0 },
      { cx: hw - cr, cy: hh - cr, a0: 0, a1: Math.PI / 2 },
      { cx: -hw + cr, cy: hh - cr, a0: Math.PI / 2, a1: Math.PI },
      { cx: -hw + cr, cy: -hh + cr, a0: Math.PI, a1: (Math.PI * 3) / 2 },
    ];
    for (const c of corners) {
      for (let i = 0; i <= 5; i++) {
        const a = c.a0 + ((c.a1 - c.a0) * i) / 5;
        local.push({ x: c.cx + Math.cos(a) * cr, y: c.cy + Math.sin(a) * cr });
      }
    }
    if (local.length > 0) local.push({ ...local[0] });
  }

  const rad = ((item.rotDeg || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return local.map((p) => ({
    x: item.cx + p.x * cos - p.y * sin,
    y: item.cy + p.x * sin + p.y * cos,
  }));
}

export function sampleTextPolylines(item: Extract<Cad2dItem, { type: 'text' }>): StrokePolyline[] {
  const safe = (item.text.trim() || 'TEXT').toUpperCase().slice(0, 24);
  const h = Math.max(2, item.sizeMm || 6);
  const advance = h * 1.15;
  const rad = ((item.rotDeg || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const out: StrokePolyline[] = [];

  let cursor = 0;
  for (const ch of safe) {
    if (ch === ' ') {
      cursor += h * 0.65;
      continue;
    }
    const glyph = VECTOR_GLYPHS[ch];
    if (glyph) {
      for (const stroke of glyph) {
        out.push(
          stroke.map(([gx, gy]) => {
            const lx = cursor + gx * h;
            const ly = gy * h;
            return [item.x + lx * cos - ly * sin, item.y + lx * sin + ly * cos];
          })
        );
      }
    }
    cursor += advance;
  }
  return out;
}

export function itemCenterAndEndpoints(item: Cad2dItem): Point2D[] {
  if (item.type === 'line') {
    return [
      { x: item.x1, y: item.y1 },
      { x: item.x2, y: item.y2 },
    ];
  }
  if (item.type === 'angle') {
    const { p1, v, p2 } = getAnglePoints(item);
    return [p1, v, p2];
  }
  if (item.type === 'arc') {
    return [
      { x: item.x1, y: item.y1 },
      { x: item.x2, y: item.y2 },
    ];
  }
  if (item.type === 'rect' || item.type === 'circle') {
    return [{ x: item.cx, y: item.cy }];
  }
  return [{ x: item.x, y: item.y }];
}

export function translateCad2dItem(item: Cad2dItem, dx: number, dy: number): Cad2dItem {
  if (item.type === 'line') {
    return {
      ...item,
      x1: round2(item.x1 + dx),
      y1: round2(item.y1 + dy),
      x2: round2(item.x2 + dx),
      y2: round2(item.y2 + dy),
    };
  }
  if (item.type === 'angle') {
    return { ...item, vx: round2(item.vx + dx), vy: round2(item.vy + dy) };
  }
  if (item.type === 'arc') {
    return {
      ...item,
      x1: round2(item.x1 + dx),
      y1: round2(item.y1 + dy),
      x2: round2(item.x2 + dx),
      y2: round2(item.y2 + dy),
    };
  }
  if (item.type === 'rect' || item.type === 'circle') {
    return { ...item, cx: round2(item.cx + dx), cy: round2(item.cy + dy) };
  }
  return { ...item, x: round2(item.x + dx), y: round2(item.y + dy) };
}

function offsetPolyline(poly: StrokePolyline, offsetMm: number): StrokePolyline {
  if (poly.length < 2 || Math.abs(offsetMm) < 1e-4) return poly;
  const out: StrokePolyline = [];
  for (let i = 0; i < poly.length; i++) {
    const prev = poly[Math.max(0, i - 1)];
    const next = poly[Math.min(poly.length - 1, i + 1)];
    const dx = next[0] - prev[0];
    const dy = next[1] - prev[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    out.push([poly[i][0] + nx * offsetMm, poly[i][1] + ny * offsetMm]);
  }
  return out;
}

export function itemToPolylines(
  item: Cad2dItem,
  multiPassThickness: boolean,
  toolStepMm = 0.6
): StrokePolyline[] {
  const base: StrokePolyline[] = [];

  if (item.type === 'line') {
    base.push([
      [item.x1, item.y1],
      [item.x2, item.y2],
    ]);
  } else if (item.type === 'angle') {
    const pts = sampleAnglePoints(item, 18);
    base.push(pts.map((p) => [p.x, p.y]));
  } else if (item.type === 'arc') {
    const pts = sampleArcPoints(item.x1, item.y1, item.x2, item.y2, item.bulge, 28);
    base.push(pts.map((p) => [p.x, p.y]));
  } else if (item.type === 'rect') {
    const pts = sampleRectPoints(item);
    base.push(pts.map((p) => [p.x, p.y]));
  } else if (item.type === 'circle') {
    const segs = 40;
    const ring: StrokePolyline = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      ring.push([item.cx + Math.cos(a) * item.r, item.cy + Math.sin(a) * item.r]);
    }
    base.push(ring);
  } else if (item.type === 'text') {
    base.push(...sampleTextPolylines(item));
  }

  if (!multiPassThickness || item.thickness <= toolStepMm * 1.4) {
    return base;
  }

  const totalExtra = Math.min(4, Math.max(1, Math.floor((item.thickness - toolStepMm) / (toolStepMm * 0.8))));
  const expanded: StrokePolyline[] = [...base];
  const halfStep = Math.max(0.25, toolStepMm * 0.75);
  for (let k = 1; k <= totalExtra; k++) {
    const offset = k * halfStep;
    for (const poly of base) {
      expanded.push(offsetPolyline(poly, offset));
      expanded.push(offsetPolyline(poly, -offset));
    }
  }
  return expanded;
}

export function compute2dBounds(items: Cad2dItem[]): {
  widthMm: number;
  heightMm: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const item of items) {
    for (const poly of itemToPolylines(item, false)) {
      for (const [x, y] of poly) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (!Number.isFinite(minX)) {
    return { widthMm: 0, heightMm: 0, minX: 0, maxX: 0, minY: 0, maxY: 0 };
  }
  return {
    widthMm: +Math.max(0, maxX - minX).toFixed(1),
    heightMm: +Math.max(0, maxY - minY).toFixed(1),
    minX,
    maxX,
    minY,
    maxY,
  };
}

export function exportItemsToSvg(items: Cad2dItem[], bedX: number, bedY: number): string {
  const els: string[] = [];
  for (const item of items) {
    const stroke = item.color || '#075985';
    const sw = Math.max(0.2, item.thickness || 0.8);
    if (item.type === 'line') {
      els.push(
        `  <line x1="${item.x1.toFixed(2)}" y1="${(bedY - item.y1).toFixed(2)}" x2="${item.x2.toFixed(2)}" y2="${(bedY - item.y2).toFixed(2)}" stroke="${stroke}" stroke-width="${sw.toFixed(2)}" stroke-linecap="round" />`
      );
    } else if (item.type === 'circle') {
      els.push(
        `  <circle cx="${item.cx.toFixed(2)}" cy="${(bedY - item.cy).toFixed(2)}" r="${item.r.toFixed(2)}" fill="none" stroke="${stroke}" stroke-width="${sw.toFixed(2)}" />`
      );
    } else {
      for (const poly of itemToPolylines(item, false)) {
        if (poly.length < 2) continue;
        const ptsAttr = poly.map(([x, y]) => `${x.toFixed(2)},${(bedY - y).toFixed(2)}`).join(' ');
        els.push(
          `  <polyline points="${ptsAttr}" fill="none" stroke="${stroke}" stroke-width="${sw.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" />`
        );
      }
    }
  }
  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${bedX}mm" height="${bedY}mm" viewBox="0 0 ${bedX} ${bedY}">`,
    ...els,
    `</svg>`,
  ].join('\n');
}

export function exportItemsToGcode(
  items: Cad2dItem[],
  cfg: Pick<CncMachineConfig, 'bedX' | 'bedY' | 'toolFeedRate' | 'zUp' | 'zDown' | 'useSpindleRelay'>,
  title: string,
  multiPassThickness: boolean,
  toolStepMm = 0.6
): string {
  const polylines: StrokePolyline[] = [];
  for (const item of items) {
    polylines.push(...itemToPolylines(item, multiPassThickness, toolStepMm));
  }
  return polylinesToGcode(polylines, cfg, title || 'St. Joseph 2D');
}

/**
 * Parses an imported .svg file into editable Cad2dItems (scaled & centered to fit the active bed).
 */
export function parseSvgToCad2dItems(
  svgText: string,
  bedX: number,
  bedY: number
): { items: Cad2dItem[]; error?: string } {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgText, 'image/svg+xml');
    if (doc.querySelector('parsererror')) {
      return { items: [], error: 'Could not read SVG file.' };
    }

    const rawLines: Array<{ x1: number; y1: number; x2: number; y2: number; color: string }> = [];
    const rawCircles: Array<{ cx: number; cy: number; r: number; color: string }> = [];

    const parseNums = (raw: string | null): number[] =>
      (raw || '')
        .trim()
        .split(/[\s,]+/)
        .map(Number)
        .filter((n) => Number.isFinite(n));

    const getStroke = (el: Element) => {
      const s = el.getAttribute('stroke');
      return s && s !== 'none' ? s : '#075985';
    };

    doc.querySelectorAll('line').forEach((el) => {
      rawLines.push({
        x1: Number(el.getAttribute('x1') ?? 0),
        y1: -Number(el.getAttribute('y1') ?? 0),
        x2: Number(el.getAttribute('x2') ?? 0),
        y2: -Number(el.getAttribute('y2') ?? 0),
        color: getStroke(el),
      });
    });

    doc.querySelectorAll('rect').forEach((el) => {
      const x = Number(el.getAttribute('x') ?? 0);
      const y = Number(el.getAttribute('y') ?? 0);
      const w = Number(el.getAttribute('width') ?? 0);
      const h = Number(el.getAttribute('height') ?? 0);
      const c = getStroke(el);
      if (w > 0 && h > 0) {
        rawLines.push(
          { x1: x, y1: -y, x2: x + w, y2: -y, color: c },
          { x1: x + w, y1: -y, x2: x + w, y2: -(y + h), color: c },
          { x1: x + w, y1: -(y + h), x2: x, y2: -(y + h), color: c },
          { x1: x, y1: -(y + h), x2: x, y2: -y, color: c }
        );
      }
    });

    doc.querySelectorAll('circle').forEach((el) => {
      const cx = Number(el.getAttribute('cx') ?? 0);
      const cy = Number(el.getAttribute('cy') ?? 0);
      const r = Number(el.getAttribute('r') ?? 0);
      if (r > 0) rawCircles.push({ cx, cy: -cy, r, color: getStroke(el) });
    });

    doc.querySelectorAll('polyline, polygon').forEach((el) => {
      const nums = parseNums(el.getAttribute('points'));
      const c = getStroke(el);
      const pts: Point2D[] = [];
      for (let i = 0; i + 1 < nums.length; i += 2) {
        pts.push({ x: nums[i], y: -nums[i + 1] });
      }
      if (el.tagName.toLowerCase() === 'polygon' && pts.length >= 2) pts.push({ ...pts[0] });
      for (let i = 0; i + 1 < pts.length; i++) {
        rawLines.push({ x1: pts[i].x, y1: pts[i].y, x2: pts[i + 1].x, y2: pts[i + 1].y, color: c });
      }
    });

    doc.querySelectorAll('path').forEach((el) => {
      const d = el.getAttribute('d') || '';
      const c = getStroke(el);
      const tokens = d.match(/[A-Za-z]|[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/g);
      if (!tokens) return;
      let idx = 0;
      let cmd = '';
      let cx = 0;
      let cy = 0;
      let sx = 0;
      let sy = 0;
      const nextNum = () => Number.parseFloat(tokens[idx++] || '0');
      const isNum = () => idx < tokens.length && !/^[A-Za-z]$/.test(tokens[idx]);

      while (idx < tokens.length) {
        if (/^[A-Za-z]$/.test(tokens[idx])) cmd = tokens[idx++];
        if (cmd === 'M' || cmd === 'm') {
          const x = nextNum();
          const y = nextNum();
          cx = cmd === 'm' ? cx + x : x;
          cy = cmd === 'm' ? cy + y : y;
          sx = cx;
          sy = cy;
          cmd = cmd === 'm' ? 'l' : 'L';
        } else if (cmd === 'L' || cmd === 'l') {
          while (isNum()) {
            const x = nextNum();
            const y = nextNum();
            const nx = cmd === 'l' ? cx + x : x;
            const ny = cmd === 'l' ? cy + y : y;
            rawLines.push({ x1: cx, y1: -cy, x2: nx, y2: -ny, color: c });
            cx = nx;
            cy = ny;
          }
        } else if (cmd === 'H' || cmd === 'h') {
          while (isNum()) {
            const x = nextNum();
            const nx = cmd === 'h' ? cx + x : x;
            rawLines.push({ x1: cx, y1: -cy, x2: nx, y2: -cy, color: c });
            cx = nx;
          }
        } else if (cmd === 'V' || cmd === 'v') {
          while (isNum()) {
            const y = nextNum();
            const ny = cmd === 'v' ? cy + y : y;
            rawLines.push({ x1: cx, y1: -cy, x2: cx, y2: -ny, color: c });
            cy = ny;
          }
        } else if (cmd === 'Z' || cmd === 'z') {
          if (Math.hypot(cx - sx, cy - sy) > 1e-3) {
            rawLines.push({ x1: cx, y1: -cy, x2: sx, y2: -sy, color: c });
          }
          cx = sx;
          cy = sy;
        } else {
          if (isNum()) idx++;
        }
      }
    });

    if (rawLines.length === 0 && rawCircles.length === 0) {
      return { items: [], error: 'No lines, rectangles, circles, or paths found in that SVG.' };
    }

    // Compute bounds and center nicely inside the CNC bed
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const l of rawLines) {
      minX = Math.min(minX, l.x1, l.x2);
      maxX = Math.max(maxX, l.x1, l.x2);
      minY = Math.min(minY, l.y1, l.y2);
      maxY = Math.max(maxY, l.y1, l.y2);
    }
    for (const c of rawCircles) {
      minX = Math.min(minX, c.cx - c.r);
      maxX = Math.max(maxX, c.cx + c.r);
      minY = Math.min(minY, c.cy - c.r);
      maxY = Math.max(maxY, c.cy + c.r);
    }

    const rawW = Math.max(0.1, maxX - minX);
    const rawH = Math.max(0.1, maxY - minY);
    const margin = Math.max(2, Math.min(bedX, bedY) * 0.08);
    const scale = Math.min((bedX - margin * 2) / rawW, (bedY - margin * 2) / rawH);
    const ox = (bedX - rawW * scale) / 2 - minX * scale;
    const oy = (bedY - rawH * scale) / 2 - minY * scale;

    const items: Cad2dItem[] = [];
    for (const l of rawLines.slice(0, 220)) {
      items.push({
        id: create2dId('ln'),
        type: 'line',
        x1: round2(l.x1 * scale + ox),
        y1: round2(l.y1 * scale + oy),
        x2: round2(l.x2 * scale + ox),
        y2: round2(l.y2 * scale + oy),
        thickness: 0.8,
        color: l.color,
      });
    }
    for (const c of rawCircles.slice(0, 80)) {
      items.push({
        id: create2dId('cir'),
        type: 'circle',
        cx: round2(c.cx * scale + ox),
        cy: round2(c.cy * scale + oy),
        r: Math.max(0.5, round2(c.r * scale)),
        thickness: 0.8,
        color: c.color,
      });
    }

    return { items };
  } catch {
    return { items: [], error: 'Failed to parse SVG file.' };
  }
}

export interface ConnectedLineJoint {
  endpoint: 'start' | 'end';
  otherLineId: string;
  vertex: Point2D;
  bendAngleDeg: number;
}

export function findConnectedLineJoints(
  items: Cad2dItem[],
  lineId: string,
  tolMm = 0.75
): ConnectedLineJoint[] {
  const target = items.find((i): i is Extract<Cad2dItem, { type: 'line' }> => i.id === lineId && i.type === 'line');
  if (!target) return [];

  const out: ConnectedLineJoint[] = [];
  const otherLines = items.filter((i): i is Extract<Cad2dItem, { type: 'line' }> => i.id !== lineId && i.type === 'line');

  const checkEnd = (endpoint: 'start' | 'end', vertex: Point2D, farTarget: Point2D) => {
    for (const other of otherLines) {
      const d1 = Math.hypot(other.x1 - vertex.x, other.y1 - vertex.y);
      const d2 = Math.hypot(other.x2 - vertex.x, other.y2 - vertex.y);
      if (d1 > tolMm && d2 > tolMm) continue;
      const farOther = d1 <= d2 ? { x: other.x2, y: other.y2 } : { x: other.x1, y: other.y1 };
      const a1 = Math.atan2(farTarget.y - vertex.y, farTarget.x - vertex.x);
      const a2 = Math.atan2(farOther.y - vertex.y, farOther.x - vertex.x);
      const diff = round2((normAngleRad(a2 - a1) * 180) / Math.PI);
      out.push({
        endpoint,
        otherLineId: other.id,
        vertex: { x: vertex.x, y: vertex.y },
        bendAngleDeg: diff,
      });
      break;
    }
  };

  checkEnd('start', { x: target.x1, y: target.y1 }, { x: target.x2, y: target.y2 });
  checkEnd('end', { x: target.x2, y: target.y2 }, { x: target.x1, y: target.y1 });
  return out;
}

export function mergeLinesIntoAngle(
  lineA: Extract<Cad2dItem, { type: 'line' }>,
  lineB: Extract<Cad2dItem, { type: 'line' }>,
  vertex: Point2D,
  jointStyle: 'angle' | 'curve'
): Extract<Cad2dItem, { type: 'angle' }> {
  const farA =
    Math.hypot(lineA.x1 - vertex.x, lineA.y1 - vertex.y) <= Math.hypot(lineA.x2 - vertex.x, lineA.y2 - vertex.y)
      ? { x: lineA.x2, y: lineA.y2 }
      : { x: lineA.x1, y: lineA.y1 };
  const farB =
    Math.hypot(lineB.x1 - vertex.x, lineB.y1 - vertex.y) <= Math.hypot(lineB.x2 - vertex.x, lineB.y2 - vertex.y)
      ? { x: lineB.x2, y: lineB.y2 }
      : { x: lineB.x1, y: lineB.y1 };

  const a1 = Math.atan2(farA.y - vertex.y, farA.x - vertex.x);
  const a2 = Math.atan2(farB.y - vertex.y, farB.x - vertex.x);
  const arm1 = Math.max(1, round2(Math.hypot(farA.x - vertex.x, farA.y - vertex.y)));
  const arm2 = Math.max(1, round2(Math.hypot(farB.x - vertex.x, farB.y - vertex.y)));
  const rotDeg = round2((a1 * 180) / Math.PI);
  const bendAngleDeg = round2((normAngleRad(a2 - a1) * 180) / Math.PI);
  const defaultR = round2(Math.max(1, Math.min(4, Math.min(arm1, arm2) * 0.35)));

  return {
    id: create2dId('ang'),
    type: 'angle',
    vx: round2(vertex.x),
    vy: round2(vertex.y),
    arm1,
    arm2,
    bendAngleDeg,
    rotDeg,
    jointStyle,
    jointRadius: defaultR,
    thickness: lineA.thickness,
    color: lineA.color,
  };
}

export function splitAngleIntoLines(
  item: Extract<Cad2dItem, { type: 'angle' }>
): [Extract<Cad2dItem, { type: 'line' }>, Extract<Cad2dItem, { type: 'line' }>] {
  const { p1, v, p2 } = getAnglePoints(item);
  return [
    {
      id: create2dId('ln'),
      type: 'line',
      x1: round2(v.x),
      y1: round2(v.y),
      x2: round2(p1.x),
      y2: round2(p1.y),
      thickness: item.thickness,
      color: item.color,
    },
    {
      id: create2dId('ln'),
      type: 'line',
      x1: round2(v.x),
      y1: round2(v.y),
      x2: round2(p2.x),
      y2: round2(p2.y),
      thickness: item.thickness,
      color: item.color,
    },
  ];
}

export function convertLineToAngleJoint(
  item: Extract<Cad2dItem, { type: 'line' }>,
  jointStyle: 'angle' | 'curve' = 'angle'
): Extract<Cad2dItem, { type: 'angle' }> {
  const { length, angleDeg } = getLineMetrics(item);
  const mx = round2((item.x1 + item.x2) / 2);
  const my = round2((item.y1 + item.y2) / 2);
  const arm = Math.max(2, round2(length * 0.5));
  return {
    id: item.id,
    type: 'angle',
    vx: mx,
    vy: my,
    arm1: arm,
    arm2: arm,
    bendAngleDeg: 90,
    rotDeg: angleDeg,
    jointStyle,
    jointRadius: round2(Math.max(1, Math.min(4, arm * 0.35))),
    thickness: item.thickness,
    color: item.color,
  };
}

export function convertLineToArc(
  item: Extract<Cad2dItem, { type: 'line' }>
): Extract<Cad2dItem, { type: 'arc' }> {
  const { length } = getLineMetrics(item);
  return {
    id: item.id,
    type: 'arc',
    x1: item.x1,
    y1: item.y1,
    x2: item.x2,
    y2: item.y2,
    bulge: round2(Math.max(2, length * 0.28)),
    thickness: item.thickness,
    color: item.color,
  };
}

export function convertArcToLine(
  item: Extract<Cad2dItem, { type: 'arc' }>
): Extract<Cad2dItem, { type: 'line' }> {
  return {
    id: item.id,
    type: 'line',
    x1: item.x1,
    y1: item.y1,
    x2: item.x2,
    y2: item.y2,
    thickness: item.thickness,
    color: item.color,
  };
}

export function convertArcToAngleJoint(
  item: Extract<Cad2dItem, { type: 'arc' }>,
  jointStyle: 'angle' | 'curve' = 'angle'
): Extract<Cad2dItem, { type: 'angle' }> {
  const peak = getArcMidPeak(item);
  const a1 = Math.atan2(item.y1 - peak.y, item.x1 - peak.x);
  const a2 = Math.atan2(item.y2 - peak.y, item.x2 - peak.x);
  const arm1 = Math.max(2, round2(Math.hypot(item.x1 - peak.x, item.y1 - peak.y)));
  const arm2 = Math.max(2, round2(Math.hypot(item.x2 - peak.x, item.y2 - peak.y)));
  return {
    id: item.id,
    type: 'angle',
    vx: round2(peak.x),
    vy: round2(peak.y),
    arm1,
    arm2,
    bendAngleDeg: round2((normAngleRad(a2 - a1) * 180) / Math.PI),
    rotDeg: round2((a1 * 180) / Math.PI),
    jointStyle,
    jointRadius: round2(Math.max(1, Math.min(4, Math.min(arm1, arm2) * 0.35))),
    thickness: item.thickness,
    color: item.color,
  };
}

export function translateLineStartTo(
  item: Extract<Cad2dItem, { type: 'line' }>,
  newX1: number,
  newY1: number
): Extract<Cad2dItem, { type: 'line' }> {
  const dx = newX1 - item.x1;
  const dy = newY1 - item.y1;
  return {
    ...item,
    x1: round2(newX1),
    y1: round2(newY1),
    x2: round2(item.x2 + dx),
    y2: round2(item.y2 + dy),
  };
}

