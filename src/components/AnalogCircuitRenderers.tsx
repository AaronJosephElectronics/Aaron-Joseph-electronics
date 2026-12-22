import React from 'react';
import {
  CircuitComponent,
  LED_FORWARD_VOLTS,
  ResolvedPinPosition,
  SolvedComponentMetrics,
  getDefaultVoltageForSource,
  getEffectiveResistanceOhms,
  getResistorColorBands,
  isSourceType,
} from '../utils/circuitSimulator';

export type CircuitViewMode = 'normal' | 'schematic';

export const LED_HEX: Record<'red' | 'amber' | 'green' | 'blue' | 'white', string> = {
  red: '#EF4444',
  amber: '#F59E0B',
  green: '#22C55E',
  blue: '#3B82F6',
  white: '#F8FAFC',
};

export function formatOhms(ohms: number): string {
  if (ohms >= 1000000) return `${(ohms / 1000000).toFixed(1)} MΩ`;
  if (ohms >= 1000) return `${Number((ohms / 1000).toFixed(2))} kΩ`;
  return `${Math.round(ohms)} Ω`;
}

export function formatCapacitance(uf: number): string {
  if (uf >= 1000000) return `${Number((uf / 1000000).toFixed(2))} F`;
  if (uf >= 1000) return `${Number((uf / 1000).toFixed(2))} mF`;
  if (uf < 1 && uf >= 0.001) return `${Math.round(uf * 1000)} nF`;
  if (uf < 0.001) return `${Math.round(uf * 1000000)} pF`;
  return `${Math.round(uf)} µF`;
}

export function formatInductance(uh: number): string {
  if (uh >= 1000) return `${Number((uh / 1000).toFixed(2))} mH`;
  return `${Math.round(uh)} µH`;
}

interface Point2D {
  x: number;
  y: number;
}

interface KeepoutBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

function getPinExitOffset(pin: ResolvedPinPosition, comp?: CircuitComponent): { ox: number; oy: number } {
  if (!comp) return { ox: 0, oy: 0 };
  const dx = pin.x - comp.x;
  const dy = pin.y - comp.y;
  const len = Math.hypot(dx, dy);
  if (len < 1) return { ox: 0, oy: 0 };
  return { ox: Math.round((dx / len) * 20), oy: Math.round((dy / len) * 20) };
}

function segmentIntersectsBox(a: Point2D, b: Point2D, box: KeepoutBox): boolean {
  const minX = Math.min(a.x, b.x);
  const maxX = Math.max(a.x, b.x);
  const minY = Math.min(a.y, b.y);
  const maxY = Math.max(a.y, b.y);
  if (maxX <= box.x1 || minX >= box.x2 || maxY <= box.y1 || minY >= box.y2) return false;
  return true;
}

function distancePointToSegment(pt: Point2D, a: Point2D, b: Point2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return Math.hypot(pt.x - a.x, pt.y - a.y);
  const t = Math.max(0, Math.min(1, ((pt.x - a.x) * dx + (pt.y - a.y) * dy) / lenSq));
  return Math.hypot(pt.x - (a.x + t * dx), pt.y - (a.y + t * dy));
}

function simplifyOrtho(pts: Point2D[]): Point2D[] {
  const dedup: Point2D[] = [];
  for (const p of pts) {
    const prev = dedup[dedup.length - 1];
    if (!prev || Math.abs(prev.x - p.x) > 0.5 || Math.abs(prev.y - p.y) > 0.5) {
      dedup.push(p);
    }
  }
  const clean: Point2D[] = [];
  for (let i = 0; i < dedup.length; i++) {
    const cur = dedup[i];
    if (clean.length >= 2) {
      const p1 = clean[clean.length - 2];
      const p2 = clean[clean.length - 1];
      const colX = Math.abs(p1.x - p2.x) < 0.5 && Math.abs(p2.x - cur.x) < 0.5;
      const colY = Math.abs(p1.y - p2.y) < 0.5 && Math.abs(p2.y - cur.y) < 0.5;
      if (colX || colY) {
        clean[clean.length - 1] = cur;
        continue;
      }
    }
    clean.push(cur);
  }
  return clean;
}

