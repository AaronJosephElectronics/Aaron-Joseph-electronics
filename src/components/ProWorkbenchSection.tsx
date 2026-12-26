import React, { useMemo, useState } from 'react';
import {
  Binary,
  Check,
  Copy,
  Cpu,
  Flame,
  GitMerge,
  HardDrive,
  Radio,
  TriangleAlert,
  Waves,
} from 'lucide-react';
import { useExperienceMode } from '../context/ExperienceModeContext';
import { useToolTabSync } from '../context/ToolFinderContext';
import {
  crc16Modbus,
  crc8Maxim,
  crc8Smbus,
  findBestE24Pairs,
  findOpAmpRatioPair,
  formatFaradsFromUf,
  formatHex,
  formatOhms,
  nearestE24Value,
  parseComponentList,
  parseHexBytes,
  sum8Checksum,
  xorChecksum,
} from './proToolsMath';

type ProTab = 'series' | 'thermal' | 'protocol' | 'bus_adc' | 'memory' | 'opamp';

const THERMAL_PRESETS = [
  { id: 'ams1117', label: 'AMS1117-3.3 (5→3.3V)', vin: 5, vout: 3.3, current: 0.5, thetaJa: 90, thetaJc: 15, tjMax: 125, rdsOn: 0, isMosfet: false },
  { id: 'lm7805', label: 'LM7805 TO-220 (12→5V)', vin: 12, vout: 5, current: 0.5, thetaJa: 65, thetaJc: 5, tjMax: 125, rdsOn: 0, isMosfet: false },
  { id: 'lm317', label: 'LM317 TO-220 (12→5V)', vin: 12, vout: 5, current: 0.8, thetaJa: 50, thetaJc: 4, tjMax: 125, rdsOn: 0, isMosfet: false },
  { id: 'mosfet', label: 'MOSFET (IRLML / TO-220)', vin: 12, vout: 12, current: 6, thetaJa: 62, thetaJc: 3, tjMax: 150, rdsOn: 0.044, isMosfet: true },
];

const DISPLAY_PRESETS = [
  { id: 'ssd1306', label: 'SSD1306 OLED (128×64)', w: 128, h: 64, bpp: 1 },
  { id: 'st7735', label: 'ST7735 TFT (128×160)', w: 128, h: 160, bpp: 16 },
  { id: 'st7789', label: 'ST7789 TFT (240×240)', w: 240, h: 240, bpp: 16 },
  { id: 'gc9a01', label: 'GC9A01 Round (240×240)', w: 240, h: 240, bpp: 16 },
  { id: 'ili9341', label: 'ILI9341 TFT (240×320)', w: 240, h: 320, bpp: 16 },
];

const ADC_BATTERY_PRESETS = [
  { id: 'lipo1s', label: '1S LiPo (4.2V)', maxV: 4.2, minV: 3.0 },
  { id: 'lipo2s', label: '2S LiPo (8.4V)', maxV: 8.4, minV: 6.0 },
  { id: 'lipo3s', label: '3S LiPo (12.6V)', maxV: 12.6, minV: 9.0 },
  { id: 'sla12', label: '12V Battery (14.8V)', maxV: 14.8, minV: 11.2 },
  { id: 'sys24', label: '24V Rail (28.8V)', maxV: 28.8, minV: 20.0 },
];

interface PartitionSpec {
  name: string;
  type: string;
  subType: string;
  sizeKb: number;
  color: string;
}

function buildPartitions(flashMb: 4 | 8 | 16, layout: 'default_ota' | 'huge_app' | 'big_fs'): PartitionSpec[] {
  const totalKb = flashMb * 1024;
  // Reserve bootloader + partition table (64KB) + NVS (20KB) + otadata (8KB) + phy_init (4KB) + alignment -> 64KB base
  const nvsKb = 20;
  const otadataKb = 8;
  const usableKb = totalKb - 64; // starting offset 0x10000 for app/data

  if (layout === 'huge_app') {
    const appKb = Math.floor((usableKb * 0.72) / 64) * 64;
    const fsKb = totalKb - 64 - nvsKb - otadataKb - appKb;
    return [
      { name: 'nvs', type: 'data', subType: 'nvs', sizeKb: nvsKb, color: 'bg-slate-400' },
      { name: 'otadata', type: 'data', subType: 'ota', sizeKb: otadataKb, color: 'bg-slate-500' },
      { name: 'app0', type: 'app', subType: 'ota_0', sizeKb: appKb, color: 'bg-[#075985]' },
      { name: 'spiffs', type: 'data', subType: 'spiffs', sizeKb: Math.max(64, fsKb), color: 'bg-emerald-600' },
    ];
  }

  const appRatio = layout === 'big_fs' ? 0.25 : 0.35;
  const appKb = Math.floor((usableKb * appRatio) / 64) * 64;
  const fsKb = totalKb - 64 - nvsKb - otadataKb - appKb * 2;
  return [
    { name: 'nvs', type: 'data', subType: 'nvs', sizeKb: nvsKb, color: 'bg-slate-400' },
    { name: 'otadata', type: 'data', subType: 'ota', sizeKb: otadataKb, color: 'bg-slate-500' },
    { name: 'app0', type: 'app', subType: 'ota_0', sizeKb: appKb, color: 'bg-[#075985]' },
    { name: 'app1', type: 'app', subType: 'ota_1', sizeKb: appKb, color: 'bg-sky-600' },
    { name: 'spiffs', type: 'data', subType: 'spiffs', sizeKb: Math.max(64, fsKb), color: 'bg-emerald-600' },
  ];
}

