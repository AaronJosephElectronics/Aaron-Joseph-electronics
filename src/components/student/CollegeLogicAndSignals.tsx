import React, { useMemo, useState } from 'react';
import {
  analyzeSecondOrder,
  computeAliasedFreq,
  evalSecondOrderStep,
  formatEng,
  getIeee754Float32,
  GRAY_2,
  GRAY_4,
  KMapCellVal,
  parseNumberList,
  simplifyKMapSOP,
  toPaddedBin,
  toTwosComplement,
} from './studentMath';

// ==================== 1. DIGITAL LOGIC & K-MAP LAB ====================
export const DigitalLogicPanel: React.FC = () => {
  const [vars, setVars] = useState<2 | 3 | 4>(3);
  const [cells, setCells] = useState<KMapCellVal[]>(() => {
    const arr: KMapCellVal[] = Array(16).fill(0);
    [0, 1, 2, 5, 7].forEach((m) => {
      arr[m] = 1;
    });
    return arr;
  });
  const [mintermText, setMintermText] = useState('0, 1, 2, 5, 7');
  const [dcText, setDcText] = useState('');

  const total = 1 << vars;
  const activeCells = useMemo(() => cells.slice(0, total), [cells, total]);
  const result = useMemo(() => simplifyKMapSOP(vars, activeCells), [vars, activeCells]);

  const syncTextFromCells = (next: KMapCellVal[], v: 2 | 3 | 4) => {
    const ms: number[] = [];
    const ds: number[] = [];
    for (let i = 0; i < 1 << v; i++) {
      if (next[i] === 1) ms.push(i);
      else if (next[i] === 'X') ds.push(i);
    }
    setMintermText(ms.join(', '));
    setDcText(ds.join(', '));
  };

  const handleVarsChange = (v: 2 | 3 | 4) => {
    setVars(v);
    syncTextFromCells(cells, v);
  };

  const cycleCell = (m: number) => {
    setCells((prev) => {
      const next = [...prev];
      next[m] = prev[m] === 0 ? 1 : prev[m] === 1 ? 'X' : 0;
      syncTextFromCells(next, vars);
      return next;
    });
  };

  const applyLists = (mRaw: string, dRaw: string) => {
    const ms = parseNumberList(mRaw, total);
    const ds = parseNumberList(dRaw, total);
    const next: KMapCellVal[] = Array(16).fill(0);
    ds.forEach((d) => {
      next[d] = 'X';
    });
    ms.forEach((m) => {
      next[m] = 1;
    });
    setCells(next);
  };

  const rowOrder = vars === 4 ? GRAY_4 : GRAY_2;
  const colOrder = vars === 2 ? GRAY_2 : GRAY_4;
  const rowLabel = vars === 4 ? 'AB' : 'A';
  const colLabel = vars === 2 ? 'B' : vars === 3 ? 'BC' : 'CD';
  const rowBitsLen = vars === 4 ? 2 : 1;
  const colBitsLen = vars === 2 ? 1 : 2;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200">
          {([2, 3, 4] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => handleVarsChange(v)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                vars === v ? 'bg-white text-[#075985] shadow-xs' : 'text-slate-600 hover:text-[#1F2328]'
              }`}
            >
              {v}-Variable K-Map
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            const empty: KMapCellVal[] = Array(16).fill(0);
            setCells(empty);
            setMintermText('');
            setDcText('');
          }}
          className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
        >
          Clear All Cells
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div className="border border-slate-200 rounded-xl bg-white p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-600">
                  Minterms Σm (0 to {total - 1})
                </span>
                <input
                  type="text"
                  value={mintermText}
                  onChange={(e) => {
                    setMintermText(e.target.value);
                    applyLists(e.target.value, dcText);
                  }}
                  placeholder="0, 1, 3, 7"
                  className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-[#F8FAFC] border border-slate-300 rounded-lg focus:outline-none focus:border-[#075985] focus:bg-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-600">
                  Don&apos;t Cares Σd (optional)
                </span>
                <input
                  type="text"
                  value={dcText}
                  onChange={(e) => {
                    setDcText(e.target.value);
                    applyLists(mintermText, e.target.value);
                  }}
                  placeholder="2, 6"
                  className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-[#F8FAFC] border border-slate-300 rounded-lg focus:outline-none focus:border-[#075985] focus:bg-white"
                />
              </label>
            </div>

            <p className="text-xs text-slate-500">
              Tap any cell below to cycle <strong className="font-mono text-slate-700">0 → 1 → X</strong> (Gray-code order).
            </p>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-center font-mono tabular-nums">
                <thead>
                  <tr>
                    <th className="p-2 text-xs font-semibold text-slate-500 border border-slate-200 bg-[#F8FAFC]">
                      {rowLabel} \ {colLabel}
                    </th>
                    {colOrder.map((c) => (
                      <th
                        key={c}
                        className="p-2 text-xs font-bold text-[#075985] border border-slate-200 bg-[#F8FAFC]"
                      >
                        {toPaddedBin(c, colBitsLen)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rowOrder.map((r) => (
                    <tr key={r}>
                      <th className="p-2 text-xs font-bold text-[#075985] border border-slate-200 bg-[#F8FAFC]">
                        {toPaddedBin(r, rowBitsLen)}
                      </th>
                      {colOrder.map((c) => {
                        const m = (r << colBitsLen) | c;
                        const val = activeCells[m];
                        const matchingGroups = result.groups.filter((g) => g.minterms.includes(m));
                        const topColor = matchingGroups[0]?.color;
                        return (
                          <td key={m} className="p-0 border border-slate-200">
                            <button
                              type="button"
                              onClick={() => cycleCell(m)}
                              className={`relative w-full min-w-[60px] h-16 flex flex-col items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#075985] ${
                                val === 1
                                  ? 'bg-[#F0F9FF] text-[#075985] font-bold'
                                  : val === 'X'
                                    ? 'bg-amber-50 text-amber-800 font-bold'
                                    : 'bg-white text-slate-400 hover:bg-slate-50'
                              }`}
                              style={
                                topColor
                                  ? { boxShadow: `inset 0 0 0 2.5px ${topColor}` }
                                  : undefined
                              }
                            >
                              <span className="text-lg leading-none">{val}</span>
                              <span className="text-[10px] text-slate-400 mt-1">m{m}</span>
                              {matchingGroups.length > 1 && (
                                <span className="flex items-center gap-0.5 mt-0.5">
                                  {matchingGroups.slice(0, 4).map((g) => (
                                    <span
                                      key={g.bits}
                                      className="w-1.5 h-1.5 rounded-full"
                                      style={{ backgroundColor: g.color }}
                                    />
                                  ))}
                                </span>
                              )}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl bg-white p-5 space-y-3">
            <p className="text-xs font-semibold text-[#075985]">Simplified Boolean Expression (SOP)</p>
            <p className="text-xl sm:text-2xl font-mono font-bold text-[#1F2328] break-words">
              F({['A', 'B', 'C', 'D'].slice(0, vars).join(', ')}) = {result.expression}
            </p>
            {result.groups.length > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                <p className="text-xs font-medium text-slate-500">Prime Implicant Groups</p>
                <div className="flex flex-wrap gap-3 text-xs font-mono">
                  {result.groups.map((g) => (
                    <div key={g.bits} className="inline-flex items-center gap-1.5 text-slate-700">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: g.color }}
                      />
                      <span className="font-bold">{g.term}</span>
                      <span className="text-slate-400">({g.minterms.join(',')})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Live Synced Truth Table */}
        <div className="lg:col-span-5 border border-slate-200 rounded-xl bg-white overflow-hidden">
          <div className="px-4 py-3 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between">
            <span className="text-xs font-bold text-[#1F2328]">Truth Table</span>
            <span className="text-[11px] text-slate-500 tabular-nums">{total} rows</span>
          </div>
          <div className="max-h-[420px] overflow-y-auto">
            <table className="w-full text-xs font-mono tabular-nums text-center">
              <thead className="sticky top-0 bg-white border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 px-2">m</th>
                  {['A', 'B', 'C', 'D'].slice(0, vars).map((ch) => (
                    <th key={ch} className="py-2 px-2">
                      {ch}
                    </th>
                  ))}
                  <th className="py-2 px-2 text-[#075985]">F</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {Array.from({ length: total }, (_, m) => {
                  const bin = toPaddedBin(m, vars);
                  const val = activeCells[m];
                  return (
                    <tr
                      key={m}
                      onClick={() => cycleCell(m)}
                      className="cursor-pointer hover:bg-[#F0F9FF]/60"
                    >
                      <td className="py-1.5 px-2 text-slate-400">{m}</td>
                      {bin.split('').map((b, i) => (
                        <td key={i} className="py-1.5 px-2 text-slate-700">
                          {b}
                        </td>
                      ))}
                      <td
                        className={`py-1.5 px-2 font-bold ${
                          val === 1
                            ? 'text-[#075985]'
                            : val === 'X'
                              ? 'text-amber-700'
                              : 'text-slate-400'
                        }`}
                      >
                        {val}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

// ==================== 2. OP-AMP, FILTER & RLC BODE ANALYZER ====================
type AnalogMode = 'noninv' | 'inv' | 'rclp' | 'rchp' | 'rlc';

export const OpAmpRlcPanel: React.FC = () => {
  const [mode, setMode] = useState<AnalogMode>('rclp');
  const [r1K, setR1K] = useState(1);      // kOhm
  const [rfK, setRfK] = useState(9);      // kOhm
  const [rOhm, setROhm] = useState(1000); // Ohm
  const [cNf, setCNf] = useState(100);    // nF
  const [lMh, setLMh] = useState(10);     // mH

  const analysis = useMemo(() => {
    const R1 = Math.max(10, r1K * 1000);
    const Rf = Math.max(10, rfK * 1000);
    const R = Math.max(1, rOhm);
    const C = Math.max(1e-12, cNf * 1e-9);
    const L = Math.max(1e-9, lMh * 1e-3);

    const fCenter =
      mode === 'rlc' ? 1 / (2 * Math.PI * Math.sqrt(L * C)) : mode === 'rclp' || mode === 'rchp' ? 1 / (2 * Math.PI * R * C) : 1000;

    const minExp = Math.max(0, Math.floor(Math.log10(fCenter)) - 2);
    const maxExp = Math.min(8, minExp + 4);
    const samples = 90;
    const magPoints: Array<{ x: number; y: number; f: number; db: number }> = [];
    const phasePoints: Array<{ x: number; y: number; f: number; deg: number }> = [];

    for (let i = 0; i <= samples; i++) {
      const frac = i / samples;
      const exp = minExp + frac * (maxExp - minExp);
      const f = Math.pow(10, exp);
      const w = 2 * Math.PI * f;
      let mag = 1;
      let deg = 0;

      if (mode === 'noninv') {
        mag = 1 + Rf / R1;
        // Approximate real op-amp GBP = 1 MHz single-pole rolloff
        const fp = 1e6 / mag;
        mag = mag / Math.sqrt(1 + (f / fp) ** 2);
        deg = (-Math.atan(f / fp) * 180) / Math.PI;
      } else if (mode === 'inv') {
        mag = Rf / R1;
        const fp = 1e6 / (1 + mag);
        mag = mag / Math.sqrt(1 + (f / fp) ** 2);
        deg = 180 - (Math.atan(f / fp) * 180) / Math.PI;
      } else if (mode === 'rclp') {
        const ratio = f / fCenter;
        mag = 1 / Math.sqrt(1 + ratio * ratio);
        deg = (-Math.atan(ratio) * 180) / Math.PI;
      } else if (mode === 'rchp') {
        const ratio = fCenter / f;
        mag = 1 / Math.sqrt(1 + ratio * ratio);
        deg = (Math.atan(ratio) * 180) / Math.PI;
      } else {
        const xl = w * L;
        const xc = 1 / (w * C);
        const zMag = Math.sqrt(R * R + (xl - xc) ** 2);
        mag = R / zMag; // Bandpass voltage across R
        deg = (-Math.atan((xl - xc) / R) * 180) / Math.PI;
      }

      const db = Math.max(-45, Math.min(40, 20 * Math.log10(Math.max(1e-4, mag))));
      magPoints.push({ x: frac, y: db, f, db });
      phasePoints.push({ x: frac, y: deg, f, deg });
    }

    const q = (1 / R) * Math.sqrt(L / C);
    const bw = fCenter / q;
    const zeta = (R / 2) * Math.sqrt(C / L);

    return {
      minExp,
      maxExp,
      fCenter,
      magPoints,
      phasePoints,
      gainVv: mode === 'noninv' ? 1 + Rf / R1 : mode === 'inv' ? -Rf / R1 : 1,
      gainDb:
        mode === 'noninv'
          ? 20 * Math.log10(1 + Rf / R1)
          : mode === 'inv'
            ? 20 * Math.log10(Rf / R1)
            : 0,
      q,
      bw,
      zeta,
      regime: zeta < 0.99 ? 'Underdamped' : zeta <= 1.01 ? 'Critically Damped' : 'Overdamped',
    };
  }, [mode, r1K, rfK, rOhm, cNf, lMh]);

  const W = 620;
  const H = 200;
  const padL = 44;
  const padR = 16;
  const padT = 16;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const dbMin = mode === 'noninv' || mode === 'inv' ? -10 : -40;
  const dbMax = mode === 'noninv' || mode === 'inv' ? 40 : 5;
  const mapX = (frac: number) => padL + frac * plotW;
  const mapDbY = (db: number) => padT + ((dbMax - Math.max(dbMin, Math.min(dbMax, db))) / (dbMax - dbMin)) * plotH;

  const magPath = analysis.magPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${mapX(p.x).toFixed(1)},${mapDbY(p.y).toFixed(1)}`)
    .join(' ');

  const markerFrac =
    mode === 'rclp' || mode === 'rchp' || mode === 'rlc'
      ? Math.max(0, Math.min(1, (Math.log10(analysis.fCenter) - analysis.minExp) / (analysis.maxExp - analysis.minExp)))
      : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200 w-fit">
        {(
          [
            { id: 'rclp', label: 'RC Low-Pass' },
            { id: 'rchp', label: 'RC High-Pass' },
            { id: 'rlc', label: 'Series RLC' },
            { id: 'noninv', label: 'Non-Inv Op-Amp' },
            { id: 'inv', label: 'Inverting Op-Amp' },
          ] as Array<{ id: AnalogMode; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMode(tab.id)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              mode === tab.id ? 'bg-white text-[#075985] shadow-xs' : 'text-slate-600 hover:text-[#1F2328]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 border border-slate-200 rounded-xl bg-white p-5 space-y-4">
          {mode === 'noninv' || mode === 'inv' ? (
            <>
              <label className="block space-y-1.5">
                <span className="flex justify-between text-xs font-medium text-slate-700">
                  <span>Input Resistor R₁</span>
                  <span className="font-mono font-bold text-[#075985] tabular-nums">{r1K} kΩ</span>
                </span>
                <input
                  type="range"
                  min={0.5}
                  max={20}
                  step={0.5}
                  value={r1K}
                  onChange={(e) => setR1K(parseFloat(e.target.value))}
                  className="w-full accent-[#075985]"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="flex justify-between text-xs font-medium text-slate-700">
                  <span>Feedback Resistor R_f</span>
                  <span className="font-mono font-bold text-[#075985] tabular-nums">{rfK} kΩ</span>
                </span>
                <input
                  type="range"
                  min={1}
                  max={100}
                  step={1}
                  value={rfK}
                  onChange={(e) => setRfK(parseFloat(e.target.value))}
                  className="w-full accent-[#075985]"
                />
              </label>
            </>
          ) : (
            <>
              <label className="block space-y-1.5">
                <span className="flex justify-between text-xs font-medium text-slate-700">
                  <span>Resistance R</span>
                  <span className="font-mono font-bold text-[#075985] tabular-nums">{formatEng(rOhm, 'Ω')}</span>
                </span>
                <input
                  type="range"
                  min={10}
                  max={10000}
                  step={10}
                  value={rOhm}
                  onChange={(e) => setROhm(parseFloat(e.target.value))}
                  className="w-full accent-[#075985]"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="flex justify-between text-xs font-medium text-slate-700">
                  <span>Capacitance C</span>
                  <span className="font-mono font-bold text-[#075985] tabular-nums">{cNf} nF</span>
                </span>
                <input
                  type="range"
                  min={1}
                  max={1000}
                  step={1}
                  value={cNf}
                  onChange={(e) => setCNf(parseFloat(e.target.value))}
                  className="w-full accent-[#075985]"
                />
              </label>
              {mode === 'rlc' && (
                <label className="block space-y-1.5">
                  <span className="flex justify-between text-xs font-medium text-slate-700">
                    <span>Inductance L</span>
                    <span className="font-mono font-bold text-[#075985] tabular-nums">{lMh} mH</span>
                  </span>
                  <input
                    type="range"
                    min={0.5}
                    max={100}
                    step={0.5}
                    value={lMh}
                    onChange={(e) => setLMh(parseFloat(e.target.value))}
                    className="w-full accent-[#075985]"
                  />
                </label>
              )}
            </>
          )}

          <div className="pt-3 border-t border-slate-100 space-y-2 text-xs font-mono tabular-nums">
            {mode === 'noninv' || mode === 'inv' ? (
              <>
                <div className="flex justify-between">
                  <span className="text-slate-500">Closed-loop Gain</span>
                  <span className="font-bold text-[#1F2328]">{analysis.gainVv.toFixed(2)} V/V</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Gain in dB</span>
                  <span className="font-bold text-[#075985]">{analysis.gainDb.toFixed(2)} dB</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Phase (low freq)</span>
                  <span className="font-bold text-[#1F2328]">{mode === 'inv' ? '180°' : '0°'}</span>
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-between">
                  <span className="text-slate-500">{mode === 'rlc' ? 'Resonance f₀' : 'Cutoff f_c (−3 dB)'}</span>
                  <span className="font-bold text-[#075985]">{formatEng(analysis.fCenter, 'Hz')}</span>
                </div>
                {mode !== 'rlc' && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Time Constant τ</span>
                    <span className="font-bold text-[#1F2328]">{formatEng(rOhm * cNf * 1e-9, 's')}</span>
                  </div>
                )}
                {mode === 'rlc' && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Quality Factor Q</span>
                      <span className="font-bold text-[#1F2328]">{analysis.q.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Bandwidth (BW)</span>
                      <span className="font-bold text-[#1F2328]">{formatEng(analysis.bw, 'Hz')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Damping ζ / Regime</span>
                      <span className="font-bold text-[#1F2328]">
                        {analysis.zeta.toFixed(2)} · {analysis.regime}
                      </span>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* Live Bode Magnitude SVG */}
        <div className="lg:col-span-8 border border-slate-200 rounded-xl bg-white p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#1F2328]">Bode Magnitude Response (dB vs Frequency)</h3>
            <span className="text-[11px] text-slate-500 font-mono">
              {mode === 'noninv' || mode === 'inv' ? 'Assumes 1 MHz GBP Op-Amp' : `Log sweep: 10^${analysis.minExp} Hz to 10^${analysis.maxExp} Hz`}
            </span>
          </div>

          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" aria-label="Bode magnitude plot">
            <rect x={padL} y={padT} width={plotW} height={plotH} fill="#F8FAFC" stroke="#E2E8F0" />
            {[0, 0.25, 0.5, 0.75, 1].map((f) => {
              const y = padT + f * plotH;
              const val = dbMax - f * (dbMax - dbMin);
              return (
                <g key={f}>
                  <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#E2E8F0" strokeDasharray="3 3" />
                  <text x={padL - 6} y={y + 4} textAnchor="end" fontSize="10" fill="#64748B" fontFamily="monospace">
                    {val.toFixed(0)}dB
                  </text>
                </g>
              );
            })}
            {[0, 1, 2, 3, 4].map((d) => {
              const x = mapX(d / 4);
              const exp = analysis.minExp + d;
              return (
                <g key={d}>
                  <line x1={x} y1={padT} x2={x} y2={H - padB} stroke="#E2E8F0" strokeDasharray="3 3" />
                  <text x={x} y={H - 8} textAnchor="middle" fontSize="10" fill="#64748B" fontFamily="monospace">
                    {formatEng(Math.pow(10, exp), 'Hz', 0)}
                  </text>
                </g>
              );
            })}
            {markerFrac !== null && (
              <g>
                <line
                  x1={mapX(markerFrac)}
                  y1={padT}
                  x2={mapX(markerFrac)}
                  y2={H - padB}
                  stroke="#059669"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                />
                <text
                  x={Math.min(W - padR - 4, mapX(markerFrac) + 5)}
                  y={padT + 14}
                  fontSize="10"
                  fontWeight="bold"
                  fill="#059669"
                  fontFamily="monospace"
                >
                  {mode === 'rlc' ? 'f₀' : 'f_c (-3dB)'}: {formatEng(analysis.fCenter, 'Hz', 2)}
                </text>
              </g>
            )}
            <path d={magPath} fill="none" stroke="#075985" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
};

// ==================== 3. NUMBER SYSTEM, IEEE-754 & BITWISE LAB ====================
export const NumberBitwisePanel: React.FC = () => {
  const [decInput, setDecInput] = useState('42');
  const [floatInput, setFloatInput] = useState('3.14');
  const [regA, setRegA] = useState(0b10101100);
  const [regB, setRegB] = useState(0b00110110);
  const [op, setOp] = useState<'AND' | 'OR' | 'XOR' | 'NOTA' | 'SHL' | 'SHR'>('AND');
  const [shiftAmt, setShiftAmt] = useState(1);

  const intVal = Math.trunc(Number(decInput) || 0);
  const unsigned = intVal >>> 0;
  const floatVal = Number(floatInput);
  const ieee = useMemo(
    () => getIeee754Float32(Number.isFinite(floatVal) ? floatVal : 0),
    [floatVal]
  );

  const bitRes = useMemo(() => {
    switch (op) {
      case 'AND':
        return (regA & regB) & 0xff;
      case 'OR':
        return (regA | regB) & 0xff;
      case 'XOR':
        return (regA ^ regB) & 0xff;
      case 'NOTA':
        return (~regA) & 0xff;
      case 'SHL':
        return (regA << shiftAmt) & 0xff;
      case 'SHR':
        return (regA >>> shiftAmt) & 0xff;
    }
  }, [regA, regB, op, shiftAmt]);

  const toggleBit = (which: 'A' | 'B', bit: number) => {
    const mask = 1 << bit;
    if (which === 'A') setRegA((v) => v ^ mask);
    else setRegB((v) => v ^ mask);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Base & 2's Complement */}
        <div className="border border-slate-200 rounded-xl bg-white p-5 space-y-4">
          <h3 className="text-sm font-bold text-[#1F2328]">Number System &amp; 2&apos;s Complement</h3>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-600">Signed Integer (Decimal)</span>
            <input
              type="number"
              value={decInput}
              onChange={(e) => setDecInput(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F8FAFC] border border-slate-300 rounded-lg focus:outline-none focus:border-[#075985]"
            />
          </label>
          <div className="grid grid-cols-2 gap-2.5 text-xs font-mono tabular-nums">
            <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-slate-200">
              <span className="block text-[10px] text-slate-500">Binary (unsigned)</span>
              <span className="font-bold text-[#1F2328] break-all">{unsigned.toString(2)}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-slate-200">
              <span className="block text-[10px] text-slate-500">Hexadecimal</span>
              <span className="font-bold text-[#075985]">0x{unsigned.toString(16).toUpperCase()}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-slate-200">
              <span className="block text-[10px] text-slate-500">Octal</span>
              <span className="font-bold text-[#1F2328]">0o{unsigned.toString(8)}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-slate-200">
              <span className="block text-[10px] text-slate-500">8-bit 2&apos;s Complement</span>
              <span className="font-bold text-[#1F2328]">{toTwosComplement(intVal, 8)}</span>
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-slate-200 text-xs font-mono tabular-nums">
            <span className="block text-[10px] text-slate-500">16-bit 2&apos;s Complement</span>
            <span className="font-bold text-[#1F2328]">
              {toTwosComplement(intVal, 16).replace(/(.{4})/g, '$1 ').trim()}
            </span>
          </div>
        </div>

        {/* IEEE-754 Single Precision */}
        <div className="border border-slate-200 rounded-xl bg-white p-5 space-y-4">
          <h3 className="text-sm font-bold text-[#1F2328]">IEEE-754 32-bit Float Breakdown</h3>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-600">Decimal Float Value</span>
            <input
              type="text"
              value={floatInput}
              onChange={(e) => setFloatInput(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F8FAFC] border border-slate-300 rounded-lg focus:outline-none focus:border-[#075985]"
            />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono font-bold text-[#075985]">{ieee.hex}</span>
            <span className="text-slate-500">{ieee.label}</span>
          </div>
          <div className="grid grid-cols-12 gap-1.5 text-center font-mono text-[11px]">
            <div className="col-span-2 p-2 rounded-lg bg-rose-50 border border-rose-200">
              <span className="block text-[10px] text-rose-700 font-semibold">Sign (1)</span>
              <span className="font-bold text-rose-900">{ieee.signBit}</span>
            </div>
            <div className="col-span-4 p-2 rounded-lg bg-[#F0F9FF] border border-[#075985]/25">
              <span className="block text-[10px] text-[#075985] font-semibold">
                Exp (8) · e={ieee.unbiasedExp}
              </span>
              <span className="font-bold text-[#075985] break-all">{ieee.exponentBits}</span>
            </div>
            <div className="col-span-6 p-2 rounded-lg bg-emerald-50 border border-emerald-200">
              <span className="block text-[10px] text-emerald-700 font-semibold">Mantissa (23)</span>
              <span className="font-bold text-emerald-900 break-all text-[10px]">{ieee.mantissaBits}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive 8-bit Bitwise Register Lab */}
      <div className="border border-slate-200 rounded-xl bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-[#1F2328]">Interactive 8-Bit Bitwise Register Lab</h3>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
            {(['AND', 'OR', 'XOR', 'NOTA', 'SHL', 'SHR'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setOp(m)}
                className={`px-2.5 py-1 text-xs font-mono font-semibold rounded-md whitespace-nowrap ${
                  op === m ? 'bg-[#075985] text-white' : 'text-slate-600 hover:text-[#1F2328]'
                }`}
              >
                {m === 'NOTA' ? '~A' : m === 'SHL' ? '<<' : m === 'SHR' ? '>>' : m}
              </button>
            ))}
          </div>
        </div>

        {(op === 'SHL' || op === 'SHR') && (
          <label className="flex items-center gap-3 text-xs font-medium text-slate-700 max-w-xs">
            <span className="whitespace-nowrap">Shift count: {shiftAmt}</span>
            <input
              type="range"
              min={0}
              max={7}
              value={shiftAmt}
              onChange={(e) => setShiftAmt(parseInt(e.target.value, 10))}
              className="flex-1 accent-[#075985]"
            />
          </label>
        )}

        <div className="space-y-3 overflow-x-auto">
          {(['A', 'B'] as const).map((which) => {
            if (which === 'B' && (op === 'NOTA' || op === 'SHL' || op === 'SHR')) return null;
            const val = which === 'A' ? regA : regB;
            return (
              <div key={which} className="flex items-center gap-3 min-w-[440px]">
                <span className="w-24 text-xs font-mono font-bold text-slate-700 shrink-0 tabular-nums">
                  {which}: 0x{val.toString(16).toUpperCase().padStart(2, '0')} ({val})
                </span>
                <div className="grid grid-cols-8 gap-1.5 flex-1">
                  {[7, 6, 5, 4, 3, 2, 1, 0].map((bit) => {
                    const isOn = ((val >> bit) & 1) === 1;
                    return (
                      <button
                        key={bit}
                        type="button"
                        onClick={() => toggleBit(which, bit)}
                        className={`h-10 rounded-lg border font-mono text-xs font-bold transition-colors ${
                          isOn
                            ? 'bg-[#075985] text-white border-[#075985]'
                            : 'bg-[#F8FAFC] text-slate-500 border-slate-200 hover:border-[#075985]/40'
                        }`}
                      >
                        <span className="block leading-none">{isOn ? 1 : 0}</span>
                        <span className="block text-[9px] font-normal opacity-75">b{bit}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="flex items-center gap-3 pt-2 border-t border-slate-100 min-w-[440px]">
            <span className="w-24 text-xs font-mono font-bold text-emerald-700 shrink-0 tabular-nums">
              = 0x{bitRes.toString(16).toUpperCase().padStart(2, '0')} ({bitRes})
            </span>
            <div className="grid grid-cols-8 gap-1.5 flex-1">
              {[7, 6, 5, 4, 3, 2, 1, 0].map((bit) => {
                const isOn = ((bitRes >> bit) & 1) === 1;
                return (
                  <div
                    key={bit}
                    className={`h-10 rounded-lg border flex flex-col items-center justify-center font-mono text-xs font-bold ${
                      isOn
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 text-slate-400 border-slate-200'
                    }`}
                  >
                    <span>{isOn ? 1 : 0}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ==================== 4. SIGNALS, DSP & CONTROL BASICS ====================
export const SignalsControlPanel: React.FC = () => {
  const [sub, setSub] = useState<'dsp' | 'control'>('dsp');
  const [fSig, setFSig] = useState(3);    // Hz
  const [fSample, setFSample] = useState(5); // Hz
  const [wn, setWn] = useState(4);
  const [zeta, setZeta] = useState(0.45);

  const aliasing = fSample < 2 * fSig;
  const fAlias = computeAliasedFreq(fSig, fSample);
  const ctrl = useMemo(() => analyzeSecondOrder(wn, zeta), [wn, zeta]);

  const W = 620;
  const H = 200;
  const padL = 40;
  const padR = 16;
  const padT = 18;
  const padB = 26;
  const pw = W - padL - padR;
  const ph = H - padT - padB;

  const dspPaths = useMemo(() => {
    const T = 1.0; // 1 second window
    const orig = Array.from({ length: 160 }, (_, i) => {
      const t = (i / 159) * T;
      const x = padL + (t / T) * pw;
      const y = padT + ph / 2 - Math.sin(2 * Math.PI * fSig * t) * (ph * 0.42);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');

    const stems: Array<{ x: number; y: number }> = [];
    const nSamples = Math.max(1, Math.floor(fSample * T) + 1);
    for (let k = 0; k < nSamples; k++) {
      const t = k / fSample;
      if (t > T + 1e-6) break;
      stems.push({
        x: padL + (t / T) * pw,
        y: padT + ph / 2 - Math.sin(2 * Math.PI * fSig * t) * (ph * 0.42),
      });
    }

    // Reconstructed apparent wave matching sample points (if aliasing)
    const dirSign = fSig - Math.round(fSig / fSample) * fSample < 0 ? -1 : 1;
    const aliasPath = Array.from({ length: 120 }, (_, i) => {
      const t = (i / 119) * T;
      const x = padL + (t / T) * pw;
      const y = padT + ph / 2 - dirSign * Math.sin(2 * Math.PI * fAlias * t) * (ph * 0.42);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');

    return { orig, stems, aliasPath };
  }, [fSig, fSample, fAlias, pw, ph]);

  const stepPath = useMemo(() => {
    const tMax = Math.max(2, Math.min(12, 10 / Math.max(0.4, wn * Math.max(0.25, zeta))));
    const yMax = 2.0;
    const pts = Array.from({ length: 160 }, (_, i) => {
      const t = (i / 159) * tMax;
      const val = evalSecondOrderStep(t, wn, zeta);
      const x = padL + (t / tMax) * pw;
      const y = padT + ph - (Math.max(0, Math.min(yMax, val)) / yMax) * ph;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
    return { pts, tMax, unitY: padT + ph - (1 / yMax) * ph };
  }, [wn, zeta, pw, ph]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200 w-fit">
        <button
          type="button"
          onClick={() => setSub('dsp')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap ${
            sub === 'dsp' ? 'bg-white text-[#075985] shadow-xs' : 'text-slate-600 hover:text-[#1F2328]'
          }`}
        >
          Nyquist &amp; Aliasing (DSP)
        </button>
        <button
          type="button"
          onClick={() => setSub('control')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap ${
            sub === 'control' ? 'bg-white text-[#075985] shadow-xs' : 'text-slate-600 hover:text-[#1F2328]'
          }`}
        >
          2nd-Order Step Response (Control)
        </button>
      </div>

      {sub === 'dsp' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 border border-slate-200 rounded-xl bg-white p-5 space-y-4">
            <label className="block space-y-1.5">
              <span className="flex justify-between text-xs font-medium text-slate-700">
                <span>Signal Frequency (f_sig)</span>
                <span className="font-mono font-bold text-[#075985] tabular-nums">{fSig} Hz</span>
              </span>
              <input
                type="range"
                min={1}
                max={12}
                step={0.5}
                value={fSig}
                onChange={(e) => setFSig(parseFloat(e.target.value))}
                className="w-full accent-[#075985]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="flex justify-between text-xs font-medium text-slate-700">
                <span>Sampling Rate (f_s)</span>
                <span className="font-mono font-bold text-[#075985] tabular-nums">{fSample} Hz</span>
              </span>
              <input
                type="range"
                min={2}
                max={30}
                step={0.5}
                value={fSample}
                onChange={(e) => setFSample(parseFloat(e.target.value))}
                className="w-full accent-[#075985]"
              />
            </label>
            <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs">
              <p className={`font-bold ${aliasing ? 'text-rose-700' : 'text-emerald-700'}`}>
                {aliasing ? '▲ Aliasing Detected (f_s < 2·f_sig)' : '● Nyquist Satisfied (No Aliasing)'}
              </p>
              <p className="text-slate-600 font-mono tabular-nums">
                Minimum f_s = {(2 * fSig).toFixed(1)} Hz
              </p>
              {aliasing && (
                <p className="text-slate-700 font-mono tabular-nums">
                  Apparent aliased wave: <strong>{fAlias.toFixed(2)} Hz</strong>
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-8 border border-slate-200 rounded-xl bg-white p-5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#1F2328]">1-Second Sampling Window</span>
              <span className="text-slate-500">
                Blue = original · Dots = samples{aliasing ? ' · Red dashed = false alias wave' : ''}
              </span>
            </div>
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" aria-label="Nyquist sampling and aliasing plot">
              <rect x={padL} y={padT} width={pw} height={ph} fill="#F8FAFC" stroke="#E2E8F0" />
              <line x1={padL} y1={padT + ph / 2} x2={W - padR} y2={padT + ph / 2} stroke="#CBD5E1" strokeDasharray="3 3" />
              <path d={dspPaths.orig} fill="none" stroke="#075985" strokeWidth="2.2" />
              {aliasing && (
                <path d={dspPaths.aliasPath} fill="none" stroke="#DC2626" strokeWidth="2" strokeDasharray="5 4" />
              )}
              {dspPaths.stems.map((s, i) => (
                <g key={i}>
                  <line x1={s.x} y1={padT + ph / 2} x2={s.x} y2={s.y} stroke="#059669" strokeWidth="1.2" strokeOpacity="0.65" />
                  <circle cx={s.x} cy={s.y} r="3.6" fill="#059669" />
                </g>
              ))}
              <text x={padL} y={H - 8} fontSize="10" fill="#64748B" fontFamily="monospace">0s</text>
              <text x={W - padR} y={H - 8} textAnchor="end" fontSize="10" fill="#64748B" fontFamily="monospace">1.0s</text>
            </svg>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 border border-slate-200 rounded-xl bg-white p-5 space-y-4">
            <label className="block space-y-1.5">
              <span className="flex justify-between text-xs font-medium text-slate-700">
                <span>Natural Freq (ω_n)</span>
                <span className="font-mono font-bold text-[#075985] tabular-nums">{wn.toFixed(1)} rad/s</span>
              </span>
              <input
                type="range"
                min={1}
                max={12}
                step={0.5}
                value={wn}
                onChange={(e) => setWn(parseFloat(e.target.value))}
                className="w-full accent-[#075985]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="flex justify-between text-xs font-medium text-slate-700">
                <span>Damping Ratio (ζ)</span>
                <span className="font-mono font-bold text-[#075985] tabular-nums">{zeta.toFixed(2)}</span>
              </span>
              <input
                type="range"
                min={0}
                max={2}
                step={0.05}
                value={zeta}
                onChange={(e) => setZeta(parseFloat(e.target.value))}
                className="w-full accent-[#075985]"
              />
            </label>
            <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs font-mono tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-500">Regime</span>
                <span className="font-bold text-[#075985]">{ctrl.regime}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">% Overshoot</span>
                <span className="font-bold text-[#1F2328]">{ctrl.overshootPct.toFixed(1)}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Peak Time (t_p)</span>
                <span className="font-bold text-[#1F2328]">{ctrl.tp !== null ? `${ctrl.tp.toFixed(2)} s` : 'None'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Settling (2%, t_s)</span>
                <span className="font-bold text-[#1F2328]">{ctrl.ts2Pct !== null ? `${ctrl.ts2Pct.toFixed(2)} s` : '∞'}</span>
              </div>
              <p className="text-[11px] text-slate-600 pt-1">Poles: {ctrl.polesText}</p>
            </div>
          </div>

          <div className="lg:col-span-8 border border-slate-200 rounded-xl bg-white p-5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#1F2328]">Unit Step Response y(t)</span>
              <span className="text-slate-500 font-mono">G(s) = ω_n² / (s² + 2ζω_n s + ω_n²)</span>
            </div>
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" aria-label="2nd order control system step response plot">
              <rect x={padL} y={padT} width={pw} height={ph} fill="#F8FAFC" stroke="#E2E8F0" />
              <line x1={padL} y1={stepPath.unitY} x2={W - padR} y2={stepPath.unitY} stroke="#059669" strokeDasharray="4 4" strokeWidth="1.4" />
              <text x={padL - 6} y={stepPath.unitY + 4} textAnchor="end" fontSize="10" fill="#059669" fontFamily="monospace">1.0</text>
              <text x={padL - 6} y={padT + 8} textAnchor="end" fontSize="10" fill="#64748B" fontFamily="monospace">2.0</text>
              <text x={padL - 6} y={padT + ph} textAnchor="end" fontSize="10" fill="#64748B" fontFamily="monospace">0.0</text>
              <path d={stepPath.pts} fill="none" stroke="#075985" strokeWidth="2.6" strokeLinecap="round" />
              <text x={padL} y={H - 8} fontSize="10" fill="#64748B" fontFamily="monospace">0s</text>
              <text x={W - padR} y={H - 8} textAnchor="end" fontSize="10" fill="#64748B" fontFamily="monospace">
                {stepPath.tMax.toFixed(1)}s
              </text>
            </svg>
          </div>
        </div>
      )}
    </div>
  );
};
