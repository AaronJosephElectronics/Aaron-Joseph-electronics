import React, { useMemo, useState } from 'react';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Compass,
  Filter,
  Layers,
  Radio,
  Ruler,
  Search,
  Signal,
  Waves,
} from 'lucide-react';
import { useExperienceMode } from '../context/ExperienceModeContext';
import { useToolTabSync } from '../context/ToolFinderContext';
import {
  calcAntennaLengths,
  calcLcRfFilter,
  calcLinkBudget,
  calcMicrostrip,
  calcPcbTrace,
  calcSwrFromPower,
  calcViaCurrent,
  convertRfPower,
} from './rfPcbToolsMath';

type RfToolId =
  | 'pcbtrace'
  | 'viacurr'
  | 'impedance'
  | 'antenna'
  | 'linkbudget'
  | 'dbmmw'
  | 'swr'
  | 'lcfilter';

const TOOL_ITEMS: Array<{
  id: RfToolId;
  label: string;
  short: string;
  icon: React.ReactNode;
}> = [
  { id: 'pcbtrace', label: 'PCB Trace Width', short: 'IPC-2221 mm/mil width, mΩ drop & heat', icon: <Ruler className="w-4 h-4" /> },
  { id: 'viacurr', label: 'Via Current & Array', short: 'Plated hole amps & parallel via sharing', icon: <CircleDot className="w-4 h-4" /> },
  { id: 'impedance', label: 'Microstrip Z₀ (50Ω)', short: 'Trace impedance, εeff & ps/cm delay', icon: <Layers className="w-4 h-4" /> },
  { id: 'antenna', label: 'λ/4 & Dipole Antenna', short: '433 / 868 / 915 / 2.4G whip & dipole mm', icon: <Radio className="w-4 h-4" /> },
  { id: 'linkbudget', label: 'RF Link Budget (FSPL)', short: 'Free-space path loss & max km range', icon: <Signal className="w-4 h-4" /> },
  { id: 'dbmmw', label: 'dBm ↔ mW ↔ RF Volts', short: 'Log/linear power, Vrms & Vpp at 50/75Ω', icon: <Activity className="w-4 h-4" /> },
  { id: 'swr', label: 'VSWR & Return Loss', short: 'Forward vs reflected watts match check', icon: <Waves className="w-4 h-4" /> },
  { id: 'lcfilter', label: 'RF LC Filter / Trap', short: 'Low-pass & high-pass Butterworth L/C', icon: <Filter className="w-4 h-4" /> },
];

function num(raw: string, fallback: number): number {
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) ? n : fallback;
}

