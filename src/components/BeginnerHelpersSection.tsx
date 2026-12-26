import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  Cable,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Compass,
  Copy,
  Flame,
  Gauge,
  Grid3X3,
  Lightbulb,
  RotateCcw,
  Search,
  ShieldAlert,
  Sliders,
  ToggleLeft,
} from 'lucide-react';
import { useExperienceMode } from '../context/ExperienceModeContext';
import { useToolTabSync } from '../context/ToolFinderContext';
import {
  BATTERY_PICKS,
  BreadboardHotspot,
  calcKnobMap,
  evaluateLogicMatch,
  getBreadboardTip,
  getButtonModeSpec,
  pickSafeWire,
  SENSOR_GUIDES,
} from './beginnerHelpersMath';

type HelperToolId =
  | 'breadboard'
  | 'buttonwiring'
  | 'polarity'
  | 'knobmap'
  | 'logiccheck'
  | 'batterypick'
  | 'soldertip'
  | 'sensorpick'
  | 'wirepick'
  | 'smoketest';

const TOOL_ITEMS: Array<{
  id: HelperToolId;
  label: string;
  short: string;
  icon: React.ReactNode;
}> = [
  { id: 'breadboard', label: 'Breadboard Map', short: 'Tap any row or power rail to see what connects', icon: <Grid3X3 className="w-4 h-4" /> },
  { id: 'buttonwiring', label: 'Button Pull-Up', short: 'Test a button & copy INPUT_PULLUP code', icon: <ToggleLeft className="w-4 h-4" /> },
  { id: 'polarity', label: 'Plus & Minus Guide', short: 'Find LED, capacitor, diode & jack polarity', icon: <Lightbulb className="w-4 h-4" /> },
  { id: 'knobmap', label: 'Potentiometer Map', short: 'Turn knob to preview analogRead() & map()', icon: <Sliders className="w-4 h-4" /> },
  { id: 'logiccheck', label: '3.3V vs 5V Safety', short: 'Check if board & sensor can wire directly', icon: <ShieldAlert className="w-4 h-4" /> },
  { id: 'batterypick', label: 'Battery Picker', short: 'Why 9V dies fast vs AA, USB & Li-Ion packs', icon: <BatteryCharging className="w-4 h-4" /> },
  { id: 'soldertip', label: 'Soldering Heat Guide', short: 'Pick iron °C/°F & tip shape for your solder', icon: <Flame className="w-4 h-4" /> },
  { id: 'sensorpick', label: 'Which Sensor?', short: 'Pick the easiest beginner sensor for your goal', icon: <Compass className="w-4 h-4" /> },
  { id: 'wirepick', label: 'Wire Thickness Check', short: 'Check if thin Dupont jumper wires are safe', icon: <Cable className="w-4 h-4" /> },
  { id: 'smoketest', label: 'First Power Checklist', short: '6 quick checks before plugging in USB or battery', icon: <ClipboardCheck className="w-4 h-4" /> },
];

const SMOKE_STORAGE_KEY = 'aje_smoke_test_v1';
const SMOKE_CHECKS = [
  { id: 'c1', title: 'Red (+) and Black (-) wires are not swapped', detail: 'Double check battery and barrel jack polarity before plugging in.' },
  { id: 'c2', title: '5V power is NOT touching a 3.3V-only pin', detail: 'ESP32, Pico, and many OLED/SD modules need 3.3V unless labeled 5V tolerant.' },
  { id: 'c3', title: 'No bare wire strands or solder blobs touching neighbors', detail: 'Look sideways along header pins and under boards for accidental shorts.' },
  { id: 'c4', title: 'Board is sitting on wood/silicone, not metal', detail: 'Metal desks, pliers, or stray resistor legs can short pins underneath.' },
  { id: 'c5', title: 'All ground (-) wires connect together (Common GND)', detail: 'If using an external battery for motors/LEDs, link its (-) to board GND.' },
  { id: 'c6', title: 'Touch test ready for the first 3 seconds', detail: 'Power via USB first and unplug immediately if any chip feels hot.' },
];

