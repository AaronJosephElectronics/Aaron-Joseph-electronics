import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Cog,
  Copy,
  Flame,
  Gauge,
  Lightbulb,
  Music,
  Palette,
  Power,
  Search,
  Sparkles,
  Volume2,
  Zap,
} from 'lucide-react';
import { useExperienceMode } from '../context/ExperienceModeContext';
import { useToolTabSync } from '../context/ToolFinderContext';
import { formatOhms, getResistorKitSnap } from './proToolsMath';
import {
  angleToPulseUs,
  BUZZER_NOTES,
  calcMotorGear,
  calcSimpleDb,
  calcSimpleHeater,
  calcSimpleLedArray,
  calcSimpleSwitch,
  calcSpeakers,
  calcStepper,
  hexToRgb,
  LED_COLORS,
} from './beginnerMediaToolsMath';

type MediaToolId =
  | 'ledgrid'
  | 'rgb'
  | 'speaker'
  | 'buzzer'
  | 'db'
  | 'stepper'
  | 'servo'
  | 'gear'
  | 'switch'
  | 'heater';

const TOOL_ITEMS: Array<{
  id: MediaToolId;
  label: string;
  short: string;
  icon: React.ReactNode;
}> = [
  { id: 'ledgrid', label: 'LED Row Helper', short: 'How many LEDs + resistor value', icon: <Lightbulb className="w-4 h-4" /> },
  { id: 'rgb', label: 'RGB Color Picker', short: 'Pick color → copy Arduino PWM code', icon: <Palette className="w-4 h-4" /> },
  { id: 'speaker', label: 'Speaker Ohms', short: 'Series vs parallel safe check', icon: <Volume2 className="w-4 h-4" /> },
  { id: 'buzzer', label: 'Buzzer Piano', short: 'Tap keys to hear & copy tone()', icon: <Music className="w-4 h-4" /> },
  { id: 'db', label: 'Volume (dB) Helper', short: 'See how much louder it gets', icon: <Zap className="w-4 h-4" /> },
  { id: 'stepper', label: 'Stepper Speed', short: 'Steps/sec & delay microseconds', icon: <Cog className="w-4 h-4" /> },
  { id: 'servo', label: 'Servo Angle Arm', short: 'Drag 0°–180° & copy servo code', icon: <Gauge className="w-4 h-4" /> },
  { id: 'gear', label: 'DC Motor Gears', short: 'Wheel speed & torque multiplier', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'switch', label: 'Relay / Transistor', short: 'Find which part turns it ON', icon: <Power className="w-4 h-4" /> },
  { id: 'heater', label: 'Heater Wire', short: 'Ohms & amps for heating coils', icon: <Flame className="w-4 h-4" /> },
];

const RGB_SWATCHES = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#06B6D4', '#3B82F6', '#A855F7', '#EC4899', '#FFFFFF'];

