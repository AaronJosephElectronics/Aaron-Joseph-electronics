import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Download, Pause, Play, Trash2 } from 'lucide-react';
import { SerialLogEntry } from '../context/SerialHubContext';

const CHANNEL_COLORS = [
  '#38bdf8', // sky
  '#34d399', // emerald
  '#fbbf24', // amber
  '#f472b6', // pink
  '#a78bfa', // violet
  '#fb923c', // orange
];

interface ParsedSample {
  id: number | string;
  time: string;
  values: Record<string, number>;
}

/**
 * Parses numeric telemetry from common Arduino / ESP32 Serial.println formats:
 * - Named: "temp:28.4 hum:72" or "V=12.1, I=1.45"
 * - CSV / whitespace numbers: "28.4, 72, 1012" or "28.4"
 */
export function parseSerialNumericLine(text: string): Record<string, number> | null {
  const cleaned = text.trim();
  if (!cleaned) return null;

  // 1. Named pairs: label:value or label=value
  const pairRegex = /([A-Za-z_][A-Za-z0-9_]{0,15})\s*[:=]\s*(-?\d+(?:\.\d+)?)/g;
  const pairs: Record<string, number> = {};
  let match: RegExpExecArray | null;
  let pairCount = 0;
  while ((match = pairRegex.exec(cleaned)) !== null && pairCount < 6) {
    const num = Number.parseFloat(match[2]);
    if (Number.isFinite(num)) {
      pairs[match[1]] = num;
      pairCount += 1;
    }
  }
  if (pairCount > 0) return pairs;

  // 2. Pure CSV / space-separated numeric list
  const tokens = cleaned.split(/[\s,;]+/).filter(Boolean);
  if (tokens.length === 0 || tokens.length > 6) return null;
  const nums: number[] = [];
  for (const token of tokens) {
    if (!/^-?\d+(?:\.\d+)?$/.test(token)) return null;
    const val = Number.parseFloat(token);
    if (!Number.isFinite(val)) return null;
    nums.push(val);
  }
  const out: Record<string, number> = {};
  nums.forEach((n, idx) => {
    out[`CH${idx + 1}`] = n;
  });
  return out;
}

interface SerialGraphPlotterProps {
  logs: SerialLogEntry[];
}