function loadSmokeChecks(): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(SMOKE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export const BeginnerHelpersSection: React.FC = () => {
  const { isPro } = useExperienceMode();
  const [activeId, setActiveId] = useState<HelperToolId>('breadboard');
  useToolTabSync('beginner-helpers', setActiveId);
  const [filter, setFilter] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copySnippet = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((p) => (p === key ? null : p)), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const filteredTools = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return TOOL_ITEMS;
    return TOOL_ITEMS.filter(
      (t) => t.label.toLowerCase().includes(q) || t.short.toLowerCase().includes(q)
    );
  }, [filter]);

  const activeIndex = TOOL_ITEMS.findIndex((t) => t.id === activeId);
  const activeMeta = TOOL_ITEMS[activeIndex] ?? TOOL_ITEMS[0];

  // 1. Breadboard Map
  const [bbSpot, setBbSpot] = useState<BreadboardHotspot['kind']>('row-top');
  const [bbCol, setBbCol] = useState<number>(4);

  // 2. Button Pull-Up Simulator
  const [btnMode, setBtnMode] = useState<'pullup' | 'pulldown'>('pullup');
  const [btnPressed, setBtnPressed] = useState(false);
  const btnSpec = useMemo(() => getButtonModeSpec(btnMode), [btnMode]);
  const currentPinState = btnMode === 'pullup' ? (btnPressed ? 'LOW (0)' : 'HIGH (1)') : btnPressed ? 'HIGH (1)' : 'LOW (0)';

  // 3. Plus & Minus Polarity Guide
  const [polarityPart, setPolarityPart] = useState<'led' | 'cap' | 'diode' | 'jack'>('led');

  // 4. Potentiometer Map
  const [knobPct, setKnobPct] = useState(40);
  const [knobVref, setKnobVref] = useState<3.3 | 5>(5);
  const [knobTarget, setKnobTarget] = useState<'servo' | 'brightness' | 'percent'>('servo');
  const knobRes = useMemo(() => calcKnobMap(knobPct, knobVref), [knobPct, knobVref]);
  const knobMax = knobVref === 5 ? 1023 : 4095;
  const knobTargetRange = knobTarget === 'servo' ? '0, 180' : knobTarget === 'brightness' ? '0, 255' : '0, 100';
  const knobCode = `int raw = analogRead(A0);\nint outVal = map(raw, 0, ${knobMax}, ${knobTargetRange});`;

  // 5. 3.3V vs 5V Safety
  const [boardV, setBoardV] = useState<3.3 | 5>(3.3);
  const [partV, setPartV] = useState<3.3 | 5>(5);
  const [sigDir, setSigDir] = useState<'board-to-part' | 'part-to-board' | 'bidirectional'>('part-to-board');
  const logicRes = useMemo(() => evaluateLogicMatch(boardV, partV, sigDir), [boardV, partV, sigDir]);

  // 6. Battery Picker
  const [batId, setBatId] = useState<'led-badge' | 'uno-sensor' | 'esp-wifi' | 'robot-car'>('esp-wifi');
  const batPick = BATTERY_PICKS.find((b) => b.id === batId) ?? BATTERY_PICKS[2];

  // 7. Soldering Heat Guide
  const [solderAlloy, setSolderAlloy] = useState<'leaded' | 'leadfree'>('leaded');
  const [jointSize, setJointSize] = useState<'small' | 'medium' | 'heavy'>('medium');
  const solderTempC =
    (solderAlloy === 'leaded' ? 315 : 355) + (jointSize === 'small' ? -15 : jointSize === 'heavy' ? 25 : 0);
  const solderTempF = Math.round((solderTempC * 9) / 5 + 32);
  const solderTipName =
    jointSize === 'small'
      ? 'Fine Conical or 1.2 mm Bevel'
      : jointSize === 'medium'
      ? '2.4 mm Chisel Tip (Best all-rounder)'
      : '3.2–4.0 mm Wide Chisel Tip';

  // 8. Sensor Chooser
  const [sensorId, setSensorId] = useState<'distance' | 'temp' | 'light' | 'motion' | 'tilt' | 'soil'>('distance');
  const sensorGuide = SENSOR_GUIDES.find((s) => s.id === sensorId) ?? SENSOR_GUIDES[0];

  // 9. Wire Thickness Check
  const [wireAmps, setWireAmps] = useState<number>(0.3);
  const wireRes = useMemo(() => pickSafeWire(wireAmps), [wireAmps]);

  // 10. First Power Checklist
  const [smokeDone, setSmokeDone] = useState<Record<string, boolean>>(loadSmokeChecks);
  useEffect(() => {
    try {
      window.localStorage.setItem(SMOKE_STORAGE_KEY, JSON.stringify(smokeDone));
    } catch {
      // ignore storage errors
    }
  }, [smokeDone]);
  const smokeCheckedCount = SMOKE_CHECKS.filter((c) => smokeDone[c.id]).length;

  if (isPro) {
    return null;
  }

  return (
    <section id="beginner-helpers" className="py-16 lg:py-20 bg-white border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#075985]">
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Beginner Friendly · Section 7: Everyday Wiring &amp; Setup Helpers</span>
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2328] tracking-tight text-balance">
              Hands-On Wiring &amp; First-Build Helpers
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Visual breadboard maps, button testers, polarity finders, and safe power checks — built so nothing smokes on your first build.
            </p>
          </div>
          <div className="relative w-full md:w-64 shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Find a helper..."
              aria-label="Filter beginner helpers"
              className="w-full rounded-xl border border-slate-300 bg-white pl-8 pr-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#075985]"
            />
          </div>
        </div>

        {/* Spaced Single-Line Selector Tabs */}
        <div className="flex flex-wrap items-center gap-3" role="tablist" aria-label="Beginner everyday wiring helpers">
          {filteredTools.map((tool) => {
            const active = tool.id === activeId;
            return (
              <button
                key={tool.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveId(tool.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#075985] text-white border-[#075985]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-[#075985]/40'
                }`}
              >
                {tool.icon}
                <span>{tool.label}</span>
              </button>
            );
          })}
          {filteredTools.length === 0 && (
            <p className="text-xs text-slate-500">No helpers match "{filter}". Clear search to show all 10 tools.</p>
          )}
        </div>

        {/* Active Tool Panel */}
        <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/80">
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
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-[#075985]/40 whitespace-nowrap"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveId(TOOL_ITEMS[(activeIndex + 1) % TOOL_ITEMS.length].id)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-[#075985]/40 whitespace-nowrap"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* 1. Breadboard Map */}
          {activeId === 'breadboard' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-start">
              <div className="space-y-4">
                <p className="text-xs text-slate-600">
                  Click any power rail or numbered column on this breadboard to highlight which holes are wired together underneath the plastic.
                </p>
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 overflow-x-auto">
                  {/* Top Power Rail */}
                  <button
                    type="button"
                    onClick={() => setBbSpot('top-rail')}
                    className={`w-full rounded-lg border px-3 py-2 flex items-center justify-between transition-colors ${
                      bbSpot === 'top-rail'
                        ? 'bg-sky-50 border-[#075985] ring-2 ring-[#075985]/20'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-[11px] font-bold text-rose-600">+ Top Rail (Horizontal)</span>
                    <div className="flex items-center gap-2">
                      {Array.from({ length: 10 }).map((_, idx) => (
                        <span
                          key={idx}
                          className={`w-2.5 h-2.5 rounded-sm ${bbSpot === 'top-rail' ? 'bg-[#075985]' : 'bg-slate-400'}`}
                        />
                      ))}
                    </div>
                  </button>

                  {/* Columns A-E & F-J */}
                  <div className="grid grid-cols-10 gap-1.5 py-1">
                    {Array.from({ length: 10 }).map((_, idx) => {
                      const colNum = idx + 1;
                      const topActive = bbSpot === 'row-top' && bbCol === colNum;
                      const bottomActive = bbSpot === 'row-bottom' && bbCol === colNum;
                      return (
                        <div key={colNum} className="flex flex-col items-center gap-1.5">
                          <span className="text-[10px] font-mono tabular-nums text-slate-500">{colNum}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setBbSpot('row-top');
                              setBbCol(colNum);
                            }}
                            title={`Column ${colNum} Top (A–E)`}
                            className={`w-full py-1.5 rounded border flex flex-col items-center gap-1 transition-colors ${
                              topActive
                                ? 'bg-sky-100 border-[#075985]'
                                : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            {[0, 1, 2, 3].map((h) => (
                              <span key={h} className={`w-2 h-2 rounded-xs ${topActive ? 'bg-[#075985]' : 'bg-slate-500'}`} />
                            ))}
                          </button>

                          <button
                            type="button"
                            onClick={() => setBbSpot('gap')}
                            title="Center Valley Gap"
                            className={`w-full h-2.5 rounded-xs transition-colors ${
                              bbSpot === 'gap' ? 'bg-amber-400' : 'bg-slate-200 hover:bg-slate-300'
                            }`}
                          />

                          <button
                            type="button"
                            onClick={() => {
                              setBbSpot('row-bottom');
                              setBbCol(colNum);
                            }}
                            title={`Column ${colNum} Bottom (F–J)`}
                            className={`w-full py-1.5 rounded border flex flex-col items-center gap-1 transition-colors ${
                              bottomActive
                                ? 'bg-emerald-100 border-emerald-600'
                                : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            {[0, 1, 2, 3].map((h) => (
                              <span key={h} className={`w-2 h-2 rounded-xs ${bottomActive ? 'bg-emerald-600' : 'bg-slate-500'}`} />
                            ))}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Bottom Power Rail */}
                  <button
                    type="button"
                    onClick={() => setBbSpot('bottom-rail')}
                    className={`w-full rounded-lg border px-3 py-2 flex items-center justify-between transition-colors ${
                      bbSpot === 'bottom-rail'
                        ? 'bg-sky-50 border-[#075985] ring-2 ring-[#075985]/20'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-[11px] font-bold text-sky-700">- Bottom Rail (Horizontal)</span>
                    <div className="flex items-center gap-2">
                      {Array.from({ length: 10 }).map((_, idx) => (
                        <span
                          key={idx}
                          className={`w-2.5 h-2.5 rounded-sm ${bbSpot === 'bottom-rail' ? 'bg-[#075985]' : 'bg-slate-400'}`}
                        />
                      ))}
                    </div>
                  </button>
                </div>
              </div>

              <div className="space-y-3.5">
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                  <p className="text-xs font-bold text-[#075985]">
                    {bbSpot === 'top-rail' && 'Selected: Top Horizontal Rail'}
                    {bbSpot === 'bottom-rail' && 'Selected: Bottom Horizontal Rail'}
                    {bbSpot === 'row-top' && `Selected: Top Column ${bbCol} (Holes A–E)`}
                    {bbSpot === 'row-bottom' && `Selected: Bottom Column ${bbCol} (Holes F–J)`}
                    {bbSpot === 'gap' && 'Selected: Center IC Valley'}
                  </p>
                  <p className="text-sm text-slate-800">{getBreadboardTip(bbSpot)}</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700">Golden Beginner Rule</p>
                  <p className="text-xs text-slate-600">
                    Never put both legs of an LED or resistor into the same vertical 5-hole group — that connects the two legs together and bypasses the part!
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 2. Button Pull-Up */}
          {activeId === 'buttonwiring' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-start">
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setBtnMode('pullup')}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap ${
                      btnMode === 'pullup'
                        ? 'bg-[#075985] text-white border-[#075985]'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    Internal Pull-Up (Recommended)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBtnMode('pulldown')}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap ${
                      btnMode === 'pulldown'
                        ? 'bg-[#075985] text-white border-[#075985]'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    External 10kΩ Pull-Down
                  </button>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col items-center gap-4">
                  <button
                    type="button"
                    onMouseDown={() => setBtnPressed(true)}
                    onMouseUp={() => setBtnPressed(false)}
                    onMouseLeave={() => setBtnPressed(false)}
                    onClick={() => setBtnPressed((v) => !v)}
                    className={`px-6 py-3 rounded-xl font-bold text-sm border transition-transform active:scale-95 ${
                      btnPressed
                        ? 'bg-emerald-600 text-white border-emerald-700'
                        : 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    {btnPressed ? 'Button PRESSED (Tap to Release)' : 'Tap / Hold Virtual Push Button'}
                  </button>
                  <div className="w-full grid grid-cols-2 gap-3 text-center">
                    <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                      <p className="text-[11px] font-semibold text-slate-500">digitalRead(2) Now</p>
                      <p className="text-lg font-bold font-mono tabular-nums text-[#075985] mt-0.5">{currentPinState}</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                      <p className="text-[11px] font-semibold text-slate-500">Extra Resistor</p>
                      <p className="text-sm font-bold text-slate-900 mt-1">{btnMode === 'pullup' ? 'None Needed' : '10 kΩ to GND'}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3.5">
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1.5">
                  <p className="text-xs font-semibold text-slate-500">How to Wire It</p>
                  <p className="text-sm font-bold text-slate-900">{btnSpec.wiringSummary}</p>
                  <p className="text-xs text-slate-600">{btnSpec.partsNeeded}</p>
                </div>
                <div className="bg-slate-900 text-slate-100 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-300">Ready-to-Paste Arduino Code</span>
                    <button
                      type="button"
                      onClick={() => copySnippet('btn', btnSpec.arduinoSnippet)}
                      className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-700"
                    >
                      {copiedKey === 'btn' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === 'btn' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="text-xs font-mono text-sky-200 overflow-x-auto">{btnSpec.arduinoSnippet}</pre>
                </div>
              </div>
            </div>
          )}

          {/* 3. Plus & Minus Polarity Guide */}
          {activeId === 'polarity' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-start">
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'led', label: 'LED Light' },
                      { id: 'cap', label: 'Barrel Capacitor' },
                      { id: 'diode', label: '1N4007 Diode' },
                      { id: 'jack', label: 'DC Barrel Plug' },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPolarityPart(p.id)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap ${
                        polarityPart === p.id
                          ? 'bg-[#075985] text-white border-[#075985]'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-center">
                  {polarityPart === 'led' && (
                    <svg viewBox="0 0 260 130" className="w-full max-w-[260px] h-32" role="img" aria-label="LED polarity diagram">
                      <rect x="95" y="18" width="70" height="48" rx="22" fill="#EF4444" fillOpacity="0.85" stroke="#B91C1C" strokeWidth="2" />
                      <rect x="88" y="60" width="84" height="10" rx="3" fill="#DC2626" />
                      <line x1="114" y1="70" x2="114" y2="118" stroke="#475569" strokeWidth="4" />
                      <line x1="146" y1="70" x2="146" y2="104" stroke="#475569" strokeWidth="4" />
                      <text x="64" y="116" className="fill-rose-700 text-[11px] font-bold">+ Long Leg</text>
                      <text x="155" y="102" className="fill-slate-700 text-[11px] font-bold">− Short / Flat</text>
                    </svg>
                  )}
                  {polarityPart === 'cap' && (
                    <svg viewBox="0 0 260 130" className="w-full max-w-[260px] h-32" role="img" aria-label="Electrolytic capacitor polarity diagram">
                      <rect x="92" y="16" width="76" height="58" rx="8" fill="#1E293B" />
                      <rect x="142" y="16" width="22" height="58" rx="4" fill="#CBD5E1" />
                      <text x="148" y="50" className="fill-slate-900 text-[14px] font-bold">−</text>
                      <line x1="112" y1="74" x2="112" y2="118" stroke="#475569" strokeWidth="4" />
                      <line x1="148" y1="74" x2="148" y2="104" stroke="#475569" strokeWidth="4" />
                      <text x="60" y="116" className="fill-rose-700 text-[11px] font-bold">+ Long Leg</text>
                      <text x="156" y="102" className="fill-slate-700 text-[11px] font-bold">− White Stripe</text>
                    </svg>
                  )}
                  {polarityPart === 'diode' && (
                    <svg viewBox="0 0 260 130" className="w-full max-w-[260px] h-32" role="img" aria-label="Diode polarity diagram">
                      <line x1="26" y1="65" x2="80" y2="65" stroke="#475569" strokeWidth="4" />
                      <rect x="80" y="45" width="100" height="40" rx="6" fill="#0F172A" />
                      <rect x="154" y="45" width="18" height="40" fill="#E2E8F0" />
                      <line x1="180" y1="65" x2="234" y2="65" stroke="#475569" strokeWidth="4" />
                      <text x="34" y="42" className="fill-rose-700 text-[11px] font-bold">Anode (+)</text>
                      <text x="144" y="34" className="fill-slate-700 text-[11px] font-bold">Silver Band (−)</text>
                    </svg>
                  )}
                  {polarityPart === 'jack' && (
                    <svg viewBox="0 0 260 130" className="w-full max-w-[260px] h-32" role="img" aria-label="DC barrel jack center positive symbol">
                      <circle cx="130" cy="65" r="24" fill="none" stroke="#0F172A" strokeWidth="5" strokeDasharray="115 40" />
                      <circle cx="130" cy="65" r="8" fill="#DC2626" />
                      <line x1="138" y1="65" x2="188" y2="65" stroke="#DC2626" strokeWidth="3" />
                      <line x1="72" y1="65" x2="106" y2="65" stroke="#0F172A" strokeWidth="3" />
                      <text x="48" y="69" className="fill-slate-900 text-[14px] font-bold">−</text>
                      <text x="194" y="69" className="fill-rose-600 text-[14px] font-bold">+</text>
                    </svg>
                  )}
                </div>
              </div>

              <div className="space-y-3.5">
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1.5">
                  <p className="text-xs font-semibold text-slate-500">How to Tell + and −</p>
                  <p className="text-sm font-bold text-slate-900">
                    {polarityPart === 'led' && 'Long leg is Plus (+ Anode). Short leg near the flat rim edge is Minus (− Cathode).'}
                    {polarityPart === 'cap' && 'The big printed stripe with minus signs points directly to the Minus (−) leg.'}
                    {polarityPart === 'diode' && 'Current flows toward the silver/white painted ring (− Cathode).'}
                    {polarityPart === 'jack' && 'Almost all Arduino adapters are Center Positive (+ inside hole, − outer metal sleeve).'}
                  </p>
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-1">
                  <p className="text-xs font-bold text-amber-900 inline-flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>What happens if wired backwards?</span>
                  </p>
                  <p className="text-xs text-amber-900">
                    {polarityPart === 'led' && 'An LED won’t break at 5V, it simply refuses to light up — flip it around!'}
                    {polarityPart === 'cap' && 'Electrolytic capacitors can swell, hiss, or pop if reversed for more than a few seconds.'}
                    {polarityPart === 'diode' && 'A reversed diode blocks power cleanly (if used in series) or shorts your supply if placed across + and −.'}
                    {polarityPart === 'jack' && 'Center-negative plugs (like some guitar pedals) can fry boards without a protection diode.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 4. Potentiometer Map */}
          {activeId === 'knobmap' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-start">
              <div className="space-y-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <label htmlFor="knob-slider" className="text-xs font-semibold text-slate-700">
                      Turn Virtual Knob: <span className="font-mono tabular-nums text-[#075985]">{knobRes.percent}%</span>
                    </label>
                    <div className="flex gap-1.5">
                      {([5, 3.3] as const).map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setKnobVref(v)}
                          className={`px-2.5 py-1 rounded-md text-xs font-semibold border ${
                            knobVref === v ? 'bg-[#075985] text-white border-[#075985]' : 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          {v}V Board
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    id="knob-slider"
                    type="range"
                    min={0}
                    max={100}
                    value={knobPct}
                    onChange={(e) => setKnobPct(Number(e.target.value))}
                    className="w-full accent-[#075985]"
                  />
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'servo', label: 'Map to Servo (0–180°)' },
                        { id: 'brightness', label: 'Map to LED (0–255)' },
                        { id: 'percent', label: 'Map to 0–100%' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setKnobTarget(m.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap ${
                          knobTarget === m.id
                            ? 'bg-[#075985] text-white border-[#075985]'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-3.5">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                    <p className="text-[11px] font-semibold text-slate-500">Middle Pin Voltage</p>
                    <p className="text-xl font-bold font-mono tabular-nums text-[#075985] mt-1">{knobRes.volts} V</p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                    <p className="text-[11px] font-semibold text-slate-500">analogRead(A0)</p>
                    <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                      {knobVref === 5 ? knobRes.adc10 : knobRes.adc12}
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-3.5 col-span-2 sm:col-span-1">
                    <p className="text-[11px] font-semibold text-slate-500">Mapped Output</p>
                    <p className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
                      {knobTarget === 'servo' ? `${knobRes.servoDeg}°` : knobTarget === 'brightness' ? knobRes.pwmByte : `${knobRes.percent}%`}
                    </p>
                  </div>
                </div>
                <div className="bg-slate-900 text-slate-100 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-300">Arduino map() Snippet</span>
                    <button
                      type="button"
                      onClick={() => copySnippet('knob', knobCode)}
                      className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-700"
                    >
                      {copiedKey === 'knob' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === 'knob' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="text-xs font-mono text-sky-200 overflow-x-auto">{knobCode}</pre>
                </div>
              </div>
            </div>
          )}

          {/* 5. 3.3V vs 5V Safety */}
          {activeId === 'logiccheck' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-start">
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-semibold text-slate-700 mb-2">Your Microcontroller Board</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setBoardV(3.3)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap ${
                        boardV === 3.3 ? 'bg-[#075985] text-white border-[#075985]' : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      3.3V (ESP32 / ESP8266 / Pico)
                    </button>
                    <button
                      type="button"
                      onClick={() => setBoardV(5)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap ${
                        boardV === 5 ? 'bg-[#075985] text-white border-[#075985]' : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      5V (Arduino Uno / Nano / Mega)
                    </button>
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-700 mb-2">Your Sensor or Module Signal Voltage</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setPartV(3.3)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap ${
                        partV === 3.3 ? 'bg-[#075985] text-white border-[#075985]' : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      3.3V Part (OLED / SD / BME280)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPartV(5)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap ${
                        partV === 5 ? 'bg-[#075985] text-white border-[#075985]' : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      5V Part (HC-SR04 / NeoPixel / Relay)
                    </button>
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-700 mb-2">Signal Direction</p>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'part-to-board', label: 'Sensor → Board (Input)' },
                        { id: 'board-to-part', label: 'Board → Part (Output)' },
                        { id: 'bidirectional', label: 'Two-Way (I²C / UART)' },
                      ] as const
                    ).map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setSigDir(d.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap ${
                          sigDir === d.id ? 'bg-[#075985] text-white border-[#075985]' : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-3.5">
                <div
                  className={`rounded-xl border p-4 space-y-2 ${
                    logicRes.status === 'safe'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : logicRes.status === 'divider'
                      ? 'bg-rose-50 border-rose-200 text-rose-950'
                      : 'bg-amber-50 border-amber-200 text-amber-950'
                  }`}
                >
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold">
                    {logicRes.status === 'safe' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-rose-700" aria-hidden="true" />
                    )}
                    <span>{logicRes.badge}</span>
                  </p>
                  <p className="text-sm font-semibold">{logicRes.summary}</p>
                  <p className="text-xs opacity-90">{logicRes.action}</p>
                </div>
              </div>
            </div>
          )}

          {/* 6. Battery Picker */}
          {activeId === 'batterypick' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-start">
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-slate-700">What are you building?</p>
                <div className="flex flex-col gap-2">
                  {BATTERY_PICKS.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setBatId(b.id)}
                      className={`text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold transition-colors ${
                        batId === b.id
                          ? 'bg-[#075985] text-white border-[#075985]'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-[#075985]/40'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3.5">
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
                  <p className="text-xs font-semibold text-emerald-700">Best Battery Choice</p>
                  <p className="text-base font-bold text-slate-900">{batPick.recommended}</p>
                  <p className="text-xs text-slate-600">{batPick.why}</p>
                </div>
                <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 space-y-1">
                  <p className="text-xs font-bold text-rose-800 inline-flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Avoid This Common Trap</span>
                  </p>
                  <p className="text-xs text-rose-900">{batPick.avoid}</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">Typical Runtime</span>
                  <span className="text-sm font-bold font-mono text-[#075985]">{batPick.estRuntime}</span>
                </div>
              </div>
            </div>
          )}

          {/* 7. Soldering Heat Guide */}
          {activeId === 'soldertip' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-start">
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-semibold text-slate-700 mb-2">Solder Wire Type</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setSolderAlloy('leaded')}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap ${
                        solderAlloy === 'leaded' ? 'bg-[#075985] text-white border-[#075985]' : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      Leaded 60/40 or 63/37 (Easiest)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSolderAlloy('leadfree')}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap ${
                        solderAlloy === 'leadfree' ? 'bg-[#075985] text-white border-[#075985]' : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      Lead-Free SAC305
                    </button>
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-700 mb-2">What Are You Soldering?</p>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'small', label: 'Tiny Pads / Fine Pins' },
                        { id: 'medium', label: 'Normal Header Pins / Resistors' },
                        { id: 'heavy', label: 'Thick Battery Wires / XT60' },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setJointSize(s.id)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap ${
                          jointSize === s.id ? 'bg-[#075985] text-white border-[#075985]' : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="bg-white border border-slate-200 rounded-xl p-4">
                    <p className="text-xs font-semibold text-slate-500">Recommended Iron Temp</p>
                    <p className="text-2xl font-bold font-mono tabular-nums text-[#075985] mt-1">{solderTempC} °C</p>
                    <p className="text-xs text-slate-500 font-mono tabular-nums">({solderTempF} °F)</p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-4">
                    <p className="text-xs font-semibold text-slate-500">Best Tip Shape</p>
                    <p className="text-sm font-bold text-slate-900 mt-1">{solderTipName}</p>
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
                  <p className="text-xs font-semibold text-slate-700">3-Second Technique</p>
                  <p className="text-xs text-slate-600">
                    1) Touch iron tip to BOTH the metal pad and wire leg for 1.5s · 2) Feed solder onto the warm pad (not the iron) · 3) Pull solder away, then lift iron. Joint should look shiny, like a small volcano.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 8. Sensor Chooser */}
          {activeId === 'sensorpick' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-start">
              <div className="flex flex-wrap gap-2">
                {SENSOR_GUIDES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSensorId(s.id)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap ${
                      sensorId === s.id ? 'bg-[#075985] text-white border-[#075985]' : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    {s.goal}
                  </button>
                ))}
              </div>

              <div className="space-y-3.5">
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                  <p className="text-xs font-semibold text-slate-500">Recommended Part</p>
                  <p className="text-lg font-bold text-[#075985]">{sensorGuide.bestPart}</p>
                  <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                    <div>
                      <span className="text-slate-500 font-semibold">Power:</span>{' '}
                      <span className="font-mono text-slate-900">{sensorGuide.voltage}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 font-semibold">Pins:</span>{' '}
                      <span className="font-mono text-slate-900">{sensorGuide.pins}</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-700">
                    <span className="font-semibold">Code / Library:</span> {sensorGuide.library}
                  </p>
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5">
                  <p className="text-xs font-bold text-amber-900">Watch Out For:</p>
                  <p className="text-xs text-amber-900 mt-0.5">{sensorGuide.pitfall}</p>
                </div>
              </div>
            </div>
          )}

          {/* 9. Wire Thickness Check */}
          {activeId === 'wirepick' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-start">
              <div className="space-y-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <label htmlFor="wire-amps" className="text-xs font-semibold text-slate-700">
                      How much current does your part draw?
                    </label>
                    <span className="text-sm font-bold font-mono tabular-nums text-[#075985]">{wireAmps.toFixed(1)} A</span>
                  </div>
                  <input
                    id="wire-amps"
                    type="range"
                    min={0.1}
                    max={5}
                    step={0.1}
                    value={wireAmps}
                    onChange={(e) => setWireAmps(Number(e.target.value))}
                    className="w-full accent-[#075985]"
                  />
                  <div className="flex flex-wrap gap-2">
                    {[
                      { label: 'LED / Sensor (0.1A)', a: 0.1 },
                      { label: 'Wi-Fi / Relay (0.4A)', a: 0.4 },
                      { label: '1 Servo (1.0A)', a: 1.0 },
                      { label: 'Motor / Strip (2.5A)', a: 2.5 },
                      { label: 'Heater / High Power (4.5A)', a: 4.5 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setWireAmps(preset.a)}
                        className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:border-[#075985]/40"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-3.5">
                <div
                  className={`rounded-xl border p-4 space-y-1.5 ${
                    wireRes.dupontSafe ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'
                  }`}
                >
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    {wireRes.dupontSafe ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    ) : (
                      <Gauge className="w-4 h-4 text-amber-800" aria-hidden="true" />
                    )}
                    <span>{wireRes.dupontSafe ? 'Standard Breadboard Wires Safe' : 'Too Thin for Dupont Jumpers'}</span>
                  </p>
                  <p className="text-base font-bold text-slate-900">{wireRes.safeWire}</p>
                  <p className="text-xs text-slate-700">{wireRes.reason}</p>
                </div>
              </div>
            </div>
          )}

          {/* 10. First Power Checklist */}
          {activeId === 'smoketest' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-sm font-bold text-slate-900">
                    Ready Check: <span className="font-mono tabular-nums text-[#075985]">{smokeCheckedCount}/{SMOKE_CHECKS.length}</span> verified
                  </p>
                  <p className="text-xs text-slate-600">
                    {smokeCheckedCount === SMOKE_CHECKS.length
                      ? 'All checks passed — safe to plug in USB power!'
                      : 'Tap each box below as you inspect your breadboard.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSmokeDone({})}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-[#075985]/40"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset Checklist</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {SMOKE_CHECKS.map((item) => {
                  const checked = Boolean(smokeDone[item.id]);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSmokeDone((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                      className={`text-left rounded-xl border p-4 flex items-start gap-3 transition-colors ${
                        checked ? 'bg-emerald-50 border-emerald-300' : 'bg-white border-slate-200 hover:border-[#075985]/40'
                      }`}
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                          checked ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-slate-300'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                      </span>
                      <div className="space-y-0.5">
                        <p className="text-xs sm:text-sm font-bold text-slate-900">{item.title}</p>
                        <p className="text-xs text-slate-600">{item.detail}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