export const RfPcbSection: React.FC = () => {
  const { isBeginner } = useExperienceMode();
  const [activeId, setActiveId] = useState<RfToolId>('pcbtrace');
  useToolTabSync('rf-pcb-tools', setActiveId);
  const [filter, setFilter] = useState('');

  const filteredTools = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return TOOL_ITEMS;
    return TOOL_ITEMS.filter(
      (t) => t.label.toLowerCase().includes(q) || t.short.toLowerCase().includes(q)
    );
  }, [filter]);

  const activeIndex = TOOL_ITEMS.findIndex((t) => t.id === activeId);
  const activeMeta = TOOL_ITEMS[activeIndex] ?? TOOL_ITEMS[0];

  // 1. PCB Trace Width
  const [trCurrent, setTrCurrent] = useState('2.5');
  const [trOz, setTrOz] = useState('1');
  const [trRise, setTrRise] = useState('15');
  const [trLen, setTrLen] = useState('50');
  const [trLayer, setTrLayer] = useState<'external' | 'internal'>('external');
  const trRes = useMemo(
    () =>
      calcPcbTrace({
        currentA: num(trCurrent, 2.5),
        copperOz: num(trOz, 1),
        tempRiseC: num(trRise, 15),
        lengthMm: num(trLen, 50),
        layer: trLayer,
      }),
    [trCurrent, trOz, trRise, trLen, trLayer]
  );

  // 2. Via Current
  const [viaHole, setViaHole] = useState('0.3');
  const [viaPlating, setViaPlating] = useState('0.025');
  const [viaThick, setViaThick] = useState('1.6');
  const [viaRise, setViaRise] = useState('20');
  const [viaCount, setViaCount] = useState('2');
  const viaRes = useMemo(
    () =>
      calcViaCurrent({
        holeMm: num(viaHole, 0.3),
        platingMm: num(viaPlating, 0.025),
        boardThicknessMm: num(viaThick, 1.6),
        tempRiseC: num(viaRise, 20),
        parallelCount: num(viaCount, 2),
      }),
    [viaHole, viaPlating, viaThick, viaRise, viaCount]
  );

  // 3. Microstrip Impedance
  const [msW, setMsW] = useState('0.35');
  const [msH, setMsH] = useState('0.2');
  const [msOz, setMsOz] = useState('1');
  const [msEr, setMsEr] = useState('4.4');
  const msRes = useMemo(
    () => calcMicrostrip({ widthMm: num(msW, 0.35), heightMm: num(msH, 0.2), copperOz: num(msOz, 1), er: num(msEr, 4.4) }),
    [msW, msH, msOz, msEr]
  );

  // 4. Antenna Lengths
  const [antFreq, setAntFreq] = useState('433.92');
  const [antVf, setAntVf] = useState('0.95');
  const antRes = useMemo(() => calcAntennaLengths(num(antFreq, 433.92), num(antVf, 0.95)), [antFreq, antVf]);

  // 5. Link Budget
  const [lbTx, setLbTx] = useState('14');
  const [lbTxG, setLbTxG] = useState('2.1');
  const [lbRxG, setLbRxG] = useState('2.1');
  const [lbLoss, setLbLoss] = useState('1.5');
  const [lbFreq, setLbFreq] = useState('868');
  const [lbDist, setLbDist] = useState('2.5');
  const [lbSens, setLbSens] = useState('-120');
  const lbRes = useMemo(
    () =>
      calcLinkBudget({
        txDbm: num(lbTx, 14),
        txGainDbi: num(lbTxG, 2.1),
        rxGainDbi: num(lbRxG, 2.1),
        cableLossDb: num(lbLoss, 1.5),
        freqMhz: num(lbFreq, 868),
        distanceKm: num(lbDist, 2.5),
        rxSensitivityDbm: num(lbSens, -120),
      }),
    [lbTx, lbTxG, lbRxG, lbLoss, lbFreq, lbDist, lbSens]
  );

  // 6. dBm <-> mW <-> Volts
  const [rfMode, setRfMode] = useState<'dbm' | 'mw'>('dbm');
  const [rfVal, setRfVal] = useState('20');
  const [rfZ, setRfZ] = useState('50');
  const rfRes = useMemo(() => convertRfPower(rfMode, num(rfVal, 20), num(rfZ, 50)), [rfMode, rfVal, rfZ]);

  // 7. VSWR
  const [swrFwd, setSwrFwd] = useState('10');
  const [swrRef, setSwrRef] = useState('0.4');
  const swrRes = useMemo(() => calcSwrFromPower(num(swrFwd, 10), num(swrRef, 0.4)), [swrFwd, swrRef]);

  // 8. LC Filter
  const [lcFreq, setLcFreq] = useState('433.92');
  const [lcZ, setLcZ] = useState('50');
  const [lcTopo, setLcTopo] = useState<'lowpass' | 'highpass'>('lowpass');
  const lcRes = useMemo(() => calcLcRfFilter(num(lcFreq, 433.92), num(lcZ, 50), lcTopo), [lcFreq, lcZ, lcTopo]);

  if (isBeginner) {
    return null;
  }

  return (
    <section id="rf-pcb-tools" className="py-16 lg:py-20 bg-[#F8FAFC] border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#075985]">
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Pro Section 5 · RF, Antennas &amp; PCB Design</span>
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2328] tracking-tight">
              PCB Layout, RF &amp; Antenna Lab
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              IPC-2221 trace widths, via current arrays, 50Ω microstrip impedance, λ/4 antennas, RF link budget, dBm/mW/Vpp, VSWR, and LC matching filters.
            </p>
          </div>
          <div className="relative w-full md:w-64 shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter RF & PCB tools..."
              className="w-full rounded-xl border border-slate-300 bg-white pl-8 pr-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#075985]"
            />
          </div>
        </div>

        {/* Compact Spaced Tab Selector */}
        <div className="flex flex-wrap items-center gap-3" role="tablist" aria-label="RF, Antennas and PCB Design tools">
          {filteredTools.map((tool) => {
            const active = tool.id === activeId;
            return (
              <button
                key={tool.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveId(tool.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#1F2328] text-white border-[#1F2328]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-[#075985]/40'
                }`}
              >
                {tool.icon}
                <span>{tool.label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Tool Panel */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <span className="text-[#075985]">{activeMeta.icon}</span>
              <span className="text-xs font-semibold text-slate-500">
                {activeIndex + 1}/{TOOL_ITEMS.length} · {activeMeta.short}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveId(TOOL_ITEMS[(activeIndex - 1 + TOOL_ITEMS.length) % TOOL_ITEMS.length].id)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-[#075985]/40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveId(TOOL_ITEMS[(activeIndex + 1) % TOOL_ITEMS.length].id)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-[#075985]/40"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* 1. PCB TRACE WIDTH */}
          {activeId === 'pcbtrace' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-[#1F2328]">IPC-2221 PCB Trace Width</h3>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
                    {(['external', 'internal'] as const).map((l) => (
                      <button key={l} type="button" onClick={() => setTrLayer(l)} className={`px-2.5 py-1 rounded-md capitalize ${trLayer === l ? 'bg-[#075985] text-white' : 'text-slate-600'}`}>
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: '0.5A Logic', a: '0.5' },
                    { label: '2A Rail', a: '2' },
                    { label: '5A Motor', a: '5' },
                    { label: '10A Heavy', a: '10' },
                  ].map((p) => (
                    <button key={p.label} type="button" onClick={() => setTrCurrent(p.a)} className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:border-[#075985]/40">
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Current (A)</span><input type="number" step="0.5" value={trCurrent} onChange={(e) => setTrCurrent(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Copper Weight</span>
                    <select value={trOz} onChange={(e) => setTrOz(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold">
                      <option value="0.5">0.5 oz/ft² (17.5 µm)</option>
                      <option value="1">1 oz/ft² (35 µm)</option>
                      <option value="2">2 oz/ft² (70 µm)</option>
                      <option value="3">3 oz/ft² (105 µm)</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Temp Rise (°C)</span><input type="number" step="5" value={trRise} onChange={(e) => setTrRise(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Length (mm)</span><input type="number" step="10" value={trLen} onChange={(e) => setTrLen(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">Min Trace Width</p>
                  <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{trRes.widthMm.toFixed(2)} mm</p>
                  <p className="text-[11px] text-slate-600">{trRes.widthMils.toFixed(1)} mil</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Trace Resistance</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{trRes.resistanceMilliohms.toFixed(1)} mΩ</p>
                  <p className="text-[11px] text-slate-600">Area: {Math.round(trRes.areaMils2)} mil²</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Voltage Drop</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{trRes.voltageDropMv.toFixed(1)} mV</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Copper Heat Loss</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{trRes.powerLossMw.toFixed(0)} mW</p>
                </div>
              </div>
            </div>
          )}

          {/* 2. VIA CURRENT & RESISTANCE */}
          {activeId === 'viacurr' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">PCB Via Current &amp; Stitching Array</h3>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: 'Signal (0.3mm)', d: '0.3', c: '1' },
                    { label: 'Power (0.5mm × 2)', d: '0.5', c: '2' },
                    { label: 'Heavy (0.8mm × 4)', d: '0.8', c: '4' },
                  ].map((p) => (
                    <button key={p.label} type="button" onClick={() => { setViaHole(p.d); setViaCount(p.c); }} className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:border-[#075985]/40">
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Drill Hole (mm)</span><input type="number" step="0.05" value={viaHole} onChange={(e) => setViaHole(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Plating (mm)</span><input type="number" step="0.005" value={viaPlating} onChange={(e) => setViaPlating(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Board Thick (mm)</span><input type="number" step="0.2" value={viaThick} onChange={(e) => setViaThick(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Temp Rise (°C)</span><input type="number" step="5" value={viaRise} onChange={(e) => setViaRise(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Parallel Vias</span><input type="number" min="1" value={viaCount} onChange={(e) => setViaCount(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">Total Safe Current ({viaCount}×)</p>
                  <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{viaRes.totalAmps.toFixed(2)} A</p>
                  <p className="text-[11px] text-slate-600">{viaRes.maxAmpsSingle.toFixed(2)} A per single via</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Array Resistance</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{viaRes.arrayMilliohms.toFixed(2)} mΩ</p>
                  <p className="text-[11px] text-slate-600">Single via: {viaRes.singleMilliohms.toFixed(2)} mΩ</p>
                </div>
              </div>
            </div>
          )}

          {/* 3. MICROSTRIP IMPEDANCE */}
          {activeId === 'impedance' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Microstrip 50 Ω Trace Impedance</h3>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: '4-Layer 0.2mm FR4', w: '0.35', h: '0.2', er: '4.4' },
                    { label: '2-Layer 1.6mm FR4', w: '2.9', h: '1.6', er: '4.4' },
                    { label: '2-Layer 0.8mm FR4', w: '1.45', h: '0.8', er: '4.4' },
                  ].map((p) => (
                    <button key={p.label} type="button" onClick={() => { setMsW(p.w); setMsH(p.h); setMsEr(p.er); }} className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:border-[#075985]/40">
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Trace Width W (mm)</span><input type="number" step="0.05" value={msW} onChange={(e) => setMsW(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Dielectric H (mm)</span><input type="number" step="0.05" value={msH} onChange={(e) => setMsH(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Copper (oz)</span><input type="number" step="0.5" value={msOz} onChange={(e) => setMsOz(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Substrate εr</span><input type="number" step="0.1" value={msEr} onChange={(e) => setMsEr(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">Characteristic Impedance (Z₀)</p>
                  <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{msRes.z0.toFixed(1)} Ω</p>
                  <p className="text-[11px] text-slate-600">{Math.abs(msRes.z0 - 50) <= 3 ? 'Close to 50 Ω RF match!' : `Use ${msRes.suggested50OhmMm.toFixed(2)} mm width for 50 Ω`}</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Signal Delay &amp; εeff</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{msRes.propDelayPsPerCm.toFixed(1)} ps/cm</p>
                  <p className="text-[11px] text-slate-600">Effective εr: {msRes.eEff.toFixed(2)}</p>
                </div>
              </div>
            </div>
          )}

          {/* 4. QUARTER-WAVE & DIPOLE ANTENNA */}
          {activeId === 'antenna' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Quarter-Wave &amp; Dipole Antenna Length</h3>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: '100 MHz FM', f: '100' },
                    { label: '433.92 MHz ISM', f: '433.92' },
                    { label: '868 MHz LoRa', f: '868' },
                    { label: '915 MHz LoRa', f: '915' },
                    { label: '1575 MHz GPS', f: '1575.42' },
                    { label: '2.4 GHz Wi-Fi', f: '2440' },
                  ].map((p) => (
                    <button key={p.label} type="button" onClick={() => setAntFreq(p.f)} className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:border-[#075985]/40">
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Frequency (MHz)</span><input type="number" step="0.1" value={antFreq} onChange={(e) => setAntFreq(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Velocity Factor</span><input type="number" step="0.01" value={antVf} onChange={(e) => setAntVf(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">λ/4 Monopole Whip</p>
                  <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{antRes.quarterWaveMm.toFixed(1)} mm</p>
                  <p className="text-[11px] text-slate-600">{(antRes.quarterWaveMm / 10).toFixed(2)} cm ({antRes.quarterWaveIn.toFixed(2)} in)</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">λ/2 Dipole Total</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{antRes.halfWaveMm.toFixed(1)} mm</p>
                  <p className="text-[11px] text-slate-600">2 legs × {antRes.dipoleLegMm.toFixed(1)} mm each</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">5/8λ Gain Whip</p>
                  <p className="font-mono text-lg font-bold text-[#1F2328] mt-0.5">{antRes.fiveEighthsMm.toFixed(1)} mm</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Full Wavelength (λ)</p>
                  <p className="font-mono text-lg font-bold text-[#1F2328] mt-0.5">{antRes.fullWaveMm.toFixed(1)} mm</p>
                </div>
              </div>
            </div>
          )}

          {/* 5. RF LINK BUDGET & RANGE */}
          {activeId === 'linkbudget' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Free-Space RF Link Budget (FSPL)</h3>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: 'LoRa 868 (+14dBm)', tx: '14', f: '868', d: '3', s: '-125' },
                    { label: 'ESP32 Wi-Fi (+20dBm)', tx: '20', f: '2412', d: '0.15', s: '-90' },
                    { label: 'BLE (+4dBm)', tx: '4', f: '2440', d: '0.03', s: '-92' },
                  ].map((p) => (
                    <button key={p.label} type="button" onClick={() => { setLbTx(p.tx); setLbFreq(p.f); setLbDist(p.d); setLbSens(p.s); }} className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:border-[#075985]/40">
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Tx Power (dBm)</span><input type="number" value={lbTx} onChange={(e) => setLbTx(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Tx Gain (dBi)</span><input type="number" step="0.5" value={lbTxG} onChange={(e) => setLbTxG(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Rx Gain (dBi)</span><input type="number" step="0.5" value={lbRxG} onChange={(e) => setLbRxG(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Cable Loss (dB)</span><input type="number" step="0.5" value={lbLoss} onChange={(e) => setLbLoss(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Freq (MHz)</span><input type="number" value={lbFreq} onChange={(e) => setLbFreq(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Distance (km)</span><input type="number" step="0.1" value={lbDist} onChange={(e) => setLbDist(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700 col-span-2"><span>Rx Sensitivity (dBm)</span><input type="number" value={lbSens} onChange={(e) => setLbSens(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">Link Margin</p>
                  <p className={`font-mono text-xl font-bold mt-0.5 ${lbRes.status === 'lost' ? 'text-rose-700' : lbRes.status === 'marginal' ? 'text-amber-700' : 'text-emerald-700'}`}>
                    {lbRes.marginDb >= 0 ? '+' : ''}{lbRes.marginDb.toFixed(1)} dB
                  </p>
                  <p className="text-[11px] text-slate-600">{lbRes.status === 'strong' ? 'Strong reliable link' : lbRes.status === 'marginal' ? 'Marginal — trees/walls may drop it' : 'No signal — reduce range or add gain'}</p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Est. Received RSSI</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{lbRes.rxPowerDbm.toFixed(1)} dBm</p>
                  <p className="text-[11px] text-slate-600">Path loss (FSPL): {lbRes.fsplDb.toFixed(1)} dB</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 col-span-2 text-xs">
                  Theoretical Line-of-Sight Limit (0 dB margin): <strong className="font-mono text-[#075985]">{lbRes.maxRangeKm >= 1 ? `${lbRes.maxRangeKm.toFixed(1)} km` : `${Math.round(lbRes.maxRangeKm * 1000)} m`}</strong>
                </div>
              </div>
            </div>
          )}

          {/* 6. dBm <-> mW <-> RF VOLTS */}
          {activeId === 'dbmmw' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-[#1F2328]">dBm ↔ mW ↔ RF Voltage Converter</h3>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
                    {([['dbm', 'Enter dBm'], ['mw', 'Enter mW']] as const).map(([m, l]) => (
                      <button key={m} type="button" onClick={() => { setRfMode(m); setRfVal(m === 'dbm' ? rfRes.dbm.toFixed(1) : rfRes.mw.toFixed(2)); }} className={`px-2.5 py-1 rounded-md ${rfMode === m ? 'bg-[#075985] text-white' : 'text-slate-600'}`}>{l}</button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: '0 dBm (1 mW)', v: '0' },
                    { label: '+14 dBm LoRa', v: '14' },
                    { label: '+20 dBm Wi-Fi', v: '20' },
                    { label: '+30 dBm (1 W)', v: '30' },
                  ].map((p) => (
                    <button key={p.label} type="button" onClick={() => { setRfMode('dbm'); setRfVal(p.v); }} className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:border-[#075985]/40">
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>{rfMode === 'dbm' ? 'Power (dBm)' : 'Power (mW)'}</span><input type="number" step="any" value={rfVal} onChange={(e) => setRfVal(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>System Z₀</span>
                    <select value={rfZ} onChange={(e) => setRfZ(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold">
                      <option value="50">50 Ω (RF / Coax)</option>
                      <option value="75">75 Ω (TV / Video)</option>
                      <option value="600">600 Ω (Audio)</option>
                    </select>
                  </label>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">Linear Power</p>
                  <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{rfRes.mw >= 1000 ? `${rfRes.watts.toFixed(2)} W` : `${rfRes.mw.toFixed(2)} mW`}</p>
                  <p className="text-[11px] text-slate-600">{rfRes.dbm.toFixed(2)} dBm · {rfRes.dbw.toFixed(2)} dBW</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">RF Voltage (@ {rfZ} Ω)</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{rfRes.vrms.toFixed(3)} Vrms</p>
                  <p className="text-[11px] text-slate-600">{rfRes.vpp.toFixed(3)} Vpp</p>
                </div>
              </div>
            </div>
          )}

          {/* 7. VSWR & RETURN LOSS */}
          {activeId === 'swr' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Antenna VSWR &amp; Return Loss</h3>
                <div className="grid grid-cols-2 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Forward Power (W)</span><input type="number" step="0.5" value={swrFwd} onChange={(e) => setSwrFwd(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Reflected Power (W)</span><input type="number" step="0.1" value={swrRef} onChange={(e) => setSwrRef(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">VSWR Ratio</p>
                  <p className={`font-mono text-xl font-bold mt-0.5 ${swrRes.vswr <= 1.5 ? 'text-emerald-700' : swrRes.vswr <= 2 ? 'text-[#0C4A6E]' : 'text-rose-700'}`}>
                    {swrRes.vswr.toFixed(2)} : 1
                  </p>
                  <p className="text-[11px] text-slate-600">{swrRes.vswr <= 1.5 ? 'Excellent match' : swrRes.vswr <= 2 ? 'Good usable match' : 'High mismatch — tune antenna'}</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Return Loss / Power</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{swrRes.returnLossDb.toFixed(1)} dB</p>
                  <p className="text-[11px] text-slate-600">{swrRes.deliveredPct.toFixed(1)}% radiated · {swrRes.reflectedPct.toFixed(1)}% back</p>
                </div>
              </div>
            </div>
          )}

          {/* 8. RF LC MATCHING / FILTER */}
          {activeId === 'lcfilter' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-[#1F2328]">RF Butterworth LC Filter</h3>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
                    {([['lowpass', 'Low-Pass'], ['highpass', 'High-Pass']] as const).map(([t, l]) => (
                      <button key={t} type="button" onClick={() => setLcTopo(t)} className={`px-2.5 py-1 rounded-md ${lcTopo === t ? 'bg-[#075985] text-white' : 'text-slate-600'}`}>{l}</button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Cutoff Freq (MHz)</span><input type="number" step="1" value={lcFreq} onChange={(e) => setLcFreq(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Impedance Z (Ω)</span><input type="number" step="5" value={lcZ} onChange={(e) => setLcZ(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">Inductor L</p>
                  <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">
                    {lcRes.lNh < 1000 ? `${lcRes.lNh.toFixed(1)} nH` : `${lcRes.lUh.toFixed(2)} µH`}
                  </p>
                  <p className="text-[11px] text-slate-600">{lcTopo === 'lowpass' ? 'Series L' : 'Shunt L to GND'}</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Capacitor C</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">
                    {lcRes.cPf < 1000 ? `${lcRes.cPf.toFixed(1)} pF` : `${lcRes.cNf.toFixed(2)} nF`}
                  </p>
                  <p className="text-[11px] text-slate-600">{lcTopo === 'lowpass' ? 'Shunt C to GND' : 'Series blocking C'}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