export const SerialGraphPlotter: React.FC<SerialGraphPlotterProps> = ({ logs }) => {
  const [paused, setPaused] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [windowSize, setWindowSize] = useState<40 | 80 | 160>(80);
  const [hiddenChannels, setHiddenChannels] = useState<Record<string, boolean>>({});
  const [clearedBeforeId, setClearedBeforeId] = useState<number | null>(null);
  const [demoSamples, setDemoSamples] = useState<ParsedSample[]>([]);
  const [frozenSamples, setFrozenSamples] = useState<ParsedSample[] | null>(null);
  const demoTickRef = useRef(0);

  // Real RX samples parsed from live Serial Hub logs
  const liveSamples = useMemo<ParsedSample[]>(() => {
    let startIdx = 0;
    if (clearedBeforeId) {
      const found = logs.findIndex((entry) => entry.id === clearedBeforeId);
      if (found >= 0) startIdx = found + 1;
    }
    const parsed: ParsedSample[] = [];
    for (let i = startIdx; i < logs.length; i += 1) {
      const entry = logs[i];
      if (entry.direction !== 'rx') continue;
      const values = parseSerialNumericLine(entry.text);
      if (!values) continue;
      parsed.push({ id: entry.id, time: entry.time, values });
    }
    return parsed;
  }, [logs, clearedBeforeId]);

  // Optional demo generator so users without hardware plugged in can test the plotter
  useEffect(() => {
    if (!demoMode || paused) return;
    const timer = window.setInterval(() => {
      demoTickRef.current += 1;
      const t = demoTickRef.current;
      const now = new Date();
      const time = now.toTimeString().slice(0, 8);
      const voltage = +(12.0 + Math.sin(t * 0.25) * 0.35 + (Math.random() - 0.5) * 0.08).toFixed(2);
      const current = +(1.6 + Math.cos(t * 0.18) * 0.45 + (Math.random() - 0.5) * 0.06).toFixed(2);
      setDemoSamples((prev) => [
        ...prev.slice(-159),
        { id: `demo-${t}`, time, values: { V: voltage, A: current } },
      ]);
    }, 350);
    return () => window.clearInterval(timer);
  }, [demoMode, paused]);

  const activeSource = demoMode ? demoSamples : liveSamples;
  const visibleSamples = (paused && frozenSamples ? frozenSamples : activeSource).slice(-windowSize);

  const channelNames = useMemo(() => {
    const names = new Set<string>();
    for (const sample of visibleSamples) {
      for (const key of Object.keys(sample.values)) {
        names.add(key);
        if (names.size >= 6) break;
      }
    }
    return Array.from(names);
  }, [visibleSamples]);

  const stats = useMemo(() => {
    let globalMin = Number.POSITIVE_INFINITY;
    let globalMax = Number.NEGATIVE_INFINITY;
    const perChannel: Record<string, { min: number; max: number; avg: number; latest: number; count: number }> = {};

    for (const ch of channelNames) {
      const vals = visibleSamples
        .map((s) => s.values[ch])
        .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
      if (vals.length === 0) continue;
      const min = Math.min(...vals);
      const max = Math.max(...vals);
      const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
      const latest = vals[vals.length - 1];
      perChannel[ch] = { min, max, avg, latest, count: vals.length };
      if (!hiddenChannels[ch]) {
        if (min < globalMin) globalMin = min;
        if (max > globalMax) globalMax = max;
      }
    }

    if (!Number.isFinite(globalMin) || !Number.isFinite(globalMax)) {
      globalMin = 0;
      globalMax = 10;
    } else if (globalMin === globalMax) {
      globalMin -= 1;
      globalMax += 1;
    } else {
      const pad = (globalMax - globalMin) * 0.1;
      globalMin -= pad;
      globalMax += pad;
    }

    return { globalMin, globalMax, perChannel };
  }, [channelNames, visibleSamples, hiddenChannels]);

  const handleTogglePause = () => {
    if (!paused) {
      setFrozenSamples(activeSource);
      setPaused(true);
    } else {
      setFrozenSamples(null);
      setPaused(false);
    }
  };

  const handleClear = () => {
    setFrozenSamples(null);
    if (demoMode) {
      setDemoSamples([]);
      demoTickRef.current = 0;
    } else if (logs.length > 0) {
      setClearedBeforeId(logs[logs.length - 1].id);
    }
  };

  const handleExportCsv = () => {
    if (visibleSamples.length === 0 || channelNames.length === 0) return;
    const header = ['Time', ...channelNames].join(',');
    const rows = visibleSamples.map((s) =>
      [s.time, ...channelNames.map((ch) => (ch in s.values ? s.values[ch] : ''))].join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `serial-plot-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const width = 640;
  const height = 220;
  const padLeft = 48;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 22;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;
  const span = stats.globalMax - stats.globalMin || 1;

  const yFor = (val: number) => padTop + innerH - ((val - stats.globalMin) / span) * innerH;
  const xFor = (idx: number, total: number) =>
    total <= 1 ? padLeft + innerW / 2 : padLeft + (idx / (total - 1)) * innerW;

  return (
    <div className="space-y-3 p-4 bg-white">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleTogglePause}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-800"
          >
            {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{paused ? 'Resume' : 'Pause'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDemoMode((prev) => {
                const next = !prev;
                if (next && demoSamples.length === 0) demoTickRef.current = 0;
                return next;
              });
              setPaused(false);
              setFrozenSamples(null);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md border transition-colors ${
              demoMode
                ? 'bg-[#075985] text-white border-[#075985]'
                : 'bg-[#F0F9FF] text-[#075985] border-[#075985]/30 hover:bg-[#E0F2FE]'
            }`}
          >
            <Activity className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{demoMode ? 'Stop Demo' : 'Demo Signal'}</span>
          </button>

          <select
            aria-label="Graph sample window"
            value={windowSize}
            onChange={(e) => setWindowSize(Number(e.target.value) as 40 | 80 | 160)}
            className="px-2 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-300 rounded-md text-slate-700"
          >
            <option value={40}>40 pts</option>
            <option value={80}>80 pts</option>
            <option value={160}>160 pts</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={visibleSamples.length === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 disabled:opacity-40 border border-slate-300 rounded-md"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handleClear}
            disabled={visibleSamples.length === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 disabled:opacity-40 border border-slate-300 rounded-md"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* SVG Plot Canvas */}
      <div className="rounded-xl bg-[#0f172a] border border-slate-800 overflow-hidden">
        {visibleSamples.length === 0 ? (
          <div className="h-[220px] flex flex-col items-center justify-center text-center px-6 space-y-2">
            <Activity className="w-6 h-6 text-sky-400/80" aria-hidden="true" />
            <p className="text-xs text-slate-200 font-medium">
              Waiting for numeric data from USB, BLE, or Wi-Fi…
            </p>
            <p className="font-mono text-[11px] text-slate-400">
              Send lines like <span className="text-sky-300">28.4, 72</span> or{' '}
              <span className="text-sky-300">V:12.1 A:1.45</span> — or tap <strong>Demo Signal</strong> above.
            </p>
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-[220px] block"
            role="img"
            aria-label="Live serial data plot"
          >
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const y = padTop + frac * innerH;
              const labelVal = stats.globalMax - frac * span;
              return (
                <g key={frac}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="#334155"
                    strokeDasharray="3 4"
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 6}
                    y={y + 3}
                    textAnchor="end"
                    fill="#94a3b8"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {labelVal.toFixed(Math.abs(span) >= 20 ? 0 : 1)}
                  </text>
                </g>
              );
            })}

            {channelNames.map((ch, chIdx) => {
              if (hiddenChannels[ch]) return null;
              const color = CHANNEL_COLORS[chIdx % CHANNEL_COLORS.length];
              const pts = visibleSamples
                .map((s, idx) =>
                  typeof s.values[ch] === 'number'
                    ? `${xFor(idx, visibleSamples.length).toFixed(1)},${yFor(s.values[ch]).toFixed(1)}`
                    : null
                )
                .filter((p): p is string => p !== null);
              if (pts.length === 0) return null;
              return (
                <polyline
                  key={ch}
                  fill="none"
                  stroke={color}
                  strokeWidth="2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={pts.join(' ')}
                />
              );
            })}

            {visibleSamples.length > 0 && (
              <>
                <text
                  x={padLeft}
                  y={height - 6}
                  fill="#94a3b8"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {visibleSamples[0].time}
                </text>
                <text
                  x={width - padRight}
                  y={height - 6}
                  textAnchor="end"
                  fill="#94a3b8"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {visibleSamples[visibleSamples.length - 1].time}
                </text>
              </>
            )}
          </svg>
        )}
      </div>

      {/* Per-Channel Stats & Toggle Legend */}
      {channelNames.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {channelNames.map((ch, chIdx) => {
            const st = stats.perChannel[ch];
            if (!st) return null;
            const color = CHANNEL_COLORS[chIdx % CHANNEL_COLORS.length];
            const isHidden = Boolean(hiddenChannels[ch]);
            return (
              <button
                key={ch}
                type="button"
                onClick={() =>
                  setHiddenChannels((prev) => ({ ...prev, [ch]: !prev[ch] }))
                }
                className={`text-left rounded-lg border px-3 py-2 transition-colors ${
                  isHidden
                    ? 'bg-slate-50 border-slate-200 opacity-50'
                    : 'bg-[#F8FAFC] border-slate-200 hover:border-[#075985]/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1F2328]">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: color }}
                      aria-hidden="true"
                    />
                    <span className="font-mono">{ch}</span>
                  </span>
                  <span className="font-mono text-xs font-bold text-[#075985] tabular-nums">
                    {st.latest.toFixed(2)}
                  </span>
                </div>
                <p className="font-mono text-[10px] text-slate-500 tabular-nums mt-1">
                  Min {st.min.toFixed(2)} · Avg {st.avg.toFixed(2)} · Max {st.max.toFixed(2)}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