export const ProWorkbenchSection: React.FC = () => {
  const { isBeginner } = useExperienceMode();
  const [activeTab, setActiveTab] = useState<ProTab>('series');
  useToolTabSync('pro-tools', setActiveTab);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  // --- 1. Series / Parallel & E24 Target Matcher ---
  const [spMode, setSpMode] = useState<'resistor' | 'capacitor'>('resistor');
  const [spListRaw, setSpListRaw] = useState('1k, 2.2k, 4.7k');
  const [spTargetRaw, setSpTargetRaw] = useState('3.7k');

  const spCalc = useMemo(() => {
    const values = parseComponentList(spListRaw, spMode);
    const series = values.reduce((a, b) => a + b, 0);
    const parallel = values.length > 0 ? 1 / values.reduce((a, b) => a + 1 / b, 0) : 0;
    const targetArr = parseComponentList(spTargetRaw, spMode);
    const target = targetArr[0] ?? 0;
    const pairs = target > 0 ? findBestE24Pairs(target, spMode) : [];
    return { values, series, parallel, target, pairs };
  }, [spListRaw, spTargetRaw, spMode]);

  // --- 2. Thermal & Heatsink ---
  const [thPresetId, setThPresetId] = useState('lm7805');
  const [thIsMosfet, setThIsMosfet] = useState(false);
  const [thVin, setThVin] = useState('12');
  const [thVout, setThVout] = useState('5');
  const [thCurrent, setThCurrent] = useState('0.5');
  const [thRdsOn, setThRdsOn] = useState('0.044');
  const [thAmbient, setThAmbient] = useState('30');
  const [thTjMax, setThTjMax] = useState('125');
  const [thThetaJa, setThThetaJa] = useState('65');
  const [thThetaJc, setThThetaJc] = useState('5');
  const [thThetaCs, setThThetaCs] = useState('0.5');

  const thermalCalc = useMemo(() => {
    const vin = Math.max(0.1, Number.parseFloat(thVin) || 0);
    const vout = Math.max(0, Number.parseFloat(thVout) || 0);
    const i = Math.max(0.01, Number.parseFloat(thCurrent) || 0);
    const rds = Math.max(0.0001, Number.parseFloat(thRdsOn) || 0);
    const amb = Number.parseFloat(thAmbient) || 25;
    const tjMax = Math.max(50, Number.parseFloat(thTjMax) || 125);
    const tJa = Math.max(1, Number.parseFloat(thThetaJa) || 65);
    const tJc = Math.max(0.1, Number.parseFloat(thThetaJc) || 5);
    const tCs = Math.max(0, Number.parseFloat(thThetaCs) || 0.5);

    const powerLossW = thIsMosfet ? i * i * rds : Math.max(0, (vin - vout) * i);
    const loadW = thIsMosfet ? vin * i : vout * i;
    const efficiencyPct = loadW + powerLossW > 0 ? (loadW / (loadW + powerLossW)) * 100 : 0;
    const tjBare = amb + powerLossW * tJa;
    const safeTjTarget = tjMax - 20;
    const maxTotalTheta = powerLossW > 0 ? (safeTjTarget - amb) / powerLossW : Infinity;
    const maxHeatsinkTheta = maxTotalTheta - tJc - tCs;
    const needsHeatsink = tjBare > safeTjTarget;

    return { powerLossW, efficiencyPct, tjBare, safeTjTarget, maxHeatsinkTheta, needsHeatsink };
  }, [thIsMosfet, thVin, thVout, thCurrent, thRdsOn, thAmbient, thTjMax, thThetaJa, thThetaJc, thThetaCs]);

  // --- 3. Hex / Bitwise & Checksum Lab ---
  const [bitValue, setBitValue] = useState(0x2a);
  const [packetRaw, setPacketRaw] = useState('01 03 00 00 00 02');

  const packetCalc = useMemo(() => {
    const bytes = parseHexBytes(packetRaw);
    const crc8s = crc8Smbus(bytes);
    const crc8m = crc8Maxim(bytes);
    const crc16 = crc16Modbus(bytes);
    const crc16Lo = crc16 & 0xff;
    const crc16Hi = (crc16 >> 8) & 0xff;
    const xor = xorChecksum(bytes);
    const sum = sum8Checksum(bytes);
    const u16Be = bytes.length >= 2 ? (bytes[0] << 8) | bytes[1] : null;
    const u16Le = bytes.length >= 2 ? (bytes[1] << 8) | bytes[0] : null;
    const i16Be = u16Be !== null ? (u16Be & 0x8000 ? u16Be - 0x10000 : u16Be) : null;
    const i16Le = u16Le !== null ? (u16Le & 0x8000 ? u16Le - 0x10000 : u16Le) : null;
    const modbusFrame = [...bytes, crc16Lo, crc16Hi]
      .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
      .join(' ');
    return { bytes, crc8s, crc8m, crc16, crc16Lo, crc16Hi, xor, sum, u16Be, u16Le, i16Be, i16Le, modbusFrame };
  }, [packetRaw]);

  // --- 4. I2C Pull-up & Battery ADC Scaler ---
  const [i2cVcc, setI2cVcc] = useState<'3.3' | '5'>('3.3');
  const [i2cSpeed, setI2cSpeed] = useState<'100' | '400' | '1000'>('400');
  const [i2cCapPf, setI2cCapPf] = useState('100');

  const i2cCalc = useMemo(() => {
    const vcc = Number.parseFloat(i2cVcc);
    const cb = Math.max(10, Number.parseFloat(i2cCapPf) || 100) * 1e-12;
    const maxRiseSec = i2cSpeed === '100' ? 1000e-9 : i2cSpeed === '400' ? 300e-9 : 120e-9;
    const iolAmps = i2cSpeed === '1000' ? 0.02 : 0.003; // 3mA standard/fast, 20mA fast+
    const rMin = (vcc - 0.4) / iolAmps;
    const rMax = maxRiseSec / (0.8473 * cb);
    const target = Math.sqrt(Math.max(rMin, 1) * Math.max(rMax, rMin));
    const recommended = nearestE24Value(Math.min(Math.max(target, rMin), rMax > rMin ? rMax : rMin), 'nearest');
    return { rMin, rMax, recommended, maxRiseNs: Math.round(maxRiseSec * 1e9), invalidRange: rMin > rMax };
  }, [i2cVcc, i2cSpeed, i2cCapPf]);

  const [adcMaxV, setAdcMaxV] = useState('12.6');
  const [adcRefV, setAdcRefV] = useState('3.3');
  const [adcBits, setAdcBits] = useState<'12' | '10'>('12');
  const [adcR1, setAdcR1] = useState('100000');

  const adcCalc = useMemo(() => {
    const maxV = Math.max(0.5, Number.parseFloat(adcMaxV) || 12.6);
    const refV = Math.max(0.5, Number.parseFloat(adcRefV) || 3.3);
    const r1 = Math.max(100, Number.parseFloat(adcR1) || 100000);
    const targetVadc = refV * 0.9; // 10% headroom so ADC doesn't clip
    const rawR2 = maxV > targetVadc ? (r1 * targetVadc) / (maxV - targetVadc) : r1 * 10;
    const r2 = nearestE24Value(rawR2, 'down');
    const ratio = (r1 + r2) / r2;
    const actualVadcMax = maxV / ratio;
    const counts = adcBits === '12' ? 4095 : 1023;
    const mvPerStep = ((refV * ratio) / counts) * 1000;
    const leakageUa = (maxV / (r1 + r2)) * 1_000_000;
    const snippet = `float vBat = (analogRead(ADC_PIN) / ${counts}.0f) * ${refV.toFixed(2)}f * ${ratio.toFixed(4)}f;`;
    return { r1, r2, ratio, actualVadcMax, mvPerStep, leakageUa, snippet };
  }, [adcMaxV, adcRefV, adcBits, adcR1]);

  // --- 5. Display RAM & ESP32 Flash Partition Planner ---
  const [dispW, setDispW] = useState('128');
  const [dispH, setDispH] = useState('160');
  const [dispBpp, setDispBpp] = useState('16');
  const [dispBuffers, setDispBuffers] = useState<'1' | '2'>('1');

  const dispCalc = useMemo(() => {
    const w = Math.max(1, Math.round(Number.parseFloat(dispW) || 128));
    const h = Math.max(1, Math.round(Number.parseFloat(dispH) || 160));
    const bpp = Number.parseFloat(dispBpp) || 16;
    const buf = Number.parseInt(dispBuffers, 10) || 1;
    const bytes = Math.ceil((w * h * bpp) / 8) * buf;
    const kb = bytes / 1024;
    const pctEsp32 = (kb / 320) * 100; // ~320KB usable heap on standard ESP32
    return { w, h, bytes, kb, pctEsp32, needsPsram: kb > 160 };
  }, [dispW, dispH, dispBpp, dispBuffers]);

  const [flashMb, setFlashMb] = useState<4 | 8 | 16>(4);
  const [partLayout, setPartLayout] = useState<'default_ota' | 'huge_app' | 'big_fs'>('default_ota');

  const partitions = useMemo(() => buildPartitions(flashMb, partLayout), [flashMb, partLayout]);
  const partitionCsv = useMemo(() => {
    let offsetBytes = 0x9000;
    const lines = ['# Name,   Type, SubType, Offset,   Size,     Flags'];
    for (const p of partitions) {
      if (p.name === 'app0' && offsetBytes < 0x10000) offsetBytes = 0x10000;
      const sizeBytes = p.sizeKb * 1024;
      lines.push(
        `${p.name.padEnd(9)}, ${p.type.padEnd(4)}, ${p.subType.padEnd(7)}, 0x${offsetBytes.toString(16).padStart(6, '0')}, 0x${sizeBytes.toString(16).padStart(6, '0')},`
      );
      offsetBytes += sizeBytes;
    }
    return lines.join('\n');
  }, [partitions]);

  // --- 6. Op-Amp Gain & Active Filter ---
  const [opTopology, setOpTopology] = useState<'noninv' | 'inv' | 'diff'>('noninv');
  const [opGainTarget, setOpGainTarget] = useState('5');
  const [opCapNf, setOpCapNf] = useState('10');

  const opCalc = useMemo(() => {
    const g = Math.max(0.1, Number.parseFloat(opGainTarget) || 1);
    const ratioTarget = opTopology === 'noninv' ? Math.max(0.05, g - 1) : g;
    const pair = findOpAmpRatioPair(ratioTarget);
    const actualGain = opTopology === 'noninv' ? 1 + pair.actualRatio : pair.actualRatio;
    const gainDb = 20 * Math.log10(Math.max(0.0001, actualGain));
    const gainErrPct = Math.abs((actualGain - g) / g) * 100;
    const capF = Math.max(0.001, Number.parseFloat(opCapNf) || 0) * 1e-9;
    const cutoffHz = capF > 0 ? 1 / (2 * Math.PI * pair.rf * capF) : 0;
    return { pair, actualGain, gainDb, gainErrPct, cutoffHz };
  }, [opTopology, opGainTarget, opCapNf]);

  const tabs: Array<{ id: ProTab; label: string; icon: React.ReactNode }> = [
    { id: 'series', label: 'Series / Parallel', icon: <GitMerge className="w-4 h-4" aria-hidden="true" /> },
    { id: 'thermal', label: 'Thermal & Heatsink', icon: <Flame className="w-4 h-4" aria-hidden="true" /> },
    { id: 'protocol', label: 'Hex, Bits & CRC', icon: <Binary className="w-4 h-4" aria-hidden="true" /> },
    { id: 'bus_adc', label: 'I²C & ADC Scaler', icon: <Radio className="w-4 h-4" aria-hidden="true" /> },
    { id: 'memory', label: 'Display & Flash', icon: <HardDrive className="w-4 h-4" aria-hidden="true" /> },
    { id: 'opamp', label: 'Op-Amp & Filter', icon: <Waves className="w-4 h-4" aria-hidden="true" /> },
  ];

  if (isBeginner) {
    return null;
  }

  return (
    <section id="pro-tools" className="py-16 lg:py-20 bg-[#F8FAFC] border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#075985]">
              <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Professional Engineering Lab · 100% Offline</span>
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2328] tracking-tight">
              Pro Hardware &amp; Firmware Tools
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              E24 pair matching, regulator thermal checks, CRC/Modbus packets, I²C pull-ups, ESP32 ADC scaling, display RAM, flash partitions, and op-amp design.
            </p>
          </div>
        </div>

            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Professional engineering tools">
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-xs sm:text-sm font-semibold rounded-xl border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#1F2328] text-white border-[#1F2328]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-[#075985]/40'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7">
              {/* TAB 1: SERIES / PARALLEL & TARGET E24 MATCHER */}
              {activeTab === 'series' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-5 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-bold text-[#1F2328]">Series / Parallel &amp; Target Matcher</h3>
                      <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
                        {(['resistor', 'capacitor'] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => {
                              setSpMode(m);
                              setSpListRaw(m === 'resistor' ? '1k, 2.2k, 4.7k' : '10u, 22u, 47u');
                              setSpTargetRaw(m === 'resistor' ? '3.7k' : '15u');
                            }}
                            className={`px-2.5 py-1 rounded-md capitalize ${spMode === m ? 'bg-[#075985] text-white' : 'text-slate-600'}`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className="block space-y-1 text-xs font-semibold text-slate-700">
                      <span>Component Values (comma or space separated)</span>
                      <input
                        type="text"
                        value={spListRaw}
                        onChange={(e) => setSpListRaw(e.target.value)}
                        placeholder={spMode === 'resistor' ? 'e.g. 1k, 2.2k, 470' : 'e.g. 10u, 4.7u, 100n'}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                      />
                      <span className="block text-[11px] font-normal text-slate-500">
                        {spMode === 'resistor' ? 'Supports R, k, M (e.g. 470, 4.7k, 1M)' : 'Base µF; supports p, n, u/µ, m (e.g. 100n, 10u)'}
                      </span>
                    </label>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5">
                        <p className="text-[11px] font-medium text-[#075985]">
                          {spMode === 'resistor' ? 'Total Series' : 'Total Parallel (adds)'}
                        </p>
                        <p className="font-mono text-xl font-bold text-[#0C4A6E] tabular-nums mt-0.5">
                          {spCalc.values.length > 0
                            ? spMode === 'resistor'
                              ? formatOhms(spCalc.series)
                              : formatFaradsFromUf(spCalc.series)
                            : '—'}
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                        <p className="text-[11px] font-medium text-slate-500">
                          {spMode === 'resistor' ? 'Total Parallel' : 'Total Series'}
                        </p>
                        <p className="font-mono text-xl font-bold text-[#1F2328] tabular-nums mt-0.5">
                          {spCalc.values.length > 0
                            ? spMode === 'resistor'
                              ? formatOhms(spCalc.parallel)
                              : formatFaradsFromUf(spCalc.parallel)
                            : '—'}
                        </p>
                      </div>
                    </div>

                    <label className="block space-y-1 text-xs font-semibold text-slate-700 pt-1">
                      <span>Target Odd Value (finds best 2-part E24 pair)</span>
                      <input
                        type="text"
                        value={spTargetRaw}
                        onChange={(e) => setSpTargetRaw(e.target.value)}
                        placeholder={spMode === 'resistor' ? 'e.g. 3.7k' : 'e.g. 15u'}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                      />
                    </label>
                  </div>

                  <div className="lg:col-span-7 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-[#1F2328]">Best 2-Part Standard (E24) Matches</h4>
                      <span className="font-mono text-xs text-slate-500">
                        Target: {spCalc.target > 0 ? (spMode === 'resistor' ? formatOhms(spCalc.target) : formatFaradsFromUf(spCalc.target)) : '—'}
                      </span>
                    </div>
                    <div className="overflow-x-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                          <tr>
                            <th className="py-2.5 px-3">Config</th>
                            <th className="py-2.5 px-3">Part A</th>
                            <th className="py-2.5 px-3">Part B</th>
                            <th className="py-2.5 px-3 text-right">Actual</th>
                            <th className="py-2.5 px-3 text-right">Error</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-mono">
                          {spCalc.pairs.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="py-6 text-center text-slate-500 font-sans">
                                Enter a positive target value to find standard E24 pairs.
                              </td>
                            </tr>
                          ) : (
                            spCalc.pairs.map((p, idx) => (
                              <tr key={`${p.topology}-${p.a}-${p.b}-${idx}`} className={idx === 0 ? 'bg-[#F0F9FF]/60' : 'bg-white'}>
                                <td className="py-2.5 px-3 font-sans font-semibold text-slate-800">{p.topology}</td>
                                <td className="py-2.5 px-3">{spMode === 'resistor' ? formatOhms(p.a) : formatFaradsFromUf(p.a)}</td>
                                <td className="py-2.5 px-3">{spMode === 'resistor' ? formatOhms(p.b) : formatFaradsFromUf(p.b)}</td>
                                <td className="py-2.5 px-3 text-right font-semibold text-[#1F2328]">
                                  {spMode === 'resistor' ? formatOhms(p.actual) : formatFaradsFromUf(p.actual)}
                                </td>
                                <td className={`py-2.5 px-3 text-right font-semibold ${p.errorPct < 0.2 ? 'text-emerald-700' : 'text-slate-600'}`}>
                                  {p.errorPct.toFixed(2)}%
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: THERMAL & HEATSINK */}
              {activeTab === 'thermal' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-6 space-y-4">
                    <div>
                      <h3 className="text-lg font-bold text-[#1F2328]">Regulator / MOSFET Thermal &amp; Heatsink</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Checks bare-package junction temperature with a 20°C safety margin before thermal shutdown.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {THERMAL_PRESETS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setThPresetId(p.id);
                            setThIsMosfet(p.isMosfet);
                            setThVin(String(p.vin));
                            setThVout(String(p.vout));
                            setThCurrent(String(p.current));
                            setThThetaJa(String(p.thetaJa));
                            setThThetaJc(String(p.thetaJc));
                            setThTjMax(String(p.tjMax));
                            if (p.rdsOn > 0) setThRdsOn(String(p.rdsOn));
                          }}
                          className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border transition-colors ${
                            thPresetId === p.id
                              ? 'bg-[#1F2328] text-white border-[#1F2328]'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-[#F0F9FF]'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>{thIsMosfet ? 'Supply V' : 'Input Vin (V)'}</span>
                        <input type="number" step="0.1" value={thVin} onChange={(e) => setThVin(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
                      </label>
                      {thIsMosfet ? (
                        <label className="space-y-1 text-xs font-semibold text-slate-700">
                          <span>RDS(on) (Ω)</span>
                          <input type="number" step="0.005" value={thRdsOn} onChange={(e) => setThRdsOn(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
                        </label>
                      ) : (
                        <label className="space-y-1 text-xs font-semibold text-slate-700">
                          <span>Output Vout (V)</span>
                          <input type="number" step="0.1" value={thVout} onChange={(e) => setThVout(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
                        </label>
                      )}
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>Current (A)</span>
                        <input type="number" step="0.1" value={thCurrent} onChange={(e) => setThCurrent(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>Ambient (°C)</span>
                        <input type="number" value={thAmbient} onChange={(e) => setThAmbient(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>θJA Bare (°C/W)</span>
                        <input type="number" value={thThetaJa} onChange={(e) => setThThetaJa(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>θJC (°C/W)</span>
                        <input type="number" step="0.5" value={thThetaJc} onChange={(e) => setThThetaJc(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>θCS Pad (°C/W)</span>
                        <input type="number" step="0.1" value={thThetaCs} onChange={(e) => setThThetaCs(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>Tj Max (°C)</span>
                        <input type="number" value={thTjMax} onChange={(e) => setThTjMax(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
                      </label>
                    </div>
                  </div>

                  <div className="lg:col-span-6 space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5">
                        <p className="text-[11px] font-medium text-[#075985]">Heat Power</p>
                        <p className="font-mono text-xl font-bold text-[#0C4A6E] tabular-nums mt-0.5">
                          {thermalCalc.powerLossW.toFixed(2)} W
                        </p>
                        <p className="font-mono text-[11px] text-slate-600">{thermalCalc.efficiencyPct.toFixed(1)}% eff.</p>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                        <p className="text-[11px] font-medium text-slate-500">Bare-Chip Temp</p>
                        <p className={`font-mono text-xl font-bold tabular-nums mt-0.5 ${thermalCalc.needsHeatsink ? 'text-rose-700' : 'text-emerald-700'}`}>
                          {thermalCalc.tjBare.toFixed(0)} °C
                        </p>
                        <p className="text-[11px] text-slate-600">Target ≤ {thermalCalc.safeTjTarget} °C</p>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 col-span-2 sm:col-span-1">
                        <p className="text-[11px] font-medium text-slate-500">Heatsink Needed</p>
                        <p className="font-mono text-lg font-bold text-[#1F2328] tabular-nums mt-0.5">
                          {!thermalCalc.needsHeatsink
                            ? 'Optional'
                            : thermalCalc.maxHeatsinkTheta > 0
                              ? `≤ ${thermalCalc.maxHeatsinkTheta.toFixed(1)} °C/W`
                              : 'Switch to Buck!'}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`rounded-xl border p-4 flex items-start gap-2.5 text-xs leading-relaxed ${
                        thermalCalc.needsHeatsink
                          ? 'bg-amber-50 border-amber-200 text-amber-950'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      }`}
                    >
                      <TriangleAlert className={`w-4 h-4 shrink-0 mt-0.5 ${thermalCalc.needsHeatsink ? 'text-amber-600' : 'text-emerald-600'}`} aria-hidden="true" />
                      <p>
                        {!thermalCalc.needsHeatsink
                          ? 'Safe without a heatsink at this ambient temperature. Still leave copper pour around SMD regulators.'
                          : thermalCalc.maxHeatsinkTheta > 0
                            ? `Too hot bare (${thermalCalc.tjBare.toFixed(0)}°C). Add a heatsink rated ${thermalCalc.maxHeatsinkTheta.toFixed(1)} °C/W or lower (smaller number = better cooling).`
                            : 'Even an ideal heatsink cannot keep Tj safe at this dissipation. Use a switching buck converter (e.g. MP1584 / LM2596) or lower-RDS(on) MOSFET.'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: HEX / BITWISE & CRC LAB */}
              {activeTab === 'protocol' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-6 space-y-4">
                    <div>
                      <h3 className="text-lg font-bold text-[#1F2328]">Byte / Bitwise Converter</h3>
                      <p className="text-xs text-slate-500 mt-0.5">Tap any bit below to flip registers, masks, or I²C config bytes.</p>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>Decimal</span>
                        <input
                          type="number"
                          min="0"
                          max="255"
                          value={bitValue}
                          onChange={(e) => setBitValue(Math.max(0, Math.min(255, Number.parseInt(e.target.value, 10) || 0)))}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                        />
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>Hex</span>
                        <input
                          type="text"
                          value={bitValue.toString(16).toUpperCase().padStart(2, '0')}
                          onChange={(e) => {
                            const v = Number.parseInt(e.target.value.replace(/[^0-9a-fA-F]/g, ''), 16);
                            if (Number.isFinite(v)) setBitValue(Math.max(0, Math.min(255, v)));
                          }}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                        />
                      </label>
                      <div className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>ASCII / Signed</span>
                        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900">
                          {bitValue >= 32 && bitValue <= 126 ? `'${String.fromCharCode(bitValue)}'` : 'ctrl'} · {bitValue >= 128 ? bitValue - 256 : bitValue}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-8 gap-1.5">
                      {[7, 6, 5, 4, 3, 2, 1, 0].map((bit) => {
                        const isOn = ((bitValue >> bit) & 1) === 1;
                        return (
                          <button
                            key={bit}
                            type="button"
                            onClick={() => setBitValue((prev) => prev ^ (1 << bit))}
                            className={`rounded-lg border py-2.5 text-center transition-colors ${
                              isOn
                                ? 'bg-[#075985] text-white border-[#075985]'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#075985]/40'
                            }`}
                          >
                            <span className="block font-mono text-base font-bold leading-none">{isOn ? '1' : '0'}</span>
                            <span className={`block text-[10px] mt-1 ${isOn ? 'text-sky-100' : 'text-slate-400'}`}>b{bit}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="lg:col-span-6 space-y-4">
                    <div>
                      <h3 className="text-lg font-bold text-[#1F2328]">Packet Checksum &amp; Endianness (CRC Lab)</h3>
                      <p className="text-xs text-slate-500 mt-0.5">Space-separated hex bytes for UART, I²C, SPI, or Modbus RTU.</p>
                    </div>
                    <input
                      type="text"
                      value={packetRaw}
                      onChange={(e) => setPacketRaw(e.target.value)}
                      placeholder="01 03 00 00 00 02"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                    />
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3">
                        <p className="text-[10px] font-medium text-[#075985]">CRC-16 Modbus</p>
                        <p className="font-mono text-base font-bold text-[#0C4A6E] mt-0.5">{formatHex(packetCalc.crc16, 4)}</p>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                        <p className="text-[10px] font-medium text-slate-500">CRC-8 SMBus</p>
                        <p className="font-mono text-base font-bold text-[#1F2328] mt-0.5">{formatHex(packetCalc.crc8s, 2)}</p>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                        <p className="text-[10px] font-medium text-slate-500">CRC-8 Maxim</p>
                        <p className="font-mono text-base font-bold text-[#1F2328] mt-0.5">{formatHex(packetCalc.crc8m, 2)}</p>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                        <p className="text-[10px] font-medium text-slate-500">XOR / Sum-8</p>
                        <p className="font-mono text-sm font-bold text-[#1F2328] mt-1">
                          {formatHex(packetCalc.xor)} / {formatHex(packetCalc.sum)}
                        </p>
                      </div>
                    </div>
                    {packetCalc.u16Be !== null && (
                      <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
                        <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                          <span className="font-sans text-slate-500 block text-[10px]">First 2 bytes · Big-Endian (BE)</span>
                          <span className="font-bold text-slate-900">U16: {packetCalc.u16Be} · I16: {packetCalc.i16Be}</span>
                        </div>
                        <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                          <span className="font-sans text-slate-500 block text-[10px]">First 2 bytes · Little-Endian (LE)</span>
                          <span className="font-bold text-slate-900">U16: {packetCalc.u16Le} · I16: {packetCalc.i16Le}</span>
                        </div>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F8FAFC] border border-slate-200 px-3.5 py-2.5 text-xs">
                      <span className="font-mono text-slate-800 truncate">Frame: {packetCalc.modbusFrame}</span>
                      <button
                        type="button"
                        onClick={() => void copyText('modbus', packetCalc.modbusFrame)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800"
                      >
                        {copiedId === 'modbus' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedId === 'modbus' ? 'Copied' : 'Copy Frame'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: I2C PULL-UP & BATTERY ADC SCALER */}
              {activeTab === 'bus_adc' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                  <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 space-y-4">
                    <div>
                      <h3 className="text-base font-bold text-[#1F2328]">I²C Pull-Up Resistor Calculator</h3>
                      <p className="text-xs text-slate-500 mt-0.5">Exact min/max range per NXP I²C specification.</p>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>Bus VCC</span>
                        <select value={i2cVcc} onChange={(e) => setI2cVcc(e.target.value as '3.3' | '5')} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold">
                          <option value="3.3">3.3 V</option>
                          <option value="5">5.0 V</option>
                        </select>
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>Bus Speed</span>
                        <select value={i2cSpeed} onChange={(e) => setI2cSpeed(e.target.value as '100' | '400' | '1000')} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold">
                          <option value="100">100 kHz</option>
                          <option value="400">400 kHz</option>
                          <option value="1000">1 MHz</option>
                        </select>
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>Cap (pF)</span>
                        <input type="number" min="10" value={i2cCapPf} onChange={(e) => setI2cCapPf(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs" />
                      </label>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="rounded-lg bg-white border border-slate-200 p-3">
                        <p className="text-[10px] text-slate-500">Min Rp</p>
                        <p className="font-mono text-base font-bold text-[#1F2328] mt-0.5">{formatOhms(i2cCalc.rMin)}</p>
                      </div>
                      <div className="rounded-lg bg-[#F0F9FF] border border-[#075985]/25 p-3">
                        <p className="text-[10px] text-[#075985] font-semibold">Recommended</p>
                        <p className="font-mono text-base font-bold text-[#0C4A6E] mt-0.5">{formatOhms(i2cCalc.recommended)}</p>
                      </div>
                      <div className="rounded-lg bg-white border border-slate-200 p-3">
                        <p className="text-[10px] text-slate-500">Max Rp</p>
                        <p className="font-mono text-base font-bold text-[#1F2328] mt-0.5">{formatOhms(i2cCalc.rMax)}</p>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      {i2cCalc.invalidRange
                        ? 'Bus capacitance is too high for this speed — shorten cables, lower speed, or add an I²C buffer.'
                        : `Keeps rise time ≤ ${i2cCalc.maxRiseNs} ns without overloading SDA/SCL sink pins.`}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 space-y-4">
                    <div>
                      <h3 className="text-base font-bold text-[#1F2328]">ESP32 / MCU Battery ADC Scaler</h3>
                      <p className="text-xs text-slate-500 mt-0.5">Sizes R1/R2 so peak battery stays safely below ADC max.</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {ADC_BATTERY_PRESETS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setAdcMaxV(String(p.maxV))}
                          className="px-2 py-1 text-[10px] font-semibold rounded-md border border-slate-200 bg-white hover:border-[#075985]/40 text-slate-700"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>Max V</span>
                        <input type="number" step="0.1" value={adcMaxV} onChange={(e) => setAdcMaxV(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs" />
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>ADC Ref</span>
                        <select value={adcRefV} onChange={(e) => setAdcRefV(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs font-semibold">
                          <option value="3.3">3.3 V</option>
                          <option value="5">5.0 V</option>
                        </select>
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>Bits</span>
                        <select value={adcBits} onChange={(e) => setAdcBits(e.target.value as '12' | '10')} className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs font-semibold">
                          <option value="12">12-bit</option>
                          <option value="10">10-bit</option>
                        </select>
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>Top R1 (Ω)</span>
                        <input type="number" step="1000" value={adcR1} onChange={(e) => setAdcR1(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 font-mono text-xs" />
                      </label>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="rounded-lg bg-[#F0F9FF] border border-[#075985]/25 p-3">
                        <p className="text-[10px] text-[#075985] font-semibold">Use Bottom R2</p>
                        <p className="font-mono text-base font-bold text-[#0C4A6E] mt-0.5">{formatOhms(adcCalc.r2)}</p>
                      </div>
                      <div className="rounded-lg bg-white border border-slate-200 p-3">
                        <p className="text-[10px] text-slate-500">Peak ADC Pin</p>
                        <p className="font-mono text-base font-bold text-[#1F2328] mt-0.5">{adcCalc.actualVadcMax.toFixed(2)} V</p>
                      </div>
                      <div className="rounded-lg bg-white border border-slate-200 p-3">
                        <p className="text-[10px] text-slate-500">Leakage</p>
                        <p className="font-mono text-base font-bold text-[#1F2328] mt-0.5">{adcCalc.leakageUa.toFixed(0)} µA</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-white border border-slate-200 px-3 py-2 text-[11px]">
                      <code className="font-mono text-slate-800 truncate">{adcCalc.snippet}</code>
                      <button
                        type="button"
                        onClick={() => void copyText('adc', adcCalc.snippet)}
                        className="shrink-0 inline-flex items-center gap-1 rounded-md border border-slate-300 bg-slate-50 px-2 py-1 text-[11px] font-semibold"
                      >
                        {copiedId === 'adc' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedId === 'adc' ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500">Resolution: {adcCalc.mvPerStep.toFixed(2)} mV per ADC count.</p>
                  </div>
                </div>
              )}

              {/* TAB 5: DISPLAY RAM & ESP32 FLASH PARTITION PLANNER */}
              {activeTab === 'memory' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                  <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 space-y-4">
                    <div>
                      <h3 className="text-base font-bold text-[#1F2328]">Display Framebuffer / Sprite RAM</h3>
                      <p className="text-xs text-slate-500 mt-0.5">Check if a full-screen buffer fits inside ESP32 internal SRAM.</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {DISPLAY_PRESETS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setDispW(String(p.w));
                            setDispH(String(p.h));
                            setDispBpp(String(p.bpp));
                          }}
                          className="px-2 py-1 text-[10px] font-semibold rounded-md border border-slate-200 bg-white hover:border-[#075985]/40 text-slate-700"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>Width</span>
                        <input type="number" value={dispW} onChange={(e) => setDispW(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs" />
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>Height</span>
                        <input type="number" value={dispH} onChange={(e) => setDispH(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs" />
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>Color</span>
                        <select value={dispBpp} onChange={(e) => setDispBpp(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs font-semibold">
                          <option value="1">1-bit</option>
                          <option value="8">8-bit</option>
                          <option value="16">16-bit 565</option>
                          <option value="24">24-bit RGB</option>
                        </select>
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>Buffers</span>
                        <select value={dispBuffers} onChange={(e) => setDispBuffers(e.target.value as '1' | '2')} className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs font-semibold">
                          <option value="1">Single</option>
                          <option value="2">Double</option>
                        </select>
                      </label>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="rounded-lg bg-[#F0F9FF] border border-[#075985]/25 p-3">
                        <p className="text-[10px] text-[#075985] font-semibold">RAM Used</p>
                        <p className="font-mono text-lg font-bold text-[#0C4A6E] mt-0.5">{dispCalc.kb.toFixed(1)} KB</p>
                      </div>
                      <div className="rounded-lg bg-white border border-slate-200 p-3">
                        <p className="text-[10px] text-slate-500">Exact Bytes</p>
                        <p className="font-mono text-base font-bold text-[#1F2328] mt-1">{dispCalc.bytes.toLocaleString()}</p>
                      </div>
                      <div className="rounded-lg bg-white border border-slate-200 p-3">
                        <p className="text-[10px] text-slate-500">% of 320KB</p>
                        <p className={`font-mono text-lg font-bold mt-0.5 ${dispCalc.needsPsram ? 'text-rose-700' : 'text-emerald-700'}`}>
                          {dispCalc.pctEsp32.toFixed(0)}%
                        </p>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      {dispCalc.needsPsram
                        ? 'Too large for comfortable Wi-Fi + internal heap — use partial strip buffers or an ESP32-S3 with PSRAM.'
                        : 'Fits in standard ESP32 internal SRAM alongside normal sketches.'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-[#1F2328]">ESP32 Flash Partition Planner</h3>
                        <p className="text-xs text-slate-500 mt-0.5">Visual layout + copy-ready <code className="font-mono">partitions.csv</code>.</p>
                      </div>
                      <div className="flex gap-1.5">
                        <select value={flashMb} onChange={(e) => setFlashMb(Number(e.target.value) as 4 | 8 | 16)} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold">
                          <option value={4}>4 MB</option>
                          <option value={8}>8 MB</option>
                          <option value={16}>16 MB</option>
                        </select>
                        <select value={partLayout} onChange={(e) => setPartLayout(e.target.value as 'default_ota' | 'huge_app' | 'big_fs')} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold">
                          <option value="default_ota">Default OTA</option>
                          <option value="huge_app">Huge App (No OTA)</option>
                          <option value="big_fs">OTA + Big LittleFS</option>
                        </select>
                      </div>
                    </div>

                    <div className="h-7 w-full rounded-lg overflow-hidden flex border border-slate-300 bg-slate-200">
                      {partitions.map((p) => {
                        const pct = (p.sizeKb / (flashMb * 1024)) * 100;
                        return (
                          <div
                            key={p.name}
                            style={{ width: `${Math.max(pct, 2)}%` }}
                            title={`${p.name}: ${p.sizeKb} KB`}
                            className={`${p.color} text-white text-[9px] font-mono font-semibold flex items-center justify-center overflow-hidden border-r border-white/30`}
                          >
                            {pct >= 12 ? p.name : ''}
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap gap-3 text-[11px] font-mono text-slate-700">
                      {partitions.map((p) => (
                        <span key={p.name} className="inline-flex items-center gap-1.5">
                          <span className={`w-2.5 h-2.5 rounded-sm ${p.color}`} />
                          <span>{p.name}: {(p.sizeKb / 1024).toFixed(2)} MB</span>
                        </span>
                      ))}
                    </div>

                    <div className="relative">
                      <pre className="rounded-lg bg-[#111318] text-slate-200 p-3 text-[10px] font-mono overflow-x-auto leading-relaxed">
                        {partitionCsv}
                      </pre>
                      <button
                        type="button"
                        onClick={() => void copyText('csv', partitionCsv)}
                        className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-white/10 hover:bg-white/20 text-white px-2 py-1 text-[10px] font-semibold"
                      >
                        {copiedId === 'csv' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedId === 'csv' ? 'Copied' : 'Copy CSV'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 6: OP-AMP GAIN & ACTIVE FILTER */}
              {activeTab === 'opamp' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-4 space-y-4">
                    <div>
                      <h3 className="text-lg font-bold text-[#1F2328]">Op-Amp Gain &amp; Filter</h3>
                      <p className="text-xs text-slate-500 mt-0.5">Finds best standard E24 resistor pair + −3 dB cutoff.</p>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'noninv', label: 'Non-Inv' },
                          { id: 'inv', label: 'Inverting' },
                          { id: 'diff', label: 'Diff.' },
                        ] as const
                      ).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setOpTopology(t.id)}
                          className={`px-2.5 py-2 text-xs font-semibold rounded-lg border ${
                            opTopology === t.id
                              ? 'bg-[#075985] text-white border-[#075985]'
                              : 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                    <label className="block space-y-1 text-xs font-semibold text-slate-700">
                      <span>Target Gain (V/V)</span>
                      <input type="number" min="0.1" step="0.5" value={opGainTarget} onChange={(e) => setOpGainTarget(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
                    </label>
                    <label className="block space-y-1 text-xs font-semibold text-slate-700">
                      <span>Feedback Cap Cf (nF) — optional low-pass</span>
                      <input type="number" min="0" step="1" value={opCapNf} onChange={(e) => setOpCapNf(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
                    </label>
                  </div>

                  <div className="lg:col-span-4 flex justify-center p-4 rounded-xl bg-[#111318] border border-slate-800">
                    <svg viewBox="0 0 260 170" className="w-full max-w-[250px] h-auto" role="img" aria-label="Op-amp gain schematic">
                      {/* Feedback path */}
                      <line x1="88" y1="68" x2="88" y2="28" stroke="#38BDF8" strokeWidth="2" />
                      <line x1="88" y1="28" x2="122" y2="28" stroke="#38BDF8" strokeWidth="2" />
                      <rect x="122" y="18" width="46" height="20" rx="3" fill="#1E293B" stroke="#38BDF8" strokeWidth="2" />
                      <text x="145" y="13" fill="#38BDF8" fontSize="10" textAnchor="middle" fontFamily="monospace">
                        Rf {formatOhms(opCalc.pair.rf)}
                      </text>
                      <line x1="168" y1="28" x2="210" y2="28" stroke="#38BDF8" strokeWidth="2" />
                      <line x1="210" y1="28" x2="210" y2="85" stroke="#38BDF8" strokeWidth="2" />
                      {/* Triangle */}
                      <polygon points="110,50 110,120 185,85" fill="#1E293B" stroke="#F8FAFC" strokeWidth="2" />
                      <text x="122" y="72" fill="#94A3B8" fontSize="12" fontFamily="monospace">−</text>
                      <text x="122" y="106" fill="#F59E0B" fontSize="12" fontFamily="monospace">+</text>
                      {/* Input - */}
                      <line x1="18" y1="68" x2="40" y2="68" stroke="#94A3B8" strokeWidth="2" />
                      <rect x="40" y="58" width="40" height="20" rx="3" fill="#1E293B" stroke="#94A3B8" strokeWidth="2" />
                      <line x1="80" y1="68" x2="110" y2="68" stroke="#94A3B8" strokeWidth="2" />
                      <text x="60" y="52" fill="#E2E8F0" fontSize="10" textAnchor="middle" fontFamily="monospace">
                        Rin {formatOhms(opCalc.pair.rin)}
                      </text>
                      {/* Input + */}
                      <line x1="60" y1="102" x2="110" y2="102" stroke="#F59E0B" strokeWidth="2" />
                      <text x="16" y="106" fill="#F59E0B" fontSize="10" fontFamily="monospace">
                        {opTopology === 'noninv' ? 'Vin' : 'GND'}
                      </text>
                      <text x="16" y="56" fill="#94A3B8" fontSize="10" fontFamily="monospace">
                        {opTopology === 'noninv' ? 'GND' : 'Vin'}
                      </text>
                      {/* Out */}
                      <line x1="185" y1="85" x2="242" y2="85" stroke="#34D399" strokeWidth="2" />
                      <text x="235" y="102" fill="#34D399" fontSize="10" textAnchor="middle" fontFamily="monospace">Vout</text>
                      <text x="130" y="152" fill="#94A3B8" fontSize="10" textAnchor="middle" fontFamily="monospace">
                        {opTopology === 'noninv' ? 'Av = 1 + Rf/Rin' : opTopology === 'inv' ? 'Av = -Rf/Rin' : 'Av = Rf/Rin (matched)'}
                      </text>
                    </svg>
                  </div>

                  <div className="lg:col-span-4 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/25 p-3.5">
                        <p className="text-[11px] font-medium text-[#075985]">Rf (Feedback)</p>
                        <p className="font-mono text-lg font-bold text-[#0C4A6E] mt-0.5">{formatOhms(opCalc.pair.rf)}</p>
                      </div>
                      <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/25 p-3.5">
                        <p className="text-[11px] font-medium text-[#075985]">Rin (Input/Gnd)</p>
                        <p className="font-mono text-lg font-bold text-[#0C4A6E] mt-0.5">{formatOhms(opCalc.pair.rin)}</p>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                        <p className="text-[11px] font-medium text-slate-500">Actual Gain</p>
                        <p className="font-mono text-base font-bold text-[#1F2328] mt-0.5">
                          {opTopology === 'inv' ? '−' : ''}{opCalc.actualGain.toFixed(3)}×
                        </p>
                        <p className="font-mono text-[11px] text-slate-500">{opCalc.gainDb.toFixed(1)} dB ({opCalc.gainErrPct.toFixed(2)}% err)</p>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                        <p className="text-[11px] font-medium text-slate-500">Cutoff (−3 dB)</p>
                        <p className="font-mono text-base font-bold text-[#1F2328] mt-0.5">
                          {opCalc.cutoffHz >= 1000
                            ? `${(opCalc.cutoffHz / 1000).toFixed(2)} kHz`
                            : opCalc.cutoffHz > 0
                              ? `${opCalc.cutoffHz.toFixed(1)} Hz`
                              : 'No cap'}
                        </p>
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
