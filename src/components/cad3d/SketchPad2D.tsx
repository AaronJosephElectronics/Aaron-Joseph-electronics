import React, { useMemo, useRef, useState } from 'react';
import { RotateCcw, Trash2, Undo2 } from 'lucide-react';
import { DEFAULT_SKETCH_L, SketchPoint2D } from '../../utils/cad3dEngine';

interface SketchPad2DProps {
  points: SketchPoint2D[];
  onChangePoints: (next: SketchPoint2D[]) => void;
}

const PRESETS: Array<{ label: string; points: SketchPoint2D[] }> = [
  { label: 'L-Shape', points: DEFAULT_SKETCH_L },
  {
    label: 'U-Bracket',
    points: [
      { x: -12, y: -10 },
      { x: 12, y: -10 },
      { x: 12, y: 10 },
      { x: 6, y: 10 },
      { x: 6, y: -3 },
      { x: -6, y: -3 },
      { x: -6, y: 10 },
      { x: -12, y: 10 },
    ],
  },
  {
    label: 'Triangle',
    points: [
      { x: 0, y: -12 },
      { x: 12, y: 10 },
      { x: -12, y: 10 },
    ],
  },
  {
    label: 'Arrow',
    points: [
      { x: 0, y: -13 },
      { x: 11, y: 0 },
      { x: 5, y: 0 },
      { x: 5, y: 12 },
      { x: -5, y: 12 },
      { x: -5, y: 0 },
      { x: -11, y: 0 },
    ],
  },
];

const RANGE_MM = 18; // -18..+18 mm grid

export const SketchPad2D: React.FC<SketchPad2DProps> = ({ points, onChangePoints }) => {
  const [snapMm, setSnapMm] = useState<1 | 2>(2);
  const svgRef = useRef<SVGSVGElement>(null);

  const bounds = useMemo(() => {
    if (points.length === 0) return { w: 0, h: 0 };
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    return {
      w: +(Math.max(...xs) - Math.min(...xs)).toFixed(1),
      h: +(Math.max(...ys) - Math.min(...ys)).toFixed(1),
    };
  }, [points]);

  const toSvg = (p: SketchPoint2D) => ({
    cx: 120 + (p.x / RANGE_MM) * 110,
    cy: 120 + (p.y / RANGE_MM) * 110,
  });

  const handleTap = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * 240;
    const sy = ((e.clientY - rect.top) / rect.height) * 240;
    const rawX = ((sx - 120) / 110) * RANGE_MM;
    const rawY = ((sy - 120) / 110) * RANGE_MM;
    const x = Math.max(-RANGE_MM + 1, Math.min(RANGE_MM - 1, Math.round(rawX / snapMm) * snapMm));
    const y = Math.max(-RANGE_MM + 1, Math.min(RANGE_MM - 1, Math.round(rawY / snapMm) * snapMm));
    onChangePoints([...points, { x, y }]);
  };

  const polyStr = points
    .map((p) => {
      const s = toSvg(p);
      return `${s.cx.toFixed(1)},${s.cy.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-slate-700">2D Sketch Pad (tap to add corner)</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSnapMm(snapMm === 2 ? 1 : 2)}
            className="px-2 py-1 text-[11px] font-semibold rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 whitespace-nowrap"
          >
            Snap {snapMm}mm
          </button>
          <button
            type="button"
            onClick={() => onChangePoints(points.slice(0, -1))}
            disabled={points.length === 0}
            aria-label="Undo last point"
            className="p-1.5 rounded-md bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-40"
          >
            <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onChangePoints([])}
            aria-label="Clear sketch points"
            className="p-1.5 rounded-md bg-slate-100 text-slate-700 hover:bg-red-50 hover:text-red-700"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <svg
        ref={svgRef}
        viewBox="0 0 240 240"
        onClick={handleTap}
        className="w-full max-w-[260px] mx-auto aspect-square rounded-xl border border-slate-200 bg-[#F8FAFC] cursor-crosshair select-none touch-manipulation block"
      >
        {/* Subtle 4mm grid */}
        {Array.from({ length: 9 }, (_, i) => {
          const val = -16 + i * 4;
          const pos = 120 + (val / RANGE_MM) * 110;
          const major = val === 0;
          return (
            <React.Fragment key={val}>
              <line
                x1={pos}
                y1={8}
                x2={pos}
                y2={232}
                stroke={major ? '#94A3B8' : '#E2E8F0'}
                strokeWidth={major ? 1.2 : 0.7}
              />
              <line
                x1={8}
                y1={pos}
                x2={232}
                y2={pos}
                stroke={major ? '#94A3B8' : '#E2E8F0'}
                strokeWidth={major ? 1.2 : 0.7}
              />
            </React.Fragment>
          );
        })}

        {points.length >= 2 && (
          <polygon
            points={polyStr}
            fill="#0284C7"
            fillOpacity={points.length >= 3 ? 0.18 : 0}
            stroke="#075985"
            strokeWidth={2}
            strokeLinejoin="round"
          />
        )}

        {points.map((p, idx) => {
          const { cx, cy } = toSvg(p);
          return (
            <circle
              key={`${idx}_${p.x}_${p.y}`}
              cx={cx}
              cy={cy}
              r={idx === 0 ? 4.2 : 3.2}
              fill={idx === 0 ? '#075985' : '#0284C7'}
              stroke="#FFFFFF"
              strokeWidth={1.2}
            />
          );
        })}
      </svg>

      <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
        <span>{points.length} pts</span>
        <span>
          {bounds.w} × {bounds.h} mm
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => onChangePoints(preset.points.map((p) => ({ ...p })))}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-white border border-slate-200 hover:border-[#075985]/40 hover:text-[#075985] text-slate-700 transition-colors"
          >
            <RotateCcw className="w-2.5 h-2.5" aria-hidden="true" />
            <span>{preset.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