export const BeginnerMediaMotorsSection: React.FC = () => {
  const { isPro } = useExperienceMode();
  const [activeId, setActiveId] = useState<MediaToolId>('ledgrid');
  useToolTabSync('leds-motors-tools', setActiveId);
  const [filter, setFilter] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const copySnippet = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((p) => (p === key ? null : p)), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const playNote = (freq: number) => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.26);
    } catch {
      // ignore audio errors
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

  // 1. LED Grid
  const [ledSupplyV, setLedSupplyV] = useState(5);
  const [ledColorId, setLedColorId] = useState('red');
  const [ledCount, setLedCount] = useState(6);
  const ledColor = LED_COLORS.find((c) => c.id === ledColorId) ?? LED_COLORS[0];
  const ledRes = useMemo(
    () => calcSimpleLedArray({ supplyV: ledSupplyV, ledVf: ledColor.vf, ledMa: 20, count: ledCount }),
    [ledSupplyV, ledColor.vf, ledCount]
  );

  // 2. RGB Picker
  const [rgbHex, setRgbHex] = useState('#075985');
  const rgbVal = useMemo(() => hexToRgb(rgbHex), [rgbHex]);
  const rgbCode = `analogWrite(R_PIN, ${rgbVal.r});\nanalogWrite(G_PIN, ${rgbVal.g});\nanalogWrite(B_PIN, ${rgbVal.b});`;

  // 3. Speaker Ohms
  const [spkOhms, setSpkOhms] = useState(8);
  const [spkCount, setSpkCount] = useState<2 | 4>(2);
  const [spkWire, setSpkWire] = useState<'series' | 'parallel'>('parallel');
  const spkRes = useMemo(() => calcSpeakers({ ohmsEach: spkOhms, count: spkCount, wiring: spkWire }), [spkOhms, spkCount, spkWire]);

  // 4. Buzzer
  const [lastNote, setLastNote] = useState(BUZZER_NOTES[5]); // A4
  const buzzerCode = `tone(BUZZER_PIN, ${lastNote.freq}, 250); // Note ${lastNote.note}`;

  // 5. Simple dB
  const [dbRatio, setDbRatio] = useState(2);
  const dbRes = useMemo(() => calcSimpleDb(dbRatio), [dbRatio]);

  // 6. Stepper
  const [stSteps, setStSteps] = useState(200);
  const [stMicro, setStMicro] = useState(1);
  const [stRpm, setStRpm] = useState(30);
  const stRes = useMemo(() => calcStepper({ stepsPerRev: stSteps, microstep: stMicro, rpm: stRpm }), [stSteps, stMicro, stRpm]);

  // 7. Servo
  const [servoAngle, setServoAngle] = useState(90);
  const servoPulse = useMemo(() => angleToPulseUs(servoAngle), [servoAngle]);
  const servoCode = `myServo.write(${servoAngle}); // ~${servoPulse} us`;

  // 8. DC Gear
  const [gmRpm, setGmRpm] = useState(6000);
  const [gmRatio, setGmRatio] = useState(48);
  const [gmWheel, setGmWheel] = useState(65);
  const gmRes = useMemo(() => calcMotorGear({ motorRpm: gmRpm, gearRatio: gmRatio, wheelDiameterMm: gmWheel }), [gmRpm, gmRatio, gmWheel]);

  // 9. Relay / Transistor Switch
  const [swPinV, setSwPinV] = useState<3.3 | 5>(3.3);
  const [swLoadMa, setSwLoadMa] = useState(200);
  const [swInductive, setSwInductive] = useState(true);
  const swRes = useMemo(() => calcSimpleSwitch({ pinV: swPinV, loadMa: swLoadMa, isInductive: swInductive }), [swPinV, swLoadMa, swInductive]);

  // 10. Heater Wire
  const [htV, setHtV] = useState(12);
  const [htW, setHtW] = useState(10);
  const htRes = useMemo(() => calcSimpleHeater({ volts: htV, targetWatts: htW }), [htV, htW]);

  if (isPro) {
    return null;
  }

  return (
    <section id="leds-motors-tools" className="py-16 lg:py-20 bg-white border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#075985]">
              <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Beginner Friendly · Section 3: LEDs, Audio, Motors &amp; Relays</span>
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2328] tracking-tight">
              Fun &amp; Simple Circuit Helpers
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Tap big buttons, drag sliders, and hear real notes — no hard math required!
            </p>
          </div>
          <div className="relative w-full md:w-64 shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Find a helper..."
              className="w-full rounded-xl border border-slate-300 bg-white pl-8 pr-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#075985]"
            />
          </div>
        </div>

        {/* Compact Spaced Tab Selector */}
        <div className="flex flex-wrap items-center gap-3" role="tablist" aria-label="LEDs, Audio, Motors and Relays helpers">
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
                    ? 'bg-[#075985] text-white border-[#075985]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-[#075985]/40'
                }`}
              >
                {tool.icon}
                <span>{tool.label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Tool Workspace */}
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
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-[#075985]/40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveId(TOOL_ITEMS[(activeIndex + 1) % TOOL_ITEMS.length].id)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-[#075985]/40"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* 1. LED ROW HELPER */}
          {activeId === 'ledgrid' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">LED Row Helper</h3>
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700">1. Power source</p>
                  <div className="flex flex-wrap gap-2">
                    {[5, 9, 12].map((v) => (
                      <button key={v} type="button" onClick={() => setLedSupplyV(v)} className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border ${ledSupplyV === v ? 'bg-[#1F2328] text-white border-[#1F2328]' : 'bg-white text-slate-700 border-slate-200'}`}>
                        {v}V
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700">2. LED color</p>
                  <div className="flex flex-wrap gap-2">
                    {LED_COLORS.map((c) => (
                      <button key={c.id} type="button" onClick={() => setLedColorId(c.id)} className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${ledColorId === c.id ? 'bg-[#075985] text-white border-[#075985]' : 'bg-white text-slate-700 border-slate-200'}`}>
                        <span className="w-3 h-3 rounded-full border border-slate-300" style={{ backgroundColor: c.hex }} />
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="block space-y-1 text-xs font-semibold text-slate-700">
                  <span>3. How many LEDs? <strong className="font-mono text-sm text-[#075985]">{ledCount}</strong></span>
                  <input type="range" min={1} max={20} value={ledCount} onChange={(e) => setLedCount(Number(e.target.value))} className="w-full accent-[#075985]" />
                </label>
              </div>
              <div className="lg:col-span-6 space-y-3.5">
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                    <p className="text-[11px] font-medium text-[#075985]">Resistor for Each Row</p>
                    <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{formatOhms(ledRes.rMain)}</p>
                    <p className="text-[11px] text-slate-600">
                      Use 1/4W{getResistorKitSnap(ledRes.rMain) ? ` · Kit E12: ${getResistorKitSnap(ledRes.rMain)!.e12Label}` : ''}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                    <p className="text-[11px] font-medium text-slate-500">Total Current</p>
                    <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{ledRes.totalMa} mA</p>
                    <p className="text-[11px] text-slate-600">{ledRes.rows} row(s), up to {ledRes.perRow} LEDs each</p>
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 space-y-2">
                  <p className="text-[11px] font-semibold text-slate-600">Simple Wiring Preview:</p>
                  {Array.from({ length: Math.min(ledRes.rows, 6) }).map((_, rIdx) => {
                    const countInRow = rIdx === ledRes.rows - 1 ? ledRes.ledsInLastRow : ledRes.perRow;
                    return (
                      <div key={rIdx} className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                        <span className="text-rose-600 font-bold">+{ledSupplyV}V</span>
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200">{formatOhms(ledRes.rMain)}</span>
                        <span className="text-slate-400">→</span>
                        <div className="flex items-center gap-1">
                          {Array.from({ length: countInRow }).map((__, lIdx) => (
                            <span key={lIdx} className="w-3.5 h-3.5 rounded-full border border-slate-400 shadow-sm" style={{ backgroundColor: ledColor.hex }} title={`${ledColor.label} LED`} />
                          ))}
                        </div>
                        <span className="text-slate-400">→</span>
                        <span className="text-slate-700 font-bold">GND</span>
                      </div>
                    );
                  })}
                  {ledRes.rows > 6 && <p className="text-[11px] text-slate-500">…plus {ledRes.rows - 6} more identical row(s)</p>}
                </div>
              </div>
            </div>
          )}

          {/* 2. RGB COLOR PICKER */}
          {activeId === 'rgb' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">RGB Color → Arduino Code</h3>
                <div className="flex flex-wrap items-center gap-3">
                  <input type="color" value={rgbHex} onChange={(e) => setRgbHex(e.target.value)} aria-label="Pick RGB color" className="h-12 w-18 rounded-xl border border-slate-300 cursor-pointer bg-white p-1" />
                  <div className="flex flex-wrap gap-2">
                    {RGB_SWATCHES.map((sw) => (
                      <button key={sw} type="button" onClick={() => setRgbHex(sw)} aria-label={`Select color ${sw}`} className="w-7 h-7 rounded-lg border border-slate-300 shadow-sm" style={{ backgroundColor: sw }} />
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 font-mono text-center text-xs">
                  <div className="rounded-xl bg-rose-50 border border-rose-200 p-3"><span className="text-rose-700 block">Red</span><strong className="text-lg">{rgbVal.r}</strong></div>
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3"><span className="text-emerald-700 block">Green</span><strong className="text-lg">{rgbVal.g}</strong></div>
                  <div className="rounded-xl bg-sky-50 border border-sky-200 p-3"><span className="text-sky-700 block">Blue</span><strong className="text-lg">{rgbVal.b}</strong></div>
                </div>
              </div>
              <div className="lg:col-span-6 space-y-3.5">
                <div className="rounded-xl border border-slate-200 bg-white p-3.5 flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl border border-slate-300 shrink-0" style={{ backgroundColor: rgbHex }} />
                  <div><p className="text-xs font-bold text-[#1F2328]">Selected Hex</p><p className="font-mono text-base font-bold text-[#075985]">{rgbHex.toUpperCase()}</p></div>
                </div>
                <div className="relative">
                  <pre className="rounded-xl bg-[#111318] text-slate-100 p-4 text-xs font-mono overflow-x-auto leading-relaxed">{rgbCode}</pre>
                  <button type="button" onClick={() => void copySnippet('rgb', rgbCode)} className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg bg-white/15 hover:bg-white/25 text-white px-2.5 py-1 text-[11px] font-semibold">
                    {copiedKey === 'rgb' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedKey === 'rgb' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 3. SPEAKER OHMS */}
          {activeId === 'speaker' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Speaker Ohms Combiner</h3>
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700">Each speaker is:</p>
                  <div className="flex flex-wrap gap-2">{[4, 8, 16].map((o) => (
                    <button key={o} type="button" onClick={() => setSpkOhms(o)} className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border ${spkOhms === o ? 'bg-[#1F2328] text-white border-[#1F2328]' : 'bg-white border-slate-200'}`}>{o} Ω</button>
                  ))}</div>
                </div>
                <div className="flex flex-wrap gap-5">
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-slate-700">How many?</p>
                    <div className="flex gap-2">{([2, 4] as const).map((n) => (
                      <button key={n} type="button" onClick={() => setSpkCount(n)} className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border ${spkCount === n ? 'bg-[#075985] text-white border-[#075985]' : 'bg-white border-slate-200'}`}>{n} Speakers</button>
                    ))}</div>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-slate-700">Wiring:</p>
                    <div className="flex gap-2">{(['series', 'parallel'] as const).map((w) => (
                      <button key={w} type="button" onClick={() => setSpkWire(w)} className={`px-3.5 py-1.5 rounded-lg text-xs font-bold capitalize border ${spkWire === w ? 'bg-[#075985] text-white border-[#075985]' : 'bg-white border-slate-200'}`}>{w}</button>
                    ))}</div>
                  </div>
                </div>
              </div>
              <div className="lg:col-span-6 space-y-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-4 text-center">
                  <p className="text-[11px] font-medium text-[#075985]">Total Speaker Load</p>
                  <p className="font-mono text-2xl font-bold text-[#0C4A6E] mt-0.5">{spkRes.total} Ω</p>
                </div>
                <p className={`rounded-xl border p-3.5 text-xs font-semibold ${spkRes.status === 'safe' ? 'bg-emerald-50 border-emerald-200 text-emerald-950' : spkRes.status === 'careful' ? 'bg-amber-50 border-amber-200 text-amber-950' : 'bg-rose-50 border-rose-200 text-rose-950'}`}>
                  {spkRes.note}
                </p>
              </div>
            </div>
          )}

          {/* 4. BUZZER PIANO */}
          {activeId === 'buzzer' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-[#1F2328]">Buzzer Piano Player</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Tap any key to hear the sound and get the exact Arduino <code className="font-mono">tone()</code> frequency!</p>
                </div>
                <span className="font-mono text-xs font-bold text-[#075985] bg-[#F0F9FF] border border-[#075985]/20 px-3 py-1.5 rounded-lg">
                  {lastNote.note} = {lastNote.freq} Hz
                </span>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                {BUZZER_NOTES.map((item) => (
                  <button
                    key={item.note}
                    type="button"
                    onClick={() => { setLastNote(item); playNote(item.freq); }}
                    className={`rounded-xl border py-3.5 px-1.5 text-center transition-all active:scale-95 ${
                      lastNote.note === item.note
                        ? 'bg-[#075985] text-white border-[#075985]'
                        : 'bg-white text-[#1F2328] border-slate-300 hover:bg-[#F0F9FF]'
                    }`}
                  >
                    <span className="block text-xs font-bold">{item.note}</span>
                    <span className={`block font-mono text-[10px] mt-0.5 ${lastNote.note === item.note ? 'text-sky-100' : 'text-slate-400'}`}>{item.freq}</span>
                  </button>
                ))}
              </div>
              <div className="relative">
                <pre className="rounded-xl bg-[#111318] text-slate-100 p-4 text-xs font-mono overflow-x-auto">{buzzerCode}</pre>
                <button type="button" onClick={() => void copySnippet('buz', buzzerCode)} className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg bg-white/15 hover:bg-white/25 text-white px-2.5 py-1 text-[11px] font-semibold">
                  {copiedKey === 'buz' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === 'buz' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
          )}

          {/* 5. SIMPLE dB HELPER */}
          {activeId === 'db' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Simple Volume (dB) Helper</h3>
                <div className="flex flex-wrap gap-2">
                  {[0.5, 1, 1.5, 2, 3.16, 10].map((r) => (
                    <button key={r} type="button" onClick={() => setDbRatio(r)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${dbRatio === r ? 'bg-[#1F2328] text-white border-[#1F2328]' : 'bg-white border-slate-200'}`}>
                      {r}×
                    </button>
                  ))}
                </div>
                <label className="block space-y-1 text-xs font-semibold text-slate-700">
                  <span>Signal / Voltage Boost: <strong className="font-mono text-sm text-[#075985]">{dbRatio}×</strong></span>
                  <input type="range" min={0.1} max={10} step={0.1} value={dbRatio} onChange={(e) => setDbRatio(Number(e.target.value))} className="w-full accent-[#075985]" />
                </label>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">Decibel Change</p>
                  <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{dbRes.dbVoltage >= 0 ? '+' : ''}{dbRes.dbVoltage.toFixed(1)} dB</p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Power Change</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{dbRes.powerRatio.toFixed(1)}×</p>
                </div>
                <p className="col-span-2 rounded-xl bg-white border border-slate-200 p-3.5 text-xs font-semibold text-slate-700">{dbRes.feel}</p>
              </div>
            </div>
          )}

          {/* 6. STEPPER SPEED */}
          {activeId === 'stepper' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Stepper Motor Speed Helper</h3>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setStSteps(200)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${stSteps === 200 ? 'bg-[#1F2328] text-white border-[#1F2328]' : 'bg-white border-slate-200'}`}>NEMA 17 (200 steps)</button>
                  <button type="button" onClick={() => setStSteps(2048)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${stSteps === 2048 ? 'bg-[#1F2328] text-white border-[#1F2328]' : 'bg-white border-slate-200'}`}>28BYJ-48 (2048 steps)</button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[1, 2, 4, 8, 16].map((m) => (
                    <button key={m} type="button" onClick={() => setStMicro(m)} className={`px-3 py-1 rounded-lg text-xs font-bold border ${stMicro === m ? 'bg-[#075985] text-white border-[#075985]' : 'bg-white border-slate-200'}`}>
                      {m === 1 ? 'Full' : `1/${m}`}
                    </button>
                  ))}
                </div>
                <label className="block space-y-1 text-xs font-semibold text-slate-700">
                  <span>Target Speed: <strong className="font-mono text-sm text-[#075985]">{stRpm} RPM</strong></span>
                  <input type="range" min={1} max={180} value={stRpm} onChange={(e) => setStRpm(Number(e.target.value))} className="w-full accent-[#075985]" />
                </label>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">Steps / Second</p>
                  <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{Math.round(stRes.stepsPerSec)}</p>
                  <p className="text-[11px] text-slate-600">{stRes.totalSteps} steps per full turn</p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Delay per Step</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{stRes.delayUs} µs</p>
                  <p className="text-[11px] text-slate-600">Use delayMicroseconds()</p>
                </div>
              </div>
            </div>
          )}

          {/* 7. SERVO ANGLE ARM */}
          {activeId === 'servo' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Servo Angle Tester</h3>
                <div className="flex flex-wrap gap-2">
                  {[0, 45, 90, 135, 180].map((a) => (
                    <button key={a} type="button" onClick={() => setServoAngle(a)} className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border ${servoAngle === a ? 'bg-[#075985] text-white border-[#075985]' : 'bg-white border-slate-200'}`}>{a}°</button>
                  ))}
                </div>
                <label className="block space-y-1 text-xs font-semibold text-slate-700">
                  <span>Move Arm: <strong className="font-mono text-sm text-[#075985]">{servoAngle}°</strong> ({servoPulse} µs pulse)</span>
                  <input type="range" min={0} max={180} value={servoAngle} onChange={(e) => setServoAngle(Number(e.target.value))} className="w-full accent-[#075985]" />
                </label>
                <div className="relative">
                  <pre className="rounded-xl bg-[#111318] text-slate-100 p-3.5 text-xs font-mono">{servoCode}</pre>
                  <button type="button" onClick={() => void copySnippet('srv', servoCode)} className="absolute right-2.5 top-2 inline-flex items-center gap-1 rounded-lg bg-white/15 hover:bg-white/25 text-white px-2.5 py-1 text-[11px] font-semibold">
                    {copiedKey === 'srv' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedKey === 'srv' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>
              <div className="lg:col-span-6 flex justify-center">
                <svg viewBox="0 0 220 135" className="w-full max-w-[270px] bg-white rounded-xl border border-slate-200 p-3" role="img" aria-label={`Servo arm at ${servoAngle} degrees`}>
                  <path d="M 35 105 A 75 75 0 0 1 185 105" fill="none" stroke="#CBD5E1" strokeWidth="3" strokeDasharray="5 5" />
                  <text x="26" y="110" fontSize="10" fill="#64748B" textAnchor="middle">0°</text>
                  <text x="110" y="22" fontSize="10" fill="#64748B" textAnchor="middle">90°</text>
                  <text x="194" y="110" fontSize="10" fill="#64748B" textAnchor="middle">180°</text>
                  <rect x="75" y="92" width="70" height="32" rx="6" fill="#1F2328" />
                  <g transform={`rotate(${servoAngle - 180} 110 105)`}>
                    <rect x="104" y="98" width="76" height="14" rx="7" fill="#075985" />
                    <circle cx="172" cy="105" r="3" fill="#FFFFFF" />
                  </g>
                  <circle cx="110" cy="105" r="10" fill="#F8FAFC" stroke="#075985" strokeWidth="3" />
                </svg>
              </div>
            </div>
          )}

          {/* 8. DC MOTOR GEARS */}
          {activeId === 'gear' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">DC Motor Gear &amp; Wheel Speed</h3>
                <button type="button" onClick={() => { setGmRpm(6000); setGmRatio(48); setGmWheel(65); }} className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-slate-200 bg-white hover:border-[#075985]/40">
                  Preset: Yellow TT Robot Motor (1:48)
                </button>
                <div className="grid grid-cols-3 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Motor RPM</span><input type="number" value={gmRpm} onChange={(e) => setGmRpm(Number(e.target.value) || 0)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Gear Ratio 1:</span><input type="number" value={gmRatio} onChange={(e) => setGmRatio(Number(e.target.value) || 1)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Wheel (mm)</span><input type="number" value={gmWheel} onChange={(e) => setGmWheel(Number(e.target.value) || 10)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5"><p className="text-[11px] font-medium text-[#075985]">Wheel RPM</p><p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{Math.round(gmRes.outRpm)}</p></div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5"><p className="text-[11px] font-medium text-slate-500">Speed</p><p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{gmRes.speedCmPerSec.toFixed(0)} cm/s</p></div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5"><p className="text-[11px] font-medium text-slate-500">Torque Boost</p><p className="font-mono text-xl font-bold text-emerald-700 mt-0.5">{gmRes.torqueBoost}×</p></div>
              </div>
            </div>
          )}

          {/* 9. RELAY / TRANSISTOR SWITCH */}
          {activeId === 'switch' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Which Part Turns My Load ON?</h3>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setSwPinV(3.3)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${swPinV === 3.3 ? 'bg-[#1F2328] text-white border-[#1F2328]' : 'bg-white border-slate-200'}`}>3.3V (ESP32 / Pico)</button>
                  <button type="button" onClick={() => setSwPinV(5)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${swPinV === 5 ? 'bg-[#1F2328] text-white border-[#1F2328]' : 'bg-white border-slate-200'}`}>5V (Uno / Nano)</button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[{ label: 'Relay Coil (80mA)', ma: 80, ind: true }, { label: 'Small Fan (250mA)', ma: 250, ind: true }, { label: 'LED Strip (1.2A)', ma: 1200, ind: false }, { label: 'Water Pump (2.5A)', ma: 2500, ind: true }].map((p) => (
                    <button key={p.label} type="button" onClick={() => { setSwLoadMa(p.ma); setSwInductive(p.ind); }} className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-slate-200 bg-white hover:border-[#075985]/40">
                      {p.label}
                    </button>
                  ))}
                </div>
                <label className="block space-y-1 text-xs font-semibold text-slate-700">
                  <span>Load Current: <strong className="font-mono text-sm text-[#075985]">{swLoadMa} mA</strong></span>
                  <input type="range" min={20} max={4000} step={20} value={swLoadMa} onChange={(e) => setSwLoadMa(Number(e.target.value))} className="w-full accent-[#075985]" />
                </label>
              </div>
              <div className="lg:col-span-6 space-y-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-4 space-y-1">
                  <p className="text-[11px] font-medium text-[#075985]">Recommended Switch Part</p>
                  <p className="text-base font-bold text-[#0C4A6E]">{swRes.part}</p>
                  <p className="text-xs text-slate-700">Pin resistor: <strong className="font-mono">{formatOhms(swRes.resistor)}</strong></p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 text-xs space-y-1">
                  <p>{swRes.note}</p>
                  <p className="font-semibold text-amber-800">{swRes.diodeNote}</p>
                </div>
              </div>
            </div>
          )}

          {/* 10. HEATER / NICHROME WIRE */}
          {activeId === 'heater' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Heater / Nichrome Wire Helper</h3>
                <div className="flex flex-wrap gap-2">{[5, 12, 24].map((v) => (
                  <button key={v} type="button" onClick={() => setHtV(v)} className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border ${htV === v ? 'bg-[#1F2328] text-white border-[#1F2328]' : 'bg-white border-slate-200'}`}>{v}V</button>
                ))}</div>
                <label className="block space-y-1 text-xs font-semibold text-slate-700">
                  <span>Target Heat Power: <strong className="font-mono text-sm text-[#075985]">{htW} W</strong></span>
                  <input type="range" min={1} max={60} value={htW} onChange={(e) => setHtW(Number(e.target.value))} className="w-full accent-[#075985]" />
                </label>
              </div>
              <div className="lg:col-span-6 space-y-3.5">
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                    <p className="text-[11px] font-medium text-[#075985]">Wire Resistance Needed</p>
                    <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{htRes.ohms.toFixed(1)} Ω</p>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                    <p className="text-[11px] font-medium text-slate-500">Current Drawn</p>
                    <p className={`font-mono text-xl font-bold mt-0.5 ${htRes.isHighCurrent ? 'text-rose-700' : 'text-[#1F2328]'}`}>{htRes.amps.toFixed(2)} A</p>
                  </div>
                </div>
                <p className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-950">
                  Safety: Heating coils get burning hot! Always use a fuse, thick wires, and never power a heater directly from a board pin.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
