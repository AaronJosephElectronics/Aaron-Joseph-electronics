import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Cpu, Search } from 'lucide-react';
import {
  SMD_PART_MARKINGS,
  decodeCapacitorCode,
  decodeInductorCode,
  decodeSmdResistorCode,
  encodeCapacitorValue,
  encodeInductorValue,
  encodeSmdResistorValue,
} from '../utils/componentFinderData';

export type FinderCategory =
  | 'smd_resistor'
  | 'capacitor'
  | 'inductor'
  | 'transistors'
  | 'regulators'
  | 'diodes'
  | 'ics';

interface ComponentFinderPanelProps {
  activeCategory: FinderCategory;
}

type MountFilter = 'All' | 'Normal (Through-Hole)' | 'SMD';
type IcFilter = 'All' | 'Timer & Analog IC' | 'Logic & Shift IC' | 'Motor & Relay Driver IC';

const PART_CATEGORY_COPY: Record<
  'transistors' | 'regulators' | 'diodes' | 'ics',
  { title: string; subtitle: string; placeholder: string; emptyHint: string }
> = {
  transistors: {
    title: 'Transistors & MOSFETs Finder (Through-Hole & SMD)',
    subtitle:
      'Compare pinouts, voltage/current limits, and SMD markings like J3Y, 2TY, 1AM, 702, A09T alongside 2N2222, BC547, IRLZ44N, and TIP122.',
    placeholder: 'Search 2N2222, BC547, IRLZ44N, TIP122, J3Y, 702, A09T...',
    emptyHint: 'Try 2N2222, BC547, IRLZ44N, J3Y, or 702.',
  },
  regulators: {
    title: 'Voltage Regulators Finder (Through-Hole & SMD)',
    subtitle:
      'Check exact VIN / GND / VOUT pin order before powering ESP32 or Arduino boards—note that L7805, LD1117V33, 78L05, and AMS1117 have different pinouts.',
    placeholder: 'Search 7805, 7812, LD1117V33, LM317, 78L05, AMS1117, 7333...',
    emptyHint: 'Try 7805, LD1117V33, LM317, AMS1117, or 7333.',
  },
  diodes: {
    title: 'Diodes Finder (Rectifier, Schottky, Signal & Zener)',
    subtitle:
      'Look up cathode band polarity, forward voltage drop, and SMD markings like SS14, SS34, M7, T4, and KL4.',
    placeholder: 'Search 1N4007, 1N4148, 1N5819, Zener, SS14, M7, KL4...',
    emptyHint: 'Try 1N4007, 1N4148, 1N5819, SS14, or M7.',
  },
  ics: {
    title: 'Common Hobby & Microcontroller ICs',
    subtitle:
      'Quick pinouts and circuit uses for 555 timers, op-amps, comparators, shift registers, H-bridge motor drivers, and optocouplers.',
    placeholder: 'Search NE555, LM358, LM393, 74HC595, L293D, ULN2003, PC817...',
    emptyHint: 'Try NE555, LM358, 74HC595, L293D, or ULN2003.',
  },
};

