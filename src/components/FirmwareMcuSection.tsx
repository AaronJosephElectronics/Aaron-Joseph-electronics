import React, { useMemo, useState } from 'react';
import {
  Binary,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  Copy,
  Cpu,
  Grid,
  Moon,
  Network,
  Radio,
  Search,
  ShieldAlert,
  Sliders,
  Terminal,
  TrendingUp,
} from 'lucide-react';
import { useExperienceMode } from '../context/ExperienceModeContext';
import { useToolTabSync } from '../context/ToolFinderContext';
import {
  bitmapToCArray,
  calcEsp32DeepSleep,
  calcEsp32Ledc,
  calcFieldBus,
  calcLinearCalibration,
  calcSpiTransfer,
  calcUartTiming,
  ESP32_CLASSIC_PIN_RULES,
  float32ToHex,
  hexToFloat32,
} from './firmwareToolsMath';

type FirmwareToolId =
  | 'ledc'
  | 'deepsleep'
  | 'pintrap'
  | 'arduinomap'
  | 'oledbmp'
  | 'linearize'
  | 'uart'
  | 'spi'
  | 'canrs485'
  | 'ieee754'
  | 'ascii'
  | 'millis';

const TOOL_ITEMS: Array<{
  id: FirmwareToolId;
  label: string;
  short: string;
  icon: React.ReactNode;
}> = [
  { id: 'ledc', label: 'ESP32 LEDC PWM', short: 'Frequency vs max bit-depth table', icon: <Sliders className="w-4 h-4" /> },
  { id: 'deepsleep', label: 'Deep-Sleep Battery', short: 'Sleep µA + wake mA runtime life', icon: <Moon className="w-4 h-4" /> },
  { id: 'pintrap', label: 'ESP32 Pin Safety', short: 'Boot strapping & ADC2 Wi-Fi check', icon: <ShieldAlert className="w-4 h-4" /> },
  { id: 'arduinomap', label: 'Arduino map() Gen', short: 'Safe float constrain + map code', icon: <Code2 className="w-4 h-4" /> },
  { id: 'oledbmp', label: 'OLED Icon C Array', short: 'Paint 16×16 pixels → PROGMEM', icon: <Grid className="w-4 h-4" /> },
  { id: 'linearize', label: '2-Point Calibration', short: 'Slope, offset & C line generator', icon: <TrendingUp className="w-4 h-4" /> },
  { id: 'uart', label: 'UART Baud & Time', short: 'UBRR clock error % & packet ms', icon: <Terminal className="w-4 h-4" /> },
  { id: 'spi', label: 'SPI Clock & FPS', short: 'Display buffer transfer refresh', icon: <Cpu className="w-4 h-4" /> },
  { id: 'canrs485', label: 'CAN / RS-485 Bus', short: '120Ω termination & cable length', icon: <Network className="w-4 h-4" /> },
  { id: 'ieee754', label: 'IEEE-754 Float ↔ Hex', short: 'BE / LE bytes & binary bits', icon: <Binary className="w-4 h-4" /> },
  { id: 'ascii', label: 'ASCII / Bin / Octal', short: 'Text character base converter', icon: <Radio className="w-4 h-4" /> },
  { id: 'millis', label: 'millis() Timer Gen', short: 'Non-blocking Arduino task code', icon: <Clock className="w-4 h-4" /> },
];

const DEFAULT_SMILE_16 = (() => {
  const arr = Array(256).fill(false) as boolean[];
  const pts = [
    [5, 2], [6, 2], [7, 2], [8, 2], [9, 2], [10, 2],
    [3, 3], [4, 3], [11, 3], [12, 3],
    [2, 4], [13, 4], [2, 5], [5, 5], [10, 5], [13, 5],
    [2, 6], [5, 6], [10, 6], [13, 6], [2, 7], [13, 7],
    [2, 8], [13, 8], [2, 9], [5, 9], [10, 9], [13, 9],
    [2, 10], [6, 10], [7, 10], [8, 10], [9, 10], [13, 10],
    [3, 11], [12, 11], [4, 12], [11, 12],
    [5, 13], [6, 13], [7, 13], [8, 13], [9, 13], [10, 13],
  ];
  for (const [x, y] of pts) arr[y * 16 + x] = true;
  return arr;
})();

function num(raw: string, fallback: number): number {
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) ? n : fallback;
}

