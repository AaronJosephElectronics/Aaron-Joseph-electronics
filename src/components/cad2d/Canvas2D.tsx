import React, { useMemo, useRef, useState } from 'react';
import {
  Cad2dItem,
  create2dId,
  getAngleCurveHandle,
  getAnglePoints,
  getArcMidPeak,
  getLineMetrics,
  itemCenterAndEndpoints,
  Point2D,
  round2,
  sampleAnglePoints,
  sampleArcPoints,
  sampleRectPoints,
  sampleTextPolylines,
  translateCad2dItem,
} from '../../utils/cad2dEngine';

export type Tool2D =
  | 'select'
  | 'line'
  | 'angle'
  | 'arc'
  | 'rect'
  | 'circle'
  | 'text'
  | 'erase';

interface Canvas2DProps {
  bedX: number;
  bedY: number;
  tool: Tool2D;
  items: Cad2dItem[];
  selectedId: string | null;
  snapMm: number;
  onSelect: (id: string | null) => void;
  onChangeItems: (next: Cad2dItem[], commitHistory?: boolean) => void;
  onFinishStroke?: (next: Cad2dItem[]) => void;
}

type DragSession =
  | {
      kind: 'create';
      start: Point2D;
      current: Point2D;
      moved: boolean;
    }
  | {
      kind: 'move-item';
      itemId: string;
      startMouse: Point2D;
      snapshot: Cad2dItem[];
      moved: boolean;
    }
  | {
      kind: 'move-handle';
      itemId: string;
      handle: 'p1' | 'p2' | 'bulge' | 'radius' | 'rot' | 'angleRadius';
      snapshot: Cad2dItem[];
      moved: boolean;
    };

function distPointToSeg(p: Point2D, a: Point2D, b: Point2D): number {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-6) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / lenSq));
  return Math.hypot(p.x - (a.x + t * vx), p.y - (a.y + t * vy));
}

function distToPoly(p: Point2D, pts: Point2D[]): number {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = distPointToSeg(p, pts[i], pts[i + 1]);
    if (d < best) best = d;
  }
  return best;
}

function hitTestItem(pt: Point2D, item: Cad2dItem): number {
  const tolPad = Math.max(0, (item.thickness || 0.8) * 0.4);
  if (item.type === 'line') {
    return Math.max(0, distPointToSeg(pt, { x: item.x1, y: item.y1 }, { x: item.x2, y: item.y2 }) - tolPad);
  }
  if (item.type === 'angle') {
    const pts = sampleAnglePoints(item, 18);
    return Math.max(0, distToPoly(pt, pts) - tolPad);
  }
  if (item.type === 'arc') {
    const pts = sampleArcPoints(item.x1, item.y1, item.x2, item.y2, item.bulge, 24);
    return Math.max(0, distToPoly(pt, pts) - tolPad);
  }
  if (item.type === 'rect') {
    const pts = sampleRectPoints(item);
    return Math.max(0, distToPoly(pt, pts) - tolPad);
  }
  if (item.type === 'circle') {
    return Math.max(0, Math.abs(Math.hypot(pt.x - item.cx, pt.y - item.cy) - item.r) - tolPad);
  }
  if (item.type === 'text') {
    const polys = sampleTextPolylines(item);
    let best = Infinity;
    for (const pl of polys) {
      const d = distToPoly(
        pt,
        pl.map(([x, y]) => ({ x, y }))
      );
      if (d < best) best = d;
    }
    return Math.max(0, best - tolPad);
  }
  return Infinity;
}