function toStraightOr45AngledPath(pts: Point2D[], mode: CircuitViewMode): string {
  if (pts.length < 2) return '';
  if (mode === 'schematic') {
    return pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${Math.round(p.x)} ${Math.round(p.y)}`).join(' ');
  }

  // Normal mode: straight lines with 45-degree angled corners (clean PCB-style routing, zero sagging)
  const cmds: string[] = [`M ${Math.round(pts[0].x)} ${Math.round(pts[0].y)}`];
  for (let i = 1; i < pts.length - 1; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const next = pts[i + 1];
    const v1x = curr.x - prev.x;
    const v1y = curr.y - prev.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);
    const bevel = Math.min(12, len1 * 0.4, len2 * 0.4);
    if (bevel < 2 || len1 < 1 || len2 < 1) {
      cmds.push(`L ${Math.round(curr.x)} ${Math.round(curr.y)}`);
      continue;
    }
    const c1x = curr.x - (v1x / len1) * bevel;
    const c1y = curr.y - (v1y / len1) * bevel;
    const c2x = curr.x + (v2x / len2) * bevel;
    const c2y = curr.y + (v2y / len2) * bevel;
    cmds.push(`L ${Math.round(c1x)} ${Math.round(c1y)}`);
    cmds.push(`L ${Math.round(c2x)} ${Math.round(c2y)}`);
  }
  const last = pts[pts.length - 1];
  cmds.push(`L ${Math.round(last.x)} ${Math.round(last.y)}`);
  return cmds.join(' ');
}

export function isWideModuleType(type: CircuitComponent['type']): boolean {
  return (
    type === 'lm317_module' ||
    type === 'lm7805' ||
    type === 'lm7812' ||
    type === 'ams1117_33' ||
    type === 'lm2596_buck' ||
    type === 'mt3608_boost' ||
    type === 'opamp_lm358' ||
    type === 'ne555_timer' ||
    type === 'relay_module' ||
    type === 'relay_spdt' ||
    type === 'bridge_rectifier' ||
    type === 'optocoupler' ||
    type === 'transformer'
  );
}

export function getModulePartNumber(comp: CircuitComponent): string {
  switch (comp.type) {
    case 'lm317_module':
      return 'LM317';
    case 'lm7805':
      return 'LM7805';
    case 'lm7812':
      return 'LM7812';
    case 'ams1117_33':
      return 'AMS1117-3.3';
    case 'lm2596_buck':
      return 'LM2596';
    case 'mt3608_boost':
      return 'MT3608';
    case 'opamp_lm358':
      return 'LM358';
    case 'ne555_timer':
      return 'NE555';
    case 'relay_module':
      return 'SRD-05VDC';
    case 'relay_spdt':
      return 'SRD-12VDC';
    case 'bridge_rectifier':
      return 'DB107';
    case 'optocoupler':
      return 'PC817';
    case 'transformer':
      return 'TR-12V';
    default:
      return comp.type.replace('_module', '').toUpperCase().slice(0, 10);
  }
}

export function buildRoutedWirePath(
  p1: ResolvedPinPosition,
  p2: ResolvedPinPosition,
  c1: CircuitComponent | undefined,
  c2: CircuitComponent | undefined,
  mode: CircuitViewMode,
  offsetIdx: number,
  allComponents: CircuitComponent[] = [],
  allPins: ResolvedPinPosition[] = []
): string {
  const e1 = getPinExitOffset(p1, c1);
  const e2 = getPinExitOffset(p2, c2);
  const s1: Point2D = { x: p1.x + e1.ox, y: p1.y + e1.oy };
  const s2: Point2D = { x: p2.x + e2.ox, y: p2.y + e2.oy };

  const compBoxes = allComponents
    .filter((c) => c.type !== 'ground')
    .map((c) => {
      const wide = isWideModuleType(c.type);
      const halfW = wide ? 46 : 28;
      const halfH = wide ? 22 : 28;
      return {
        compId: c.id,
        x1: c.x - halfW,
        y1: c.y - halfH,
        x2: c.x + halfW,
        y2: c.y + halfH,
      };
    });

  const otherPins = allPins.filter((pin) => pin.key !== p1.key && pin.key !== p2.key);
  const lane = ((offsetIdx % 5) - 2) * 8;

  // Compute safe perimeter lanes above/below/left/right of nearby obstacles
  let minY = Math.min(s1.y, s2.y);
  let maxY = Math.max(s1.y, s2.y);
  let minX = Math.min(s1.x, s2.x);
  let maxX = Math.max(s1.x, s2.x);
  for (const b of compBoxes) {
    if (b.x2 >= minX - 24 && b.x1 <= maxX + 24 && b.y2 >= minY - 24 && b.y1 <= maxY + 24) {
      minY = Math.min(minY, b.y1);
      maxY = Math.max(maxY, b.y2);
      minX = Math.min(minX, b.x1);
      maxX = Math.max(maxX, b.x2);
    }
  }
  const topLaneY = Math.max(24, minY - 22 - Math.abs(lane));
  const botLaneY = Math.min(458, maxY + 22 + Math.abs(lane));
  const leftLaneX = Math.max(24, minX - 22 - Math.abs(lane));
  const rightLaneX = Math.min(836, maxX + 22 + Math.abs(lane));
  const midX = Math.round((s1.x + s2.x) / 2 / 10) * 10 + lane;
  const midY = Math.round((s1.y + s2.y) / 2 / 10) * 10 + lane;

  const rawCandidates: Point2D[][] = [
    // Direct / single bend
    [p1, s1, { x: s2.x, y: s1.y }, s2, p2],
    [p1, s1, { x: s1.x, y: s2.y }, s2, p2],
    // Split midpoints
    [p1, s1, { x: midX, y: s1.y }, { x: midX, y: s2.y }, s2, p2],
    [p1, s1, { x: s1.x, y: midY }, { x: s2.x, y: midY }, s2, p2],
    // Perimeter bypasses (prevent ever crossing component body or wrong + / - pin!)
    [p1, s1, { x: s1.x, y: topLaneY }, { x: s2.x, y: topLaneY }, s2, p2],
    [p1, s1, { x: s1.x, y: botLaneY }, { x: s2.x, y: botLaneY }, s2, p2],
    [p1, s1, { x: leftLaneX, y: s1.y }, { x: leftLaneX, y: s2.y }, s2, p2],
    [p1, s1, { x: rightLaneX, y: s1.y }, { x: rightLaneX, y: s2.y }, s2, p2],
  ];

  let bestPts = simplifyOrtho(rawCandidates[0]);
  let bestScore = Number.POSITIVE_INFINITY;

  for (const raw of rawCandidates) {
    let score = 0;

    // Disqualify candidates that fold backward over the pin / through the own component body
    const rawDedup = raw.filter(
      (pt, i, arr) => i === 0 || Math.hypot(pt.x - arr[i - 1].x, pt.y - arr[i - 1].y) > 0.5
    );
    if (rawDedup.length >= 3) {
      const dStart = (rawDedup[2].x - s1.x) * e1.ox + (rawDedup[2].y - s1.y) * e1.oy;
      if (dStart < -1) score += 100000;
      const prevEnd = rawDedup[rawDedup.length - 3];
      const dEnd = (prevEnd.x - s2.x) * e2.ox + (prevEnd.y - s2.y) * e2.oy;
      if (dEnd < -1) score += 100000;
    }

    const pts = simplifyOrtho(raw);

    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const segLen = Math.hypot(b.x - a.x, b.y - a.y);
      score += segLen;

      // Penalize crossing component boxes (skip own component only on immediate exit/entry stub)
      for (const box of compBoxes) {
        if (i === 0 && box.compId === c1?.id) continue;
        if (i === pts.length - 2 && box.compId === c2?.id) continue;
        if (segmentIntersectsBox(a, b, box)) {
          score += 50000;
        }
      }

      // Heavily penalize passing near any unrelated pin (+ / - / signal pin)
      for (const op of otherPins) {
        if (distancePointToSegment(op, a, b) < 13) {
          score += 80000;
        }
      }
    }

    score += pts.length * 14;
    if (score < bestScore) {
      bestScore = score;
      bestPts = pts;
    }
  }

  return toStraightOr45AngledPath(bestPts, mode);
}

export function renderPartInMode(
  comp: CircuitComponent,
  mode: CircuitViewMode,
  isSelected: boolean,
  isRunning: boolean,
  metrics?: SolvedComponentMetrics
): React.ReactNode {
  if (mode === 'normal') return renderNormalPart(comp, isSelected, isRunning, metrics);
  return renderSchematicPart(comp, isSelected, isRunning, metrics);
}

function renderNormalPart(
  comp: CircuitComponent,
  isSelected: boolean,
  isRunning: boolean,
  metrics?: SolvedComponentMetrics
): React.ReactNode {
  const active = Boolean(isRunning && metrics?.isActive);
  const border = isSelected ? '#F59E0B' : '#475569';
  const sw = isSelected ? 2.5 : 1.4;

  // 1. Sources (Upright: + top y=-40, - bottom y=+40)
  if (isSourceType(comp.type)) {
    const volts = getDefaultVoltageForSource(comp);
    const bodyFill =
      comp.type === 'battery_18650'
        ? '#1D4ED8'
        : comp.type === 'battery_9v'
        ? '#B45309'
        : comp.type === 'solar_cell'
        ? '#0F766E'
        : comp.type === 'ac_source'
        ? '#4338CA'
        : comp.type === 'battery_aa'
        ? '#92400E'
        : '#1E293B';

    return (
      <g>
        <line x1={0} y1={-40} x2={0} y2={-26} stroke="#EF4444" strokeWidth={3} />
        <line x1={0} y1={26} x2={0} y2={40} stroke="#94A3B8" strokeWidth={3} />
        {/* Top positive button cap */}
        <rect x={-7} y={-30} width={14} height={6} rx={2} fill="#DC2626" />
        <rect x={-22} y={-25} width={44} height={50} rx={6} fill={bodyFill} stroke={isSelected ? '#F59E0B' : '#64748B'} strokeWidth={sw} />
        <text x={0} y={-11} textAnchor="middle" fill="#FCA5A5" fontSize={10} fontWeight="bold">
          +
        </text>
        <text x={0} y={3} textAnchor="middle" fill="#FFFFFF" fontSize={10} fontWeight="bold">
          {comp.type === 'ac_source' ? `${volts}V~` : `${volts.toFixed(1)}V`}
        </text>
        <text x={0} y={18} textAnchor="middle" fill="#CBD5E1" fontSize={11} fontWeight="bold">
          −
        </text>
        {metrics?.shortCircuit && (
          <g>
            <rect x={-26} y={-30} width={52} height={60} rx={7} fill="none" stroke="#EF4444" strokeWidth={2.5} strokeDasharray="4 2" />
            <text x={0} y={36} textAnchor="middle" fill="#FCA5A5" fontSize={8.5} fontWeight="bold">
              SHORT!
            </text>
          </g>
        )}
      </g>
    );
  }

  if (comp.type === 'ground') {
    return (
      <g>
        <circle cx={0} cy={-4} r={14} fill="#064E3B" stroke={isSelected ? '#F59E0B' : '#10B981'} strokeWidth={sw} />
        <line x1={0} y1={-20} x2={0} y2={-6} stroke="#34D399" strokeWidth={2.5} />
        <line x1={-9} y1={-6} x2={9} y2={-6} stroke="#34D399" strokeWidth={2} />
        <line x1={-6} y1={-1} x2={6} y2={-1} stroke="#34D399" strokeWidth={2} />
        <line x1={-3} y1={4} x2={3} y2={4} stroke="#34D399" strokeWidth={2} />
      </g>
    );
  }

  // Resistors
  if (
    comp.type === 'resistor' ||
    comp.type.startsWith('resistor_') ||
    comp.type === 'ldr' ||
    comp.type === 'thermistor_ntc'
  ) {
    const r = getEffectiveResistanceOhms(comp);
    if (comp.type === 'resistor_power') {
      return (
        <g>
          <line x1={-40} y1={0} x2={-24} y2={0} stroke="#CBD5E1" strokeWidth={3} />
          <line x1={24} y1={0} x2={40} y2={0} stroke="#CBD5E1" strokeWidth={3} />
          <rect x={-24} y={-12} width={48} height={24} rx={2} fill="#F1F5F9" stroke={border} strokeWidth={sw} />
          <text x={0} y={3} textAnchor="middle" fill="#0F172A" fontSize={8.5} fontWeight="bold">
            5W {formatOhms(r)}
          </text>
        </g>
      );
    }
    if (comp.type === 'ldr') {
      return (
        <g>
          <line x1={-40} y1={0} x2={-15} y2={0} stroke="#CBD5E1" strokeWidth={3} />
          <line x1={15} y1={0} x2={40} y2={0} stroke="#CBD5E1" strokeWidth={3} />
          <circle cx={0} cy={0} r={15} fill="#FEF3C7" stroke={border} strokeWidth={sw} />
          <path d="M -9 -5 L 9 -5 L -9 0 L 9 0 L -9 5 L 9 5" fill="none" stroke="#B91C1C" strokeWidth={1.8} />
          <text x={0} y={24} textAnchor="middle" fill="#FDE68A" fontSize={8.5}>
            LDR {formatOhms(r)}
          </text>
        </g>
      );
    }
    if (comp.type === 'thermistor_ntc') {
      return (
        <g>
          <line x1={-40} y1={0} x2={-14} y2={0} stroke="#CBD5E1" strokeWidth={3} />
          <line x1={14} y1={0} x2={40} y2={0} stroke="#CBD5E1" strokeWidth={3} />
          <circle cx={0} cy={0} r={14} fill="#0F766E" stroke={border} strokeWidth={sw} />
          <text x={0} y={3} textAnchor="middle" fill="#FFFFFF" fontSize={8} fontWeight="bold">
            NTC
          </text>
          <text x={0} y={24} textAnchor="middle" fill="#99F6E4" fontSize={8.5}>
            {comp.tempC ?? 25}°C
          </text>
        </g>
      );
    }
    const bands = getResistorColorBands(r);
    return (
      <g>
        <line x1={-40} y1={0} x2={-24} y2={0} stroke="#CBD5E1" strokeWidth={3} />
        <line x1={24} y1={0} x2={40} y2={0} stroke="#CBD5E1" strokeWidth={3} />
        <rect x={-24} y={-10} width={48} height={20} rx={6} fill="#E7C99B" stroke={isSelected ? '#F59E0B' : '#A16207'} strokeWidth={sw} />
        <rect x={-16} y={-9.5} width={4.5} height={19} fill={bands[0]} />
        <rect x={-7} y={-9.5} width={4.5} height={19} fill={bands[1]} />
        <rect x={2} y={-9.5} width={4.5} height={19} fill={bands[2]} />
        <rect x={13} y={-9.5} width={4} height={19} fill={bands[3]} />
        <text x={0} y={22} textAnchor="middle" fill="#E2E8F0" fontSize={9.5}>
          {formatOhms(r)}
        </text>
      </g>
    );
  }

  // Potentiometers
  if (comp.type === 'potentiometer' || comp.type === 'trimpot') {
    const angle = -135 + (comp.wiper ?? 0.5) * 270;
    return (
      <g>
        <line x1={-40} y1={0} x2={-18} y2={0} stroke="#CBD5E1" strokeWidth={2.5} />
        <line x1={40} y1={0} x2={18} y2={0} stroke="#CBD5E1" strokeWidth={2.5} />
        <line x1={0} y1={-40} x2={0} y2={-18} stroke="#38BDF8" strokeWidth={2.5} />
        <circle cx={0} cy={0} r={19} fill={comp.type === 'trimpot' ? '#1D4ED8' : '#1E293B'} stroke={isSelected ? '#F59E0B' : '#38BDF8'} strokeWidth={sw} />
        <circle cx={0} cy={0} r={12} fill="#0F172A" stroke="#64748B" strokeWidth={1.2} />
        <g transform={`rotate(${angle})`}>
          <line x1={0} y1={0} x2={0} y2={-10} stroke="#F59E0B" strokeWidth={2.5} strokeLinecap="round" />
        </g>
        <text x={0} y={29} textAnchor="middle" fill="#BAE6FD" fontSize={8.5}>
          {Math.round((comp.wiper ?? 0.5) * 100)}%
        </text>
      </g>
    );
  }

  // Capacitors
  if (comp.type === 'capacitor' || comp.type.startsWith('cap_')) {
    const vc = metrics?.capVoltage ?? comp.capVoltage ?? 0;
    const isCeramic = comp.type === 'cap_ceramic' || comp.type === 'cap_variable';
    const isFilm = comp.type === 'cap_film';
    return (
      <g>
        <line x1={-40} y1={0} x2={-18} y2={0} stroke="#CBD5E1" strokeWidth={3} />
        <line x1={18} y1={0} x2={40} y2={0} stroke="#CBD5E1" strokeWidth={3} />
        {isCeramic ? (
          <circle cx={0} cy={0} r={15} fill="#EA580C" stroke={isSelected ? '#F59E0B' : '#FDBA74'} strokeWidth={sw} />
        ) : isFilm ? (
          <rect x={-18} y={-13} width={36} height={26} rx={3} fill="#CA8A04" stroke={isSelected ? '#F59E0B' : '#FEF08A'} strokeWidth={sw} />
        ) : (
          <g>
            <rect x={-18} y={-15} width={36} height={30} rx={5} fill={comp.type === 'cap_super' ? '#047857' : '#1D4ED8'} stroke={isSelected ? '#F59E0B' : '#60A5FA'} strokeWidth={sw} />
            <rect x={7} y={-14} width={9} height={28} rx={2} fill="#CBD5E1" />
          </g>
        )}
        <text x={0} y={26} textAnchor="middle" fill="#93C5FD" fontSize={8.5}>
          {formatCapacitance(comp.capacitanceUf ?? 470)} ({vc.toFixed(1)}V)
        </text>
      </g>
    );
  }

  // Inductors & Crystal
  if (
    comp.type === 'inductor' ||
    comp.type === 'inductor_toroid' ||
    comp.type === 'inductor_air' ||
    comp.type === 'ferrite_bead' ||
    comp.type === 'crystal'
  ) {
    if (comp.type === 'inductor_toroid') {
      return (
        <g>
          <line x1={-40} y1={0} x2={-19} y2={0} stroke="#CBD5E1" strokeWidth={3} />
          <line x1={19} y1={0} x2={40} y2={0} stroke="#CBD5E1" strokeWidth={3} />
          <circle cx={0} cy={0} r={18} fill="#1E293B" stroke={isSelected ? '#F59E0B' : '#D97706'} strokeWidth={5} />
          <circle cx={0} cy={0} r={8} fill="#0F172A" />
          <text x={0} y={29} textAnchor="middle" fill="#FDE68A" fontSize={8.5}>
            {formatInductance(comp.inductanceUh ?? 10000)}
          </text>
        </g>
      );
    }
    if (comp.type === 'crystal') {
      return (
        <g>
          <line x1={-40} y1={0} x2={-20} y2={0} stroke="#CBD5E1" strokeWidth={3} />
          <line x1={20} y1={0} x2={40} y2={0} stroke="#CBD5E1" strokeWidth={3} />
          <rect x={-20} y={-10} width={40} height={20} rx={8} fill="#CBD5E1" stroke={border} strokeWidth={sw} />
          <text x={0} y={3} textAnchor="middle" fill="#0F172A" fontSize={8} fontWeight="bold">
            16MHz
          </text>
        </g>
      );
    }
    return (
      <g>
        <line x1={-40} y1={0} x2={-24} y2={0} stroke="#CBD5E1" strokeWidth={3} />
        <line x1={24} y1={0} x2={40} y2={0} stroke="#CBD5E1" strokeWidth={3} />
        <rect x={-24} y={-11} width={48} height={22} rx={5} fill="#334155" stroke={border} strokeWidth={sw} />
        {[-15, -7, 1, 9, 17].map((cx) => (
          <ellipse key={cx} cx={cx} cy={0} rx={4} ry={12} fill="none" stroke="#D97706" strokeWidth={2.6} />
        ))}
        <text x={0} y={24} textAnchor="middle" fill="#FDE68A" fontSize={9}>
          {formatInductance(comp.inductanceUh ?? 470)}
        </text>
      </g>
    );
  }

  // Diodes
  if (comp.type.startsWith('diode') || comp.type === 'photodiode') {
    const body =
      comp.type === 'diode_1n4148' ? '#EA580C' : comp.type === 'diode_zener' ? '#1E3A8A' : '#111827';
    return (
      <g>
        <line x1={-40} y1={0} x2={-20} y2={0} stroke="#CBD5E1" strokeWidth={3} />
        <line x1={20} y1={0} x2={40} y2={0} stroke="#CBD5E1" strokeWidth={3} />
        <rect x={-20} y={-10} width={40} height={20} rx={3} fill={body} stroke={border} strokeWidth={sw} />
        <rect x={9} y={-9.5} width={6} height={19} fill={comp.type === 'diode_zener' ? '#38BDF8' : '#E2E8F0'} />
        <text x={-5} y={3} textAnchor="middle" fill="#F8FAFC" fontSize={7}>
          {comp.type === 'diode_zener' ? '5.1V Z' : comp.type === 'diode_schottky' ? '1N5819' : 'DIODE'}
        </text>
        {active && <circle cx={0} cy={0} r={18} fill="none" stroke="#34D399" strokeOpacity={0.35} strokeWidth={2} />}
      </g>
    );
  }

  // LEDs
  if (comp.type.startsWith('led')) {
    const cName =
      comp.type === 'led_green'
        ? 'green'
        : comp.type === 'led_blue'
        ? 'blue'
        : comp.type === 'led_amber'
        ? 'amber'
        : comp.type === 'led_white'
        ? 'white'
        : comp.ledColor ?? 'red';
    const hex = comp.type === 'led_rgb' ? '#A855F7' : LED_HEX[cName];
    return (
      <g>
        {comp.type === 'led_rgb' ? (
          <>
            <line x1={-40} y1={-20} x2={-16} y2={-10} stroke="#EF4444" strokeWidth={2.5} />
            <line x1={-40} y1={20} x2={-16} y2={10} stroke="#22C55E" strokeWidth={2.5} />
            <line x1={40} y1={-20} x2={16} y2={-10} stroke="#3B82F6" strokeWidth={2.5} />
            <line x1={40} y1={20} x2={16} y2={10} stroke="#CBD5E1" strokeWidth={2.5} />
          </>
        ) : (
          <>
            <line x1={-40} y1={0} x2={-16} y2={0} stroke="#CBD5E1" strokeWidth={3} />
            <line x1={16} y1={0} x2={40} y2={0} stroke="#CBD5E1" strokeWidth={3} />
          </>
        )}
        {active && <circle cx={0} cy={0} r={24} fill={hex} fillOpacity={0.34} />}
        <circle cx={0} cy={0} r={15} fill={active ? hex : '#334155'} fillOpacity={active ? 0.92 : 0.72} stroke={isSelected ? '#F59E0B' : hex} strokeWidth={isSelected ? 2.8 : 2} />
        <circle cx={-4} cy={-5} r={4} fill="#FFFFFF" fillOpacity={active ? 0.55 : 0.15} />
        {metrics?.warning && <circle cx={0} cy={0} r={19} fill="none" stroke="#EF4444" strokeWidth={2} strokeDasharray="3 2" />}
      </g>
    );
  }

  // Transistors & Thyristors
  if (
    comp.type.startsWith('npn_') ||
    comp.type.startsWith('pnp_') ||
    comp.type.startsWith('nmos_') ||
    comp.type.startsWith('pmos_') ||
    comp.type === 'scr_thyristor' ||
    comp.type === 'triac'
  ) {
    const isPower = comp.type === 'npn_tip122' || comp.type === 'nmos_fet' || comp.type === 'pmos_fet' || comp.type === 'scr_thyristor' || comp.type === 'triac';
    return (
      <g>
        <line x1={-40} y1={0} x2={-16} y2={0} stroke="#CBD5E1" strokeWidth={2.5} />
        <line x1={40} y1={-20} x2={14} y2={-12} stroke="#CBD5E1" strokeWidth={2.5} />
        <line x1={40} y1={20} x2={14} y2={12} stroke="#CBD5E1" strokeWidth={2.5} />
        {isPower && <rect x={-14} y={-24} width={28} height={10} rx={2} fill="#94A3B8" />}
        <rect x={-18} y={-16} width={36} height={32} rx={isPower ? 3 : 8} fill="#111827" stroke={isSelected ? '#F59E0B' : active ? '#22C55E' : '#64748B'} strokeWidth={sw} />
        <text x={0} y={3} textAnchor="middle" fill="#E2E8F0" fontSize={7.5} fontWeight="bold">
          {comp.type.replace('_', ' ').toUpperCase().slice(0, 7)}
        </text>
      </g>
    );
  }

  // Switches & Protection
  if (comp.type === 'switch' || comp.type === 'push_button_no' || comp.type === 'push_button_nc') {
    const isClosed = comp.closed ?? comp.type !== 'push_button_no';
    return (
      <g className="cursor-pointer">
        <line x1={-40} y1={0} x2={-22} y2={0} stroke="#CBD5E1" strokeWidth={3} />
        <line x1={22} y1={0} x2={40} y2={0} stroke="#CBD5E1" strokeWidth={3} />
        <rect x={-22} y={-15} width={44} height={30} rx={6} fill="#1E293B" stroke={isSelected ? '#F59E0B' : '#64748B'} strokeWidth={sw} />
        <rect x={isClosed ? -2 : -15} y={-9} width={17} height={18} rx={3} fill={isClosed ? '#22C55E' : '#EF4444'} />
        <text x={0} y={26} textAnchor="middle" fill={isClosed ? '#86EFAC' : '#FCA5A5'} fontSize={8}>
          {isClosed ? 'ON (CLICK)' : 'OFF (CLICK)'}
        </text>
      </g>
    );
  }

  if (comp.type === 'spdt_switch' || comp.type === 'dpdt_switch') {
    const toA = comp.closed ?? true;
    return (
      <g className="cursor-pointer">
        <line x1={-40} y1={0} x2={-20} y2={0} stroke="#CBD5E1" strokeWidth={2.5} />
        <line x1={20} y1={-20} x2={40} y2={-20} stroke="#CBD5E1" strokeWidth={2.5} />
        <line x1={20} y1={20} x2={40} y2={20} stroke="#CBD5E1" strokeWidth={2.5} />
        <rect x={-20} y={-24} width={40} height={48} rx={5} fill="#1E293B" stroke={border} strokeWidth={sw} />
        <rect x={-8} y={toA ? -16 : 2} width={16} height={14} rx={2} fill="#F59E0B" />
      </g>
    );
  }

  if (comp.type === 'fuse' || comp.type === 'ptc_polyfuse' || comp.type === 'varistor_mov' || comp.type === 'terminal_2pin') {
    const blown = metrics?.fuseBlown;
    return (
      <g>
        <line x1={-40} y1={0} x2={-22} y2={0} stroke="#CBD5E1" strokeWidth={3} />
        <line x1={22} y1={0} x2={40} y2={0} stroke="#CBD5E1" strokeWidth={3} />
        {comp.type === 'ptc_polyfuse' || comp.type === 'varistor_mov' ? (
          <circle cx={0} cy={0} r={14} fill={comp.type === 'ptc_polyfuse' ? '#EAB308' : '#2563EB'} stroke={border} strokeWidth={sw} />
        ) : comp.type === 'terminal_2pin' ? (
          <rect x={-20} y={-14} width={40} height={28} rx={4} fill="#15803D" stroke={border} strokeWidth={sw} />
        ) : (
          <g>
            <rect x={-22} y={-10} width={44} height={20} rx={3} fill="#E0F2FE" fillOpacity={0.22} stroke={blown ? '#EF4444' : '#94A3B8'} strokeWidth={sw} />
            <rect x={-22} y={-10} width={9} height={20} fill="#CBD5E1" />
            <rect x={13} y={-10} width={9} height={20} fill="#CBD5E1" />
            {blown ? (
              <text x={0} y={4} textAnchor="middle" fill="#EF4444" fontSize={9} fontWeight="bold">
                BLOWN
              </text>
            ) : (
              <line x1={-12} y1={0} x2={12} y2={0} stroke="#FBBF24" strokeWidth={1.8} />
            )}
          </g>
        )}
      </g>
    );
  }

  // Loads: Motor, Bulb, Buzzer, Solenoid
  if (comp.type === 'motor' || comp.type === 'lamp_bulb' || comp.type === 'buzzer' || comp.type === 'solenoid') {
    const rpm = metrics?.motorRpm ?? 0;
    return (
      <g>
        <line x1={-40} y1={0} x2={-22} y2={0} stroke="#CBD5E1" strokeWidth={3} />
        <line x1={22} y1={0} x2={40} y2={0} stroke="#CBD5E1" strokeWidth={3} />
        <circle
          cx={0}
          cy={0}
          r={22}
          fill={comp.type === 'lamp_bulb' && active ? '#FEF08A' : comp.type === 'buzzer' ? '#111827' : '#334155'}
          stroke={isSelected ? '#F59E0B' : active ? '#22C55E' : '#94A3B8'}
          strokeWidth={sw}
        />
        {comp.type === 'motor' ? (
          <>
            <g className={active && rpm > 40 ? 'animate-spin' : ''} style={{ transformOrigin: '0px 0px' }}>
              <line x1={-12} y1={0} x2={12} y2={0} stroke="#E2E8F0" strokeWidth={2.5} />
              <line x1={0} y1={-12} x2={0} y2={12} stroke="#E2E8F0" strokeWidth={2.5} />
            </g>
            <circle cx={0} cy={0} r={6} fill="#F59E0B" />
          </>
        ) : (
          <text x={0} y={4} textAnchor="middle" fill={comp.type === 'lamp_bulb' && active ? '#78350F' : '#F8FAFC'} fontSize={8.5} fontWeight="bold">
            {comp.type === 'lamp_bulb' ? 'BULB' : comp.type === 'buzzer' ? 'BUZZ' : 'SOL'}
          </text>
        )}
      </g>
    );
  }

  // Relay Modules (Horizontal Rectangle + Part Number + IN+/IN- & COM/NO)
  if (comp.type === 'relay_module' || comp.type === 'relay_spdt') {
    const closed = Boolean(isRunning && metrics?.relayClosed);
    const partNo = getModulePartNumber(comp);
    return (
      <g>
        <line x1={-56} y1={-14} x2={-48} y2={-14} stroke="#EF4444" strokeWidth={2.5} />
        <line x1={-56} y1={14} x2={-48} y2={14} stroke="#94A3B8" strokeWidth={2.5} />
        <line x1={48} y1={-14} x2={56} y2={-14} stroke="#CBD5E1" strokeWidth={2.5} />
        <line x1={48} y1={14} x2={56} y2={14} stroke="#CBD5E1" strokeWidth={2.5} />
        <rect x={-48} y={-22} width={96} height={44} rx={5} fill={comp.type === 'relay_spdt' ? '#075985' : '#065F46'} stroke={isSelected ? '#F59E0B' : '#34D399'} strokeWidth={sw} />
        <rect x={-18} y={-15} width={36} height={22} rx={2.5} fill="#0284C7" stroke="#BAE6FD" strokeWidth={0.9} />
        <text x={0} y={-1} textAnchor="middle" fill="#FFFFFF" fontSize={7.2} fontWeight="bold">
          {partNo}
        </text>
        <text x={0} y={16} textAnchor="middle" fill={closed ? '#86EFAC' : '#E0F2FE'} fontSize={6.8} fontWeight="bold">
          {closed ? 'CLOSED' : 'OPEN'}
        </text>
        <text x={-44} y={-11} textAnchor="start" fill="#FCA5A5" fontSize={7.5} fontWeight="bold">
          IN+
        </text>
        <text x={-44} y={16} textAnchor="start" fill="#6EE7B7" fontSize={7.5} fontWeight="bold">
          IN−
        </text>
        <text x={44} y={-11} textAnchor="end" fill="#FDE68A" fontSize={7.5} fontWeight="bold">
          COM
        </text>
        <text x={44} y={16} textAnchor="end" fill="#BAE6FD" fontSize={7.5} fontWeight="bold">
          NO
        </text>
        <circle cx={28} cy={-16} r={3} fill={closed ? '#22C55E' : '#334155'} stroke="#0F172A" strokeWidth={0.8} />
      </g>
    );
  }

  // Regulators, Converters, Bridge, Transformer, Optocoupler, Op-Amp, 555 (True Horizontal Rectangle + Part Number + IN+/IN-/OUT+/OUT- + small yellow ADJ triangle)
  const partNo = getModulePartNumber(comp);
  const isAdjustableModule = comp.type === 'lm2596_buck' || comp.type === 'mt3608_boost' || comp.type === 'lm317_module';
  const has4CornerPins =
    comp.type === 'lm2596_buck' ||
    comp.type === 'mt3608_boost' ||
    comp.type === 'bridge_rectifier' ||
    comp.type === 'optocoupler' ||
    comp.type === 'transformer';
  const hasTopVcc = comp.type === 'opamp_lm358' || comp.type === 'ne555_timer';
  const hasBottomPin =
    comp.type === 'lm317_module' ||
    comp.type === 'lm7805' ||
    comp.type === 'lm7812' ||
    comp.type === 'ams1117_33' ||
    comp.type === 'opamp_lm358' ||
    comp.type === 'ne555_timer';

  return (
    <g>
      {/* Left pins */}
      {has4CornerPins || comp.type === 'opamp_lm358' ? (
        <>
          <line x1={-56} y1={-14} x2={-48} y2={-14} stroke="#EF4444" strokeWidth={2.5} />
          <line x1={-56} y1={14} x2={-48} y2={14} stroke="#94A3B8" strokeWidth={2.5} />
        </>
      ) : (
        <line x1={-56} y1={0} x2={-48} y2={0} stroke="#EF4444" strokeWidth={2.5} />
      )}
      {/* Right pins */}
      {has4CornerPins ? (
        <>
          <line x1={48} y1={-14} x2={56} y2={-14} stroke="#EF4444" strokeWidth={2.5} />
          <line x1={48} y1={14} x2={56} y2={14} stroke="#94A3B8" strokeWidth={2.5} />
        </>
      ) : (
        <line x1={48} y1={0} x2={56} y2={0} stroke="#F59E0B" strokeWidth={2.5} />
      )}
      {hasTopVcc && <line x1={0} y1={-34} x2={0} y2={-22} stroke="#EF4444" strokeWidth={2.5} />}
      {hasBottomPin && <line x1={0} y1={22} x2={0} y2={34} stroke="#94A3B8" strokeWidth={2.5} />}

      {/* Horizontal Rectangle Body (96x44 — clearly rectangular, NOT a square) */}
      <rect x={-48} y={-22} width={96} height={44} rx={4} fill="#1E3A8A" stroke={isSelected ? '#F59E0B' : '#60A5FA'} strokeWidth={sw} />
      {/* Part Number Plate inside Rectangle */}
      <rect x={-24} y={-15} width={48} height={18} rx={2.5} fill="#0F172A" stroke="#334155" strokeWidth={0.8} />
      <text x={0} y={-3} textAnchor="middle" fill="#F8FAFC" fontSize={7.8} fontWeight="bold">
        {partNo}
      </text>

      {/* Left IN+ / IN- labels */}
      {has4CornerPins || comp.type === 'opamp_lm358' ? (
        <>
          <text x={-44} y={-11} textAnchor="start" fill="#FCA5A5" fontSize={7.5} fontWeight="bold">
            {comp.type === 'bridge_rectifier' ? 'AC1' : comp.type === 'transformer' ? 'IN1' : 'IN+'}
          </text>
          <text x={-44} y={16} textAnchor="start" fill="#6EE7B7" fontSize={7.5} fontWeight="bold">
            {comp.type === 'bridge_rectifier' ? 'AC2' : comp.type === 'transformer' ? 'IN2' : 'IN−'}
          </text>
        </>
      ) : (
        <text x={-44} y={3} textAnchor="start" fill="#FCA5A5" fontSize={7.5} fontWeight="bold">
          {comp.type === 'ne555_timer' ? 'TRG' : 'IN+'}
        </text>
      )}

      {/* Right OUT+ / OUT- labels */}
      {has4CornerPins ? (
        <>
          <text x={44} y={-11} textAnchor="end" fill="#FCA5A5" fontSize={7.5} fontWeight="bold">
            OUT+
          </text>
          <text x={44} y={16} textAnchor="end" fill="#6EE7B7" fontSize={7.5} fontWeight="bold">
            OUT−
          </text>
        </>
      ) : (
        <text x={44} y={3} textAnchor="end" fill="#FDE68A" fontSize={7.5} fontWeight="bold">
          OUT+
        </text>
      )}

      {/* Top/Bottom terminal markers inside rectangle */}
      {hasTopVcc && (
        <text x={0} y={-15.5} textAnchor="middle" fill="#FCA5A5" fontSize={6.5} fontWeight="bold">
          VCC+
        </text>
      )}
      {hasBottomPin && (
        <text x={0} y={19} textAnchor="middle" fill="#6EE7B7" fontSize={6.8} fontWeight="bold">
          {comp.type === 'lm317_module' ? 'ADJ' : 'GND−'}
        </text>
      )}

      {/* Small Yellow Adjustment Triangle (same ~10px size as terminal connections) */}
      {isAdjustableModule && (
        <g transform="translate(0, 12)">
          <polygon points="0,-5 4.8,4.2 -4.8,4.2" fill="#FACC15" stroke="#0F172A" strokeWidth={1.1} />
          {(comp.type === 'lm2596_buck' || comp.type === 'mt3608_boost') && (
            <text x={9} y={3} textAnchor="start" fill="#FDE047" fontSize={7} fontWeight="bold">
              {(comp.voltage ?? (comp.type === 'mt3608_boost' ? 12 : 5)).toFixed(1)}V
            </text>
          )}
        </g>
      )}
    </g>
  );
}

function renderSchematicPart(
  comp: CircuitComponent,
  isSelected: boolean,
  isRunning: boolean,
  metrics?: SolvedComponentMetrics
): React.ReactNode {
  const active = Boolean(isRunning && metrics?.isActive);
  const ink = isSelected ? '#D95D16' : '#0F172A';
  const sub = '#475569';

  // Sources (Upright: + long plate top y=-40, - short thick plate bottom y=+40)
  if (isSourceType(comp.type)) {
    const v = getDefaultVoltageForSource(comp);
    if (comp.type === 'ac_source') {
      return (
        <g>
          <line x1={0} y1={-40} x2={0} y2={-16} stroke={ink} strokeWidth={2} />
          <line x1={0} y1={16} x2={0} y2={40} stroke={ink} strokeWidth={2} />
          <circle cx={0} cy={0} r={16} fill="#FFFFFF" stroke={ink} strokeWidth={2} />
          <path d="M -8 0 Q -4 -8 0 0 T 8 0" fill="none" stroke={ink} strokeWidth={2} />
          <text x={22} y={4} fill={sub} fontSize={9.5} fontWeight="bold">
            {v}V~
          </text>
        </g>
      );
    }
    return (
      <g>
        <line x1={0} y1={-40} x2={0} y2={-9} stroke={ink} strokeWidth={2} />
        <line x1={0} y1={9} x2={0} y2={40} stroke={ink} strokeWidth={2} />
        {/* Top long thin (+) plate */}
        <line x1={-16} y1={-9} x2={16} y2={-9} stroke={ink} strokeWidth={2.2} />
        {/* Short thick (-) plate */}
        <line x1={-9} y1={-2} x2={9} y2={-2} stroke={ink} strokeWidth={3.5} />
        {/* Second cell */}
        <line x1={-16} y1={4} x2={16} y2={4} stroke={ink} strokeWidth={2.2} />
        <line x1={-9} y1={10} x2={9} y2={10} stroke={ink} strokeWidth={3.5} />
        <text x={-18} y={-16} fill="#B91C1C" fontSize={12} fontWeight="bold">
          +
        </text>
        <text x={-17} y={24} fill="#334155" fontSize={12} fontWeight="bold">
          −
        </text>
        <text x={21} y={4} fill={sub} fontSize={9.5} fontWeight="bold">
          {v.toFixed(1)}V
        </text>
        {metrics?.shortCircuit && (
          <text x={21} y={16} fill="#DC2626" fontSize={8.5} fontWeight="bold">
            SHORT!
          </text>
        )}
      </g>
    );
  }

  if (comp.type === 'ground') {
    return (
      <g>
        <line x1={0} y1={-20} x2={0} y2={-4} stroke={ink} strokeWidth={2} />
        <line x1={-16} y1={-4} x2={16} y2={-4} stroke={ink} strokeWidth={2.2} />
        <line x1={-10} y1={3} x2={10} y2={3} stroke={ink} strokeWidth={2.2} />
        <line x1={-4} y1={10} x2={4} y2={10} stroke={ink} strokeWidth={2.2} />
        <text x={0} y={22} textAnchor="middle" fill={sub} fontSize={9}>
          GND
        </text>
      </g>
    );
  }

  if (
    comp.type === 'resistor' ||
    comp.type.startsWith('resistor_') ||
    comp.type === 'ldr' ||
    comp.type === 'thermistor_ntc'
  ) {
    const r = getEffectiveResistanceOhms(comp);
    return (
      <g>
        <path
          d="M -40 0 L -24 0 L -20 -9 L -12 9 L -4 -9 L 4 9 L 12 -9 L 20 9 L 24 0 L 40 0"
          fill="none"
          stroke={ink}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
        {comp.type === 'ldr' && (
          <>
            <circle cx={0} cy={0} r={20} fill="none" stroke={sub} strokeWidth={1.2} />
            <line x1={-16} y1={-26} x2={-8} y2={-17} stroke="#D97706" strokeWidth={1.6} />
            <line x1={-8} y1={-28} x2={0} y2={-19} stroke="#D97706" strokeWidth={1.6} />
          </>
        )}
        <text x={0} y={21} textAnchor="middle" fill={sub} fontSize={9.5} fontWeight="bold">
          {formatOhms(r)}
        </text>
      </g>
    );
  }

  if (comp.type === 'potentiometer' || comp.type === 'trimpot') {
    const wx = -18 + (comp.wiper ?? 0.5) * 36;
    return (
      <g>
        <path d="M -40 0 L -24 0 L -20 -8 L -12 8 L -4 -8 L 4 8 L 12 -8 L 20 8 L 24 0 L 40 0" fill="none" stroke={ink} strokeWidth={2.2} />
        <polyline points={`0,-40 0,-22 ${wx},-22 ${wx},-11`} fill="none" stroke="#1D4ED8" strokeWidth={2} />
        <polygon points={`${wx},-9 ${wx - 4},-15 ${wx + 4},-15`} fill="#1D4ED8" />
        <text x={0} y={21} textAnchor="middle" fill={sub} fontSize={9.5}>
          {formatOhms(comp.resistanceOhms ?? 10000)}
        </text>
      </g>
    );
  }

  if (comp.type === 'capacitor' || comp.type.startsWith('cap_')) {
    const isPol = comp.type === 'capacitor' || comp.type === 'cap_super';
    return (
      <g>
        <line x1={-40} y1={0} x2={-5} y2={0} stroke={ink} strokeWidth={2} />
        <line x1={6} y1={0} x2={40} y2={0} stroke={ink} strokeWidth={2} />
        <line x1={-5} y1={-17} x2={-5} y2={17} stroke={ink} strokeWidth={2.5} />
        {isPol ? (
          <path d="M 9 -17 Q 3 0 9 17" fill="none" stroke={ink} strokeWidth={2.5} />
        ) : (
          <line x1={6} y1={-17} x2={6} y2={17} stroke={ink} strokeWidth={2.5} />
        )}
        <text x={0} y={28} textAnchor="middle" fill={sub} fontSize={9.5} fontWeight="bold">
          {formatCapacitance(comp.capacitanceUf ?? 470)}
        </text>
      </g>
    );
  }

  if (comp.type === 'inductor' || comp.type.startsWith('inductor_') || comp.type === 'ferrite_bead' || comp.type === 'crystal') {
    return (
      <g>
        <line x1={-40} y1={0} x2={-24} y2={0} stroke={ink} strokeWidth={2} />
        <path d="M -24 0 A 6 8 0 0 1 -12 0 A 6 8 0 0 1 0 0 A 6 8 0 0 1 12 0 A 6 8 0 0 1 24 0" fill="none" stroke={ink} strokeWidth={2.2} />
        <line x1={24} y1={0} x2={40} y2={0} stroke={ink} strokeWidth={2} />
        <text x={0} y={20} textAnchor="middle" fill={sub} fontSize={9.5} fontWeight="bold">
          {comp.type === 'crystal' ? 'XTAL' : formatInductance(comp.inductanceUh ?? 470)}
        </text>
      </g>
    );
  }

  if (comp.type.startsWith('diode') || comp.type.startsWith('led') || comp.type === 'photodiode') {
    const isLed = comp.type.startsWith('led');
    const cName =
      comp.type === 'led_green'
        ? 'green'
        : comp.type === 'led_blue'
        ? 'blue'
        : comp.type === 'led_amber'
        ? 'amber'
        : comp.type === 'led_white'
        ? 'white'
        : comp.ledColor ?? 'red';
    const hex = LED_HEX[cName];
    return (
      <g>
        <line x1={-40} y1={0} x2={-11} y2={0} stroke={ink} strokeWidth={2} />
        <polygon points="-11,-12 11,0 -11,12" fill={isLed && active ? hex : 'none'} fillOpacity={0.45} stroke={ink} strokeWidth={2.2} />
        <line x1={11} y1={-13} x2={11} y2={13} stroke={ink} strokeWidth={2.6} />
        {comp.type === 'diode_zener' && (
          <>
            <line x1={11} y1={-13} x2={16} y2={-16} stroke={ink} strokeWidth={2} />
            <line x1={11} y1={13} x2={6} y2={16} stroke={ink} strokeWidth={2} />
          </>
        )}
        <line x1={11} y1={0} x2={40} y2={0} stroke={ink} strokeWidth={2} />
        {isLed && (
          <>
            <line x1={1} y1={-15} x2={9} y2={-24} stroke={active ? hex : ink} strokeWidth={1.8} />
            <line x1={8} y1={-12} x2={16} y2={-21} stroke={active ? hex : ink} strokeWidth={1.8} />
          </>
        )}
      </g>
    );
  }

  if (comp.type === 'switch' || comp.type === 'push_button_no' || comp.type === 'push_button_nc') {
    const isClosed = comp.closed ?? comp.type !== 'push_button_no';
    return (
      <g className="cursor-pointer">
        <line x1={-40} y1={0} x2={-16} y2={0} stroke={ink} strokeWidth={2} />
        <line x1={16} y1={0} x2={40} y2={0} stroke={ink} strokeWidth={2} />
        <circle cx={-16} cy={0} r={3.5} fill="#FAFBFC" stroke={ink} strokeWidth={2} />
        <circle cx={16} cy={0} r={3.5} fill="#FAFBFC" stroke={ink} strokeWidth={2} />
        <line x1={-14} y1={-2} x2={15} y2={isClosed ? -2 : -18} stroke={isClosed ? '#16A34A' : '#DC2626'} strokeWidth={2.5} />
      </g>
    );
  }

  if (comp.type === 'fuse' || comp.type === 'ptc_polyfuse') {
    return (
      <g>
        <line x1={-40} y1={0} x2={-16} y2={0} stroke={ink} strokeWidth={2} />
        <path d="M -16 0 Q -8 -10 0 0 T 16 0" fill="none" stroke={metrics?.fuseBlown ? '#DC2626' : ink} strokeWidth={2.2} strokeDasharray={metrics?.fuseBlown ? '3 3' : undefined} />
        <line x1={16} y1={0} x2={40} y2={0} stroke={ink} strokeWidth={2} />
      </g>
    );
  }

  if (comp.type === 'motor' || comp.type === 'lamp_bulb' || comp.type === 'buzzer' || comp.type === 'solenoid') {
    return (
      <g>
        <line x1={-40} y1={0} x2={-18} y2={0} stroke={ink} strokeWidth={2} />
        <line x1={18} y1={0} x2={40} y2={0} stroke={ink} strokeWidth={2} />
        <circle cx={0} cy={0} r={17} fill="#FFFFFF" stroke={ink} strokeWidth={2.2} />
        <text x={0} y={5} textAnchor="middle" fill={ink} fontSize={13} fontWeight="bold">
          {comp.type === 'motor' ? 'M' : comp.type === 'lamp_bulb' ? 'X' : comp.type === 'buzzer' ? 'BZ' : 'L'}
        </text>
      </g>
    );
  }

  if (comp.type.startsWith('npn_') || comp.type.startsWith('pnp_') || comp.type.startsWith('nmos_') || comp.type.startsWith('pmos_') || comp.type === 'scr_thyristor' || comp.type === 'triac') {
    return (
      <g>
        <circle cx={0} cy={0} r={20} fill="#FFFFFF" stroke={ink} strokeWidth={1.8} />
        <line x1={-40} y1={0} x2={-8} y2={0} stroke={ink} strokeWidth={2} />
        <line x1={-8} y1={-12} x2={-8} y2={12} stroke={ink} strokeWidth={2.8} />
        <polyline points="-8,-6 14,-16 40,-20" fill="none" stroke={ink} strokeWidth={2} />
        <polyline points="-8,6 14,16 40,20" fill="none" stroke={ink} strokeWidth={2} />
      </g>
    );
  }

  if (comp.type === 'relay_module' || comp.type === 'relay_spdt') {
    const closed = Boolean(isRunning && metrics?.relayClosed);
    const partNo = getModulePartNumber(comp);
    return (
      <g>
        <rect x={-48} y={-22} width={96} height={44} fill="#FFFFFF" stroke={ink} strokeWidth={1.8} />
        <line x1={-56} y1={-14} x2={-48} y2={-14} stroke={ink} strokeWidth={2} />
        <line x1={-56} y1={14} x2={-48} y2={14} stroke={ink} strokeWidth={2} />
        <line x1={48} y1={-14} x2={56} y2={-14} stroke={ink} strokeWidth={2} />
        <line x1={48} y1={14} x2={56} y2={14} stroke={ink} strokeWidth={2} />
        <path d="M -22 -14 L -22 -8 A 3.5 3.5 0 0 1 -22 -1 A 3.5 3.5 0 0 1 -22 6 L -22 14" fill="none" stroke={ink} strokeWidth={1.8} />
        <line x1={-14} y1={0} x2={6} y2={0} stroke={sub} strokeWidth={1.2} strokeDasharray="3 2" />
        <circle cx={16} cy={-12} r={2.5} fill="#FFFFFF" stroke={ink} strokeWidth={1.6} />
        <circle cx={16} cy={12} r={2.5} fill="#FFFFFF" stroke={ink} strokeWidth={1.6} />
        <line x1={16} y1={-10} x2={closed ? 16 : 6} y2={11} stroke={closed ? '#16A34A' : ink} strokeWidth={2} />
        <text x={-44} y={-11} textAnchor="start" fill="#B91C1C" fontSize={7.2} fontWeight="bold">
          IN+
        </text>
        <text x={-44} y={16} textAnchor="start" fill="#047857" fontSize={7.2} fontWeight="bold">
          IN−
        </text>
        <text x={44} y={-11} textAnchor="end" fill={ink} fontSize={7.2} fontWeight="bold">
          COM
        </text>
        <text x={44} y={16} textAnchor="end" fill={ink} fontSize={7.2} fontWeight="bold">
          NO
        </text>
        <text x={-2} y={-12} textAnchor="middle" fill={sub} fontSize={6.8} fontWeight="bold">
          {partNo}
        </text>
      </g>
    );
  }

  // IEEE Rectangular Module / IC Schematic Block (96x44 rectangle + Part Number + IN+/IN-/OUT+/OUT- + small yellow ADJ triangle)
  const partNo = getModulePartNumber(comp);
  const isAdjustableModule = comp.type === 'lm2596_buck' || comp.type === 'mt3608_boost' || comp.type === 'lm317_module';
  const has4CornerPins =
    comp.type === 'lm2596_buck' ||
    comp.type === 'mt3608_boost' ||
    comp.type === 'bridge_rectifier' ||
    comp.type === 'optocoupler' ||
    comp.type === 'transformer';
  const hasTopVcc = comp.type === 'opamp_lm358' || comp.type === 'ne555_timer';
  const hasBottomPin =
    comp.type === 'lm317_module' ||
    comp.type === 'lm7805' ||
    comp.type === 'lm7812' ||
    comp.type === 'ams1117_33' ||
    comp.type === 'opamp_lm358' ||
    comp.type === 'ne555_timer';

  return (
    <g>
      {has4CornerPins || comp.type === 'opamp_lm358' ? (
        <>
          <line x1={-56} y1={-14} x2={-48} y2={-14} stroke={ink} strokeWidth={2} />
          <line x1={-56} y1={14} x2={-48} y2={14} stroke={ink} strokeWidth={2} />
        </>
      ) : (
        <line x1={-56} y1={0} x2={-48} y2={0} stroke={ink} strokeWidth={2} />
      )}
      {has4CornerPins ? (
        <>
          <line x1={48} y1={-14} x2={56} y2={-14} stroke={ink} strokeWidth={2} />
          <line x1={48} y1={14} x2={56} y2={14} stroke={ink} strokeWidth={2} />
        </>
      ) : (
        <line x1={48} y1={0} x2={56} y2={0} stroke={ink} strokeWidth={2} />
      )}
      {hasTopVcc && <line x1={0} y1={-34} x2={0} y2={-22} stroke={ink} strokeWidth={2} />}
      {hasBottomPin && <line x1={0} y1={22} x2={0} y2={34} stroke={ink} strokeWidth={2} />}

      <rect x={-48} y={-22} width={96} height={44} fill="#FFFFFF" stroke={ink} strokeWidth={2} />
      <text x={0} y={-3} textAnchor="middle" fill={ink} fontSize={8.5} fontWeight="bold">
        {partNo}
      </text>

      {has4CornerPins || comp.type === 'opamp_lm358' ? (
        <>
          <text x={-44} y={-11} textAnchor="start" fill="#B91C1C" fontSize={7.2} fontWeight="bold">
            {comp.type === 'bridge_rectifier' ? 'AC1' : comp.type === 'transformer' ? 'IN1' : 'IN+'}
          </text>
          <text x={-44} y={16} textAnchor="start" fill="#047857" fontSize={7.2} fontWeight="bold">
            {comp.type === 'bridge_rectifier' ? 'AC2' : comp.type === 'transformer' ? 'IN2' : 'IN−'}
          </text>
        </>
      ) : (
        <text x={-44} y={3} textAnchor="start" fill="#B91C1C" fontSize={7.2} fontWeight="bold">
          {comp.type === 'ne555_timer' ? 'TRG' : 'IN+'}
        </text>
      )}

      {has4CornerPins ? (
        <>
          <text x={44} y={-11} textAnchor="end" fill="#B91C1C" fontSize={7.2} fontWeight="bold">
            OUT+
          </text>
          <text x={44} y={16} textAnchor="end" fill="#047857" fontSize={7.2} fontWeight="bold">
            OUT−
          </text>
        </>
      ) : (
        <text x={44} y={3} textAnchor="end" fill="#B91C1C" fontSize={7.2} fontWeight="bold">
          OUT+
        </text>
      )}

      {hasTopVcc && (
        <text x={0} y={-14.5} textAnchor="middle" fill="#B91C1C" fontSize={6.5} fontWeight="bold">
          VCC+
        </text>
      )}
      {hasBottomPin && (
        <text x={0} y={19} textAnchor="middle" fill="#047857" fontSize={6.8} fontWeight="bold">
          {comp.type === 'lm317_module' ? 'ADJ' : 'GND−'}
        </text>
      )}

      {isAdjustableModule && (
        <g transform="translate(0, 12)">
          <polygon points="0,-5 4.8,4.2 -4.8,4.2" fill="#FACC15" stroke="#0F172A" strokeWidth={1.1} />
        </g>
      )}
    </g>
  );
}