export const FirmwareMcuSection: React.FC = () => {
  const { isBeginner } = useExperienceMode();
  const [activeId, setActiveId] = useState<FirmwareToolId>('ledc');
  useToolTabSync('firmware-tools', setActiveId);
  const [filter, setFilter] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyCode = async (id: string, text: string) => {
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

  // 1. LEDC PWM
  const [pwmClock, setPwmClock] = useState<80 | 40>(80);
  const [pwmFreq, setPwmFreq] = useState('5000');
  const [pwmBits, setPwmBits] = useState('12');
  const pwmRes = useMemo(
    () => calcEsp32Ledc({ clockMhz: pwmClock, freqHz: num(pwmFreq, 5000), bits: num(pwmBits, 12) }),
    [pwmClock, pwmFreq, pwmBits]
  );

  // 2. Deep-sleep
  const [dsBat, setDsBat] = useState('2500');
  const [dsSleepUa, setDsSleepUa] = useState('150');
  const [dsWakeMa, setDsWakeMa] = useState('120');
  const [dsWakeSec, setDsWakeSec] = useState('5');
  const [dsSleepMin, setDsSleepMin] = useState('15');
  const [dsSelfPct, setDsSelfPct] = useState('3');
  const dsRes = useMemo(
    () =>
      calcEsp32DeepSleep({
        batteryMah: num(dsBat, 2500),
        sleepUa: num(dsSleepUa, 150),
        wakeMa: num(dsWakeMa, 120),
        wakeSec: num(dsWakeSec, 5),
        sleepMin: num(dsSleepMin, 15),
        selfDischargePctMonth: num(dsSelfPct, 3),
      }),
    [dsBat, dsSleepUa, dsWakeMa, dsWakeSec, dsSleepMin, dsSelfPct]
  );

  // 3. Pin trap
  const [selectedGpio, setSelectedGpio] = useState(12);
  const gpioList = Object.keys(ESP32_CLASSIC_PIN_RULES).map(Number).sort((a, b) => a - b);
  const gpioInfo = ESP32_CLASSIC_PIN_RULES[selectedGpio];

  // 4. Arduino map()
  const [mapInMin, setMapInMin] = useState('0');
  const [mapInMax, setMapInMax] = useState('4095');
  const [mapOutMin, setMapOutMin] = useState('0');
  const [mapOutMax, setMapOutMax] = useState('100');
  const [mapClamp, setMapClamp] = useState(true);
  const mapCode = useMemo(() => {
    const imin = num(mapInMin, 0);
    const imax = num(mapInMax, 4095);
    const omin = num(mapOutMin, 0);
    const omax = num(mapOutMax, 100);
    const clampLine = mapClamp ? `raw = constrain(raw, ${Math.min(imin, imax)}, ${Math.max(imin, imax)});\n` : '';
    return `int raw = analogRead(SENSOR_PIN);\n${clampLine}float scaled = ${omin}.0f + (raw - (${imin}.0f)) * (${omax - omin}.0f) / (${imax - imin}.0f);`;
  }, [mapInMin, mapInMax, mapOutMin, mapOutMax, mapClamp]);

  // 5. OLED Bitmap 16x16
  const [bmpName, setBmpName] = useState('custom_icon');
  const [bmpPixels, setBmpPixels] = useState<boolean[]>(DEFAULT_SMILE_16);
  const bmpCode = useMemo(() => bitmapToCArray(bmpPixels, 16, 16, bmpName), [bmpPixels, bmpName]);

  // 6. 2-Point Calibration
  const [calX1, setCalX1] = useState('520');
  const [calY1, setCalY1] = useState('0');
  const [calX2, setCalX2] = useState('3180');
  const [calY2, setCalY2] = useState('100');
  const [calTest, setCalTest] = useState('1850');
  const calRes = useMemo(
    () => calcLinearCalibration(num(calX1, 520), num(calY1, 0), num(calX2, 3180), num(calY2, 100), num(calTest, 1850)),
    [calX1, calY1, calX2, calY2, calTest]
  );

  // 7. UART
  const [uaCpu, setUaCpu] = useState('16');
  const [uaBaud, setUaBaud] = useState('115200');
  const [uaBytes, setUaBytes] = useState('64');
  const uaRes = useMemo(
    () => calcUartTiming({ cpuMhz: num(uaCpu, 16), baud: num(uaBaud, 115200), payloadBytes: num(uaBytes, 64), bitsPerFrame: 10 }),
    [uaCpu, uaBaud, uaBytes]
  );

  // 8. SPI
  const [spBaseMhz, setSpBaseMhz] = useState('80');
  const [spDiv, setSpDiv] = useState('2');
  const [spBytes, setSpBytes] = useState('76800');
  const [spOhUs, setSpOhUs] = useState('50');
  const spRes = useMemo(
    () => calcSpiTransfer({ baseClockMhz: num(spBaseMhz, 80), divider: num(spDiv, 2), bytes: num(spBytes, 76800), overheadUs: num(spOhUs, 50) }),
    [spBaseMhz, spDiv, spBytes, spOhUs]
  );

  // 9. CAN / RS-485
  const [fbType, setFbType] = useState<'can' | 'rs485'>('can');
  const [fbKbps, setFbKbps] = useState('500');
  const [fbMeters, setFbMeters] = useState('25');
  const [fbNodes, setFbNodes] = useState('8');
  const fbRes = useMemo(
    () => calcFieldBus({ busType: fbType, kbps: num(fbKbps, 500), cableMeters: num(fbMeters, 25), nodes: num(fbNodes, 8), busOhms: 120 }),
    [fbType, fbKbps, fbMeters, fbNodes]
  );

  // 10. IEEE-754
  const [fpVal, setFpVal] = useState('3.14159');
  const [fpHexIn, setFpHexIn] = useState('40490FD0');
  const fpRes = useMemo(() => float32ToHex(num(fpVal, 0)), [fpVal]);
  const fpFromHex = useMemo(() => hexToFloat32(fpHexIn), [fpHexIn]);

  // 11. ASCII / Bin / Octal
  const [ascText, setAscText] = useState('AJE');
  const ascRows = useMemo(
    () =>
      Array.from(ascText.slice(0, 12)).map((ch) => {
        const code = ch.codePointAt(0) ?? 0;
        return {
          ch,
          dec: code,
          hex: `0x${code.toString(16).toUpperCase().padStart(2, '0')}`,
          oct: `0${code.toString(8).padStart(3, '0')}`,
          bin: code.toString(2).padStart(8, '0'),
        };
      }),
    [ascText]
  );

  // 12. millis() timer generator
  const [msName, setMsName] = useState('sensorRead');
  const [msInterval, setMsInterval] = useState('1000');
  const [msAction, setMsAction] = useState('readAndPublish();');
  const millisCode = useMemo(() => {
    const fn = msName.replace(/[^a-zA-Z0-9_]/g, '') || 'task';
    const interval = Math.max(1, Math.round(num(msInterval, 1000)));
    return `unsigned long prev_${fn} = 0;\nconst unsigned long INTERVAL_${fn.toUpperCase()} = ${interval}UL;\n\nvoid loop() {\n  unsigned long now = millis();\n  if (now - prev_${fn} >= INTERVAL_${fn.toUpperCase()}) {\n    prev_${fn} = now;\n    ${msAction}\n  }\n}`;
  }, [msName, msInterval, msAction]);

  if (isBeginner) {
    return null;
  }

  return (
    <section id="firmware-tools" className="py-16 lg:py-20 bg-white border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#075985]">
              <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Pro Section 4 · Microcontroller, ESP32 &amp; Firmware</span>
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2328] tracking-tight">
              ESP32, Protocols &amp; Firmware Generators
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              LEDC PWM limits, deep-sleep life, ESP32 boot/ADC2 pin checker, OLED C-array icon painter, calibration math, UART/SPI/CAN timing, IEEE-754 float bytes, and millis() code.
            </p>
          </div>
          <div className="relative w-full md:w-64 shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter MCU / firmware..."
              className="w-full rounded-xl border border-slate-300 bg-white pl-8 pr-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#075985]"
            />
          </div>
        </div>

        {/* Compact Spaced Tab Selector */}
        <div className="flex flex-wrap items-center gap-3" role="tablist" aria-label="Microcontroller and Firmware tools">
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

          {/* 1. ESP32 LEDC PWM */}
          {activeId === 'ledc' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">ESP32 LEDC PWM Frequency vs Resolution</h3>
                <div className="grid grid-cols-3 gap-3">
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>APB Clock</span>
                    <select value={pwmClock} onChange={(e) => setPwmClock(Number(e.target.value) as 80 | 40)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold">
                      <option value={80}>80 MHz (ESP32)</option>
                      <option value={40}>40 MHz (XTAL)</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>PWM Freq (Hz)</span>
                    <input type="number" value={pwmFreq} onChange={(e) => setPwmFreq(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Duty Bits (1–16)</span>
                    <input type="number" min="1" max="16" value={pwmBits} onChange={(e) => setPwmBits(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                </div>
                <pre className="rounded-xl bg-[#111318] text-slate-100 p-3.5 text-xs font-mono overflow-x-auto leading-relaxed">
                  {`ledcAttach(PWM_PIN, ${Math.round(num(pwmFreq, 5000))}, ${pwmBits}); // Arduino-ESP32 v3\nledcWrite(PWM_PIN, ${Math.round(pwmRes.maxDuty / 2)}); // 50% duty`}
                </pre>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">Max Valid Bits at {pwmFreq} Hz</p>
                  <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{pwmRes.maxBitsClamped}-bit</p>
                  <p className="text-[11px] text-slate-600">{pwmRes.valid ? 'Your bit depth fits cleanly!' : 'Exceeds clock limit — lower freq or bits!'}</p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Duty Range ({pwmBits}-bit)</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">0 – {pwmRes.maxDuty}</p>
                  <p className="text-[11px] text-slate-600">Max freq: {(pwmRes.maxFreqForChosenBits / 1000).toFixed(1)} kHz</p>
                </div>
              </div>
            </div>
          )}

          {/* 2. DEEP SLEEP */}
          {activeId === 'deepsleep' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">ESP32 Deep-Sleep Battery Life Estimator</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Battery (mAh)</span><input type="number" value={dsBat} onChange={(e) => setDsBat(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Sleep (µA)</span><input type="number" value={dsSleepUa} onChange={(e) => setDsSleepUa(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Wake Wi-Fi (mA)</span><input type="number" value={dsWakeMa} onChange={(e) => setDsWakeMa(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Wake Time (s)</span><input type="number" step="0.5" value={dsWakeSec} onChange={(e) => setDsWakeSec(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Sleep (min)</span><input type="number" value={dsSleepMin} onChange={(e) => setDsSleepMin(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Self-Disch %</span><input type="number" value={dsSelfPct} onChange={(e) => setDsSelfPct(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">Realistic Runtime</p>
                  <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{dsRes.effectiveDays.toFixed(0)} days</p>
                  <p className="text-[11px] text-slate-600">~{(dsRes.effectiveDays / 30).toFixed(1)} months (incl. 85% usable)</p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Average Current</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{dsRes.avgMa.toFixed(2)} mA</p>
                  <p className="text-[11px] text-slate-600">Wake uses {dsRes.wakeSharePct.toFixed(0)}% of battery</p>
                </div>
              </div>
            </div>
          )}

          {/* 3. ESP32 PIN SAFETY CHECKER */}
          {activeId === 'pintrap' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-7 space-y-3.5">
                <h3 className="text-lg font-bold text-[#1F2328]">ESP32 Boot Strapping, Input-Only &amp; ADC2 Checker</h3>
                <div className="flex flex-wrap gap-2">
                  {gpioList.map((g) => {
                    const rule = ESP32_CLASSIC_PIN_RULES[g];
                    const active = g === selectedGpio;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setSelectedGpio(g)}
                        className={`px-2.5 py-1.5 rounded-lg border font-mono text-xs font-bold transition-colors ${
                          active
                            ? 'bg-[#075985] text-white border-[#075985]'
                            : rule.strapping
                              ? 'bg-amber-50 text-amber-900 border-amber-300'
                              : rule.inputOnly
                                ? 'bg-sky-50 text-sky-900 border-sky-200'
                                : 'bg-white text-slate-800 border-slate-200'
                        }`}
                      >
                        GPIO {g}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="font-mono text-base font-bold text-[#1F2328]">GPIO {selectedGpio}</span>
                  <span className={`px-2 py-0.5 rounded font-semibold text-[11px] ${gpioInfo.safeGeneralIo ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}`}>
                    {gpioInfo.safeGeneralIo ? 'Safe General I/O' : gpioInfo.inputOnly ? 'Input-Only' : 'Strapping Caution'}
                  </span>
                </div>
                <p><strong>ADC / DAC:</strong> <span className="font-mono">{gpioInfo.adcChannel}</span></p>
                <p><strong>Wi-Fi + ADC Conflict:</strong> {gpioInfo.wifiConflict ? <span className="text-rose-700 font-semibold">Yes (ADC2 fails when Wi-Fi is active)</span> : <span className="text-emerald-700 font-semibold">No</span>}</p>
                {gpioInfo.strapping && <p><strong>Boot Strapping:</strong> <span className="text-amber-800 font-semibold">{gpioInfo.strapping}</span></p>}
                <p className="text-slate-600 pt-1">{gpioInfo.note}</p>
              </div>
            </div>
          )}

          {/* 4. ARDUINO MAP() */}
          {activeId === 'arduinomap' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Arduino Float map() &amp; Constrain Generator</h3>
                <div className="grid grid-cols-2 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Input Min</span><input type="number" value={mapInMin} onChange={(e) => setMapInMin(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Input Max</span><input type="number" value={mapInMax} onChange={(e) => setMapInMax(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Output Min</span><input type="number" value={mapOutMin} onChange={(e) => setMapOutMin(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Output Max</span><input type="number" value={mapOutMax} onChange={(e) => setMapOutMax(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input type="checkbox" checked={mapClamp} onChange={(e) => setMapClamp(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-[#075985]" />
                  <span>Add constrain() so noisy readings don&apos;t go out of bounds</span>
                </label>
              </div>
              <div className="lg:col-span-6 relative">
                <pre className="rounded-xl bg-[#111318] text-slate-100 p-4 text-xs font-mono overflow-x-auto leading-relaxed">{mapCode}</pre>
                <button type="button" onClick={() => void copyCode('map', mapCode)} className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg bg-white/15 hover:bg-white/25 text-white px-2.5 py-1 text-[11px] font-semibold">
                  {copiedId === 'map' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedId === 'map' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
          )}

          {/* 5. OLED BITMAP PAINTER */}
          {activeId === 'oledbmp' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-[#1F2328]">16×16 OLED Icon → C Array</h3>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => setBmpPixels(DEFAULT_SMILE_16)} className="px-2.5 py-1 text-[11px] font-semibold rounded-lg border border-slate-200 bg-white">Sample</button>
                    <button type="button" onClick={() => setBmpPixels(Array(256).fill(false))} className="px-2.5 py-1 text-[11px] font-semibold rounded-lg border border-slate-200 bg-white">Clear</button>
                  </div>
                </div>
                <input type="text" value={bmpName} onChange={(e) => setBmpName(e.target.value)} placeholder="Array name" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs" />
                <div className="grid grid-cols-16 gap-0.5 bg-slate-900 p-2 rounded-xl w-fit mx-auto select-none">
                  {bmpPixels.map((on, idx) => (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`Pixel ${idx}`}
                      onClick={() => setBmpPixels((prev) => prev.map((v, i) => (i === idx ? !v : v)))}
                      className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-[2px] transition-colors ${on ? 'bg-sky-400' : 'bg-slate-800 hover:bg-slate-700'}`}
                    />
                  ))}
                </div>
              </div>
              <div className="lg:col-span-6 relative">
                <pre className="rounded-xl bg-[#111318] text-slate-100 p-4 text-[11px] font-mono overflow-x-auto leading-relaxed">{bmpCode}</pre>
                <button type="button" onClick={() => void copyCode('bmp', bmpCode)} className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg bg-white/15 hover:bg-white/25 text-white px-2.5 py-1 text-[11px] font-semibold">
                  {copiedId === 'bmp' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedId === 'bmp' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
          )}

          {/* 6. 2-POINT SENSOR CALIBRATION */}
          {activeId === 'linearize' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">2-Point Sensor Linear Calibration</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Raw Point 1</span><input type="number" value={calX1} onChange={(e) => setCalX1(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>True Value 1</span><input type="number" value={calY1} onChange={(e) => setCalY1(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Raw Point 2</span><input type="number" value={calX2} onChange={(e) => setCalX2(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>True Value 2</span><input type="number" value={calY2} onChange={(e) => setCalY2(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700 col-span-2 sm:col-span-2"><span>Test Raw Input</span><input type="number" value={calTest} onChange={(e) => setCalTest(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                </div>
              </div>
              <div className="lg:col-span-6 space-y-3.5">
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5"><p className="text-[11px] font-medium text-[#075985]">Slope (m)</p><p className="font-mono text-lg font-bold text-[#0C4A6E] mt-0.5">{calRes.slope.toFixed(5)}</p></div>
                  <div className="rounded-xl bg-white border border-slate-200 p-3.5"><p className="text-[11px] font-medium text-slate-500">Offset (b)</p><p className="font-mono text-lg font-bold text-[#1F2328] mt-0.5">{calRes.offset.toFixed(3)}</p></div>
                  <div className="rounded-xl bg-white border border-slate-200 p-3.5"><p className="text-[11px] font-medium text-slate-500">Test Result</p><p className="font-mono text-lg font-bold text-emerald-700 mt-0.5">{calRes.predictedY.toFixed(2)}</p></div>
                </div>
                <pre className="rounded-xl bg-[#111318] text-slate-100 p-3.5 text-xs font-mono overflow-x-auto">
                  {`float calibrated = ${calRes.slope.toFixed(6)}f * raw + (${calRes.offset.toFixed(3)}f);`}
                </pre>
              </div>
            </div>
          )}

          {/* 7. UART BAUD ERROR */}
          {activeId === 'uart' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">UART Baud Rate Error &amp; Transfer Time</h3>
                <div className="grid grid-cols-3 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>CPU (MHz)</span><input type="number" value={uaCpu} onChange={(e) => setUaCpu(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Target Baud</span><input type="number" value={uaBaud} onChange={(e) => setUaBaud(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Packet Bytes</span><input type="number" value={uaBytes} onChange={(e) => setUaBytes(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">Baud Error (UBRR={uaRes.ubrr})</p>
                  <p className={`font-mono text-xl font-bold mt-0.5 ${uaRes.risky ? 'text-rose-700' : 'text-emerald-700'}`}>{uaRes.errorPct >= 0 ? '+' : ''}{uaRes.errorPct.toFixed(2)}%</p>
                  <p className="text-[11px] text-slate-600">Actual: {Math.round(uaRes.actualBaud)} bps {uaRes.risky ? '(>2% risk!)' : '(Safe)'}</p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Packet Time (8N1)</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{uaRes.txTimeMs.toFixed(2)} ms</p>
                  <p className="text-[11px] text-slate-600">{Math.round(uaRes.bytesPerSec)} B/sec</p>
                </div>
              </div>
            </div>
          )}

          {/* 8. SPI CLOCK & TRANSFER */}
          {activeId === 'spi' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">SPI Clock Divider &amp; Frame FPS</h3>
                <div className="grid grid-cols-2 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>APB Clock (MHz)</span><input type="number" value={spBaseMhz} onChange={(e) => setSpBaseMhz(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Clock Divider</span><select value={spDiv} onChange={(e) => setSpDiv(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold">{[1, 2, 4, 8, 16, 32, 64].map((d) => <option key={d} value={String(d)}>÷ {d}</option>)}</select></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Bytes / Frame</span><input type="number" value={spBytes} onChange={(e) => setSpBytes(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Overhead (µs)</span><input type="number" value={spOhUs} onChange={(e) => setSpOhUs(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5"><p className="text-[11px] font-medium text-[#075985]">SPI Clock</p><p className="font-mono text-lg font-bold text-[#0C4A6E] mt-0.5">{spRes.spiMhz.toFixed(1)} MHz</p></div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5"><p className="text-[11px] font-medium text-slate-500">Transfer</p><p className="font-mono text-lg font-bold text-[#1F2328] mt-0.5">{spRes.totalMs.toFixed(2)} ms</p></div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5"><p className="text-[11px] font-medium text-slate-500">Max FPS</p><p className="font-mono text-lg font-bold text-emerald-700 mt-0.5">{Math.round(spRes.maxFps)}</p></div>
              </div>
            </div>
          )}

          {/* 9. CAN / RS-485 */}
          {activeId === 'canrs485' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-[#1F2328]">CAN Bus / RS-485 Termination</h3>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-semibold">
                    {([['can', 'CAN Bus'], ['rs485', 'RS-485']] as const).map(([t, l]) => (
                      <button key={t} type="button" onClick={() => setFbType(t)} className={`px-2.5 py-1 rounded-md ${fbType === t ? 'bg-[#075985] text-white' : 'text-slate-600'}`}>{l}</button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Speed (kbps)</span><input type="number" value={fbKbps} onChange={(e) => setFbKbps(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Cable (m)</span><input type="number" value={fbMeters} onChange={(e) => setFbMeters(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700"><span>Nodes</span><input type="number" value={fbNodes} onChange={(e) => setFbNodes(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">End Resistors</p>
                  <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">2 × 120 Ω</p>
                  <p className="text-[11px] text-slate-600">Unpowered multimeter ≈ {fbRes.rParallelBus} Ω</p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Max Distance Check</p>
                  <p className={`font-mono text-lg font-bold mt-0.5 ${fbRes.lengthOk ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {fbRes.lengthOk ? 'OK' : 'Too Long!'} (≤ {fbRes.maxRecommendedMeters} m)
                  </p>
                  <p className="text-[11px] text-slate-600">Bit time: {fbRes.bitTimeUs.toFixed(2)} µs</p>
                </div>
              </div>
            </div>
          )}

          {/* 10. IEEE-754 FLOAT <-> HEX */}
          {activeId === 'ieee754' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <h3 className="text-base font-bold text-[#1F2328]">Float32 → Hex / Binary</h3>
                <input type="number" step="any" value={fpVal} onChange={(e) => setFpVal(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
                <div className="space-y-1 text-xs font-mono">
                  <p><span className="font-sans text-slate-500">Big-Endian:</span> <strong className="text-[#075985]">{fpRes.hexBe}</strong></p>
                  <p><span className="font-sans text-slate-500">Little-Endian (ESP32/ARM):</span> <strong>{fpRes.hexLe}</strong></p>
                  <p className="text-[11px] break-all"><span className="font-sans text-slate-500">S | Exp | Mantissa:</span> {fpRes.bin}</p>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <h3 className="text-base font-bold text-[#1F2328]">4-Byte Hex → Float32</h3>
                <input type="text" value={fpHexIn} onChange={(e) => setFpHexIn(e.target.value)} placeholder="40490FD0" className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
                <div className="rounded-lg bg-[#F0F9FF] border border-[#075985]/20 p-3">
                  <p className="text-[11px] font-medium text-[#075985]">Decoded Float</p>
                  <p className="font-mono text-lg font-bold text-[#0C4A6E]">{fpFromHex !== null ? fpFromHex : 'Enter 8 hex chars'}</p>
                </div>
              </div>
            </div>
          )}

          {/* 11. ASCII / BIN / OCTAL */}
          {activeId === 'ascii' && (
            <div className="space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h3 className="text-lg font-bold text-[#1F2328]">ASCII / Binary / Hex / Octal Converter</h3>
                <input type="text" value={ascText} onChange={(e) => setAscText(e.target.value)} placeholder="Type text (up to 12 chars)..." className="w-full sm:w-64 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
              </div>
              <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-slate-50 border-b border-slate-200 font-sans text-slate-600">
                    <tr><th className="py-2 px-3">Char</th><th className="py-2 px-3">Dec</th><th className="py-2 px-3">Hex</th><th className="py-2 px-3">Octal</th><th className="py-2 px-3">Binary (8-bit)</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ascRows.map((r, i) => (
                      <tr key={i}><td className="py-2 px-3 font-bold text-[#075985]">{r.ch}</td><td className="py-2 px-3">{r.dec}</td><td className="py-2 px-3">{r.hex}</td><td className="py-2 px-3">{r.oct}</td><td className="py-2 px-3">{r.bin}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 12. MILLIS() TIMER GENERATOR */}
          {activeId === 'millis' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-5 space-y-3.5">
                <h3 className="text-lg font-bold text-[#1F2328]">Non-Blocking millis() Timer Generator</h3>
                <label className="block space-y-1 text-xs font-semibold text-slate-700"><span>Task Name</span><input type="text" value={msName} onChange={(e) => setMsName(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                <label className="block space-y-1 text-xs font-semibold text-slate-700"><span>Interval (ms)</span><input type="number" value={msInterval} onChange={(e) => setMsInterval(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
                <label className="block space-y-1 text-xs font-semibold text-slate-700"><span>Action Line</span><input type="text" value={msAction} onChange={(e) => setMsAction(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" /></label>
              </div>
              <div className="lg:col-span-7 relative">
                <pre className="rounded-xl bg-[#111318] text-slate-100 p-4 text-xs font-mono overflow-x-auto leading-relaxed">{millisCode}</pre>
                <button type="button" onClick={() => void copyCode('millis', millisCode)} className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg bg-white/15 hover:bg-white/25 text-white px-2.5 py-1 text-[11px] font-semibold">
                  {copiedId === 'millis' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedId === 'millis' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