export const Canvas2D: React.FC<Canvas2DProps> = ({
  bedX,
  bedY,
  tool,
  items,
  selectedId,
  snapMm,
  onSelect,
  onChangeItems,
  onFinishStroke,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<DragSession | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);

  const maxSpan = Math.max(bedX, bedY);
  const pad = Math.max(3, round2(maxSpan * 0.08));
  const hitThreshold = Math.max(1.6, maxSpan * 0.042);
  const endpointSnapDist = Math.max(1.2, maxSpan * 0.032);

  // Convert BED mm (0..bedX left->right, 0..bedY bottom->top) to SVG coordinates (y flips down)
  const toSvg = (p: Point2D) => ({
    x: p.x,
    y: bedY - p.y,
  });

  const snapVertices = useMemo(() => {
    const pts: Point2D[] = [];
    for (const it of items) {
      pts.push(...itemCenterAndEndpoints(it));
    }
    return pts;
  }, [items]);

  const clientToBed = (
    clientX: number,
    clientY: number,
    snapEndpoints = true,
    excludeItemId?: string | null
  ): Point2D => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const svgPt = pt.matrixTransform(ctm.inverse());
    const rawX = svgPt.x;
    const rawY = bedY - svgPt.y;

    if (snapEndpoints && tool !== 'erase') {
      let best: Point2D | null = null;
      let bestDist = endpointSnapDist;
      const candidates = excludeItemId
        ? items.filter((it) => it.id !== excludeItemId).flatMap(itemCenterAndEndpoints)
        : snapVertices;
      for (const v of candidates) {
        const d = Math.hypot(rawX - v.x, rawY - v.y);
        if (d < bestDist) {
          bestDist = d;
          best = v;
        }
      }
      if (best) return { x: best.x, y: best.y };
    }

    if (snapMm <= 0) {
      return { x: round2(rawX), y: round2(rawY) };
    }
    return {
      x: round2(Math.round(rawX / snapMm) * snapMm),
      y: round2(Math.round(rawY / snapMm) * snapMm),
    };
  };

  const findHitItemId = (pt: Point2D, extraTol = 1): string | null => {
    let bestId: string | null = null;
    let bestDist = hitThreshold * extraTol;
    // Search in reverse so topmost drawn item wins
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      const d = hitTestItem(pt, it);
      if (d < bestDist) {
        bestDist = d;
        bestId = it.id;
      }
    }
    return bestId;
  };

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedId) ?? null,
    [items, selectedId]
  );

  const checkSelectedHandle = (
    pt: Point2D,
    pointerScale = 1
  ): 'move' | 'p1' | 'p2' | 'bulge' | 'radius' | 'angleRadius' | null => {
    if (!selectedItem) return null;
    const endR = Math.max(1.0, maxSpan * 0.026) * pointerScale;
    const midR = Math.max(1.3, maxSpan * 0.034) * pointerScale;

    if (selectedItem.type === 'line') {
      const mx = (selectedItem.x1 + selectedItem.x2) / 2;
      const my = (selectedItem.y1 + selectedItem.y2) / 2;
      if (Math.hypot(pt.x - mx, pt.y - my) <= midR) return 'move';
      if (Math.hypot(pt.x - selectedItem.x1, pt.y - selectedItem.y1) <= endR) return 'p1';
      if (Math.hypot(pt.x - selectedItem.x2, pt.y - selectedItem.y2) <= endR) return 'p2';
    } else if (selectedItem.type === 'arc') {
      const peak = getArcMidPeak(selectedItem);
      if (Math.hypot(pt.x - peak.x, pt.y - peak.y) <= midR) return 'bulge';
      if (Math.hypot(pt.x - selectedItem.x1, pt.y - selectedItem.y1) <= endR) return 'p1';
      if (Math.hypot(pt.x - selectedItem.x2, pt.y - selectedItem.y2) <= endR) return 'p2';
    } else if (selectedItem.type === 'circle') {
      if (Math.hypot(pt.x - (selectedItem.cx + selectedItem.r), pt.y - selectedItem.cy) <= midR) return 'radius';
    } else if (selectedItem.type === 'angle') {
      const { p1, v, p2 } = getAnglePoints(selectedItem);
      if (selectedItem.jointStyle === 'curve') {
        const ch = getAngleCurveHandle(selectedItem);
        if (Math.hypot(pt.x - ch.x, pt.y - ch.y) <= midR) return 'angleRadius';
      }
      if (Math.hypot(pt.x - v.x, pt.y - v.y) <= midR) return 'move';
      if (Math.hypot(pt.x - p1.x, pt.y - p1.y) <= endR) return 'p1';
      if (Math.hypot(pt.x - p2.x, pt.y - p2.y) <= endR) return 'p2';
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const isTouch = e.pointerType === 'touch';
    const rawPt = clientToBed(e.clientX, e.clientY, false);
    const snapPt = clientToBed(e.clientX, e.clientY, true);

    if (tool === 'erase') {
      const hit = findHitItemId(rawPt, isTouch ? 1.4 : 1);
      if (hit) {
        const next = items.filter((i) => i.id !== hit);
        onChangeItems(next, true);
        if (selectedId === hit) onSelect(null);
      }
      return;
    }

    if (tool === 'select') {
      // 1. Check active handles on selected item first
      const h = checkSelectedHandle(rawPt, isTouch ? 1.3 : 1);
      if (selectedItem && h === 'move') {
        setDrag({
          kind: 'move-item',
          itemId: selectedItem.id,
          startMouse: rawPt,
          snapshot: items,
          moved: false,
        });
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }
      if (selectedItem && h && (h === 'p1' || h === 'p2' || h === 'bulge' || h === 'radius' || h === 'angleRadius')) {
        setDrag({
          kind: 'move-handle',
          itemId: selectedItem.id,
          handle: h,
          snapshot: items,
          moved: false,
        });
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }

      // 2. Otherwise check hitting an item to select + drag-move smoothly
      const hit = findHitItemId(rawPt, isTouch ? 1.45 : 1);
      if (hit) {
        onSelect(hit);
        setDrag({
          kind: 'move-item',
          itemId: hit,
          startMouse: rawPt,
          snapshot: items,
          moved: false,
        });
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }

      onSelect(null);
      return;
    }

    // Circuit-simulator quick-place text on single tap
    if (tool === 'text') {
      const newText: Cad2dItem = {
        id: create2dId('txt'),
        type: 'text',
        x: Math.max(2, Math.min(bedX - 8, snapPt.x)),
        y: Math.max(2, Math.min(bedY - 6, snapPt.y)),
        text: 'TEXT',
        sizeMm: Math.max(4, Math.min(10, round2(maxSpan * 0.14))),
        rotDeg: 0,
        thickness: 0.8,
        color: '#075985',
      };
      onChangeItems([...items, newText], true);
      onSelect(newText.id);
      return;
    }

    // Drawing / placing tool (line, angle, arc, rect, circle)
    setDrag({
      kind: 'create',
      start: snapPt,
      current: snapPt,
      moved: false,
    });
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rawPt = clientToBed(e.clientX, e.clientY, false);

    if (!drag) {
      if (tool === 'select' || tool === 'erase') {
        setHoverId(findHitItemId(rawPt));
      } else if (hoverId) {
        setHoverId(null);
      }
      return;
    }

    if (drag.kind === 'create') {
      const snapPt = clientToBed(e.clientX, e.clientY, true);
      const moved = drag.moved || Math.hypot(snapPt.x - drag.start.x, snapPt.y - drag.start.y) >= 1.2;
      setDrag({ ...drag, current: snapPt, moved });
      return;
    }

    if (drag.kind === 'move-item') {
      const rawDx = rawPt.x - drag.startMouse.x;
      const rawDy = rawPt.y - drag.startMouse.y;
      const dx = snapMm > 0 ? round2(Math.round(rawDx / snapMm) * snapMm) : round2(rawDx);
      const dy = snapMm > 0 ? round2(Math.round(rawDy / snapMm) * snapMm) : round2(rawDy);
      const moved = drag.moved || Math.hypot(rawDx, rawDy) >= 0.4;
      setDrag({ ...drag, moved });
      const next = drag.snapshot.map((it) => (it.id === drag.itemId ? translateCad2dItem(it, dx, dy) : it));
      onChangeItems(next, false);
      return;
    }

    if (drag.kind === 'move-handle') {
      const snapPt = clientToBed(e.clientX, e.clientY, true, drag.itemId);
      setDrag({ ...drag, moved: true });
      const next = drag.snapshot.map((it) => {
        if (it.id !== drag.itemId) return it;
        if (it.type === 'line') {
          return drag.handle === 'p1'
            ? { ...it, x1: snapPt.x, y1: snapPt.y }
            : { ...it, x2: snapPt.x, y2: snapPt.y };
        }
        if (it.type === 'arc') {
          if (drag.handle === 'p1') return { ...it, x1: snapPt.x, y1: snapPt.y };
          if (drag.handle === 'p2') return { ...it, x2: snapPt.x, y2: snapPt.y };
          if (drag.handle === 'bulge') {
            const mx = (it.x1 + it.x2) / 2;
            const my = (it.y1 + it.y2) / 2;
            const dx = it.x2 - it.x1;
            const dy = it.y2 - it.y1;
            const len = Math.hypot(dx, dy) || 1;
            const nx = -dy / len;
            const ny = dx / len;
            const bulge = round2((snapPt.x - mx) * nx + (snapPt.y - my) * ny);
            return { ...it, bulge };
          }
        }
        if (it.type === 'circle' && drag.handle === 'radius') {
          const r = Math.max(1, round2(Math.hypot(rawPt.x - it.cx, rawPt.y - it.cy)));
          return { ...it, r };
        }
        if (it.type === 'angle') {
          if (drag.handle === 'p1') {
            const arm1 = Math.max(2, round2(Math.hypot(snapPt.x - it.vx, snapPt.y - it.vy)));
            const rotDeg = round2((Math.atan2(snapPt.y - it.vy, snapPt.x - it.vx) * 180) / Math.PI);
            return { ...it, arm1, rotDeg };
          }
          if (drag.handle === 'p2') {
            const arm2 = Math.max(2, round2(Math.hypot(snapPt.x - it.vx, snapPt.y - it.vy)));
            const a2 = (Math.atan2(snapPt.y - it.vy, snapPt.x - it.vx) * 180) / Math.PI;
            let diff = round2(a2 - it.rotDeg);
            while (diff > 180) diff -= 360;
            while (diff < -180) diff += 360;
            return { ...it, arm2, bendAngleDeg: diff };
          }
          if (drag.handle === 'angleRadius') {
            const distFromV = Math.hypot(rawPt.x - it.vx, rawPt.y - it.vy);
            const halfAngle = (Math.abs(it.bendAngleDeg) * Math.PI) / 360;
            const factor = Math.max(0.15, (1 / Math.max(0.2, Math.sin(halfAngle))) - 1);
            const maxR = Math.max(1, round2(Math.min(it.arm1, it.arm2) * 0.85));
            const jointRadius = Math.max(0.5, Math.min(maxR, round2(distFromV / Math.max(0.35, factor))));
            return { ...it, jointStyle: 'curve' as const, jointRadius };
          }
        }
        return it;
      });
      onChangeItems(next, false);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!drag) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }

    if (drag.kind === 'create') {
      const a = drag.start;
      const b = drag.current;
      const defaultLen = Math.max(6, Math.min(14, round2(maxSpan * 0.28)));
      let created: Cad2dItem | null = null;

      if (tool === 'line') {
        const end = drag.moved ? b : { x: round2(Math.min(bedX - 2, a.x + defaultLen)), y: a.y };
        if (Math.hypot(end.x - a.x, end.y - a.y) >= 0.8) {
          created = {
            id: create2dId('ln'),
            type: 'line',
            x1: a.x,
            y1: a.y,
            x2: end.x,
            y2: end.y,
            thickness: 0.8,
            color: '#075985',
          };
        }
      } else if (tool === 'angle') {
        const arm = Math.max(5, Math.min(12, round2(maxSpan * 0.24)));
        const dragLen = Math.hypot(b.x - a.x, b.y - a.y);
        const rotDeg = drag.moved && dragLen >= 1.5 ? round2((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI) : 0;
        created = {
          id: create2dId('ang'),
          type: 'angle',
          vx: a.x,
          vy: a.y,
          arm1: drag.moved && dragLen >= 2 ? round2(dragLen) : arm,
          arm2: arm,
          bendAngleDeg: 90,
          rotDeg,
          jointStyle: 'angle',
          jointRadius: 3,
          thickness: 0.8,
          color: '#075985',
        };
      } else if (tool === 'arc') {
        const end = drag.moved ? b : { x: round2(Math.min(bedX - 2, a.x + defaultLen)), y: a.y };
        const dist = Math.hypot(end.x - a.x, end.y - a.y);
        if (dist >= 1) {
          created = {
            id: create2dId('arc'),
            type: 'arc',
            x1: a.x,
            y1: a.y,
            x2: end.x,
            y2: end.y,
            bulge: round2(Math.max(2.5, dist * 0.28)),
            thickness: 0.8,
            color: '#075985',
          };
        }
      } else if (tool === 'rect') {
        const w = drag.moved ? Math.max(2, round2(Math.abs(b.x - a.x))) : defaultLen;
        const h = drag.moved ? Math.max(2, round2(Math.abs(b.y - a.y))) : round2(defaultLen * 0.72);
        const cx = drag.moved ? round2((a.x + b.x) / 2) : a.x;
        const cy = drag.moved ? round2((a.y + b.y) / 2) : a.y;
        created = {
          id: create2dId('rect'),
          type: 'rect',
          cx,
          cy,
          w,
          h,
          rotDeg: 0,
          cornerRadius: 0,
          thickness: 0.8,
          color: '#075985',
        };
      } else if (tool === 'circle') {
        const r = drag.moved ? Math.max(1.5, round2(Math.hypot(b.x - a.x, b.y - a.y))) : round2(defaultLen * 0.45);
        created = {
          id: create2dId('cir'),
          type: 'circle',
          cx: a.x,
          cy: a.y,
          r,
          thickness: 0.8,
          color: '#075985',
        };
      }

      if (created) {
        const next = [...items, created];
        onChangeItems(next, true);
        onSelect(created.id);
      }
      setDrag(null);
      return;
    }

    if ((drag.kind === 'move-item' || drag.kind === 'move-handle') && drag.moved) {
      onFinishStroke?.(items);
    }
    setDrag(null);
  };

  // Grid ticks tailored cleanly to bed size
  const step = maxSpan <= 45 ? 5 : maxSpan <= 120 ? 10 : 25;
  const xTicks: number[] = [];
  const yTicks: number[] = [];
  for (let x = 0; x <= bedX; x += step) xTicks.push(x);
  for (let y = 0; y <= bedY; y += step) yTicks.push(y);

  const cursorClass =
    tool === 'erase'
      ? 'cursor-pointer'
      : tool === 'select'
        ? hoverId
          ? 'cursor-move'
          : 'cursor-default'
        : 'cursor-crosshair';

  const renderItem = (item: Cad2dItem) => {
    const isSel = item.id === selectedId;
    const isEraseHover = tool === 'erase' && item.id === hoverId;
    const stroke = isEraseHover ? '#DC2626' : item.color || '#075985';
    const baseWidth = Math.max(0.25, Math.min(4, item.thickness || 0.8));

    if (item.type === 'line') {
      const a = toSvg({ x: item.x1, y: item.y1 });
      const b = toSvg({ x: item.x2, y: item.y2 });
      const { length, angleDeg } = getLineMetrics(item);
      return (
        <g key={item.id}>
          {isSel && (
            <line
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke="#F59E0B"
              strokeWidth={baseWidth + 1.1}
              strokeLinecap="round"
              strokeOpacity={0.38}
            />
          )}
          <line
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke={stroke}
            strokeWidth={baseWidth}
            strokeLinecap="round"
          />
          {isSel && (
            <>
              <circle cx={a.x} cy={a.y} r={Math.max(0.85, maxSpan * 0.02)} fill="#FFFFFF" stroke="#1565C0" strokeWidth={0.45} />
              <circle cx={b.x} cy={b.y} r={Math.max(0.85, maxSpan * 0.02)} fill="#FFFFFF" stroke="#1565C0" strokeWidth={0.45} />
              <circle cx={(a.x + b.x) / 2} cy={(a.y + b.y) / 2} r={Math.max(0.95, maxSpan * 0.022)} fill="#1565C0" stroke="#FFFFFF" strokeWidth={0.45} />
              <text
                x={(a.x + b.x) / 2}
                y={(a.y + b.y) / 2 - Math.max(1.4, maxSpan * 0.036)}
                textAnchor="middle"
                fontSize={Math.max(1.8, maxSpan * 0.052)}
                fontFamily="monospace"
                fontWeight="bold"
                fill="#0D47A1"
              >
                {length}mm · {angleDeg}°
              </text>
            </>
          )}
        </g>
      );
    }

    if (item.type === 'angle') {
      const { p1, v, p2 } = getAnglePoints(item);
      const sampled = sampleAnglePoints(item, 18);
      const sp1 = toSvg(p1);
      const sv = toSvg(v);
      const sp2 = toSvg(p2);
      const curveHandle = toSvg(getAngleCurveHandle(item));
      const pts = sampled
        .map((p) => {
          const s = toSvg(p);
          return `${s.x.toFixed(2)},${s.y.toFixed(2)}`;
        })
        .join(' ');
      return (
        <g key={item.id}>
          {isSel && (
            <polyline
              points={pts}
              fill="none"
              stroke="#F59E0B"
              strokeWidth={baseWidth + 1.1}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeOpacity={0.38}
            />
          )}
          <polyline
            points={pts}
            fill="none"
            stroke={stroke}
            strokeWidth={baseWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {isSel && (
            <>
              <circle cx={sv.x} cy={sv.y} r={Math.max(0.9, maxSpan * 0.022)} fill="#1565C0" stroke="#FFFFFF" strokeWidth={0.45} />
              <circle cx={sp1.x} cy={sp1.y} r={Math.max(0.85, maxSpan * 0.02)} fill="#FFFFFF" stroke="#1565C0" strokeWidth={0.4} />
              <circle cx={sp2.x} cy={sp2.y} r={Math.max(0.85, maxSpan * 0.02)} fill="#FFFFFF" stroke="#1565C0" strokeWidth={0.4} />
              {item.jointStyle === 'curve' && (
                <circle cx={curveHandle.x} cy={curveHandle.y} r={Math.max(0.95, maxSpan * 0.022)} fill="#D97706" stroke="#FFFFFF" strokeWidth={0.45} />
              )}
              <text
                x={sv.x}
                y={sv.y - Math.max(1.5, maxSpan * 0.04)}
                textAnchor="middle"
                fontSize={Math.max(1.8, maxSpan * 0.05)}
                fontFamily="monospace"
                fontWeight="bold"
                fill="#0D47A1"
              >
                {item.bendAngleDeg}°{item.jointStyle === 'curve' ? ` · Curve R${item.jointRadius ?? 3}` : ''}
              </text>
            </>
          )}
        </g>
      );
    }

    if (item.type === 'arc') {
      const pts = sampleArcPoints(item.x1, item.y1, item.x2, item.y2, item.bulge, 28);
      const ptsStr = pts
        .map((p) => {
          const s = toSvg(p);
          return `${s.x.toFixed(2)},${s.y.toFixed(2)}`;
        })
        .join(' ');
      const a = toSvg({ x: item.x1, y: item.y1 });
      const b = toSvg({ x: item.x2, y: item.y2 });
      const peak = toSvg(getArcMidPeak(item));
      return (
        <g key={item.id}>
          {isSel && (
            <polyline
              points={ptsStr}
              fill="none"
              stroke="#F59E0B"
              strokeWidth={baseWidth + 1.1}
              strokeLinecap="round"
              strokeOpacity={0.38}
            />
          )}
          <polyline
            points={ptsStr}
            fill="none"
            stroke={stroke}
            strokeWidth={baseWidth}
            strokeLinecap="round"
          />
          {isSel && (
            <>
              <circle cx={a.x} cy={a.y} r={Math.max(0.85, maxSpan * 0.02)} fill="#FFFFFF" stroke="#1565C0" strokeWidth={0.45} />
              <circle cx={b.x} cy={b.y} r={Math.max(0.85, maxSpan * 0.02)} fill="#FFFFFF" stroke="#1565C0" strokeWidth={0.45} />
              <circle cx={peak.x} cy={peak.y} r={Math.max(1.0, maxSpan * 0.024)} fill="#D97706" stroke="#FFFFFF" strokeWidth={0.45} />
            </>
          )}
        </g>
      );
    }

    if (item.type === 'rect') {
      const pts = sampleRectPoints(item);
      const ptsStr = pts
        .map((p) => {
          const s = toSvg(p);
          return `${s.x.toFixed(2)},${s.y.toFixed(2)}`;
        })
        .join(' ');
      const c = toSvg({ x: item.cx, y: item.cy });
      return (
        <g key={item.id}>
          {isSel && (
            <polyline
              points={ptsStr}
              fill="none"
              stroke="#F59E0B"
              strokeWidth={baseWidth + 1.1}
              strokeLinejoin="round"
              strokeOpacity={0.38}
            />
          )}
          <polyline
            points={ptsStr}
            fill="none"
            stroke={stroke}
            strokeWidth={baseWidth}
            strokeLinejoin="round"
          />
          {isSel && (
            <>
              <circle cx={c.x} cy={c.y} r={Math.max(0.85, maxSpan * 0.02)} fill="#1565C0" stroke="#FFFFFF" strokeWidth={0.4} />
              <text
                x={c.x}
                y={c.y - Math.max(1.4, item.h / 2 + maxSpan * 0.035)}
                textAnchor="middle"
                fontSize={Math.max(1.8, maxSpan * 0.05)}
                fontFamily="monospace"
                fontWeight="bold"
                fill="#0D47A1"
              >
                {item.w}×{item.h} mm
              </text>
            </>
          )}
        </g>
      );
    }

    if (item.type === 'circle') {
      const c = toSvg({ x: item.cx, y: item.cy });
      const handle = toSvg({ x: item.cx + item.r, y: item.cy });
      return (
        <g key={item.id}>
          {isSel && (
            <circle
              cx={c.x}
              cy={c.y}
              r={item.r}
              fill="none"
              stroke="#F59E0B"
              strokeWidth={baseWidth + 1.1}
              strokeOpacity={0.38}
            />
          )}
          <circle
            cx={c.x}
            cy={c.y}
            r={item.r}
            fill="none"
            stroke={stroke}
            strokeWidth={baseWidth}
          />
          {isSel && (
            <>
              <circle cx={c.x} cy={c.y} r={Math.max(0.8, maxSpan * 0.018)} fill="#1565C0" />
              <circle cx={handle.x} cy={handle.y} r={Math.max(0.95, maxSpan * 0.022)} fill="#D97706" stroke="#FFFFFF" strokeWidth={0.45} />
              <text
                x={c.x}
                y={c.y - item.r - Math.max(1.2, maxSpan * 0.03)}
                textAnchor="middle"
                fontSize={Math.max(1.8, maxSpan * 0.05)}
                fontFamily="monospace"
                fontWeight="bold"
                fill="#0D47A1"
              >
                Ø {round2(item.r * 2)} mm
              </text>
            </>
          )}
        </g>
      );
    }

    if (item.type === 'text') {
      const polys = sampleTextPolylines(item);
      const origin = toSvg({ x: item.x, y: item.y });
      return (
        <g key={item.id}>
          {polys.map((poly, idx) => {
            const str = poly
              .map(([px, py]) => {
                const s = toSvg({ x: px, y: py });
                return `${s.x.toFixed(2)},${s.y.toFixed(2)}`;
              })
              .join(' ');
            return (
              <React.Fragment key={idx}>
                {isSel && (
                  <polyline
                    points={str}
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth={baseWidth + 1.0}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeOpacity={0.38}
                  />
                )}
                <polyline
                  points={str}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={baseWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </React.Fragment>
            );
          })}
          {isSel && (
            <circle cx={origin.x} cy={origin.y} r={Math.max(0.85, maxSpan * 0.02)} fill="#1565C0" stroke="#FFFFFF" strokeWidth={0.4} />
          )}
        </g>
      );
    }

    return null;
  };

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-[#F1F5F9] p-2 sm:p-4 select-none">
      <svg
        ref={svgRef}
        viewBox={`${-pad} ${-pad} ${bedX + pad * 2} ${bedY + pad * 2}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className={`w-full h-full max-w-[760px] max-h-[680px] rounded-xl border border-slate-300 bg-white shadow-xs touch-none ${cursorClass}`}
      >
        {/* Active CNC Bed Boundary */}
        <rect
          x={0}
          y={0}
          width={bedX}
          height={bedY}
          fill="#FFFFFF"
          stroke="#94A3B8"
          strokeWidth={Math.max(0.18, maxSpan * 0.005)}
        />

        {/* Minor + Major Bed Grid */}
        {xTicks.map((tx) => (
          <line
            key={`gx_${tx}`}
            x1={tx}
            y1={0}
            x2={tx}
            y2={bedY}
            stroke={tx === 0 ? '#075985' : '#E2E8F0'}
            strokeWidth={tx === 0 ? Math.max(0.25, maxSpan * 0.007) : Math.max(0.14, maxSpan * 0.003)}
          />
        ))}
        {yTicks.map((ty) => {
          const sy = bedY - ty;
          return (
            <line
              key={`gy_${ty}`}
              x1={0}
              y1={sy}
              x2={bedX}
              y2={sy}
              stroke={ty === 0 ? '#075985' : '#E2E8F0'}
              strokeWidth={ty === 0 ? Math.max(0.25, maxSpan * 0.007) : Math.max(0.14, maxSpan * 0.003)}
            />
          );
        })}

        {/* Origin & Dimension Labels on Margin */}
        <text
          x={0}
          y={bedY + pad * 0.58}
          fontSize={Math.max(1.5, maxSpan * 0.04)}
          fontFamily="monospace"
          fill="#64748B"
        >
          0,0
        </text>
        <text
          x={bedX}
          y={bedY + pad * 0.58}
          textAnchor="end"
          fontSize={Math.max(1.5, maxSpan * 0.04)}
          fontFamily="monospace"
          fill="#64748B"
        >
          {bedX}×{bedY} mm
        </text>

        {/* All Circuit-Style Drawn Items */}
        {items.map(renderItem)}

        {/* Live Creation Preview while dragging */}
        {drag?.kind === 'create' &&
          drag.moved &&
          (() => {
            const a = drag.start;
            const b = drag.current;
            const sa = toSvg(a);
            const sb = toSvg(b);
            const dash = `${Math.max(0.5, maxSpan * 0.02)},${Math.max(0.4, maxSpan * 0.015)}`;
            if (tool === 'line') {
              const len = round2(Math.hypot(b.x - a.x, b.y - a.y));
              const ang = round2((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI);
              return (
                <g>
                  <line x1={sa.x} y1={sa.y} x2={sb.x} y2={sb.y} stroke="#1565C0" strokeWidth={0.75} strokeDasharray={dash} />
                  <text
                    x={(sa.x + sb.x) / 2}
                    y={(sa.y + sb.y) / 2 - Math.max(1.2, maxSpan * 0.03)}
                    textAnchor="middle"
                    fontSize={Math.max(1.8, maxSpan * 0.05)}
                    fontFamily="monospace"
                    fontWeight="bold"
                    fill="#1565C0"
                  >
                    {len}mm · {ang}°
                  </text>
                </g>
              );
            }
            if (tool === 'arc') {
              const dist = Math.hypot(b.x - a.x, b.y - a.y);
              const pts = sampleArcPoints(a.x, a.y, b.x, b.y, Math.max(2.5, dist * 0.28), 24);
              const ptsStr = pts
                .map((p) => {
                  const s = toSvg(p);
                  return `${s.x.toFixed(2)},${s.y.toFixed(2)}`;
                })
                .join(' ');
              return <polyline points={ptsStr} fill="none" stroke="#1565C0" strokeWidth={0.75} strokeDasharray={dash} />;
            }
            if (tool === 'rect') {
              const x = Math.min(sa.x, sb.x);
              const y = Math.min(sa.y, sb.y);
              const w = Math.abs(sb.x - sa.x);
              const h = Math.abs(sb.y - sa.y);
              return (
                <g>
                  <rect x={x} y={y} width={w} height={h} fill="#60A5FA" fillOpacity={0.12} stroke="#1565C0" strokeWidth={0.75} strokeDasharray={dash} />
                  <text
                    x={x + w / 2}
                    y={y - Math.max(1.2, maxSpan * 0.03)}
                    textAnchor="middle"
                    fontSize={Math.max(1.8, maxSpan * 0.05)}
                    fontFamily="monospace"
                    fontWeight="bold"
                    fill="#1565C0"
                  >
                    {round2(w)}×{round2(h)} mm
                  </text>
                </g>
              );
            }
            if (tool === 'circle') {
              const r = Math.hypot(b.x - a.x, b.y - a.y);
              return (
                <g>
                  <circle cx={sa.x} cy={sa.y} r={r} fill="#60A5FA" fillOpacity={0.12} stroke="#1565C0" strokeWidth={0.75} strokeDasharray={dash} />
                  <text
                    x={sa.x}
                    y={sa.y - r - Math.max(1.2, maxSpan * 0.03)}
                    textAnchor="middle"
                    fontSize={Math.max(1.8, maxSpan * 0.05)}
                    fontFamily="monospace"
                    fontWeight="bold"
                    fill="#1565C0"
                  >
                    Ø {round2(r * 2)} mm
                  </text>
                </g>
              );
            }
            if (tool === 'angle') {
              const angRad = Math.atan2(b.y - a.y, b.x - a.x);
              const arm1 = Math.max(4, Math.hypot(b.x - a.x, b.y - a.y));
              const arm2 = Math.max(5, Math.min(12, round2(maxSpan * 0.24)));
              const p2 = toSvg({
                x: a.x + Math.cos(angRad + Math.PI / 2) * arm2,
                y: a.y + Math.sin(angRad + Math.PI / 2) * arm2,
              });
              const p1 = toSvg({
                x: a.x + Math.cos(angRad) * arm1,
                y: a.y + Math.sin(angRad) * arm1,
              });
              return (
                <polyline
                  points={`${p1.x},${p1.y} ${sa.x},${sa.y} ${p2.x},${p2.y}`}
                  fill="none"
                  stroke="#1565C0"
                  strokeWidth={0.75}
                  strokeDasharray={dash}
                />
              );
            }
            return null;
          })()}
      </svg>

      {/* Quiet bottom helper caption when empty */}
      {items.length === 0 && !drag && (
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center bg-white/95 border border-slate-200 rounded-xl px-4 py-3 shadow-xs max-w-[280px]">
          <p className="text-xs font-semibold text-[#1F2328]">Blank {bedX}×{bedY} mm Canvas</p>
          <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
            Pick any part above (Line, Angle, Arc Curve, Box, Circle, Text) and tap or drag here. Tap a part later to adjust its length, angle, thickness, or color.
          </p>
        </div>
      )}
    </div>
  );
};
