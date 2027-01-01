import React, { useEffect, useRef } from 'react';
import { CncPoint, ParsedGcode } from '../../utils/cncGrbl';

interface CncCanvasProps {
  parsed: ParsedGcode;
  bedX: number;
  bedY: number;
  headPos: CncPoint;
  activeSegmentIndex: number;
  layerFilter: number | 'all';
  showRapids: boolean;
  is3dPenMode: boolean;
}

export const CncCanvas: React.FC<CncCanvasProps> = ({
  parsed,
  bedX,
  bedY,
  headPos,
  activeSegmentIndex,
  layerFilter,
  showRapids,
  is3dPenMode,
}) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const draw = () => {
      const rect = wrap.getBoundingClientRect();
      const width = Math.max(240, Math.floor(rect.width));
      const height = Math.max(240, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Background
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, width, height);

      const padLeft = 36;
      const padBottom = 28;
      const padTop = 18;
      const padRight = 18;
      const safeBedX = Math.max(10, bedX);
      const safeBedY = Math.max(10, bedY);

      const drawW = Math.max(60, width - padLeft - padRight);
      const drawH = Math.max(60, height - padTop - padBottom);
      const scale = Math.min(drawW / safeBedX, drawH / safeBedY);
      const plateW = safeBedX * scale;
      const plateH = safeBedY * scale;
      const originX = padLeft + (drawW - plateW) / 2;
      const originY = padTop + (drawH - plateH) / 2 + plateH;

      const toX = (mmX: number) => originX + mmX * scale;
      const toY = (mmY: number) => originY - mmY * scale;

      // Clean white build plate
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(originX, originY - plateH, plateW, plateH);

      // Grid spacing adapts cleanly to bed size
      const maxDim = Math.max(safeBedX, safeBedY);
      const minorStep = maxDim <= 60 ? 5 : maxDim <= 140 ? 10 : 20;
      const majorStep = maxDim <= 60 ? 10 : maxDim <= 140 ? 20 : 50;

      ctx.lineWidth = 1;
      for (let x = 0; x <= safeBedX + 0.001; x += minorStep) {
        const px = toX(x);
        const isMajor = Math.abs(x % majorStep) < 0.001 || Math.abs(x - safeBedX) < 0.001;
        ctx.strokeStyle = isMajor ? '#CBD5E1' : '#EEF2F6';
        ctx.beginPath();
        ctx.moveTo(px, originY);
        ctx.lineTo(px, originY - plateH);
        ctx.stroke();
      }
      for (let y = 0; y <= safeBedY + 0.001; y += minorStep) {
        const py = toY(y);
        const isMajor = Math.abs(y % majorStep) < 0.001 || Math.abs(y - safeBedY) < 0.001;
        ctx.strokeStyle = isMajor ? '#CBD5E1' : '#EEF2F6';
        ctx.beginPath();
        ctx.moveTo(originX, py);
        ctx.lineTo(originX + plateW, py);
        ctx.stroke();
      }

      // Plate border (amber/red if job exceeds bed)
      ctx.strokeStyle = parsed.exceedsBed ? '#D97706' : '#64748B';
      ctx.lineWidth = parsed.exceedsBed ? 2 : 1.5;
      ctx.strokeRect(originX, originY - plateH, plateW, plateH);

      // Axis ticks
      ctx.fillStyle = '#64748B';
      ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let x = 0; x <= safeBedX + 0.001; x += majorStep) {
        ctx.fillText(String(Math.round(x)), toX(x), originY + 6);
      }
      if (Math.round(safeBedX) % majorStep !== 0) {
        ctx.fillText(String(Math.round(safeBedX)), toX(safeBedX), originY + 6);
      }
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let y = 0; y <= safeBedY + 0.001; y += majorStep) {
        ctx.fillText(String(Math.round(y)), originX - 6, toY(y));
      }
      if (Math.round(safeBedY) % majorStep !== 0) {
        ctx.fillText(String(Math.round(safeBedY)), originX - 6, toY(safeBedY));
      }

      // Subtle origin axes indicator (0,0)
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(originX + Math.min(26, plateW * 0.2), originY);
      ctx.stroke();
      ctx.strokeStyle = '#059669';
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(originX, originY - Math.min(26, plateH * 0.2));
      ctx.stroke();

      // Toolpath segments
      const minZ = parsed.bounds.minZ;
      const zSpan = Math.max(0.01, parsed.bounds.maxZ - minZ);

      for (let i = 0; i < parsed.segments.length; i++) {
        const seg = parsed.segments[i];
        const inLayer = layerFilter === 'all' || Math.abs(seg.layerZ - layerFilter) < 0.05;
        if (!inLayer && seg.motion === 'rapid') continue;

        if (seg.motion === 'rapid') {
          if (!showRapids) continue;
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = i <= activeSegmentIndex ? '#94A3B8' : '#CBD5E1';
          ctx.lineWidth = 1;
        } else {
          ctx.setLineDash([]);
          const isDone = i <= activeSegmentIndex;
          if (!inLayer) {
            ctx.strokeStyle = '#E2E8F0';
            ctx.lineWidth = 1;
          } else if (isDone) {
            ctx.strokeStyle = is3dPenMode ? '#0369A1' : '#075985';
            ctx.lineWidth = is3dPenMode ? 2.6 : 2.1;
          } else {
            if (is3dPenMode && parsed.layers.length > 1) {
              const frac = (seg.layerZ - minZ) / zSpan;
              const alpha = 0.25 + frac * 0.45;
              ctx.strokeStyle = `rgba(14, 116, 144, ${alpha.toFixed(2)})`;
              ctx.lineWidth = 1.6;
            } else {
              ctx.strokeStyle = '#7DD3FC';
              ctx.lineWidth = 1.6;
            }
          }
        }

        ctx.beginPath();
        ctx.moveTo(toX(seg.from.x), toY(seg.from.y));
        ctx.lineTo(toX(seg.to.x), toY(seg.to.y));
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Active toolhead crosshair
      const hx = toX(headPos.x);
      const hy = toY(headPos.y);
      ctx.strokeStyle = 'rgba(7, 89, 133, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hx - 14, hy);
      ctx.lineTo(hx + 14, hy);
      ctx.moveTo(hx, hy - 14);
      ctx.lineTo(hx, hy + 14);
      ctx.stroke();

      ctx.fillStyle = '#075985';
      ctx.beginPath();
      ctx.arc(hx, hy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Label current mm coordinates in top-right corner of plate
      ctx.fillStyle = '#475569';
      ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(`Bed ${safeBedX}×${safeBedY} mm`, originX + plateW - 4, originY - plateH + 4);
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [parsed, bedX, bedY, headPos, activeSegmentIndex, layerFilter, showRapids, is3dPenMode]);

  return (
    <div
      ref={wrapRef}
      className="relative w-full h-[300px] sm:h-[380px] lg:h-[430px] rounded-xl overflow-hidden border border-slate-200 bg-[#F8FAFC]"
    >
      <canvas
        ref={canvasRef}
        className="block w-full h-full"
        aria-label={`CNC toolpath preview on ${bedX} by ${bedY} millimeter bed`}
      />
    </div>
  );
};
