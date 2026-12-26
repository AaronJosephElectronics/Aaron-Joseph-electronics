import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AudioWaveform,
  Boxes,
  Cable,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Cpu,
  Flame,
  Gauge,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Square,
  Timer,
  Trash2,
  Volume2,
  Wrench,
  Zap,
} from 'lucide-react';
import { useToolTabSync } from '../context/ToolFinderContext';
import {
  CAP_VOLTAGE_CODES,
  calcPwmStats,
  decodeCapCode,
  formatStopwatchMs,
  parseByteHex,
} from './interactiveBenchMath';

type BenchUtilId =
  | 'tone'
  | 'pwmscope'
  | 'logictiming'
  | 'reflow'
  | 'wiremap'
  | 'probecheck'
  | 'binstock'
  | 'stopwatch'
  | 'capcode'
  | 'railcheck';

const TOOL_ITEMS: Array<{
  id: BenchUtilId;
  label: string;
  short: string;
  icon: React.ReactNode;
}> = [
  { id: 'tone', label: 'Audio Signal Gen', short: 'Live sine/square/triangle test tones', icon: <Volume2 className="w-4 h-4" /> },
  { id: 'pwmscope', label: 'PWM Waveform Scope', short: 'Interactive duty cycle, Vavg & µs view', icon: <AudioWaveform className="w-4 h-4" /> },
  { id: 'logictiming', label: 'SPI / Logic Timing', short: '2-channel CLK & data bit waveform', icon: <Activity className="w-4 h-4" /> },
  { id: 'reflow', label: 'Reflow & Solder Timer', short: 'Leaded & lead-free thermal curve stopwatch', icon: <Flame className="w-4 h-4" /> },
  { id: 'wiremap', label: 'Connector Pin Mapper', short: 'Color-coded wire harness table & copy', icon: <Cable className="w-4 h-4" /> },
  { id: 'probecheck', label: 'Scope & Meter Helper', short: '1×/10× probe scaling & RMS/Vpp math', icon: <Gauge className="w-4 h-4" /> },
  { id: 'binstock', label: 'Bench Parts Counter', short: 'Track resistor/IC drawer stock offline', icon: <Boxes className="w-4 h-4" /> },
  { id: 'stopwatch', label: 'Bench Lap Stopwatch', short: 'Millisecond timer with lap history', icon: <Timer className="w-4 h-4" /> },
  { id: 'capcode', label: 'Cap 3-Digit Decoder', short: 'Decode 104J, 473K, pF/nF/µF & voltage', icon: <Cpu className="w-4 h-4" /> },
  { id: 'railcheck', label: 'USB & Rail Load Check', short: 'Check total mA against 500mA / 2A supply', icon: <Zap className="w-4 h-4" /> },
];

interface StockItem {
  id: string;
  name: string;
  qty: number;
  minQty: number;
}

const STOCK_STORAGE_KEY = 'aje_bench_stock_v1';
const DEFAULT_STOCK: StockItem[] = [
  { id: 's1', name: '220 Ω 1/4W Resistors', qty: 45, minQty: 15 },
  { id: 's2', name: '10 kΩ 1/4W Resistors', qty: 60, minQty: 20 },
  { id: 's3', name: '100 nF Ceramic Caps (104)', qty: 24, minQty: 10 },
  { id: 's4', name: 'ESP32 DevKit Boards', qty: 3, minQty: 2 },
  { id: 's5', name: '1N4007 Diodes', qty: 8, minQty: 10 },
];

function loadStock(): StockItem[] {
  if (typeof window === 'undefined') return DEFAULT_STOCK;
  try {
    const raw = window.localStorage.getItem(STOCK_STORAGE_KEY);
    if (!raw) return DEFAULT_STOCK;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_STOCK;
    return parsed.filter(
      (i): i is StockItem =>
        Boolean(i) && typeof i === 'object' && typeof (i as StockItem).id === 'string' && typeof (i as StockItem).name === 'string'
    );
  } catch {
    return DEFAULT_STOCK;
  }
}

interface WireRow {
  pin: number;
  signal: string;
  colorName: string;
  hex: string;
}

const WIRE_COLORS = [
  { name: 'Red', hex: '#EF4444' },
  { name: 'Black', hex: '#1F2937' },
  { name: 'Yellow', hex: '#EAB308' },
  { name: 'Green', hex: '#22C55E' },
  { name: 'Blue', hex: '#3B82F6' },
  { name: 'White', hex: '#F8FAFC' },
  { name: 'Orange', hex: '#F97316' },
  { name: 'Purple', hex: '#A855F7' },
];

