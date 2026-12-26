import React, { useMemo, useState } from 'react';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Cpu,
  Magnet,
  Scale,
  Search,
  Shield,
  Sun,
  Thermometer,
  Waves,
  Zap,
} from 'lucide-react';
import { useExperienceMode } from '../context/ExperienceModeContext';
import { useToolTabSync } from '../context/ToolFinderContext';
import { formatOhms } from './proToolsMath';
import {
  calcAirCoreCoil,
  calcButtonDebounce,
  calcCapCharge,
  calcCrystalCaps,
  calcLdrDivider,
  calcNtcThermistor,
  calcRcRlRlc,
  calcReactanceImpedance,
  calcSnubber,
  calcWheatstone,
  formatFreq,
  ntcResistanceToTempC,
} from './passivesToolsMath';

type PassiveToolId =
  | 'rcrlc'
  | 'capcharge'
  | 'snubber'
  | 'wheatstone'
  | 'debounce'
  | 'crystal'
  | 'ntc'
  | 'ldr'
  | 'aircoil'
  | 'reactance';

const TOOL_ITEMS: Array<{
  id: PassiveToolId;
  label: string;
  short: string;
  icon: React.ReactNode;
}> = [
  { id: 'rcrlc', label: 'RC / RL / RLC', short: 'τ constant, cutoff fc, f0 & Q', icon: <Activity className="w-4 h-4" /> },
  { id: 'capcharge', label: 'Cap Charge & Energy', short: 'Charge time, % volt & Joules', icon: <Zap className="w-4 h-4" /> },
  { id: 'snubber', label: 'RC Snubber & Flyback', short: 'Relay arc & protection diode pick', icon: <Shield className="w-4 h-4" /> },
  { id: 'wheatstone', label: 'Wheatstone Bridge', short: 'Output mV & balance resistor', icon: <Scale className="w-4 h-4" /> },
  { id: 'debounce', label: 'Pull-Up & Debounce', short: 'Button RC filter settle time', icon: <Clock className="w-4 h-4" /> },
  { id: 'crystal', label: 'Crystal Load Caps', short: 'MCU C1 & C2 pF matcher', icon: <Cpu className="w-4 h-4" /> },
  { id: 'ntc', label: 'NTC Thermistor', short: 'Temp ↔ Ω & ESP32 ADC value', icon: <Thermometer className="w-4 h-4" /> },
  { id: 'ldr', label: 'LDR Brightness', short: 'Dark/light Vout & ADC steps', icon: <Sun className="w-4 h-4" /> },
  { id: 'aircoil', label: 'Air-Core Coil', short: 'Turns & mm → µH & wire length', icon: <Magnet className="w-4 h-4" /> },
  { id: 'reactance', label: 'Reactance & Z', short: 'XL, XC, Z phase & coil energy', icon: <Waves className="w-4 h-4" /> },
];

function num(raw: string, fallback: number): number {
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) ? n : fallback;
}