export const ComponentFinderPanel: React.FC<ComponentFinderPanelProps> = ({ activeCategory }) => {
  // 1. SMD Resistor two-way
  const [smdCodeIn, setSmdCodeIn] = useState('472');
  const [smdValIn, setSmdValIn] = useState('4.7k');

  // 2. Capacitor two-way
  const [capCodeIn, setCapCodeIn] = useState('104K');
  const [capValIn, setCapValIn] = useState('100nF');

  // 3. Inductor two-way
  const [indCodeIn, setIndCodeIn] = useState('470');
  const [indValIn, setIndValIn] = useState('47uH');

  // 4. Separate Transistor / Regulator / Diode / IC search + filter
  const [partSearch, setPartSearch] = useState('');
  const [mountFilter, setMountFilter] = useState<MountFilter>('All');
  const [icFilter, setIcFilter] = useState<IcFilter>('All');

  const smdDecoded = useMemo(() => decodeSmdResistorCode(smdCodeIn), [smdCodeIn]);
  const smdEncoded = useMemo(() => encodeSmdResistorValue(smdValIn), [smdValIn]);

  const capDecoded = useMemo(() => decodeCapacitorCode(capCodeIn), [capCodeIn]);
  const capEncoded = useMemo(() => encodeCapacitorValue(capValIn), [capValIn]);

  const indDecoded = useMemo(() => decodeInductorCode(indCodeIn), [indCodeIn]);
  const indEncoded = useMemo(() => encodeInductorValue(indValIn), [indValIn]);

  const filteredParts = useMemo(() => {
    const q = partSearch.trim().toLowerCase();
    return SMD_PART_MARKINGS.filter((item) => {
      if (activeCategory === 'transistors') {
        if (
          item.category !== 'NPN Transistor' &&
          item.category !== 'PNP Transistor' &&
          item.category !== 'MOSFET'
        ) {
          return false;
        }
        if (mountFilter !== 'All' && item.mount !== mountFilter) return false;
      } else if (activeCategory === 'regulators') {
        if (item.category !== 'Voltage Regulator') return false;
        if (mountFilter !== 'All' && item.mount !== mountFilter) return false;
      } else if (activeCategory === 'diodes') {
        if (
          item.category !== 'Schottky Diode' &&
          item.category !== 'Switching / Rectifier Diode' &&
          item.category !== 'Zener Diode'
        ) {
          return false;
        }
        if (mountFilter !== 'All' && item.mount !== mountFilter) return false;
      } else if (activeCategory === 'ics') {
        if (
          item.category !== 'Timer & Analog IC' &&
          item.category !== 'Logic & Shift IC' &&
          item.category !== 'Motor & Relay Driver IC'
        ) {
          return false;
        }
        if (icFilter !== 'All' && item.category !== icFilter) return false;
      } else {
        return false;
      }

      if (!q) return true;
      return [
        item.marking,
        item.partNumber,
        item.mount,
        item.category,
        item.packageName,
        item.pinoutOrSpec,
        item.commonUse,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [activeCategory, mountFilter, icFilter, partSearch]);

  const isCatalogCategory =
    activeCategory === 'transistors' ||
    activeCategory === 'regulators' ||
    activeCategory === 'diodes' ||
    activeCategory === 'ics';

  return (
    <div className="rounded-xl bg-white border border-slate-200 p-5 sm:p-7 space-y-6">
      {/* 1. TWO-WAY SMD RESISTOR FINDER */}
      {activeCategory === 'smd_resistor' && (
        <div className="space-y-5">
          <div className="pb-4 border-b border-slate-200">
            <h3 className="text-lg font-bold text-slate-900">Two-Way SMD Resistor Code Finder</h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Decode 3-digit, 4-digit, R-notation, and EIA-96 SMD resistor markings—or enter an ohm value to get the exact printed code.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Code -> Value */}
            <div className="lg:col-span-6 p-5 rounded-xl bg-[#F6F7F9] border border-slate-200 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#075985]">Code → Value</span>
                <span className="text-[11px] font-medium text-slate-500">{smdDecoded.system}</span>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-4">
                <svg viewBox="0 0 180 86" className="w-40 h-auto shrink-0" role="img" aria-label="SMD chip resistor">
                  <rect x="8" y="16" width="24" height="54" rx="4" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.5" />
                  <rect x="148" y="16" width="24" height="54" rx="4" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.5" />
                  <rect x="28" y="14" width="124" height="58" rx="3" fill="#0F172A" stroke="#334155" strokeWidth="1.5" />
                  <text
                    x="90"
                    y="51"
                    textAnchor="middle"
                    fill="#F8FAFC"
                    fontSize="24"
                    fontFamily="monospace"
                    fontWeight="bold"
                  >
                    {(smdCodeIn || '472').toUpperCase().slice(0, 5)}
                  </text>
                </svg>

                <div className="w-full space-y-2">
                  <label htmlFor="smd-res-code" className="block text-xs font-semibold text-slate-700">
                    Printed SMD Marking
                  </label>
                  <input
                    id="smd-res-code"
                    type="text"
                    value={smdCodeIn}
                    onChange={(e) => setSmdCodeIn(e.target.value)}
                    placeholder="472, 1002, 4R7, 01C"
                    className="w-full px-3 py-2 text-sm font-mono uppercase rounded-lg border border-slate-300 bg-white text-slate-900"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {['102', '472', '103', '4R7', '1002', '01C'].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setSmdCodeIn(preset)}
                        className={`px-2 py-1 text-[11px] font-mono rounded border ${
                          smdCodeIn.toUpperCase() === preset
                            ? 'bg-[#075985] text-white border-[#075985]'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-white border border-slate-200 space-y-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-2xl font-bold text-slate-900 tabular-nums">{smdDecoded.formatted}</span>
                  <span className="text-xs font-medium text-slate-500">{smdDecoded.toleranceHint}</span>
                </div>
                <p className="text-xs text-slate-600">{smdDecoded.explanation}</p>
              </div>
            </div>

            {/* Value -> Code */}
            <div className="lg:col-span-6 p-5 rounded-xl bg-[#F6F7F9] border border-slate-200 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#075985]">Value → Code</span>
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                  <ArrowLeftRight className="w-3 h-3" aria-hidden="true" />
                  3-Digit &amp; 4-Digit
                </span>
              </div>

              <div className="space-y-2">
                <label htmlFor="smd-res-val" className="block text-xs font-semibold text-slate-700">
                  Target Resistance (e.g. 220, 4.7k, 10k, 1M)
                </label>
                <input
                  id="smd-res-val"
                  type="text"
                  value={smdValIn}
                  onChange={(e) => setSmdValIn(e.target.value)}
                  placeholder="4.7k, 330, 10k, 0.22"
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 bg-white text-slate-900"
                />
                <div className="flex flex-wrap gap-1.5">
                  {['220', '330', '1k', '4.7k', '10k', '100k'].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setSmdValIn(v)}
                      className={`px-2 py-1 text-[11px] font-mono rounded border ${
                        smdValIn.toLowerCase() === v
                          ? 'bg-[#075985] text-white border-[#075985]'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-lg bg-white border border-slate-200">
                  <p className="text-[11px] text-slate-500">3-Digit SMD Code (±5%)</p>
                  <p className="text-2xl font-mono font-bold text-[#075985] mt-1">{smdEncoded.code3Digit}</p>
                </div>
                <div className="p-3.5 rounded-lg bg-white border border-slate-200">
                  <p className="text-[11px] text-slate-500">4-Digit SMD Code (±1%)</p>
                  <p className="text-2xl font-mono font-bold text-slate-900 mt-1">{smdEncoded.code4Digit}</p>
                </div>
              </div>

              <p className="text-xs text-slate-600">
                Target value: <strong>{smdEncoded.formatted}</strong>. Zero-ohm jumper links are marked <code className="font-mono">000</code>.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 2. TWO-WAY CAPACITOR CODE FINDER */}
      {activeCategory === 'capacitor' && (
        <div className="space-y-5">
          <div className="pb-4 border-b border-slate-200">
            <h3 className="text-lg font-bold text-slate-900">Two-Way Capacitor Code Finder</h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Convert ceramic, disc, film, or SMD capacitor markings into pF / nF / µF—or enter capacitance to find the code.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Code -> Value */}
            <div className="lg:col-span-6 p-5 rounded-xl bg-[#F6F7F9] border border-slate-200 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#075985]">Code → Capacitance</span>
                <span className="text-[11px] text-slate-500">Ceramic / Film / Disc</span>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-4">
                <svg viewBox="0 0 140 120" className="w-32 h-auto shrink-0" role="img" aria-label="Ceramic capacitor marking">
                  <line x1="50" y1="74" x2="50" y2="112" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
                  <line x1="90" y1="74" x2="90" y2="112" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
                  <circle cx="70" cy="48" r="36" fill="#EA580C" stroke="#9A3412" strokeWidth="2.5" />
                  <text
                    x="70"
                    y="54"
                    textAnchor="middle"
                    fill="#FFF7ED"
                    fontSize="18"
                    fontFamily="monospace"
                    fontWeight="bold"
                  >
                    {(capCodeIn || '104').toUpperCase().slice(0, 5)}
                  </text>
                </svg>

                <div className="w-full space-y-2">
                  <label htmlFor="cap-code-in" className="block text-xs font-semibold text-slate-700">
                    Printed Capacitor Marking
                  </label>
                  <input
                    id="cap-code-in"
                    type="text"
                    value={capCodeIn}
                    onChange={(e) => setCapCodeIn(e.target.value)}
                    placeholder="104, 104K, 220, 473, 4n7"
                    className="w-full px-3 py-2 text-sm font-mono uppercase rounded-lg border border-slate-300 bg-white text-slate-900"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {['220', '102', '103', '473', '104K', '105'].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setCapCodeIn(preset)}
                        className={`px-2 py-1 text-[11px] font-mono rounded border ${
                          capCodeIn.toUpperCase() === preset
                            ? 'bg-[#075985] text-white border-[#075985]'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-white border border-slate-200 space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xl font-bold text-slate-900 tabular-nums">{capDecoded.primaryText}</span>
                  <span className="text-xs font-medium text-slate-500">Tol: {capDecoded.toleranceText}</span>
                </div>
                {capDecoded.valid && (
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs font-mono tabular-nums">
                    <div>
                      <span className="text-slate-400 block text-[10px]">pF</span>
                      <span className="font-semibold text-slate-800">{capDecoded.pf.toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">nF</span>
                      <span className="font-semibold text-slate-800">{Number(capDecoded.nf.toFixed(4))}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">µF</span>
                      <span className="font-semibold text-slate-800">{Number(capDecoded.uf.toFixed(6))}</span>
                    </div>
                  </div>
                )}
                <p className="text-xs text-slate-600">{capDecoded.explanation}</p>
              </div>
            </div>

            {/* Value -> Code */}
            <div className="lg:col-span-6 p-5 rounded-xl bg-[#F6F7F9] border border-slate-200 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#075985]">Capacitance → Code</span>
                <span className="text-[11px] text-slate-500">Enter pF, nF, or uF</span>
              </div>

              <div className="space-y-2">
                <label htmlFor="cap-val-in" className="block text-xs font-semibold text-slate-700">
                  Target Capacitance (e.g. 22pF, 100nF, 0.1uF, 10uF)
                </label>
                <input
                  id="cap-val-in"
                  type="text"
                  value={capValIn}
                  onChange={(e) => setCapValIn(e.target.value)}
                  placeholder="100nF, 0.1uF, 22pF, 4.7uF"
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 bg-white text-slate-900"
                />
                <div className="flex flex-wrap gap-1.5">
                  {['22pF', '1nF', '10nF', '100nF', '1uF', '10uF'].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setCapValIn(v)}
                      className={`px-2 py-1 text-[11px] font-mono rounded border ${
                        capValIn.toLowerCase() === v.toLowerCase()
                          ? 'bg-[#075985] text-white border-[#075985]'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-lg bg-white border border-slate-200">
                  <p className="text-[11px] text-slate-500">3-Digit EIA Code</p>
                  <p className="text-2xl font-mono font-bold text-[#075985] mt-1">{capEncoded.code3Digit}</p>
                </div>
                <div className="p-3.5 rounded-lg bg-white border border-slate-200">
                  <p className="text-[11px] text-slate-500">Film / European Code</p>
                  <p className="text-2xl font-mono font-bold text-slate-900 mt-1">{capEncoded.shorthand}</p>
                </div>
              </div>

              <p className="text-xs text-slate-600">
                Tolerance letters after code: <strong>J</strong> = ±5%, <strong>K</strong> = ±10%, <strong>M</strong> = ±20%, <strong>Z</strong> = +80/-20%.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 3. TWO-WAY INDUCTOR CODE FINDER */}
      {activeCategory === 'inductor' && (
        <div className="space-y-5">
          <div className="pb-4 border-b border-slate-200">
            <h3 className="text-lg font-bold text-slate-900">Two-Way Inductor Code Finder</h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Decode 3-digit or R-notation markings on power inductors into microhenries (µH)—or find the SMD code for your target inductance.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 p-5 rounded-xl bg-[#F6F7F9] border border-slate-200 space-y-4">
              <span className="text-xs font-bold text-[#075985] block">Inductor Code → Microhenries (µH)</span>
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <svg viewBox="0 0 140 96" className="w-36 h-auto shrink-0" role="img" aria-label="SMD power inductor">
                  <rect x="16" y="16" width="108" height="64" rx="10" fill="#334155" stroke="#1E293B" strokeWidth="2" />
                  <circle cx="70" cy="48" r="24" fill="#475569" stroke="#64748B" strokeWidth="1.5" />
                  <text
                    x="70"
                    y="54"
                    textAnchor="middle"
                    fill="#F8FAFC"
                    fontSize="16"
                    fontFamily="monospace"
                    fontWeight="bold"
                  >
                    {(indCodeIn || '470').toUpperCase().slice(0, 5)}
                  </text>
                </svg>

                <div className="w-full space-y-2">
                  <label htmlFor="ind-code-in" className="block text-xs font-semibold text-slate-700">
                    Printed Inductor Code
                  </label>
                  <input
                    id="ind-code-in"
                    type="text"
                    value={indCodeIn}
                    onChange={(e) => setIndCodeIn(e.target.value)}
                    placeholder="100, 470, 101, 4R7"
                    className="w-full px-3 py-2 text-sm font-mono uppercase rounded-lg border border-slate-300 bg-white text-slate-900"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {['4R7', '100', '220', '470', '101', '102'].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setIndCodeIn(p)}
                        className={`px-2 py-1 text-[11px] font-mono rounded border ${
                          indCodeIn.toUpperCase() === p
                            ? 'bg-[#075985] text-white border-[#075985]'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-white border border-slate-200 space-y-1">
                <p className="text-2xl font-bold text-slate-900 tabular-nums">{indDecoded.formatted}</p>
                <p className="text-xs text-slate-600">{indDecoded.explanation}</p>
              </div>
            </div>

            <div className="lg:col-span-6 p-5 rounded-xl bg-[#F6F7F9] border border-slate-200 space-y-4">
              <span className="text-xs font-bold text-[#075985] block">Inductance Value → SMD Code</span>
              <div className="space-y-2">
                <label htmlFor="ind-val-in" className="block text-xs font-semibold text-slate-700">
                  Target Inductance (e.g. 4.7uH, 10uH, 47uH, 1mH)
                </label>
                <input
                  id="ind-val-in"
                  type="text"
                  value={indValIn}
                  onChange={(e) => setIndValIn(e.target.value)}
                  placeholder="47uH, 4.7uH, 100uH, 1mH"
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 bg-white text-slate-900"
                />
                <div className="flex flex-wrap gap-1.5">
                  {['4.7uH', '10uH', '22uH', '47uH', '100uH', '1mH'].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setIndValIn(v)}
                      className={`px-2 py-1 text-[11px] font-mono rounded border ${
                        indValIn.toLowerCase() === v.toLowerCase()
                          ? 'bg-[#075985] text-white border-[#075985]'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-[11px] text-slate-500">Printed SMD Code</p>
                  <p className="text-2xl font-mono font-bold text-[#075985] mt-1">{indEncoded.code3Digit}</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-slate-500">Value</p>
                  <p className="text-sm font-semibold text-slate-800 mt-1">{indEncoded.formatted}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. SEPARATE TRANSISTORS, REGULATORS, DIODES & COMMON ICS */}
      {isCatalogCategory && (
        <div className="space-y-5">
          <div className="pb-4 border-b border-slate-200">
            <h3 className="text-lg font-bold text-slate-900">{PART_CATEGORY_COPY[activeCategory].title}</h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{PART_CATEGORY_COPY[activeCategory].subtitle}</p>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-lg">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="text"
                value={partSearch}
                onChange={(e) => setPartSearch(e.target.value)}
                placeholder={PART_CATEGORY_COPY[activeCategory].placeholder}
                aria-label={PART_CATEGORY_COPY[activeCategory].title}
                className="w-full h-10 pl-9 pr-3 text-xs rounded-lg border border-slate-300 bg-[#F6F7F9] text-slate-900"
              />
            </div>

            {activeCategory === 'ics' ? (
              <div className="flex flex-wrap gap-1.5">
                {(['All', 'Timer & Analog IC', 'Logic & Shift IC', 'Motor & Relay Driver IC'] as const).map(
                  (filterName) => (
                    <button
                      key={filterName}
                      type="button"
                      onClick={() => setIcFilter(filterName)}
                      className={`px-2.5 py-1.5 text-xs font-semibold rounded-md border transition-colors ${
                        icFilter === filterName
                          ? 'bg-[#075985] text-white border-[#075985]'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-[#F6F7F9] hover:text-slate-900'
                      }`}
                    >
                      {filterName}
                    </button>
                  )
                )}
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {(['All', 'Normal (Through-Hole)', 'SMD'] as const).map((mountOption) => (
                  <button
                    key={mountOption}
                    type="button"
                    onClick={() => setMountFilter(mountOption)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors ${
                      mountFilter === mountOption
                        ? 'bg-[#075985] text-white border-[#075985]'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-[#F6F7F9] hover:text-slate-900'
                    }`}
                  >
                    {mountOption}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredParts.map((part) => (
              <div
                key={`${part.mount}-${part.marking}`}
                className="p-4 rounded-xl bg-[#F6F7F9] border border-slate-200 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="px-2 py-0.5 rounded bg-[#075985] text-white font-mono text-xs font-bold">
                      {part.marking}
                    </span>
                    <span className="text-xs font-bold text-slate-900">{part.partNumber}</span>
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 shrink-0">{part.packageName}</span>
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <p className="font-semibold text-[#075985] flex items-center gap-1 min-w-0">
                    <Cpu className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{part.category}</span>
                  </p>
                  <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600 font-medium shrink-0">
                    {part.mount === 'Normal (Through-Hole)' ? 'Through-Hole' : 'SMD'}
                  </span>
                </div>
                <p className="text-xs text-slate-700 font-mono leading-snug">{part.pinoutOrSpec}</p>
                <p className="text-xs text-slate-600 leading-snug">{part.commonUse}</p>
              </div>
            ))}
          </div>

          {filteredParts.length === 0 && (
            <p className="text-xs text-slate-500 py-4">
              No matching component found. {PART_CATEGORY_COPY[activeCategory].emptyHint}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