const REFLOW_PROFILES = {
  leaded: {
    name: 'Sn63/Pb37 Leaded (183°C)',
    stages: [
      { name: 'Preheat', endSec: 60, target: '→ 140°C (1–2°C/s)' },
      { name: 'Thermal Soak', endSec: 120, target: '140–160°C (flux active)' },
      { name: 'Reflow Peak', endSec: 165, target: '215–225°C (30–45s above 183°C)' },
      { name: 'Cooldown', endSec: 210, target: '< 100°C (don’t bump board)' },
    ],
  },
  leadfree: {
    name: 'SAC305 Lead-Free (217°C)',
    stages: [
      { name: 'Preheat', endSec: 75, target: '→ 150°C (1–2°C/s)' },
      { name: 'Thermal Soak', endSec: 145, target: '150–190°C' },
      { name: 'Reflow Peak', endSec: 195, target: '240–248°C (30–50s above 217°C)' },
      { name: 'Cooldown', endSec: 245, target: '< 100°C safe handling' },
    ],
  },
};

const RAIL_PRESET_LOADS = [
  { id: 'esp32', name: 'ESP32 (Wi-Fi Active)', ma: 320 },
  { id: 'oled', name: '0.96" SSD1306 OLED', ma: 25 },
  { id: 'tft', name: '1.8" ST7735 TFT', ma: 75 },
  { id: 'servo', name: 'SG90 Micro Servo (Peak)', ma: 500 },
  { id: 'relay', name: '5V Relay Module', ma: 80 },
  { id: 'leds', name: '12× WS2812B LEDs (White)', ma: 720 },
];