export const PassivesTimingSection: React.FC = () => {
  const { isBeginner } = useExperienceMode();
  const [activeId, setActiveId] = useState<PassiveToolId>('rcrlc');
  useToolTabSync('passives-tools', setActiveId);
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

  // 1. RC / RL / RLC
  const [rlcMode, setRlcMode] = useState<'rc' | 'rl' | 'rlc'>('rc');
  const [rlcR, setRlcR] = useState('1000');
  const [rlcC, setRlcC] = useState('10');
  const [rlcL, setRlcL] = useState('100');
  const rlcResult = useMemo(
    () => calcRcRlRlc({ mode: rlcMode, rOhms: num(rlcR, 1000), cUf: num(rlcC, 10), lUh: num(rlcL, 100) }),
    [rlcMode, rlcR, rlcC, rlcL]
  );

  // 2. Cap Charge / Discharge
  const [ccMode, setCcMode] = useState<'charge' | 'discharge'>('charge');
  const [ccV, setCcV] = useState('5');
  const [ccR, setCcR] = useState('1000');
  const [ccC, setCcC] = useState('100');
  const [ccT, setCcT] = useState('100');
  const ccResult = useMemo(
    () => calcCapCharge({ mode: ccMode, vSource: num(ccV, 5), rOhms: num(ccR, 1000), cUf: num(ccC, 100), timeMs: num(ccT, 100) }),
    [ccMode, ccV, ccR, ccC, ccT]
  );

  // 3. Snubber
  const [snV, setSnV] = useState('12');
  const [snI, setSnI] = useState('1.5');
  const [snType, setSnType] = useState<'dc' | 'ac'>('dc');
  const [snLoad, setSnLoad] = useState<'relay' | 'motor' | 'solenoid'>('relay');
  const snResult = useMemo(
    () => calcSnubber({ loadV: num(snV, 12), loadA: num(snI, 1.5), acOrDc: snType, inductive: snLoad }),
    [snV, snI, snType, snLoad]
  );

  // 4. Wheatstone
  const [wbVin, setWbVin] = useState('5');
  const [wbR1, setWbR1] = useState('1000');
  const [wbR2, setWbR2] = useState('1000');
  const [wbR3, setWbR3] = useState('1000');
  const [wbR4, setWbR4] = useState('1050');
  const wbResult = useMemo(
    () => calcWheatstone({ vin: num(wbVin, 5), r1: num(wbR1, 1000), r2: num(wbR2, 1000), r3: num(wbR3, 1000), r4: num(wbR4, 1050) }),
    [wbVin, wbR1, wbR2, wbR3, wbR4]
  );

  // 5. Button Debounce
  const [dbVcc, setDbVcc] = useState('3.3');
  const [dbR, setDbR] = useState('10000');
  const [dbC, setDbC] = useState('1000');
  const [dbTh, setDbTh] = useState('63');
  const dbResult = useMemo(
    () => calcButtonDebounce({ vcc: num(dbVcc, 3.3), rOhms: num(dbR, 10000), cNf: num(dbC, 1000), vThreshPct: num(dbTh, 63) }),
    [dbVcc, dbR, dbC, dbTh]
  );

  // 6. Crystal Caps
  const [xtCl, setXtCl] = useState('18');
  const [xtCs, setXtCs] = useState('5');
  const xtResult = useMemo(
    () => calcCrystalCaps({ clPf: num(xtCl, 18), cStrayPf: num(xtCs, 5) }),
    [xtCl, xtCs]
  );

  // 7. NTC Thermistor
  const [ntcR25, setNtcR25] = useState('10000');
  const [ntcBeta, setNtcBeta] = useState('3950');
  const [ntcTemp, setNtcTemp] = useState('25');
  const [ntcRser, setNtcRser] = useState('10000');
  const [ntcVcc, setNtcVcc] = useState('3.3');
  const [ntcRmeas, setNtcRmeas] = useState('4500');
  const ntcResult = useMemo(
    () => calcNtcThermistor({ r25Ohms: num(ntcR25, 10000), beta: num(ntcBeta, 3950), tempC: num(ntcTemp, 25), rSeriesOhms: num(ntcRser, 10000), vcc: num(ntcVcc, 3.3) }),
    [ntcR25, ntcBeta, ntcTemp, ntcRser, ntcVcc]
  );
  const ntcReverseTemp = useMemo(
    () => ntcResistanceToTempC(num(ntcRmeas, 4500), num(ntcR25, 10000), num(ntcBeta, 3950)),
    [ntcRmeas, ntcR25, ntcBeta]
  );

  // 8. LDR Divider
  const [ldrVcc, setLdrVcc] = useState('3.3');
  const [ldrRf, setLdrRf] = useState('10000');
  const [ldrDark, setLdrDark] = useState('100000');
  const [ldrBright, setLdrBright] = useState('1000');
  const [ldrTop, setLdrTop] = useState(true);
  const ldrResult = useMemo(
    () => calcLdrDivider({ vcc: num(ldrVcc, 3.3), rFixedOhms: num(ldrRf, 10000), rLdrDark: num(ldrDark, 100000), rLdrBright: num(ldrBright, 1000), ldrOnTop: ldrTop }),
    [ldrVcc, ldrRf, ldrDark, ldrBright, ldrTop]
  );

  // 9. Air-Core Coil
  const [coilN, setCoilN] = useState('12');
  const [coilD, setCoilD] = useState('10');
  const [coilL, setCoilL] = useState('15');
  const coilResult = useMemo(
    () => calcAirCoreCoil({ turns: num(coilN, 12), diameterMm: num(coilD, 10), lengthMm: num(coilL, 15) }),
    [coilN, coilD, coilL]
  );

  // 10. Reactance & Impedance
  const [rxF, setRxF] = useState('1000');
  const [rxR, setRxR] = useState('100');
  const [rxL, setRxL] = useState('10000');
  const [rxC, setRxC] = useState('1');
  const [rxI, setRxI] = useState('0.5');
  const rxResult = useMemo(
    () => calcReactanceImpedance({ freqHz: num(rxF, 1000), rOhms: num(rxR, 100), lUh: num(rxL, 10000), cUf: num(rxC, 1), currentA: num(rxI, 0.5) }),
    [rxF, rxR, rxL, rxC, rxI]
  );

  if (isBeginner) {
    return null;
  }

  return (
    <section id="passives-tools" className="py-16 lg:py-20 bg-[#F8FAFC] border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#075985]">
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Pro Section 2 · Resistors, Capacitors, Coils &amp; Timing</span>
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2328] tracking-tight">
              Passives, Coils &amp; Timing Lab
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              RC/RL/RLC filters, cap charge &amp; energy, snubbers, Wheatstone bridge, button debounce, crystals, NTC/LDR sensors, air-core coils, and AC impedance.
            </p>
          </div>
          <div className="relative w-full md:w-64 shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter passives tools..."
              className="w-full rounded-xl border border-slate-300 bg-white pl-8 pr-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#075985]"
            />
          </div>
        </div>

        {/* Compact Spaced Tab Selector */}
        <div className="flex flex-wrap items-center gap-3" role="tablist" aria-label="Resistors, Capacitors, Coils and Timing tools">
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

          {/* 1. RC / RL / RLC */}
          {activeId === 'rcrlc' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-[#1F2328]">RC / RL / RLC Time Constant &amp; Cutoff</h3>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
                    {(['rc', 'rl', 'rlc'] as const).map((m) => (
                      <button key={m} type="button" onClick={() => setRlcMode(m)} className={`px-2.5 py-1 rounded-md uppercase ${rlcMode === m ? 'bg-[#075985] text-white' : 'text-slate-600'}`}>
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Resistance R (Ω)</span>
                    <input type="number" value={rlcR} onChange={(e) => setRlcR(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
                  </label>
                  {(rlcMode === 'rc' || rlcMode === 'rlc') && (
                    <label className="space-y-1 text-xs font-semibold text-slate-700">
                      <span>Capacitor C (µF)</span>
                      <input type="number" step="0.1" value={rlcC} onChange={(e) => setRlcC(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
                    </label>
                  )}
                  {(rlcMode === 'rl' || rlcMode === 'rlc') && (
                    <label className="space-y-1 text-xs font-semibold text-slate-700">
                      <span>Inductor L (µH)</span>
                      <input type="number" step="10" value={rlcL} onChange={(e) => setRlcL(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
                    </label>
                  )}
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">{rlcMode === 'rlc' ? 'Resonance f0' : 'Cutoff (−3 dB) fc'}</p>
                  <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{formatFreq(rlcResult.fcHz)}</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Time Constant (τ)</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{rlcResult.tauMs.toFixed(3)} ms</p>
                  <p className="text-[11px] text-slate-600">5τ settle: {rlcResult.fiveTauMs.toFixed(2)} ms</p>
                </div>
                {rlcMode === 'rlc' && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 col-span-2 flex items-center justify-between text-xs">
                    <span>Q Factor: <strong className="font-mono">{rlcResult.qFactor.toFixed(2)}</strong> · ζ: <strong className="font-mono">{rlcResult.zeta.toFixed(2)}</strong></span>
                    <span className="font-semibold text-[#075985]">{rlcResult.damping}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 2. CAP CHARGE & ENERGY */}
          {activeId === 'capcharge' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-[#1F2328]">Capacitor Charge / Discharge &amp; Energy</h3>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
                    {(['charge', 'discharge'] as const).map((m) => (
                      <button key={m} type="button" onClick={() => setCcMode(m)} className={`px-2.5 py-1 rounded-md capitalize ${ccMode === m ? 'bg-[#075985] text-white' : 'text-slate-600'}`}>
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Supply (V)</span>
                    <input type="number" step="0.5" value={ccV} onChange={(e) => setCcV(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Resistance R (Ω)</span>
                    <input type="number" value={ccR} onChange={(e) => setCcR(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Capacitance C (µF)</span>
                    <input type="number" value={ccC} onChange={(e) => setCcC(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Check At Time (ms)</span>
                    <input type="number" value={ccT} onChange={(e) => setCcT(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
                  </label>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">Voltage at {ccT} ms</p>
                  <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{ccResult.vcAtT.toFixed(2)} V</p>
                  <p className="text-[11px] text-slate-600">{ccResult.pctAtT.toFixed(1)}% · Peak I: {ccResult.iPeakMa.toFixed(2)} mA</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Stored Energy (½CV²)</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{ccResult.energyMj.toFixed(2)} mJ</p>
                  <p className="text-[11px] text-slate-600">Charge: {ccResult.chargeMc.toFixed(3)} mC</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 col-span-2 grid grid-cols-3 text-center text-xs font-mono">
                  <div><span className="font-sans text-slate-500 block text-[10px]">1τ (63%)</span><strong>{ccResult.t63Ms.toFixed(1)} ms</strong></div>
                  <div><span className="font-sans text-slate-500 block text-[10px]">3τ (95%)</span><strong>{ccResult.t95Ms.toFixed(1)} ms</strong></div>
                  <div><span className="font-sans text-slate-500 block text-[10px]">5τ (99%)</span><strong>{ccResult.t99Ms.toFixed(1)} ms</strong></div>
                </div>
              </div>
            </div>
          )}

          {/* 3. RC SNUBBER & FLYBACK DIODE */}
          {activeId === 'snubber' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">RC Snubber &amp; Flyback Diode Selector</h3>
                <div className="grid grid-cols-2 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Load Voltage (V)</span>
                    <input type="number" value={snV} onChange={(e) => setSnV(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Current (A)</span>
                    <input type="number" step="0.1" value={snI} onChange={(e) => setSnI(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Supply Type</span>
                    <select value={snType} onChange={(e) => setSnType(e.target.value as 'dc' | 'ac')} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold">
                      <option value="dc">DC Load</option>
                      <option value="ac">AC Mains</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Load Kind</span>
                    <select value={snLoad} onChange={(e) => setSnLoad(e.target.value as typeof snLoad)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold">
                      <option value="relay">Relay Coil</option>
                      <option value="motor">DC Motor</option>
                      <option value="solenoid">Solenoid</option>
                    </select>
                  </label>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">RC Snubber Pair</p>
                  <p className="font-mono text-lg font-bold text-[#0C4A6E] mt-0.5">{formatOhms(snResult.rOhms)} + {snResult.cUf} µF</p>
                  <p className="text-[11px] text-slate-600">Use X2/film cap ≥ {snResult.capVoltRating} V</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Flyback Diode Pick</p>
                  <p className="text-sm font-bold text-[#1F2328] mt-1">{snResult.diode}</p>
                </div>
              </div>
            </div>
          )}

          {/* 4. WHEATSTONE BRIDGE */}
          {activeId === 'wheatstone' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Wheatstone Bridge Calculator</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Supply Vin (V)</span><input type="number" step="0.5" value={wbVin} onChange={(e) => setWbVin(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>R1 (Ω)</span><input type="number" value={wbR1} onChange={(e) => setWbR1(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>R2 (Ω)</span><input type="number" value={wbR2} onChange={(e) => setWbR2(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>R3 (Ω)</span><input type="number" value={wbR3} onChange={(e) => setWbR3(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700 col-span-2"><span>R4 / Unknown Rx (Ω)</span><input type="number" value={wbR4} onChange={(e) => setWbR4(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">Bridge Output (VA − VB)</p>
                  <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{wbResult.vDiffMv.toFixed(1)} mV</p>
                  <p className="text-[11px] text-slate-600">{wbResult.balanced ? 'Balanced!' : `VA ${wbResult.va.toFixed(2)}V · VB ${wbResult.vb.toFixed(2)}V`}</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Balance R4 Value</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{formatOhms(wbResult.balanceR4)}</p>
                  <p className="text-[11px] text-slate-600">Total draw: {wbResult.totalMa.toFixed(2)} mA</p>
                </div>
              </div>
            </div>
          )}

          {/* 5. PULL-UP & BUTTON DEBOUNCE */}
          {activeId === 'debounce' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Pull-Up &amp; RC Button Debounce</h3>
                <div className="grid grid-cols-2 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>VCC (V)</span><input type="number" step="0.1" value={dbVcc} onChange={(e) => setDbVcc(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Pull-Up R (Ω)</span><input type="number" value={dbR} onChange={(e) => setDbR(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Cap C (nF)</span><input type="number" value={dbC} onChange={(e) => setDbC(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Threshold (%)</span><input type="number" value={dbTh} onChange={(e) => setDbTh(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">Debounce Delay</p>
                  <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{dbResult.debounceMs.toFixed(1)} ms</p>
                  <p className="text-[11px] text-slate-600">{dbResult.rating}</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Hold Current (Pressed)</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{dbResult.holdMa.toFixed(2)} mA</p>
                  <p className="text-[11px] text-slate-600">τ = {dbResult.tauMs.toFixed(1)} ms</p>
                </div>
              </div>
            </div>
          )}

          {/* 6. CRYSTAL LOAD CAPACITOR */}
          {activeId === 'crystal' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Crystal Oscillator Load Caps</h3>
                <div className="flex flex-wrap gap-2">
                  {[{ label: '16 MHz (18 pF)', cl: '18', cs: '5' }, { label: '8 MHz (20 pF)', cl: '20', cs: '5' }, { label: '32.768 kHz (12.5 pF)', cl: '12.5', cs: '4' }].map((p) => (
                    <button key={p.label} type="button" onClick={() => { setXtCl(p.cl); setXtCs(p.cs); }} className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:border-[#075985]/40">
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Datasheet CL (pF)</span><input type="number" step="0.5" value={xtCl} onChange={(e) => setXtCl(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>PCB Stray Cap (pF)</span><input type="number" step="0.5" value={xtCs} onChange={(e) => setXtCs(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">Use C1 = C2 (Standard)</p>
                  <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{xtResult.cStd} pF</p>
                  <p className="text-[11px] text-slate-600">NP0 / C0G ceramic recommended</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Exact Formula</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{xtResult.cExact.toFixed(1)} pF</p>
                  <p className="text-[11px] text-slate-600">2 × (CL − Cstray)</p>
                </div>
              </div>
            </div>
          )}

          {/* 7. NTC THERMISTOR */}
          {activeId === 'ntc' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">NTC Thermistor Temp ↔ Resistance</h3>
                <div className="flex flex-wrap gap-2">
                  {[{ label: '10k B3950', r: '10000', b: '3950' }, { label: '10k B3435', r: '10000', b: '3435' }, { label: '100k B3950 (3D printer)', r: '100000', b: '3950' }].map((p) => (
                    <button key={p.label} type="button" onClick={() => { setNtcR25(p.r); setNtcBeta(p.b); setNtcRser(p.r); }} className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:border-[#075985]/40">
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Temp (°C)</span><input type="number" value={ntcTemp} onChange={(e) => setNtcTemp(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>R @ 25°C (Ω)</span><input type="number" value={ntcR25} onChange={(e) => setNtcR25(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Beta (K)</span><input type="number" value={ntcBeta} onChange={(e) => setNtcBeta(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Series R (Ω)</span><input type="number" value={ntcRser} onChange={(e) => setNtcRser(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>VCC (V)</span><input type="number" step="0.1" value={ntcVcc} onChange={(e) => setNtcVcc(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Measured Ω → °C</span><input type="number" value={ntcRmeas} onChange={(e) => setNtcRmeas(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">NTC at {ntcTemp}°C</p>
                  <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{formatOhms(ntcResult.rNtc)}</p>
                  <p className="text-[11px] text-slate-600">Vout: {ntcResult.vOut.toFixed(2)} V (ADC12: {ntcResult.adc12})</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">{formatOhms(num(ntcRmeas, 4500))} Equals</p>
                  <p className="font-mono text-xl font-bold text-emerald-700 mt-0.5">{ntcReverseTemp.toFixed(1)} °C</p>
                  <p className="text-[11px] text-slate-600">Uno ADC10 @ {ntcTemp}°C: {ntcResult.adc10}</p>
                </div>
              </div>
            </div>
          )}

          {/* 8. LDR BRIGHTNESS DIVIDER */}
          {activeId === 'ldr' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">LDR (Photoresistor) Divider Helper</h3>
                <div className="grid grid-cols-2 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>VCC (V)</span><input type="number" step="0.1" value={ldrVcc} onChange={(e) => setLdrVcc(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Fixed R (Ω)</span><input type="number" value={ldrRf} onChange={(e) => setLdrRf(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Dark Ω</span><input type="number" value={ldrDark} onChange={(e) => setLdrDark(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Bright Ω</span><input type="number" value={ldrBright} onChange={(e) => setLdrBright(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input type="checkbox" checked={ldrTop} onChange={(e) => setLdrTop(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-[#075985]" />
                  <span>LDR connected to VCC (brighter = higher voltage)</span>
                </label>
              </div>
              <div className="lg:col-span-6 grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-center">
                  <p className="text-[11px] font-medium text-slate-500">Dark</p>
                  <p className="font-mono text-lg font-bold text-[#1F2328] mt-0.5">{ldrResult.vDark.toFixed(2)} V</p>
                  <p className="text-[11px] font-mono text-slate-500">ADC: {ldrResult.adc12Dark}</p>
                </div>
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 text-center">
                  <p className="text-[11px] font-medium text-[#075985]">Switch Mid</p>
                  <p className="font-mono text-lg font-bold text-[#0C4A6E] mt-0.5">{ldrResult.vMid.toFixed(2)} V</p>
                  <p className="text-[11px] font-mono text-[#075985]">ADC: {ldrResult.adc12Mid}</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-center">
                  <p className="text-[11px] font-medium text-slate-500">Bright</p>
                  <p className="font-mono text-lg font-bold text-emerald-700 mt-0.5">{ldrResult.vBright.toFixed(2)} V</p>
                  <p className="text-[11px] font-mono text-slate-500">ADC: {ldrResult.adc12Bright}</p>
                </div>
              </div>
            </div>
          )}

          {/* 9. AIR-CORE COIL */}
          {activeId === 'aircoil' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Air-Core Coil / Solenoid Inductance</h3>
                <div className="grid grid-cols-3 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Turns (N)</span><input type="number" value={coilN} onChange={(e) => setCoilN(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Diameter (mm)</span><input type="number" step="0.5" value={coilD} onChange={(e) => setCoilD(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Length (mm)</span><input type="number" step="0.5" value={coilL} onChange={(e) => setCoilL(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                </div>
                <p className="text-[11px] text-slate-500">Uses Wheeler&apos;s single-layer air-core formula (great for FM/AM &amp; RF coils).</p>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">Inductance</p>
                  <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{coilResult.lUh.toFixed(3)} µH</p>
                  <p className="text-[11px] text-slate-600">{(coilResult.lUh * 1000).toFixed(1)} nH</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Wire Needed</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{coilResult.wireLenM.toFixed(2)} m</p>
                  <p className="text-[11px] text-slate-600">Pitch: {coilResult.pitchMm.toFixed(2)} mm/turn</p>
                </div>
              </div>
            </div>
          )}

          {/* 10. REACTANCE, IMPEDANCE & COIL ENERGY */}
          {activeId === 'reactance' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Reactance (XL, XC), Impedance &amp; Energy</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Freq (Hz)</span><input type="number" value={rxF} onChange={(e) => setRxF(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>R (Ω)</span><input type="number" value={rxR} onChange={(e) => setRxR(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>L (µH)</span><input type="number" value={rxL} onChange={(e) => setRxL(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>C (µF)</span><input type="number" step="0.1" value={rxC} onChange={(e) => setRxC(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Coil I (A)</span><input type="number" step="0.1" value={rxI} onChange={(e) => setRxI(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">Total Impedance (Z)</p>
                  <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{formatOhms(rxResult.z)}</p>
                  <p className="text-[11px] text-slate-600">{rxResult.type} · Phase {rxResult.phaseDeg.toFixed(1)}°</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">XL / XC</p>
                  <p className="font-mono text-base font-bold text-[#1F2328] mt-1">{formatOhms(rxResult.xl)} / {formatOhms(rxResult.xc)}</p>
                  <p className="text-[11px] text-slate-600">Coil E: {rxResult.energyMj.toFixed(3)} mJ</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 col-span-2 text-xs">
                  Series resonance frequency: <strong className="font-mono text-[#075985]">{formatFreq(rxResult.fResHz)}</strong>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
