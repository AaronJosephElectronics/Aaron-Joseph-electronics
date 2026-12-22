import React, { useRef } from 'react';
import { Minus, Plus } from 'lucide-react';

export interface RotaryKnobProps {
  label: string;
  displayValue: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  scale?: 'linear' | 'log';
  accentColor?: string;
  testId?: string;
  onChange: (nextValue: number) => void;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function toNormalized(value: number, min: number, max: number, scale: 'linear' | 'log'): number {
  const safeV = clamp(value, min, max);
  if (scale === 'log' && min > 0 && max > min) {
    return clamp((Math.log10(safeV) - Math.log10(min)) / (Math.log10(max) - Math.log10(min)), 0, 1);
  }
  if (max === min) return 0;
  return clamp((safeV - min) / (max - min), 0, 1);
}

function fromNormalized(norm: number, min: number, max: number, step: number | undefined, scale: 'linear' | 'log'): number {
  const t = clamp(norm, 0, 1);
  let raw: number;
  if (scale === 'log' && min > 0 && max > min) {
    raw = min * Math.pow(max / min, t);
  } else {
    raw = min + t * (max - min);
  }
  if (step && step > 0 && scale === 'linear') {
    raw = Math.round(raw / step) * step;
  } else if (scale === 'log') {
    if (raw >= 1000) raw = Math.round(raw / 50) * 50;
    else if (raw >= 100) raw = Math.round(raw / 5) * 5;
    else if (raw >= 10) raw = Math.round(raw);
    else if (raw >= 1) raw = Math.round(raw * 10) / 10;
    else raw = Math.round(raw * 1000) / 1000;
  }
  return clamp(Number(raw.toFixed(4)), min, max);
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  const s = polarToCartesian(cx, cy, r, startAngle);
  const e = polarToCartesian(cx, cy, r, endAngle);
  const largeArc = Math.abs(endAngle - startAngle) > 180 ? 1 : 0;
  return `M ${s.x.toFixed(2)} ${s.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${e.x.toFixed(2)} ${e.y.toFixed(2)}`;
}

export const RotaryKnob: React.FC<RotaryKnobProps> = ({
  label,
  displayValue,
  value,
  min,
  max,
  step,
  scale = 'linear',
  accentColor = '#D95D16',
  testId,
  onChange,
}) => {
  const dragRef = useRef<{ startY: number; startX: number; startNorm: number } | null>(null);
  const norm = toNormalized(value, min, max, scale);
  const angle = -135 + norm * 270;

  const nudge = (deltaNorm: number) => {
    const next = fromNormalized(norm + deltaNorm, min, max, step, scale);
    onChange(next);
  };

  return (
    <div
      data-testid={testId}
      className="flex items-center gap-3.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200"
    >
      {/* Tactile SVG Rotary Dial */}
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={displayValue}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragRef.current = { startY: e.clientY, startX: e.clientX, startNorm: norm };
        }}
        onPointerMove={(e) => {
          const d = dragRef.current;
          if (!d) return;
          const deltaPx = d.startY - e.clientY + (e.clientX - d.startX) * 0.5;
          const nextNorm = clamp(d.startNorm + deltaPx / 130, 0, 1);
          onChange(fromNormalized(nextNorm, min, max, step, scale));
        }}
        onPointerUp={() => {
          dragRef.current = null;
        }}
        onPointerCancel={() => {
          dragRef.current = null;
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
            e.preventDefault();
            nudge(0.04);
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
            e.preventDefault();
            nudge(-0.04);
          }
        }}
        className="relative shrink-0 cursor-ns-resize select-none touch-none focus:outline-none focus:ring-2 focus:ring-[#D95D16] rounded-full"
        title="Drag up/right or down/left to turn knob"
      >
        <svg width={72} height={72} viewBox="0 0 72 72">
          {/* Outer tick marks (-135° to +135°) */}
          {Array.from({ length: 11 }, (_, idx) => {
            const a = -135 + idx * 27;
            const p1 = polarToCartesian(36, 36, 31, a);
            const p2 = polarToCartesian(36, 36, 34, a);
            return (
              <line
                key={idx}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={idx / 10 <= norm + 0.02 ? accentColor : '#CBD5E1'}
                strokeWidth={1.6}
                strokeLinecap="round"
              />
            );
          })}
          {/* Base track arc */}
          <path d={describeArc(36, 36, 26, -135, 135)} fill="none" stroke="#E2E8F0" strokeWidth={4} strokeLinecap="round" />
          {/* Active arc */}
          {norm > 0.008 && (
            <path
              d={describeArc(36, 36, 26, -135, Math.max(-133, angle))}
              fill="none"
              stroke={accentColor}
              strokeWidth={4}
              strokeLinecap="round"
            />
          )}
          {/* Metallic knob cap */}
          <circle cx={36} cy={36} r={19.5} fill="#0F172A" stroke="#334155" strokeWidth={1.5} />
          <circle cx={36} cy={36} r={15.5} fill="#1E293B" stroke="#475569" strokeWidth={0.8} />
          {/* Rotating pointer notch */}
          <g transform={`rotate(${angle}, 36, 36)`}>
            <line x1={36} y1={36} x2={36} y2={22} stroke={accentColor} strokeWidth={3} strokeLinecap="round" />
            <circle cx={36} cy={36} r={3} fill="#94A3B8" />
          </g>
        </svg>
      </div>

      {/* Label + Numeric Readout + Stepper Buttons */}
      <div className="min-w-0 flex-1 space-y-1.5">
        <p className="text-[11px] font-semibold text-slate-600 leading-tight">{label}</p>
        <p className="text-sm font-bold text-slate-900">{displayValue}</p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label={`Decrease ${label}`}
            data-testid={testId ? `${testId}-dec` : undefined}
            onClick={() => nudge(-0.05)}
            className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
          >
            <Minus className="w-3 h-3" />
          </button>
          <button
            type="button"
            aria-label={`Increase ${label}`}
            data-testid={testId ? `${testId}-inc` : undefined}
            onClick={() => nudge(0.05)}
            className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
          >
            <Plus className="w-3 h-3" />
          </button>
          <span className="text-[10px] text-slate-400 ml-0.5">Turn knob</span>
        </div>
      </div>
    </div>
  );
};