export const InteractiveBenchSection: React.FC = () => {
  const [activeId, setActiveId] = useState<BenchUtilId>('tone');
  useToolTabSync('interactive-bench', setActiveId);
  const [filter, setFilter] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((p) => (p === id ? null : p)), 1500);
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

  // 1. Signal / Tone Generator (Web Audio API)
  const [toneFreq, setToneFreq] = useState(1000);
  const [toneWave, setToneWave] = useState<OscillatorType>('sine');
  const [toneVol, setToneVol] = useState(15);
  const [tonePlaying, setTonePlaying] = useState(false);
  const toneCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  const stopTone = () => {
    try {
      oscRef.current?.stop();
      oscRef.current?.disconnect();
    } catch {
      // ignore
    }
    oscRef.current = null;
    setTonePlaying(false);
  };

  const startTone = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!toneCtxRef.current) toneCtxRef.current = new AudioCtx();
      const ctx = toneCtxRef.current;
      if (ctx.state === 'suspended') void ctx.resume();
      stopTone();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = toneWave;
      osc.frequency.setValueAtTime(toneFreq, ctx.currentTime);
      gain.gain.setValueAtTime(Math.max(0.005, (toneVol / 100) * 0.25), ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      oscRef.current = osc;
      gainRef.current = gain;
      setTonePlaying(true);
    } catch {
      setTonePlaying(false);
    }
  };

  useEffect(() => {
    if (tonePlaying && oscRef.current && gainRef.current && toneCtxRef.current) {
      oscRef.current.type = toneWave;
      oscRef.current.frequency.setValueAtTime(toneFreq, toneCtxRef.current.currentTime);
      gainRef.current.gain.setValueAtTime(Math.max(0.005, (toneVol / 100) * 0.25), toneCtxRef.current.currentTime);
    }
  }, [toneFreq, toneWave, toneVol, tonePlaying]);

  useEffect(() => {
    return () => {
      try {
        oscRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  // 2. PWM Scope
  const [pwmFreq, setPwmFreq] = useState(1000);
  const [pwmDuty, setPwmDuty] = useState(35);
  const [pwmV, setPwmV] = useState<3.3 | 5 | 12>(5);
  const pwmStats = useMemo(() => calcPwmStats(pwmFreq, pwmDuty, pwmV), [pwmFreq, pwmDuty, pwmV]);

  // 3. Logic Timing Diagram
  const [logicHexA, setLogicHexA] = useState('A5');
  const [logicHexB, setLogicHexB] = useState('3C');
  const [logicLsbFirst, setLogicLsbFirst] = useState(false);
  const logicBits = useMemo(() => {
    const bA = parseByteHex(logicHexA, 0xa5);
    const bB = parseByteHex(logicHexB, 0x3c);
    const toBits = (val: number) =>
      Array.from({ length: 8 }, (_, idx) => {
        const shift = logicLsbFirst ? idx : 7 - idx;
        return (val >> shift) & 1;
      });
    return { a: toBits(bA), b: toBits(bB), valA: bA, valB: bB };
  }, [logicHexA, logicHexB, logicLsbFirst]);

  // 4. Reflow Timer
  const [reflowKind, setReflowKind] = useState<'leaded' | 'leadfree'>('leaded');
  const [reflowSec, setReflowSec] = useState(0);
  const [reflowRunning, setReflowRunning] = useState(false);

  useEffect(() => {
    if (!reflowRunning) return;
    const id = window.setInterval(() => setReflowSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [reflowRunning]);

  const activeProfile = REFLOW_PROFILES[reflowKind];
  const currentStage =
    activeProfile.stages.find((st) => reflowSec <= st.endSec) ??
    activeProfile.stages[activeProfile.stages.length - 1];

  // 5. Wire Harness Pin Mapper
  const [wires, setWires] = useState<WireRow[]>([
    { pin: 1, signal: 'VCC (3.3V)', colorName: 'Red', hex: '#EF4444' },
    { pin: 2, signal: 'GND', colorName: 'Black', hex: '#1F2937' },
    { pin: 3, signal: 'SDA (GPIO 21)', colorName: 'Yellow', hex: '#EAB308' },
    { pin: 4, signal: 'SCL (GPIO 22)', colorName: 'Green', hex: '#22C55E' },
  ]);

  const wireTableText = useMemo(
    () => wires.map((w) => `Pin ${w.pin}: ${w.signal} (${w.colorName})`).join('\n'),
    [wires]
  );

  // 6. Probe & Meter Scaling Helper
  const [probeAtten, setProbeAtten] = useState<1 | 10 | 100>(10);
  const [scopeMvPerDiv, setScopeMvPerDiv] = useState(500);
  const [scopeDivsPp, setScopeDivsPp] = useState(4);
  const probeCalc = useMemo(() => {
    const vpp = (scopeMvPerDiv / 1000) * scopeDivsPp * probeAtten;
    const vpeak = vpp / 2;
    const vrmsSine = vpeak / Math.SQRT2;
    return { vpp, vpeak, vrmsSine };
  }, [probeAtten, scopeMvPerDiv, scopeDivsPp]);

  // 7. Bench Parts Stock Counter
  const [stockItems, setStockItems] = useState<StockItem[]>(loadStock);
  const [newStockName, setNewStockName] = useState('');
  const [newStockQty, setNewStockQty] = useState('10');

  useEffect(() => {
    try {
      window.localStorage.setItem(STOCK_STORAGE_KEY, JSON.stringify(stockItems));
    } catch {
      // ignore
    }
  }, [stockItems]);

  const addStockItem = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newStockName.trim();
    if (!trimmed) return;
    setStockItems((prev) => [
      ...prev,
      {
        id: `${Date.now()}`,
        name: trimmed.slice(0, 60),
        qty: Math.max(0, Math.round(Number.parseFloat(newStockQty) || 0)),
        minQty: 5,
      },
    ]);
    setNewStockName('');
    setNewStockQty('10');
  };

  // 8. Bench Stopwatch
  const [swMs, setSwMs] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const [swLaps, setSwLaps] = useState<number[]>([]);
  const swStartRef = useRef<number | null>(null);

  useEffect(() => {
    if (!swRunning) return;
    swStartRef.current = performance.now() - swMs;
    const id = window.setInterval(() => {
      if (swStartRef.current !== null) {
        setSwMs(performance.now() - swStartRef.current);
      }
    }, 37);
    return () => window.clearInterval(id);
  }, [swRunning]);

  // 9. Cap 3-Digit Decoder
  const [capInput, setCapInput] = useState('104K');
  const [capVoltCode, setCapVoltCode] = useState('1H');
  const capDecoded = useMemo(() => decodeCapCode(capInput), [capInput]);

  // 10. USB & Rail Load Check
  const [railSelected, setRailSelected] = useState<Record<string, boolean>>({
    esp32: true,
    oled: true,
    relay: true,
  });
  const [railCustomMa, setRailCustomMa] = useState('50');
  const [railSupplyMa, setRailSupplyMa] = useState('500');
  const railCalc = useMemo(() => {
    const presetSum = RAIL_PRESET_LOADS.reduce((acc, item) => acc + (railSelected[item.id] ? item.ma : 0), 0);
    const totalMa = presetSum + Math.max(0, Number.parseFloat(railCustomMa) || 0);
    const limitMa = Math.max(50, Number.parseFloat(railSupplyMa) || 500);
    const pct = (totalMa / limitMa) * 100;
    return { totalMa, limitMa, pct, overloaded: totalMa > limitMa };
  }, [railSelected, railCustomMa, railSupplyMa]);

  return (
    <section id="interactive-bench" className="py-16 lg:py-20 bg-[#F8FAFC] border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#075985]">
              <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Section 6 · Interactive Bench Utilities · Works Offline</span>
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2328] tracking-tight">
              Live Signal, Timing &amp; Bench Instruments
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Web Audio tone generator, PWM &amp; SPI waveform scopes, reflow profile timer, harness pinout mapper, capacitor code decoder, and bench stock counter.
            </p>
          </div>
          <div className="relative w-full md:w-64 shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter bench utilities..."
              className="w-full rounded-xl border border-slate-300 bg-white pl-8 pr-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#075985]"
            />
          </div>
        </div>

        {/* Compact Spaced Tab Selector */}
        <div className="flex flex-wrap items-center gap-3" role="tablist" aria-label="Interactive Bench Utilities">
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

          {/* 1. AUDIO SIGNAL / TONE GENERATOR */}
          {activeId === 'tone' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Live Audio Signal / Test Tone Generator</h3>
                <div className="flex flex-wrap gap-2">
                  {([
                    { f: 50, l: '50 Hz Hum' },
                    { f: 440, l: '440 Hz A4' },
                    { f: 1000, l: '1 kHz Test' },
                    { f: 4000, l: '4 kHz Piezo' },
                    { f: 10000, l: '10 kHz Sweep' },
                  ] as const).map((p) => (
                    <button key={p.l} type="button" onClick={() => setToneFreq(p.f)} className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:border-[#075985]/40">
                      {p.l}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  {(['sine', 'square', 'triangle', 'sawtooth'] as const).map((w) => (
                    <button key={w} type="button" onClick={() => setToneWave(w)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize border ${toneWave === w ? 'bg-[#075985] text-white border-[#075985]' : 'bg-white border-slate-200 text-slate-700'}`}>
                      {w}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Frequency (Hz)</span>
                    <input type="number" min="20" max="20000" value={toneFreq} onChange={(e) => setToneFreq(Math.max(20, Math.min(20000, Number(e.target.value) || 20)))} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Volume: <strong className="font-mono text-[#075985]">{toneVol}%</strong></span>
                    <input type="range" min={1} max={100} value={toneVol} onChange={(e) => setToneVol(Number(e.target.value))} className="w-full accent-[#075985] mt-2" />
                  </label>
                </div>
              </div>
              <div className="lg:col-span-6 space-y-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-medium text-[#075985]">Output Signal ({toneWave})</p>
                    <p className="font-mono text-2xl font-bold text-[#0C4A6E] mt-0.5">{toneFreq} Hz</p>
                    <p className="text-[11px] text-slate-600">Period: {(1000 / toneFreq).toFixed(2)} ms</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => (tonePlaying ? stopTone() : startTone())}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white transition-colors ${
                      tonePlaying ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#075985] hover:bg-[#0C4A6E]'
                    }`}
                  >
                    {tonePlaying ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    <span>{tonePlaying ? 'Stop Tone' : 'Play Tone'}</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">Great for testing amplifiers, speakers, audio crossovers, and oscilloscope audio-jack probes (keep speaker volume modest first).</p>
              </div>
            </div>
          )}

          {/* 2. PWM WAVEFORM SCOPE */}
          {activeId === 'pwmscope' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-5 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">PWM Duty &amp; Average Voltage Scope</h3>
                <div className="flex flex-wrap gap-2">
                  {([3.3, 5, 12] as const).map((v) => (
                    <button key={v} type="button" onClick={() => setPwmV(v)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${pwmV === v ? 'bg-[#1F2328] text-white border-[#1F2328]' : 'bg-white border-slate-200'}`}>
                      {v}V Peak
                    </button>
                  ))}
                </div>
                <label className="block space-y-1 text-xs font-semibold text-slate-700">
                  <span>Duty Cycle: <strong className="font-mono text-[#075985]">{pwmDuty}%</strong></span>
                  <input type="range" min={0} max={100} value={pwmDuty} onChange={(e) => setPwmDuty(Number(e.target.value))} className="w-full accent-[#075985]" />
                </label>
                <label className="block space-y-1 text-xs font-semibold text-slate-700">
                  <span>Frequency (Hz)</span>
                  <input type="number" min="1" value={pwmFreq} onChange={(e) => setPwmFreq(Math.max(1, Number(e.target.value) || 1))} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
                </label>
              </div>
              <div className="lg:col-span-7 space-y-3.5">
                <svg viewBox="0 0 320 90" className="w-full rounded-xl bg-[#111318] border border-slate-800 p-2" role="img" aria-label={`PWM square wave at ${pwmDuty}% duty cycle`}>
                  <line x1="10" y1="70" x2="310" y2="70" stroke="#334155" strokeWidth="1" />
                  <line x1="10" y1={70 - (pwmDuty / 100) * 50} x2="310" y2={70 - (pwmDuty / 100) * 50} stroke="#38BDF8" strokeDasharray="4 4" strokeWidth="1" />
                  {(() => {
                    const cycles = 3;
                    const w = 300 / cycles;
                    const highW = (w * pwmDuty) / 100;
                    let d = 'M 10 70 ';
                    for (let i = 0; i < cycles; i++) {
                      const x0 = 10 + i * w;
                      if (pwmDuty === 0) {
                        d += `L ${x0 + w} 70 `;
                      } else if (pwmDuty === 100) {
                        d += `${i === 0 ? 'M 10 20 ' : ''}L ${x0 + w} 20 `;
                      } else {
                        d += `L ${x0} 20 L ${x0 + highW} 20 L ${x0 + highW} 70 L ${x0 + w} 70 `;
                      }
                    }
                    return <path d={d} fill="none" stroke="#22C55E" strokeWidth="2.5" />;
                  })()}
                  <text x="14" y="15" fontSize="9" fill="#94A3B8">{pwmV}V High · Dashed Blue = {pwmStats.vAvg.toFixed(2)}V Avg</text>
                </svg>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3"><p className="text-[11px] font-medium text-[#075985]">Avg DC Volts</p><p className="font-mono text-lg font-bold text-[#0C4A6E]">{pwmStats.vAvg.toFixed(2)} V</p></div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3"><p className="text-[11px] font-medium text-slate-500">High / Low Time</p><p className="font-mono text-sm font-bold text-[#1F2328] mt-0.5">{pwmStats.highUs.toFixed(0)} / {pwmStats.lowUs.toFixed(0)} µs</p></div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3"><p className="text-[11px] font-medium text-slate-500">Vrms</p><p className="font-mono text-lg font-bold text-[#1F2328]">{pwmStats.vRms.toFixed(2)} V</p></div>
                </div>
              </div>
            </div>
          )}

          {/* 3. 2-CHANNEL LOGIC / SPI TIMING DIAGRAM */}
          {activeId === 'logictiming' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-lg font-bold text-[#1F2328]">2-Channel Logic &amp; SPI Timing Viewer</h3>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <span>CH1 Hex:</span>
                    <input type="text" maxLength={2} value={logicHexA} onChange={(e) => setLogicHexA(e.target.value)} className="w-16 rounded-lg border border-slate-300 px-2.5 py-1 font-mono text-xs uppercase" />
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <span>CH2 Hex:</span>
                    <input type="text" maxLength={2} value={logicHexB} onChange={(e) => setLogicHexB(e.target.value)} className="w-16 rounded-lg border border-slate-300 px-2.5 py-1 font-mono text-xs uppercase" />
                  </label>
                  <button type="button" onClick={() => setLogicLsbFirst((v) => !v)} className="px-3 py-1 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                    Order: {logicLsbFirst ? 'LSB First' : 'MSB First'}
                  </button>
                </div>
              </div>
              <div className="rounded-xl bg-[#111318] border border-slate-800 p-4 space-y-3 overflow-x-auto">
                {[
                  { label: 'CLK', bits: Array(8).fill(1), color: 'text-slate-400', isClock: true },
                  { label: `CH1 (0x${logicBits.valA.toString(16).toUpperCase().padStart(2, '0')})`, bits: logicBits.a, color: 'text-sky-400', isClock: false },
                  { label: `CH2 (0x${logicBits.valB.toString(16).toUpperCase().padStart(2, '0')})`, bits: logicBits.b, color: 'text-emerald-400', isClock: false },
                ].map((ch) => (
                  <div key={ch.label} className="flex items-center gap-3 min-w-[420px]">
                    <span className={`w-24 font-mono text-xs font-bold shrink-0 ${ch.color}`}>{ch.label}</span>
                    <div className="grid grid-cols-8 gap-1 flex-1">
                      {ch.bits.map((b, i) => (
                        <div
                          key={i}
                          className={`h-8 rounded border flex items-center justify-center font-mono text-xs font-bold ${
                            ch.isClock
                              ? 'border-slate-700 bg-slate-800/60 text-slate-300'
                              : b === 1
                                ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-300'
                                : 'border-slate-700 bg-slate-900 text-slate-500'
                          }`}
                        >
                          {ch.isClock ? `↑${logicLsbFirst ? i : 7 - i}` : b}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. REFLOW PROFILE TIMER */}
          {activeId === 'reflow' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-5 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Soldering &amp; Hot-Air Reflow Timer</h3>
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
                  {(['leaded', 'leadfree'] as const).map((k) => (
                    <button key={k} type="button" onClick={() => setReflowKind(k)} className={`px-3 py-1.5 rounded-md ${reflowKind === k ? 'bg-[#075985] text-white' : 'text-slate-600'}`}>
                      {k === 'leaded' ? 'Sn63/Pb37 (183°C)' : 'SAC305 Lead-Free (217°C)'}
                    </button>
                  ))}
                </div>
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-4 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-medium text-[#075985]">{currentStage.name}</p>
                    <p className="font-mono text-2xl font-bold text-[#0C4A6E] mt-0.5">{reflowSec} s</p>
                    <p className="text-[11px] text-slate-600">{currentStage.target}</p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setReflowRunning((r) => !r)} className="inline-flex items-center gap-1 rounded-lg bg-[#075985] text-white px-3 py-2 text-xs font-bold">
                      {reflowRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{reflowRunning ? 'Pause' : 'Start'}</span>
                    </button>
                    <button type="button" onClick={() => { setReflowRunning(false); setReflowSec(0); }} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700">
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
              <div className="lg:col-span-7 grid grid-cols-2 gap-3">
                {activeProfile.stages.map((st, idx) => {
                  const prevEnd = idx === 0 ? 0 : activeProfile.stages[idx - 1].endSec;
                  const active = reflowSec >= prevEnd && reflowSec <= st.endSec;
                  const done = reflowSec > st.endSec;
                  return (
                    <div key={st.name} className={`rounded-xl border p-3.5 ${active ? 'bg-[#F0F9FF] border-[#075985]' : done ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
                      <p className="text-xs font-bold text-[#1F2328]">{idx + 1}. {st.name}</p>
                      <p className="font-mono text-[11px] text-[#075985] mt-0.5">{prevEnd}s – {st.endSec}s</p>
                      <p className="text-[11px] text-slate-600 mt-1">{st.target}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5. CONNECTOR PIN / HARNESS MAPPER */}
          {activeId === 'wiremap' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-bold text-[#1F2328]">Connector Wire Harness &amp; Color Mapper</h3>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setWires((prev) =>
                        prev.length >= 12
                          ? prev
                          : [...prev, { pin: prev.length + 1, signal: `PIN_${prev.length + 1}`, ...WIRE_COLORS[prev.length % WIRE_COLORS.length], colorName: WIRE_COLORS[prev.length % WIRE_COLORS.length].name }]
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Pin</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void copyText('wiremap', wireTableText)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#075985] text-white px-3 py-1.5 text-xs font-semibold"
                  >
                    {copiedId === 'wiremap' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedId === 'wiremap' ? 'Copied' : 'Copy Table'}</span>
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {wires.map((w, idx) => (
                  <div key={w.pin} className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center gap-2.5">
                    <span className="font-mono text-xs font-bold text-slate-500 w-7">#{w.pin}</span>
                    <span className="w-4 h-4 rounded-full border border-slate-300 shrink-0" style={{ backgroundColor: w.hex }} />
                    <select
                      value={w.colorName}
                      onChange={(e) => {
                        const c = WIRE_COLORS.find((col) => col.name === e.target.value) ?? WIRE_COLORS[0];
                        setWires((prev) => prev.map((row, i) => (i === idx ? { ...row, colorName: c.name, hex: c.hex } : row)));
                      }}
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold"
                    >
                      {WIRE_COLORS.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
                    </select>
                    <input
                      type="text"
                      value={w.signal}
                      onChange={(e) => setWires((prev) => prev.map((row, i) => (i === idx ? { ...row, signal: e.target.value } : row)))}
                      className="flex-1 min-w-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-mono text-xs"
                    />
                    {wires.length > 2 && (
                      <button type="button" onClick={() => setWires((prev) => prev.filter((_, i) => i !== idx).map((r, ni) => ({ ...r, pin: ni + 1 })))} className="text-slate-400 hover:text-rose-600">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. SCOPE & METER PROBE HELPER */}
          {activeId === 'probecheck' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Oscilloscope 1× / 10× Probe &amp; RMS Scaler</h3>
                <div className="flex flex-wrap gap-2">
                  {([1, 10, 100] as const).map((a) => (
                    <button key={a} type="button" onClick={() => setProbeAtten(a)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${probeAtten === a ? 'bg-[#1F2328] text-white border-[#1F2328]' : 'bg-white border-slate-200'}`}>
                      {a}× Probe
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Scope mV / Div</span><input type="number" step="50" value={scopeMvPerDiv} onChange={(e) => setScopeMvPerDiv(Number(e.target.value) || 0)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Peak-to-Peak Divs</span><input type="number" step="0.5" value={scopeDivsPp} onChange={(e) => setScopeDivsPp(Number(e.target.value) || 0)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5"><p className="text-[11px] font-medium text-[#075985]">True Vpp</p><p className="font-mono text-lg font-bold text-[#0C4A6E] mt-0.5">{probeCalc.vpp.toFixed(2)} V</p></div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5"><p className="text-[11px] font-medium text-slate-500">Peak (Vp)</p><p className="font-mono text-lg font-bold text-[#1F2328] mt-0.5">{probeCalc.vpeak.toFixed(2)} V</p></div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5"><p className="text-[11px] font-medium text-slate-500">Sine Vrms</p><p className="font-mono text-lg font-bold text-[#1F2328] mt-0.5">{probeCalc.vrmsSine.toFixed(2)} V</p></div>
              </div>
            </div>
          )}

          {/* 7. BENCH PARTS STOCK COUNTER */}
          {activeId === 'binstock' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-bold text-[#1F2328]">Bench Drawer Stock Counter (Saved Locally)</h3>
                <form onSubmit={addStockItem} className="flex flex-wrap gap-2">
                  <input type="text" value={newStockName} onChange={(e) => setNewStockName(e.target.value)} placeholder="Add part (e.g. 4.7k Ω)" className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs" />
                  <input type="number" min="0" value={newStockQty} onChange={(e) => setNewStockQty(e.target.value)} className="w-16 rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-xs" />
                  <button type="submit" className="inline-flex items-center gap-1 rounded-lg bg-[#075985] text-white px-3 py-1.5 text-xs font-semibold">
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </form>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {stockItems.map((item) => {
                  const low = item.qty < item.minQty;
                  return (
                    <div key={item.id} className={`rounded-xl border p-3.5 flex items-center justify-between gap-2 ${low ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#1F2328] truncate">{item.name}</p>
                        <p className={`text-[11px] ${low ? 'text-amber-800 font-semibold' : 'text-slate-500'}`}>
                          {low ? 'Low stock — restock soon' : 'In drawer'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button type="button" onClick={() => setStockItems((p) => p.map((s) => (s.id === item.id ? { ...s, qty: Math.max(0, s.qty - 1) } : s)))} className="w-7 h-7 rounded-lg border border-slate-300 bg-white font-bold text-xs">−</button>
                        <span className="font-mono text-sm font-bold w-8 text-center">{item.qty}</span>
                        <button type="button" onClick={() => setStockItems((p) => p.map((s) => (s.id === item.id ? { ...s, qty: s.qty + 1 } : s)))} className="w-7 h-7 rounded-lg border border-slate-300 bg-white font-bold text-xs">+</button>
                        <button type="button" onClick={() => setStockItems((p) => p.filter((s) => s.id !== item.id))} className="text-slate-400 hover:text-rose-600 ml-1" aria-label={`Delete ${item.name}`}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 8. BENCH LAP STOPWATCH */}
          {activeId === 'stopwatch' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Bench Stopwatch &amp; Lap Timer</h3>
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-5 text-center space-y-4">
                  <p className="font-mono text-4xl font-bold text-[#0C4A6E] tabular-nums">{formatStopwatchMs(swMs)}</p>
                  <div className="flex flex-wrap justify-center gap-2.5">
                    <button type="button" onClick={() => setSwRunning((r) => !r)} className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold text-white ${swRunning ? 'bg-amber-600' : 'bg-[#075985]'}`}>
                      {swRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{swRunning ? 'Pause' : 'Start'}</span>
                    </button>
                    <button type="button" disabled={swMs === 0} onClick={() => setSwLaps((l) => [swMs, ...l].slice(0, 8))} className="rounded-lg border border-slate-300 bg-white disabled:opacity-50 px-4 py-2 text-xs font-bold text-slate-800">
                      Lap
                    </button>
                    <button type="button" onClick={() => { setSwRunning(false); setSwMs(0); setSwLaps([]); }} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700">
                      Reset
                    </button>
                  </div>
                </div>
              </div>
              <div className="lg:col-span-6 space-y-2">
                <p className="text-xs font-semibold text-slate-600">Recorded Laps</p>
                {swLaps.length === 0 ? (
                  <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">Tap Lap while timing motor rotations, discharge curves, or thermal rise.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {swLaps.map((lapMs, idx) => (
                      <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 flex justify-between font-mono text-xs">
                        <span className="text-slate-500">Lap #{swLaps.length - idx}</span>
                        <strong className="text-[#1F2328]">{formatStopwatchMs(lapMs)}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 9. CAPACITOR 3-DIGIT CODE DECODER */}
          {activeId === 'capcode' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Capacitor 3-Digit Marking Decoder</h3>
                <div className="flex flex-wrap gap-2">
                  {['104K', '473J', '222K', '103M', '105K', '474J', '220J'].map((c) => (
                    <button key={c} type="button" onClick={() => setCapInput(c)} className="px-2.5 py-1.5 font-mono text-[11px] font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:border-[#075985]/40">
                      {c}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Cap Marking (e.g. 104K)</span>
                    <input type="text" maxLength={5} value={capInput} onChange={(e) => setCapInput(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>EIA Voltage Code</span>
                    <select value={capVoltCode} onChange={(e) => setCapVoltCode(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold">
                      {Object.entries(CAP_VOLTAGE_CODES).map(([code, volts]) => (
                        <option key={code} value={code}>{code} ({volts})</option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
              <div className="lg:col-span-6">
                {!capDecoded ? (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-950">Enter 3 digits plus optional tolerance letter (e.g. 104, 473K, 222J).</div>
                ) : (
                  <div className="grid grid-cols-2 gap-3.5">
                    <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                      <p className="text-[11px] font-medium text-[#075985]">Capacitance</p>
                      <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{capDecoded.friendly}</p>
                      <p className="text-[11px] text-slate-600">{capDecoded.nf} nF · {capDecoded.uf} µF</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4">
                      <p className="text-[11px] font-medium text-slate-500">Tolerance &amp; Voltage</p>
                      <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{capDecoded.tolerance}</p>
                      <p className="text-[11px] text-slate-600">Rated: {CAP_VOLTAGE_CODES[capVoltCode]}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 10. USB & RAIL LOAD CHECKER */}
          {activeId === 'railcheck' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">5V USB / Rail Current Budget</h3>
                <div className="flex flex-wrap gap-2">
                  {RAIL_PRESET_LOADS.map((l) => {
                    const on = !!railSelected[l.id];
                    return (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => setRailSelected((prev) => ({ ...prev, [l.id]: !prev[l.id] }))}
                        className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border ${on ? 'bg-[#075985] text-white border-[#075985]' : 'bg-slate-50 text-slate-700 border-slate-200'}`}
                      >
                        {l.name} ({l.ma}mA)
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Extra Custom Load (mA)</span><input type="number" step="10" value={railCustomMa} onChange={(e) => setRailCustomMa(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Supply Limit</span>
                    <select value={railSupplyMa} onChange={(e) => setRailSupplyMa(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold">
                      <option value="500">500 mA (USB 2.0 PC Port)</option>
                      <option value="900">900 mA (USB 3.0 Port)</option>
                      <option value="2000">2000 mA (2A Wall Adapter)</option>
                      <option value="3000">3000 mA (USB-C 3A Supply)</option>
                    </select>
                  </label>
                </div>
              </div>
              <div className="lg:col-span-6 space-y-3.5">
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                    <p className="text-[11px] font-medium text-[#075985]">Total Load Current</p>
                    <p className={`font-mono text-xl font-bold mt-0.5 ${railCalc.overloaded ? 'text-rose-700' : 'text-[#0C4A6E]'}`}>
                      {railCalc.totalMa} mA
                    </p>
                    <p className="text-[11px] text-slate-600">{railCalc.pct.toFixed(0)}% of {railCalc.limitMa} mA limit</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 sm:p-4">
                    <p className="text-[11px] font-medium text-slate-500">Remaining Headroom</p>
                    <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">
                      {Math.max(0, railCalc.limitMa - railCalc.totalMa)} mA
                    </p>
                    <p className="text-[11px] text-slate-600">{railCalc.overloaded ? 'Needs external power!' : 'Safe headroom'}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
