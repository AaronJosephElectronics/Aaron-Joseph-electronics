import React, { useEffect, useMemo, useState } from 'react';
import {
  BatteryCharging,
  Cable,
  Check,
  ClipboardList,
  Copy,
  Download,
  Lightbulb,
  Plus,
  RotateCcw,
  Trash2,
  TriangleAlert,
  Wrench,
  Zap,
} from 'lucide-react';
import { useExperienceMode } from '../context/ExperienceModeContext';
import { useToolTabSync } from '../context/ToolFinderContext';
import { getResistorKitSnap } from './proToolsMath';

type BenchToolTab = 'ohm' | 'led' | 'wire' | 'battery' | 'faults' | 'bom';

interface AwgSpec {
  awg: number;
  mm2: number;
  ohmsPerKmCopper: number;
  maxAmpsChassis: number;
}

const AWG_TABLE: AwgSpec[] = [
  { awg: 30, mm2: 0.051, ohmsPerKmCopper: 338.6, maxAmpsChassis: 0.86 },
  { awg: 28, mm2: 0.081, ohmsPerKmCopper: 212.9, maxAmpsChassis: 1.4 },
  { awg: 26, mm2: 0.129, ohmsPerKmCopper: 133.9, maxAmpsChassis: 2.2 },
  { awg: 24, mm2: 0.205, ohmsPerKmCopper: 84.22, maxAmpsChassis: 3.5 },
  { awg: 22, mm2: 0.326, ohmsPerKmCopper: 52.96, maxAmpsChassis: 7.0 },
  { awg: 20, mm2: 0.518, ohmsPerKmCopper: 33.31, maxAmpsChassis: 11.0 },
  { awg: 18, mm2: 0.823, ohmsPerKmCopper: 20.95, maxAmpsChassis: 16.0 },
  { awg: 16, mm2: 1.31, ohmsPerKmCopper: 13.17, maxAmpsChassis: 22.0 },
  { awg: 14, mm2: 2.08, ohmsPerKmCopper: 8.286, maxAmpsChassis: 32.0 },
  { awg: 12, mm2: 3.31, ohmsPerKmCopper: 5.211, maxAmpsChassis: 41.0 },
  { awg: 10, mm2: 5.26, ohmsPerKmCopper: 3.277, maxAmpsChassis: 55.0 },
  { awg: 8, mm2: 8.37, ohmsPerKmCopper: 2.061, maxAmpsChassis: 73.0 },
];

const STANDARD_FUSES = [0.25, 0.5, 1, 1.5, 2, 3, 4, 5, 7.5, 10, 15, 20, 25, 30, 40, 50, 60];

const BATTERY_PRESETS = [
  { id: '18650', label: '18650 Li-Ion (3.7V)', voltage: 3.7, capacityMah: 2600, efficiencyPct: 85 },
  { id: 'lipo1s', label: 'LiPo 1S (3.7V)', voltage: 3.7, capacityMah: 1200, efficiencyPct: 85 },
  { id: 'lipo3s', label: 'LiPo 3S (11.1V)', voltage: 11.1, capacityMah: 2200, efficiencyPct: 88 },
  { id: 'aa4', label: '4× AA NiMH (4.8V)', voltage: 4.8, capacityMah: 2000, efficiencyPct: 80 },
  { id: 'sla12', label: 'Lead-Acid 12V', voltage: 12, capacityMah: 7000, efficiencyPct: 75 },
];

interface FaultGuide {
  id: string;
  symptom: string;
  summary: string;
  checks: Array<{ step: string; expected: string; fix: string }>;
}

const FAULT_GUIDES: FaultGuide[] = [
  {
    id: 'no-power',
    symptom: "Board won't turn on (no power LED)",
    summary: 'Trace power safely from the supply back to the microcontroller pins.',
    checks: [
      {
        step: 'Measure supply output with multimeter (DC V)',
        expected: '5.0V (USB/5V supply) or 3.3V on 3V3 pin',
        fix: 'If 0V or very low, check the USB cable (swap for a known data+power cable) or bench supply current limit.',
      },
      {
        step: 'Unplug power and check continuity/short between VCC and GND',
        expected: 'No continuous beep (resistance > few hundred Ω)',
        fix: 'If it beeps, you have a dead short. Remove external modules one by one until the short clears.',
      },
      {
        step: 'Check polarity on VIN / barrel jack / external battery',
        expected: 'Red probe on +VCC, black probe on GND gives positive reading',
        fix: 'Reverse polarity immediately burns diodes/regulators—verify wiring before powering on again.',
      },
    ],
  },
  {
    id: 'esp32-upload',
    symptom: 'ESP32 stuck on "Connecting..." during upload',
    summary: 'Most upload failures are cable, port, or boot-pin issues.',
    checks: [
      {
        step: 'Check the USB cable is a data cable (not charge-only)',
        expected: 'Board appears as a COM/USB serial port in Upload/IDE',
        fix: 'Swap cables or install CP2102 / CH340 USB driver if using a PC.',
      },
      {
        step: 'Unplug wires on GPIO0, GPIO2, GPIO12, TX0, and RX0',
        expected: 'Boot strapping pins are floating cleanly at startup',
        fix: 'Disconnect sensors on those pins and retry the upload.',
      },
      {
        step: 'Hold the BOOT button when "Connecting..." starts',
        expected: 'Upload begins writing percentage progress immediately',
        fix: 'Keep BOOT pressed for 1–2 seconds, release once flashing starts, then press EN/RST after completion.',
      },
    ],
  },
  {
    id: 'led-flicker',
    symptom: '5V LED strip flickering, dim, or wrong colors',
    summary: 'Almost always voltage drop, missing common ground, or noisy data line.',
    checks: [
      {
        step: 'Measure voltage between 5V and GND at the FAR end of the strip',
        expected: '4.6V – 5.2V under full brightness',
        fix: 'If it drops below ~4.4V, use thicker wire (see Wire Gauge tab) or inject 5V power at both ends.',
      },
      {
        step: 'Check ESP32/Arduino GND is tied to the 5V supply GND',
        expected: 'Continuity beep / 0.0V difference between both GNDs',
        fix: 'Add a jumper connecting microcontroller GND to the LED power supply GND.',
      },
      {
        step: 'Check the first LED data line',
        expected: 'DI (Data In) arrow points away from the microcontroller',
        fix: 'Add a 330 Ω resistor in series near the strip and a 470–1000 µF capacitor across 5V/GND.',
      },
    ],
  },
  {
    id: 'brownout',
    symptom: 'ESP32 randomly resets or prints "Brownout detector"',
    summary: 'Wi-Fi/BLE spikes draw up to 350–500 mA bursts and dip weak supplies.',
    checks: [
      {
        step: 'Watch 5V rail on a multimeter while Wi-Fi/BLE starts',
        expected: 'Steady ≥ 4.7V without dipping',
        fix: 'Use a shorter, thicker USB cable or a dedicated regulated 5V 2A supply.',
      },
      {
        step: 'Check onboard 3.3V pin isn’t overloaded by sensors/displays',
        expected: 'Steady 3.25V – 3.35V',
        fix: 'Add a 470 µF capacitor across 5V/GND or power external loads separately.',
      },
    ],
  },
  {
    id: 'i2c-missing',
    symptom: 'I²C device (OLED / BME280 / LCD) not detected',
    summary: 'Verify SDA/SCL wiring, voltage, and pull-up resistors.',
    checks: [
      {
        step: 'Measure DC voltage on SDA and SCL while idle',
        expected: 'Matches logic level (3.3V on ESP32/Pico, 5V on Uno)',
        fix: 'If 0V, add 4.7 kΩ pull-up resistors from SDA and SCL to VCC.',
      },
      {
        step: 'Verify SDA/SCL pins aren’t swapped',
        expected: 'ESP32: SDA=21, SCL=22 · Uno/Nano: SDA=A4, SCL=A5',
        fix: 'Use the Board Pinouts section above to double-check, then run an I²C scan.',
      },
      {
        step: 'Check the exact module address (e.g., 0x3C vs 0x3D, 0x76 vs 0x77)',
        expected: 'Matches your code definition',
        fix: 'Look up common addresses in the I²C Addresses tab inside Part Finders.',
      },
    ],
  },
  {
    id: 'motor-reset',
    symptom: 'Relay, servo, or DC motor resets the microcontroller',
    summary: 'Inductive loads create voltage spikes and heavy startup current.',
    checks: [
      {
        step: 'Confirm motors/servos are NOT powered from the board 3.3V/5V pin',
        expected: 'External supply powers the load, sharing GND only',
        fix: 'Use a separate 5V/12V supply for motors/servos with a common ground.',
      },
      {
        step: 'Check flyback diode across relay/DC motor coil',
        expected: '1N4007 / 1N5819 diode with stripe pointing to +VCC',
        fix: 'Never omit the flyback diode — inductive kickback can destroy the transistor or ESP32.',
      },
    ],
  },
];

interface BomItem {
  id: string;
  name: string;
  qty: number;
  unitPrice: number;
  note: string;
  done: boolean;
}

const BOM_STORAGE_KEY = 'aje_bench_bom_v1';

const DEFAULT_BOM_ITEMS: BomItem[] = [
  { id: '1', name: 'ESP32 DevKit V1 (30-pin)', qty: 1, unitPrice: 350, note: 'Main MCU', done: false },
  { id: '2', name: 'ST7735 1.8" TFT Display', qty: 1, unitPrice: 280, note: 'SPI screen', done: false },
  { id: '3', name: '1000 µF 16V Capacitor', qty: 1, unitPrice: 15, note: 'Power smoothing', done: false },
];

function loadInitialBom(): BomItem[] {
  if (typeof window === 'undefined') return DEFAULT_BOM_ITEMS;
  try {
    const raw = window.localStorage.getItem(BOM_STORAGE_KEY);
    if (!raw) return DEFAULT_BOM_ITEMS;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return DEFAULT_BOM_ITEMS;
    return parsed.filter(
      (item): item is BomItem =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as BomItem).id === 'string' &&
        typeof (item as BomItem).name === 'string'
    );
  } catch {
    return DEFAULT_BOM_ITEMS;
  }
}

type OhmField = 'v' | 'i' | 'r' | 'p';

const OHM_UNIT_SCALE = {
  v: { V: 1, mV: 0.001 },
  i: { A: 1, mA: 0.001 },
  r: { 'Ω': 1, 'kΩ': 1000, 'MΩ': 1_000_000 },
  p: { W: 1, mW: 0.001 },
} as const;

const OHM_PRESETS: Array<{
  label: string;
  v?: string;
  i?: string;
  r?: string;
  p?: string;
  units: { v: 'V' | 'mV'; i: 'A' | 'mA'; r: 'Ω' | 'kΩ' | 'MΩ'; p: 'W' | 'mW' };
  pair: [OhmField, OhmField];
}> = [
  { label: 'ESP32 Pin (3.3V, 20mA)', v: '3.3', i: '20', units: { v: 'V', i: 'mA', r: 'Ω', p: 'mW' }, pair: ['v', 'i'] },
  { label: '5V USB (5V, 1A)', v: '5', i: '1', units: { v: 'V', i: 'A', r: 'Ω', p: 'W' }, pair: ['v', 'i'] },
  { label: '12V Fan (12V, 6W)', v: '12', p: '6', units: { v: 'V', i: 'A', r: 'Ω', p: 'W' }, pair: ['v', 'p'] },
  { label: '5V + 220Ω Resistor', v: '5', r: '220', units: { v: 'V', i: 'mA', r: 'Ω', p: 'mW' }, pair: ['v', 'r'] },
];

const E24_BASE = [1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1];

function nearestE24Up(ohms: number): number {
  if (ohms <= 0 || !Number.isFinite(ohms)) return 0;
  const exp = Math.floor(Math.log10(ohms));
  const scaled = ohms / Math.pow(10, exp);
  const match = E24_BASE.find((v) => v >= scaled - 1e-9);
  if (match !== undefined) return Number((match * Math.pow(10, exp)).toPrecision(3));
  return Number((1.0 * Math.pow(10, exp + 1)).toPrecision(3));
}

function suggestWattRating(watts: number): string {
  const safeW = watts * 2; // 2x thermal derating margin
  if (safeW <= 0.125) return '1/8 W (0.125 W)';
  if (safeW <= 0.25) return '1/4 W (0.25 W)';
  if (safeW <= 0.5) return '1/2 W (0.5 W)';
  if (safeW <= 1) return '1 W';
  if (safeW <= 2) return '2 W';
  if (safeW <= 5) return '5 W';
  return `${Math.ceil(safeW)} W power resistor`;
}

function formatSmart(value: number, digits = 3): string {
  if (!Number.isFinite(value)) return '—';
  if (value === 0) return '0';
  const abs = Math.abs(value);
  if (abs >= 1000) return value.toFixed(1).replace(/\.0$/, '');
  if (abs >= 100) return value.toFixed(2).replace(/\.?0+$/, '');
  if (abs >= 1) return value.toFixed(digits).replace(/\.?0+$/, '');
  return value.toPrecision(3).replace(/\.?0+$/, '');
}

const LED_STRIP_PRESETS = [
  { id: 'ws2812b', label: 'WS2812B 5V (RGB)', volts: 5, maPerLed: 60, count: 60, note: 'Typical addressable pixel strip (20mA per R/G/B channel).' },
  { id: 'sk6812', label: 'SK6812 5V (RGBW)', volts: 5, maPerLed: 80, count: 60, note: 'Addressable RGB + dedicated White channel.' },
  { id: 'ws2815', label: 'WS2815 12V (RGB)', volts: 12, maPerLed: 15, count: 150, note: 'Backup data line, lower current than 5V strips.' },
  { id: 'smd5050', label: '12V SMD5050 White', volts: 12, maPerLed: 20, count: 300, note: 'Approx. 60 LEDs/m × 5m roll (~14.4W/m).' },
  { id: 'cob24', label: '24V COB White', volts: 24, maPerLed: 10, count: 480, note: 'Longer runs with minimal voltage drop.' },
];

const LED_COLOR_PRESETS = [
  { id: 'red', label: 'Red', vf: 1.9, swatch: 'bg-red-500' },
  { id: 'amber', label: 'Yellow/Amber', vf: 2.1, swatch: 'bg-amber-400' },
  { id: 'green', label: 'Green', vf: 2.2, swatch: 'bg-emerald-500' },
  { id: 'blue', label: 'Blue', vf: 3.1, swatch: 'bg-blue-500' },
  { id: 'white', label: 'White', vf: 3.2, swatch: 'bg-slate-200 border border-slate-400' },
  { id: 'uv', label: 'UV', vf: 3.4, swatch: 'bg-violet-500' },
  { id: 'ir', label: 'IR', vf: 1.3, swatch: 'bg-slate-700' },
];

export const BenchToolsSection: React.FC = () => {
  const { isBeginner } = useExperienceMode();
  const [activeTab, setActiveTab] = useState<BenchToolTab>('ohm');
  useToolTabSync('bench-tools', setActiveTab);
  const [showPcbInBeginner, setShowPcbInBeginner] = useState(false);

  // Ohm's Law Calculator (enter any 2) state
  const [ohmInputs, setOhmInputs] = useState<Record<OhmField, string>>({
    v: '5',
    i: '20',
    r: '',
    p: '',
  });
  const [ohmUnits, setOhmUnits] = useState<{
    v: 'V' | 'mV';
    i: 'A' | 'mA';
    r: 'Ω' | 'kΩ' | 'MΩ';
    p: 'W' | 'mW';
  }>({
    v: 'V',
    i: 'mA',
    r: 'Ω',
    p: 'mW',
  });
  const [ohmPair, setOhmPair] = useState<[OhmField, OhmField]>(['v', 'i']);
  const [copiedOhm, setCopiedOhm] = useState(false);

  const handleOhmChange = (field: OhmField, raw: string) => {
    setOhmInputs((prev) => ({ ...prev, [field]: raw }));
    setOhmPair((prev) => {
      if (prev[1] === field) return prev;
      if (prev[0] === field) return [prev[1], field];
      return [prev[1], field];
    });
  };

  const ohmCalc = useMemo(() => {
    const [a, b] = ohmPair;
    const rawA = Number.parseFloat(ohmInputs[a]);
    const rawB = Number.parseFloat(ohmInputs[b]);
    const scale = (field: OhmField): number => {
      if (field === 'v') return OHM_UNIT_SCALE.v[ohmUnits.v];
      if (field === 'i') return OHM_UNIT_SCALE.i[ohmUnits.i];
      if (field === 'r') return OHM_UNIT_SCALE.r[ohmUnits.r];
      return OHM_UNIT_SCALE.p[ohmUnits.p];
    };
    const valA = Number.isFinite(rawA) && rawA > 0 ? rawA * scale(a) : null;
    const valB = Number.isFinite(rawB) && rawB > 0 ? rawB * scale(b) : null;

    if (valA === null || valB === null) {
      return { valid: false as const, v: 0, i: 0, r: 0, p: 0, formulas: [] as string[] };
    }

    const pairMap: Partial<Record<OhmField, number>> = { [a]: valA, [b]: valB };
    const V = pairMap.v;
    const I = pairMap.i;
    const R = pairMap.r;
    const P = pairMap.p;

    let v = 0;
    let i = 0;
    let r = 0;
    let p = 0;
    const formulas: string[] = [];

    if (V !== undefined && I !== undefined) {
      v = V; i = I; r = V / I; p = V * I;
      formulas.push('R = V ÷ I', 'P = V × I');
    } else if (V !== undefined && R !== undefined) {
      v = V; r = R; i = V / R; p = (V * V) / R;
      formulas.push('I = V ÷ R', 'P = V² ÷ R');
    } else if (V !== undefined && P !== undefined) {
      v = V; p = P; i = P / V; r = (V * V) / P;
      formulas.push('I = P ÷ V', 'R = V² ÷ P');
    } else if (I !== undefined && R !== undefined) {
      i = I; r = R; v = I * R; p = I * I * R;
      formulas.push('V = I × R', 'P = I² × R');
    } else if (I !== undefined && P !== undefined) {
      i = I; p = P; v = P / I; r = P / (I * I);
      formulas.push('V = P ÷ I', 'R = P ÷ I²');
    } else if (R !== undefined && P !== undefined) {
      r = R; p = P; v = Math.sqrt(P * R); i = Math.sqrt(P / R);
      formulas.push('V = √(P × R)', 'I = √(P ÷ R)');
    }

    return { valid: true as const, v, i, r, p, formulas };
  }, [ohmInputs, ohmUnits, ohmPair]);

  const displayOhm = (field: OhmField) => {
    if (!ohmCalc.valid) return '—';
    const base = ohmCalc[field];
    const unit = ohmUnits[field];
    const div =
      field === 'v'
        ? OHM_UNIT_SCALE.v[ohmUnits.v]
        : field === 'i'
          ? OHM_UNIT_SCALE.i[ohmUnits.i]
          : field === 'r'
            ? OHM_UNIT_SCALE.r[ohmUnits.r]
            : OHM_UNIT_SCALE.p[ohmUnits.p];
    return `${formatSmart(base / div)} ${unit}`;
  };

  const handleCopyOhm = async () => {
    if (!ohmCalc.valid) return;
    const text = `Ohm's Law Result\nV = ${displayOhm('v')}\nI = ${displayOhm('i')}\nR = ${displayOhm('r')}\nP = ${displayOhm('p')}\nMin Resistor Rating: ${suggestWattRating(ohmCalc.p)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedOhm(true);
      window.setTimeout(() => setCopiedOhm(false), 1800);
    } catch {
      // ignore
    }
  };

  // LED Power Calculator state
  const [ledMode, setLedMode] = useState<'strip' | 'single'>('strip');
  // Strip / Matrix mode
  const [stripPresetId, setStripPresetId] = useState('ws2812b');
  const [stripLedCount, setStripLedCount] = useState('60');
  const [stripVolts, setStripVolts] = useState('5');
  const [stripMaPerLed, setStripMaPerLed] = useState('60');
  const [stripBrightnessPct, setStripBrightnessPct] = useState('100');
  const [stripDutyPct, setStripDutyPct] = useState('60');
  const [copiedLed, setCopiedLed] = useState(false);

  const stripCalc = useMemo(() => {
    const count = Math.max(1, Math.round(Number.parseFloat(stripLedCount) || 0));
    const volts = Math.max(1, Number.parseFloat(stripVolts) || 5);
    const maEach = Math.max(0.5, Number.parseFloat(stripMaPerLed) || 0);
    const bright = Math.min(100, Math.max(1, Number.parseFloat(stripBrightnessPct) || 100)) / 100;
    const duty = Math.min(100, Math.max(1, Number.parseFloat(stripDutyPct) || 100)) / 100;

    const peakAmps = (count * maEach * bright) / 1000;
    const typicalAmps = peakAmps * duty;
    const peakWatts = peakAmps * volts;
    const typicalWatts = typicalAmps * volts;
    const recommendedSupplyAmps = Math.ceil(peakAmps * 1.2 * 2) / 2; // +20% headroom rounded to 0.5A
    const recommendedSupplyWatts = Math.ceil(recommendedSupplyAmps * volts);
    const fuseAmps =
      STANDARD_FUSES.find((f) => f >= peakAmps * 1.25) ?? Math.ceil(peakAmps * 1.25);
    const injectionInterval = volts <= 5 ? 100 : volts <= 12 ? 250 : 450;
    const injectionPoints = Math.max(1, Math.ceil(count / injectionInterval) + (count > injectionInterval ? 1 : 0));

    return {
      count,
      volts,
      peakAmps,
      typicalAmps,
      peakWatts,
      typicalWatts,
      recommendedSupplyAmps,
      recommendedSupplyWatts,
      fuseAmps,
      injectionInterval,
      injectionPoints,
    };
  }, [stripLedCount, stripVolts, stripMaPerLed, stripBrightnessPct, stripDutyPct]);

  // Single / Series LED & Resistor mode
  const [singleVs, setSingleVs] = useState('5');
  const [singleVf, setSingleVf] = useState('2.1');
  const [singleIfMa, setSingleIfMa] = useState('20');
  const [singleSeriesCount, setSingleSeriesCount] = useState('1');
  const [singleParallelStrings, setSingleParallelStrings] = useState('1');

  const singleLedCalc = useMemo(() => {
    const vs = Math.max(0.1, Number.parseFloat(singleVs) || 0);
    const vf = Math.max(0.5, Number.parseFloat(singleVf) || 0);
    const ifMa = Math.max(0.5, Number.parseFloat(singleIfMa) || 0);
    const series = Math.max(1, Math.round(Number.parseFloat(singleSeriesCount) || 1));
    const parallel = Math.max(1, Math.round(Number.parseFloat(singleParallelStrings) || 1));

    const totalVf = vf * series;
    const dropV = vs - totalVf;
    if (dropV <= 0) {
      return { valid: false as const, totalVf, dropV };
    }
    const ifA = ifMa / 1000;
    const exactOhms = dropV / ifA;
    const stdOhms = nearestE24Up(exactOhms);
    const actualIfA = dropV / stdOhms;
    const actualIfMa = actualIfA * 1000;
    const resistorPowerW = actualIfA * actualIfA * stdOhms;
    const resistorPowerMw = resistorPowerW * 1000;
    const ledStringPowerMw = totalVf * actualIfA * 1000;
    const totalCurrentMa = actualIfMa * parallel;
    const totalPowerW = vs * (totalCurrentMa / 1000);
    const totalLedPowerW = (totalVf * actualIfA) * parallel;
    const efficiencyPct = totalPowerW > 0 ? (totalLedPowerW / totalPowerW) * 100 : 0;

    return {
      valid: true as const,
      totalVf,
      dropV,
      exactOhms,
      stdOhms,
      actualIfMa,
      resistorPowerW,
      resistorPowerMw,
      ledStringPowerMw,
      totalCurrentMa,
      totalPowerW,
      totalLedPowerW,
      efficiencyPct,
      wattRating: suggestWattRating(resistorPowerW),
      parallel,
      series,
    };
  }, [singleVs, singleVf, singleIfMa, singleSeriesCount, singleParallelStrings]);

  const handleCopyLed = async () => {
    const text =
      ledMode === 'strip'
        ? `LED Strip Power\n${stripCalc.count} LEDs @ ${stripCalc.volts}V (${stripBrightnessPct}% brightness)\nPeak: ${stripCalc.peakAmps.toFixed(2)} A (${stripCalc.peakWatts.toFixed(1)} W)\nTypical (${stripDutyPct}% load): ${stripCalc.typicalAmps.toFixed(2)} A (${stripCalc.typicalWatts.toFixed(1)} W)\nRecommended PSU: ${stripCalc.volts}V ${stripCalc.recommendedSupplyAmps} A (${stripCalc.recommendedSupplyWatts} W)\nSuggested Fuse: ${stripCalc.fuseAmps} A`
        : singleLedCalc.valid
          ? `LED Resistor & Power\nSupply: ${singleVs}V, ${singleLedCalc.series}× series (${singleLedCalc.totalVf.toFixed(1)}V Vf), ${singleLedCalc.parallel} parallel\nResistor: ${formatSmart(singleLedCalc.stdOhms)} Ω (exact ${formatSmart(singleLedCalc.exactOhms)} Ω), ${singleLedCalc.wattRating}\nActual LED Current: ${singleLedCalc.actualIfMa.toFixed(1)} mA/string\nTotal Power: ${singleLedCalc.totalPowerW.toFixed(3)} W (${singleLedCalc.totalCurrentMa.toFixed(1)} mA)`
          : '';
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedLed(true);
      window.setTimeout(() => setCopiedLed(false), 1800);
    } catch {
      // ignore
    }
  };

  // Wire Gauge & Fuse state
  const [sysVoltage, setSysVoltage] = useState('5');
  const [loadAmps, setLoadAmps] = useState('3');
  const [wireLength, setWireLength] = useState('2');
  const [lengthUnit, setLengthUnit] = useState<'m' | 'ft'>('m');
  const [material, setMaterial] = useState<'copper' | 'aluminum'>('copper');
  const [maxDropPct, setMaxDropPct] = useState('5');
  const [manualAwg, setManualAwg] = useState<'auto' | number>('auto');
  const [pcbOz, setPcbOz] = useState<1 | 2>(1);

  const wireCalc = useMemo(() => {
    const v = Math.max(0.1, Number.parseFloat(sysVoltage) || 0);
    const amps = Math.max(0.01, Number.parseFloat(loadAmps) || 0);
    const lenRaw = Math.max(0.01, Number.parseFloat(wireLength) || 0);
    const lenMetersOneWay = lengthUnit === 'ft' ? lenRaw * 0.3048 : lenRaw;
    const maxPct = Math.max(0.5, Number.parseFloat(maxDropPct) || 5);
    const matFactor = material === 'aluminum' ? 1.61 : 1.0;

    const roundTripKm = (lenMetersOneWay * 2) / 1000;
    const evaluate = (spec: AwgSpec) => {
      const resistance = spec.ohmsPerKmCopper * matFactor * roundTripKm;
      const dropV = amps * resistance;
      const dropPct = (dropV / v) * 100;
      const loadV = Math.max(0, v - dropV);
      const lossW = amps * amps * resistance;
      const ampLimit = spec.maxAmpsChassis * (material === 'aluminum' ? 0.8 : 1.0);
      return { spec, resistance, dropV, dropPct, loadV, lossW, ampLimit };
    };

    const recommended =
      AWG_TABLE.find((spec) => {
        const res = evaluate(spec);
        return res.dropPct <= maxPct && amps <= res.ampLimit;
      }) ?? AWG_TABLE[AWG_TABLE.length - 1];

    const chosenSpec =
      manualAwg === 'auto'
        ? recommended
        : AWG_TABLE.find((s) => s.awg === manualAwg) ?? recommended;

    const result = evaluate(chosenSpec);
    const targetFuse = amps * 1.25;
    const fuseAmps = STANDARD_FUSES.find((f) => f >= targetFuse) ?? Math.ceil(targetFuse);

    // IPC-2221 external layer trace width for 10°C temp rise
    const k = 0.048;
    const areaMil2 = Math.pow(amps / (k * Math.pow(10, 0.44)), 1 / 0.725);
    const thicknessMil = pcbOz * 1.378;
    const traceMm = (areaMil2 / thicknessMil) * 0.0254;

    return {
      ...result,
      recommendedAwg: recommended.awg,
      fuseAmps,
      traceMm,
      exceedsDrop: result.dropPct > maxPct,
      exceedsCurrent: amps > result.ampLimit,
      lowFor5vLed: v <= 5.5 && result.loadV < 4.5,
    };
  }, [sysVoltage, loadAmps, wireLength, lengthUnit, material, maxDropPct, manualAwg, pcbOz]);

  // Battery Runtime state
  const [batteryVoltage, setBatteryVoltage] = useState('3.7');
  const [batteryMah, setBatteryMah] = useState('2600');
  const [efficiencyPct, setEfficiencyPct] = useState('85');
  const [activeMa, setActiveMa] = useState('120');
  const [activeSec, setActiveSec] = useState('5');
  const [sleepUa, setSleepUa] = useState('150');
  const [sleepSec, setSleepSec] = useState('55');

  const batteryCalc = useMemo(() => {
    const v = Math.max(0.5, Number.parseFloat(batteryVoltage) || 0);
    const mah = Math.max(1, Number.parseFloat(batteryMah) || 0);
    const eff = Math.min(100, Math.max(10, Number.parseFloat(efficiencyPct) || 85)) / 100;
    const aMa = Math.max(0, Number.parseFloat(activeMa) || 0);
    const aSec = Math.max(0, Number.parseFloat(activeSec) || 0);
    const sMa = Math.max(0, Number.parseFloat(sleepUa) || 0) / 1000;
    const sSec = Math.max(0, Number.parseFloat(sleepSec) || 0);
    const totalSec = aSec + sSec;

    const avgMa = totalSec > 0 ? (aMa * aSec + sMa * sSec) / totalSec : aMa;
    const usableMah = mah * eff;
    const usableWh = (v * usableMah) / 1000;
    const hours = avgMa > 0 ? usableMah / avgMa : 0;
    const peakW = (v * aMa) / 1000;

    let runtimeText = '—';
    if (hours >= 48) {
      const days = hours / 24;
      runtimeText = days >= 60 ? `${(days / 30.4).toFixed(1)} months` : `${days.toFixed(1)} days`;
    } else if (hours >= 1) {
      const h = Math.floor(hours);
      const m = Math.round((hours - h) * 60);
      runtimeText = m > 0 ? `${h} hr ${m} min` : `${h} hr`;
    } else if (hours > 0) {
      runtimeText = `${Math.max(1, Math.round(hours * 60))} min`;
    }

    return { avgMa, usableWh, hours, runtimeText, peakW };
  }, [batteryVoltage, batteryMah, efficiencyPct, activeMa, activeSec, sleepUa, sleepSec]);

  // Fault Finder state
  const [selectedFaultId, setSelectedFaultId] = useState(FAULT_GUIDES[0].id);
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const selectedFault = FAULT_GUIDES.find((f) => f.id === selectedFaultId) ?? FAULT_GUIDES[0];

  // BOM state
  const [bomItems, setBomItems] = useState<BomItem[]>(loadInitialBom);
  const [newName, setNewName] = useState('');
  const [newQty, setNewQty] = useState('1');
  const [newPrice, setNewPrice] = useState('');
  const [newNote, setNewNote] = useState('');
  const [currency, setCurrency] = useState('₹');
  const [copiedBom, setCopiedBom] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(BOM_STORAGE_KEY, JSON.stringify(bomItems));
    } catch {
      // ignore storage quota errors
    }
  }, [bomItems]);

  const bomTotals = useMemo(() => {
    const totalCost = bomItems.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
    const doneCount = bomItems.filter((item) => item.done).length;
    return { totalCost, doneCount };
  }, [bomItems]);

  const handleAddBomItem = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const qty = Math.max(1, Math.round(Number.parseFloat(newQty) || 1));
    const unitPrice = Math.max(0, Number.parseFloat(newPrice) || 0);
    setBomItems((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: trimmed.slice(0, 80),
        qty,
        unitPrice,
        note: newNote.trim().slice(0, 60),
        done: false,
      },
    ]);
    setNewName('');
    setNewQty('1');
    setNewPrice('');
    setNewNote('');
  };

  const handleCopyBom = async () => {
    const lines = bomItems.map(
      (i) => `${i.done ? '[x]' : '[ ]'} ${i.qty}× ${i.name} — ${currency}${(i.qty * i.unitPrice).toFixed(2)}${i.note ? ` (${i.note})` : ''}`
    );
    lines.push(`Total: ${currency}${bomTotals.totalCost.toFixed(2)}`);
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedBom(true);
      window.setTimeout(() => setCopiedBom(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleExportBomCsv = () => {
    const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const rows = [
      'Part,Qty,Unit Price,Subtotal,Status,Note',
      ...bomItems.map((i) =>
        [
          escapeCsv(i.name),
          i.qty,
          i.unitPrice.toFixed(2),
          (i.qty * i.unitPrice).toFixed(2),
          i.done ? 'Ready' : 'Needed',
          escapeCsv(i.note),
        ].join(',')
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'aje-parts-list.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const tabs: Array<{ id: BenchToolTab; label: string; icon: React.ReactNode }> = [
    { id: 'ohm', label: "Ohm's Law", icon: <Zap className="w-4 h-4" aria-hidden="true" /> },
    { id: 'led', label: 'LED Power', icon: <Lightbulb className="w-4 h-4" aria-hidden="true" /> },
    { id: 'wire', label: 'Wire Gauge & Fuse', icon: <Cable className="w-4 h-4" aria-hidden="true" /> },
    { id: 'battery', label: 'Battery Runtime', icon: <BatteryCharging className="w-4 h-4" aria-hidden="true" /> },
    { id: 'faults', label: 'Fault Finder', icon: <Wrench className="w-4 h-4" aria-hidden="true" /> },
    { id: 'bom', label: 'Parts List (BOM)', icon: <ClipboardList className="w-4 h-4" aria-hidden="true" /> },
  ];

  return (
    <section id="bench-tools" className="py-16 lg:py-20 bg-breadboard-grid border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-6 space-y-8">
        <div className="max-w-2xl mx-auto text-center space-y-2">
          <p className="text-xs font-semibold text-[#075985]">
            Everyday Workbench Utilities · Works Offline
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#1F2328] tracking-tight">
            Wiring, Power &amp; Troubleshooting Tools
          </h2>
          <p className="text-base text-slate-600">
            {isBeginner
              ? 'Beginner Mode: simple step-by-step tools with plain-language tips for Ohm’s law, LEDs, wires, and troubleshooting.'
              : 'Pro Mode: full wiring, fuse, PCB trace, battery sleep budget, and BOM workbench.'}
          </p>
        </div>

        {/* Tab Bar */}
        <div className="flex flex-wrap items-center justify-center gap-2" role="tablist" aria-label="Workbench utilities">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#075985] text-white border-[#075985]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-[#075985]/40'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tool Panels */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7">
          {activeTab === 'ohm' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-[#1F2328]">Ohm&apos;s Law Calculator (Enter Any 2)</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Type into any two boxes — the other two calculate automatically.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOhmInputs({ v: '', i: '', r: '', p: '' });
                      setOhmPair(['v', 'i']);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {OHM_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setOhmUnits(preset.units);
                        setOhmInputs({
                          v: preset.v ?? '',
                          i: preset.i ?? '',
                          r: preset.r ?? '',
                          p: preset.p ?? '',
                        });
                        setOhmPair(preset.pair);
                      }}
                      className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:bg-[#F0F9FF] hover:border-[#075985]/30 text-slate-700 transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(
                    [
                      { key: 'v', label: 'Voltage (V)', units: ['V', 'mV'] as const },
                      { key: 'i', label: 'Current (I)', units: ['A', 'mA'] as const },
                      { key: 'r', label: 'Resistance (R)', units: ['Ω', 'kΩ', 'MΩ'] as const },
                      { key: 'p', label: 'Power (P)', units: ['W', 'mW'] as const },
                    ] as const
                  ).map((item) => {
                    const isInput = ohmPair.includes(item.key);
                    const computedVal =
                      ohmCalc.valid && !isInput
                        ? formatSmart(
                            ohmCalc[item.key] /
                              (item.key === 'v'
                                ? OHM_UNIT_SCALE.v[ohmUnits.v]
                                : item.key === 'i'
                                  ? OHM_UNIT_SCALE.i[ohmUnits.i]
                                  : item.key === 'r'
                                    ? OHM_UNIT_SCALE.r[ohmUnits.r]
                                    : OHM_UNIT_SCALE.p[ohmUnits.p])
                          )
                        : '';
                    return (
                      <div
                        key={item.key}
                        className={`rounded-xl border p-3 space-y-1.5 transition-colors ${
                          isInput
                            ? 'bg-white border-[#075985]/50 ring-1 ring-[#075985]/15'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800">{item.label}</span>
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                              isInput ? 'bg-[#E0F2FE] text-[#075985]' : 'bg-slate-200/70 text-slate-600'
                            }`}
                          >
                            {isInput ? 'Input' : 'Auto'}
                          </span>
                        </div>
                        <div className="flex gap-1.5">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            placeholder={computedVal || 'Enter value'}
                            value={isInput ? ohmInputs[item.key] : computedVal}
                            onChange={(e) => handleOhmChange(item.key, e.target.value)}
                            aria-label={item.label}
                            className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#075985]"
                          />
                          <select
                            value={ohmUnits[item.key]}
                            onChange={(e) =>
                              setOhmUnits((prev) => ({ ...prev, [item.key]: e.target.value }))
                            }
                            aria-label={`${item.label} unit`}
                            className="rounded-lg border border-slate-300 bg-slate-50 px-2 text-xs font-semibold text-slate-800"
                          >
                            {item.units.map((u) => (
                              <option key={u} value={u}>
                                {u}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-6 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  {(
                    [
                      { key: 'v', label: 'Voltage', sub: 'V = I × R' },
                      { key: 'i', label: 'Current', sub: 'I = V ÷ R' },
                      { key: 'r', label: 'Resistance', sub: 'R = V ÷ I' },
                      { key: 'p', label: 'Power', sub: 'P = V × I' },
                    ] as const
                  ).map((card) => {
                    const isAuto = !ohmPair.includes(card.key);
                    return (
                      <div
                        key={card.key}
                        className={`rounded-xl border p-4 ${
                          isAuto
                            ? 'bg-[#F0F9FF] border-[#075985]/25'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <p className={`text-[11px] font-medium ${isAuto ? 'text-[#075985]' : 'text-slate-500'}`}>
                          {card.label} {isAuto ? '· Solved' : ''}
                        </p>
                        <p className="font-mono text-xl sm:text-2xl font-bold text-[#1F2328] tabular-nums mt-0.5 break-all">
                          {displayOhm(card.key)}
                        </p>
                        <p className="font-mono text-[11px] text-slate-500 mt-0.5">{card.sub}</p>
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <p className="text-slate-600">
                      <strong className="text-[#1F2328]">Formulas used:</strong>{' '}
                      <span className="font-mono">
                        {ohmCalc.valid ? ohmCalc.formulas.join(' · ') : 'Enter any 2 positive numbers'}
                      </span>
                    </p>
                    <p className="text-slate-600">
                      <strong className="text-[#1F2328]">Safe resistor rating:</strong>{' '}
                      <span className="font-mono text-[#075985] font-semibold">
                        {ohmCalc.valid ? suggestWattRating(ohmCalc.p) : '—'}
                      </span>
                    </p>
                    {ohmCalc.valid && getResistorKitSnap(ohmCalc.r) && (
                      <p className="text-slate-600">
                        <strong className="text-[#1F2328]">Kit standard:</strong>{' '}
                        <span className="font-mono text-slate-800">
                          E12 {getResistorKitSnap(ohmCalc.r)!.e12Label} · E24 {getResistorKitSnap(ohmCalc.r)!.e24Label}
                        </span>
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={!ohmCalc.valid}
                    onClick={() => void handleCopyOhm()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-slate-800"
                  >
                    {copiedOhm ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedOhm ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                {isBeginner && (
                  <p className="text-xs text-slate-600 bg-[#F0F9FF] border border-[#075985]/20 rounded-xl p-3 leading-relaxed">
                    <strong className="text-[#075985]">Beginner tip:</strong> Tap any preset above (like <strong>ESP32 Pin</strong> or <strong>5V + 220Ω</strong>) to see how Voltage (V), Current (I), Resistance (R), and Power (P) change together. Always pick a resistor rated for at least double the calculated heat.
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'led' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-[#1F2328]">LED Power &amp; Resistor Calculator</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Size a power supply for LED strips/matrices, or pick the right resistor &amp; wattage for single/series LEDs.
                  </p>
                </div>
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                  <button
                    type="button"
                    onClick={() => setLedMode('strip')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                      ledMode === 'strip'
                        ? 'bg-[#075985] text-white'
                        : 'text-slate-700 hover:text-[#1F2328]'
                    }`}
                  >
                    LED Strip / Matrix
                  </button>
                  <button
                    type="button"
                    onClick={() => setLedMode('single')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                      ledMode === 'single'
                        ? 'bg-[#075985] text-white'
                        : 'text-slate-700 hover:text-[#1F2328]'
                    }`}
                  >
                    Single / Series LED
                  </button>
                </div>
              </div>

              {ledMode === 'strip' ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-6 space-y-4">
                    <div className="flex flex-wrap gap-1.5">
                      {LED_STRIP_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setStripPresetId(preset.id);
                            setStripVolts(String(preset.volts));
                            setStripMaPerLed(String(preset.maPerLed));
                            setStripLedCount(String(preset.count));
                          }}
                          className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border transition-colors ${
                            stripPresetId === preset.id
                              ? 'bg-[#1F2328] text-white border-[#1F2328]'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-[#F0F9FF] hover:border-[#075985]/30'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>LED Count</span>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={stripLedCount}
                          onChange={(e) => setStripLedCount(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                        />
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>Voltage (V)</span>
                        <input
                          type="number"
                          min="1"
                          step="0.5"
                          value={stripVolts}
                          onChange={(e) => setStripVolts(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                        />
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-slate-700 col-span-2 sm:col-span-1">
                        <span>mA per LED (100%)</span>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={stripMaPerLed}
                          onChange={(e) => setStripMaPerLed(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                      <label className="space-y-1.5 text-xs font-semibold text-slate-700">
                        <div className="flex justify-between">
                          <span>Max Brightness</span>
                          <span className="font-mono text-[#075985]">{stripBrightnessPct}%</span>
                        </div>
                        <input
                          type="range"
                          min="5"
                          max="100"
                          step="5"
                          value={stripBrightnessPct}
                          onChange={(e) => setStripBrightnessPct(e.target.value)}
                          className="w-full accent-[#075985]"
                        />
                      </label>
                      <label className="space-y-1.5 text-xs font-semibold text-slate-700">
                        <div className="flex justify-between">
                          <span>Typical Effect Duty</span>
                          <span className="font-mono text-[#075985]">{stripDutyPct}%</span>
                        </div>
                        <input
                          type="range"
                          min="10"
                          max="100"
                          step="5"
                          value={stripDutyPct}
                          onChange={(e) => setStripDutyPct(e.target.value)}
                          className="w-full accent-[#075985]"
                        />
                        <span className="block text-[10px] font-normal text-slate-500">
                          35% single color · 55–65% animations · 100% full white
                        </span>
                      </label>
                    </div>
                  </div>

                  <div className="lg:col-span-6 space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 col-span-2 sm:col-span-1">
                        <p className="text-[11px] font-medium text-[#075985]">Recommended PSU</p>
                        <p className="font-mono text-xl font-bold text-[#0C4A6E] tabular-nums mt-0.5">
                          {stripCalc.recommendedSupplyAmps} A
                        </p>
                        <p className="font-mono text-[11px] text-slate-600">
                          {stripCalc.volts}V · {stripCalc.recommendedSupplyWatts} W (+20%)
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                        <p className="text-[11px] font-medium text-slate-500">Peak (Full White)</p>
                        <p className="font-mono text-xl font-bold text-[#1F2328] tabular-nums mt-0.5">
                          {stripCalc.peakAmps.toFixed(2)} A
                        </p>
                        <p className="font-mono text-[11px] text-slate-600">{stripCalc.peakWatts.toFixed(1)} W</p>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                        <p className="text-[11px] font-medium text-slate-500">Typical Draw</p>
                        <p className="font-mono text-xl font-bold text-[#1F2328] tabular-nums mt-0.5">
                          {stripCalc.typicalAmps.toFixed(2)} A
                        </p>
                        <p className="font-mono text-[11px] text-slate-600">{stripCalc.typicalWatts.toFixed(1)} W</p>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                        <p className="text-[11px] font-medium text-slate-500">Suggested Fuse</p>
                        <p className="font-mono text-lg font-bold text-[#1F2328] tabular-nums mt-0.5">
                          {stripCalc.fuseAmps} A
                        </p>
                        <p className="text-[11px] text-slate-600">125% rule</p>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 col-span-2">
                        <p className="text-[11px] font-medium text-slate-500">Power Injection Guide</p>
                        <p className="text-sm font-bold text-[#1F2328] mt-0.5">
                          {stripCalc.injectionPoints <= 1
                            ? 'Single feed at start is usually enough'
                            : `Feed power at ${stripCalc.injectionPoints} points (~every ${stripCalc.injectionInterval} LEDs)`}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Prevents dim ends and color shift on long runs
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F8FAFC] border border-slate-200 px-4 py-3 text-xs text-slate-600">
                      <span>Always tie microcontroller GND to LED power supply GND.</span>
                      <button
                        type="button"
                        onClick={() => void handleCopyLed()}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800"
                      >
                        {copiedLed ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedLed ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-6 space-y-4">
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-slate-700">LED Color Preset (sets Vf)</p>
                      <div className="flex flex-wrap gap-1.5">
                        {LED_COLOR_PRESETS.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setSingleVf(String(c.vf))}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:bg-[#F0F9FF] hover:border-[#075985]/30 text-slate-700"
                          >
                            <span className={`w-2.5 h-2.5 rounded-full ${c.swatch}`} aria-hidden="true" />
                            <span>
                              {c.label} ({c.vf}V)
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>Supply Vs (V)</span>
                        <input
                          type="number"
                          min="0.5"
                          step="0.1"
                          value={singleVs}
                          onChange={(e) => setSingleVs(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                        />
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>LED Vf (V each)</span>
                        <input
                          type="number"
                          min="0.5"
                          step="0.1"
                          value={singleVf}
                          onChange={(e) => setSingleVf(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                        />
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>Current If (mA)</span>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={singleIfMa}
                          onChange={(e) => setSingleIfMa(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                        />
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>LEDs in Series</span>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={singleSeriesCount}
                          onChange={(e) => setSingleSeriesCount(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                        />
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-slate-700 col-span-1 sm:col-span-2">
                        <span>Parallel Strings (1 resistor per string)</span>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={singleParallelStrings}
                          onChange={(e) => setSingleParallelStrings(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="lg:col-span-6 space-y-4">
                    {!singleLedCalc.valid ? (
                      <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-2.5 text-xs text-amber-950 leading-relaxed">
                        <TriangleAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                          <p className="font-bold">Supply voltage is too low</p>
                          <p className="mt-1">
                            {singleSeriesCount} LED(s) in series need more than{' '}
                            <span className="font-mono font-semibold">{singleLedCalc.totalVf.toFixed(1)} V</span>.
                            Increase Supply Vs or put fewer LEDs in series (use parallel strings instead).
                          </p>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5">
                            <p className="text-[11px] font-medium text-[#075985]">Nearest Standard (E24)</p>
                            <p className="font-mono text-xl font-bold text-[#0C4A6E] tabular-nums mt-0.5">
                              {formatSmart(singleLedCalc.stdOhms)} Ω
                            </p>
                            <p className="font-mono text-[11px] text-slate-600">
                              Exact: {formatSmart(singleLedCalc.exactOhms)} Ω
                            </p>
                          </div>
                          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                            <p className="text-[11px] font-medium text-slate-500">Resistor Heat</p>
                            <p className="font-mono text-xl font-bold text-[#1F2328] tabular-nums mt-0.5">
                              {singleLedCalc.resistorPowerMw.toFixed(1)} mW
                            </p>
                            <p className="text-[11px] text-slate-600">{singleLedCalc.wattRating}</p>
                          </div>
                          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                            <p className="text-[11px] font-medium text-slate-500">Actual Current</p>
                            <p className="font-mono text-xl font-bold text-[#1F2328] tabular-nums mt-0.5">
                              {singleLedCalc.actualIfMa.toFixed(1)} mA
                            </p>
                            <p className="text-[11px] text-slate-600">Per string</p>
                          </div>
                          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                            <p className="text-[11px] font-medium text-slate-500">Total LED Power</p>
                            <p className="font-mono text-lg font-bold text-[#1F2328] tabular-nums mt-0.5">
                              {singleLedCalc.totalLedPowerW >= 1
                                ? `${singleLedCalc.totalLedPowerW.toFixed(2)} W`
                                : `${(singleLedCalc.totalLedPowerW * 1000).toFixed(0)} mW`}
                            </p>
                            <p className="text-[11px] text-slate-600">
                              {singleLedCalc.series * singleLedCalc.parallel} LED(s)
                            </p>
                          </div>
                          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                            <p className="text-[11px] font-medium text-slate-500">Total Supply Power</p>
                            <p className="font-mono text-lg font-bold text-[#1F2328] tabular-nums mt-0.5">
                              {singleLedCalc.totalPowerW >= 1
                                ? `${singleLedCalc.totalPowerW.toFixed(2)} W`
                                : `${(singleLedCalc.totalPowerW * 1000).toFixed(0)} mW`}
                            </p>
                            <p className="font-mono text-[11px] text-slate-600">
                              {singleLedCalc.totalCurrentMa.toFixed(1)} mA total
                            </p>
                          </div>
                          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                            <p className="text-[11px] font-medium text-slate-500">Efficiency</p>
                            <p className="font-mono text-lg font-bold text-[#1F2328] tabular-nums mt-0.5">
                              {singleLedCalc.efficiencyPct.toFixed(0)}%
                            </p>
                            <p className="text-[11px] text-slate-600">Rest is resistor heat</p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F8FAFC] border border-slate-200 px-4 py-3 text-xs text-slate-600">
                          <span className="font-mono">
                            R = ({singleVs} − {singleLedCalc.totalVf.toFixed(1)}) ÷ {singleIfMa}mA
                            {getResistorKitSnap(singleLedCalc.exactOhms)
                              ? ` · Kit E12: ${getResistorKitSnap(singleLedCalc.exactOhms)!.e12Label}`
                              : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleCopyLed()}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800"
                          >
                            {copiedLed ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copiedLed ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'wire' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-6 space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-[#1F2328]">Wire Gauge (AWG), Voltage Drop &amp; Fuse</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Includes round-trip (positive + ground) resistance and IPC-2221 PCB trace estimate.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>System Voltage (V)</span>
                    <input
                      type="number"
                      min="0.5"
                      step="0.1"
                      value={sysVoltage}
                      onChange={(e) => setSysVoltage(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#075985]"
                    />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Load Current (Amps)</span>
                    <input
                      type="number"
                      min="0.05"
                      step="0.1"
                      value={loadAmps}
                      onChange={(e) => setLoadAmps(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#075985]"
                    />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>One-Way Length</span>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        min="0.1"
                        step="0.5"
                        value={wireLength}
                        onChange={(e) => setWireLength(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#075985]"
                      />
                      <select
                        value={lengthUnit}
                        onChange={(e) => setLengthUnit(e.target.value as 'm' | 'ft')}
                        className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800"
                        aria-label="Length unit"
                      >
                        <option value="m">m</option>
                        <option value="ft">ft</option>
                      </select>
                    </div>
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Max Drop (%)</span>
                    <select
                      value={maxDropPct}
                      onChange={(e) => setMaxDropPct(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    >
                      <option value="3">3% (strict / LEDs)</option>
                      <option value="5">5% (standard DC)</option>
                      <option value="10">10% (long run max)</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Wire Material</span>
                    <select
                      value={material}
                      onChange={(e) => setMaterial(e.target.value as 'copper' | 'aluminum')}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    >
                      <option value="copper">Copper</option>
                      <option value="aluminum">Aluminum / CCA</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Wire Size (AWG)</span>
                    <select
                      value={manualAwg}
                      onChange={(e) =>
                        setManualAwg(e.target.value === 'auto' ? 'auto' : Number(e.target.value))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900"
                    >
                      <option value="auto">Auto ({wireCalc.recommendedAwg} AWG)</option>
                      {AWG_TABLE.map((s) => (
                        <option key={s.awg} value={s.awg}>
                          {s.awg} AWG ({s.mm2} mm²)
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {(!isBeginner || showPcbInBeginner) && (
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-600">
                    <span className="font-semibold text-slate-700">PCB Copper:</span>
                    {([1, 2] as const).map((oz) => (
                      <button
                        key={oz}
                        type="button"
                        onClick={() => setPcbOz(oz)}
                        className={`px-2.5 py-1 rounded-md border font-semibold ${
                          pcbOz === oz
                            ? 'bg-[#1F2328] text-white border-[#1F2328]'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        {oz} oz/ft²
                      </button>
                    ))}
                  </div>
                )}
                {isBeginner && (
                  <button
                    type="button"
                    onClick={() => setShowPcbInBeginner((prev) => !prev)}
                    className="text-xs font-semibold text-[#075985] hover:underline"
                  >
                    {showPcbInBeginner ? 'Hide PCB trace width (Pro)' : 'Show PCB trace width (Pro)'}
                  </button>
                )}
              </div>

              <div className="lg:col-span-6 space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5">
                    <p className="text-[11px] font-medium text-[#075985]">Recommended</p>
                    <p className="font-mono text-xl font-bold text-[#0C4A6E] tabular-nums mt-0.5">
                      {wireCalc.spec.awg} AWG
                    </p>
                    <p className="font-mono text-[11px] text-slate-600">{wireCalc.spec.mm2} mm²</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                    <p className="text-[11px] font-medium text-slate-500">Voltage Drop</p>
                    <p className="font-mono text-xl font-bold text-[#1F2328] tabular-nums mt-0.5">
                      {wireCalc.dropV.toFixed(2)} V
                    </p>
                    <p className="font-mono text-[11px] text-slate-600">{wireCalc.dropPct.toFixed(1)}%</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                    <p className="text-[11px] font-medium text-slate-500">Voltage at Load</p>
                    <p className="font-mono text-xl font-bold text-[#1F2328] tabular-nums mt-0.5">
                      {wireCalc.loadV.toFixed(2)} V
                    </p>
                    <p className="font-mono text-[11px] text-slate-600">Round trip</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                    <p className="text-[11px] font-medium text-slate-500">Wire Heat Loss</p>
                    <p className="font-mono text-lg font-bold text-[#1F2328] tabular-nums mt-0.5">
                      {wireCalc.lossW.toFixed(2)} W
                    </p>
                    <p className="font-mono text-[11px] text-slate-600">{wireCalc.resistance.toFixed(3)} Ω</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                    <p className="text-[11px] font-medium text-slate-500">Suggested Fuse</p>
                    <p className="font-mono text-lg font-bold text-[#1F2328] tabular-nums mt-0.5">
                      {wireCalc.fuseAmps} A
                    </p>
                    <p className="text-[11px] text-slate-600">125% rule</p>
                  </div>
                  {(!isBeginner || showPcbInBeginner) && (
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                      <p className="text-[11px] font-medium text-slate-500">PCB Trace Width</p>
                      <p className="font-mono text-lg font-bold text-[#1F2328] tabular-nums mt-0.5">
                        {wireCalc.traceMm.toFixed(2)} mm
                      </p>
                      <p className="text-[11px] text-slate-600">10°C rise ext.</p>
                    </div>
                  )}
                </div>

                {(wireCalc.exceedsCurrent || wireCalc.exceedsDrop || wireCalc.lowFor5vLed) && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5 text-xs text-amber-950 leading-relaxed">
                    <TriangleAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="space-y-1">
                      {wireCalc.exceedsCurrent && (
                        <p><strong>Overheating risk:</strong> {wireCalc.spec.awg} AWG is rated around {wireCalc.ampLimit.toFixed(1)} A max. Choose a thicker (lower AWG) wire.</p>
                      )}
                      {wireCalc.exceedsDrop && (
                        <p><strong>Voltage drop exceeds {maxDropPct}%:</strong> Step down to {wireCalc.recommendedAwg} AWG or shorten the cable run.</p>
                      )}
                      {wireCalc.lowFor5vLed && (
                        <p><strong>5V LED tip:</strong> Under 4.5V at the strip causes flickering or pinkish whites — inject 5V at both ends.</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'battery' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-6 space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-[#1F2328]">Battery Runtime &amp; Sleep Budget</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Works for always-on loads or deep-sleep ESP32 / sensor nodes.
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {BATTERY_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setBatteryVoltage(String(preset.voltage));
                        setBatteryMah(String(preset.capacityMah));
                        setEfficiencyPct(String(preset.efficiencyPct));
                      }}
                      className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:bg-[#F0F9FF] hover:border-[#075985]/30 text-slate-700 transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Voltage (V)</span>
                    <input
                      type="number"
                      step="0.1"
                      value={batteryVoltage}
                      onChange={(e) => setBatteryVoltage(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                    />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Capacity (mAh)</span>
                    <input
                      type="number"
                      step="50"
                      value={batteryMah}
                      onChange={(e) => setBatteryMah(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                    />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Usable %</span>
                    <input
                      type="number"
                      min="10"
                      max="100"
                      value={efficiencyPct}
                      onChange={(e) => setEfficiencyPct(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                    />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Active Load (mA)</span>
                    <input
                      type="number"
                      value={activeMa}
                      onChange={(e) => setActiveMa(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                    />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Active Time (s)</span>
                    <input
                      type="number"
                      value={activeSec}
                      onChange={(e) => setActiveSec(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                    />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Sleep Draw (µA)</span>
                    <input
                      type="number"
                      value={sleepUa}
                      onChange={(e) => setSleepUa(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                    />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700 col-span-2 sm:col-span-3">
                    <span>Sleep Time per Cycle (seconds) — set to 0 for always-on</span>
                    <input
                      type="number"
                      value={sleepSec}
                      onChange={(e) => setSleepSec(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                    />
                  </label>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-4">
                <div className="rounded-2xl bg-[#F0F9FF] border border-[#075985]/20 p-5 text-center space-y-1">
                  <p className="text-xs font-semibold text-[#075985]">Estimated Runtime</p>
                  <p className="font-mono text-3xl sm:text-4xl font-bold text-[#0C4A6E] tabular-nums">
                    {batteryCalc.runtimeText}
                  </p>
                  <p className="text-xs text-slate-600">
                    Includes {efficiencyPct}% real-world usable capacity / regulator efficiency
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                    <p className="text-[11px] font-medium text-slate-500">Avg. Current</p>
                    <p className="font-mono text-lg font-bold text-[#1F2328] tabular-nums mt-0.5">
                      {batteryCalc.avgMa >= 1
                        ? `${batteryCalc.avgMa.toFixed(1)} mA`
                        : `${Math.round(batteryCalc.avgMa * 1000)} µA`}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                    <p className="text-[11px] font-medium text-slate-500">Usable Energy</p>
                    <p className="font-mono text-lg font-bold text-[#1F2328] tabular-nums mt-0.5">
                      {batteryCalc.usableWh.toFixed(2)} Wh
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                    <p className="text-[11px] font-medium text-slate-500">Peak Power</p>
                    <p className="font-mono text-lg font-bold text-[#1F2328] tabular-nums mt-0.5">
                      {batteryCalc.peakW.toFixed(2)} W
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'faults' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 space-y-2">
                <h3 className="text-lg font-bold text-[#1F2328] mb-3">Pick a symptom</h3>
                {FAULT_GUIDES.map((guide) => {
                  const active = guide.id === selectedFault.id;
                  return (
                    <button
                      key={guide.id}
                      type="button"
                      onClick={() => setSelectedFaultId(guide.id)}
                      className={`w-full text-left rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${
                        active
                          ? 'bg-[#075985] text-white border-[#075985]'
                          : 'bg-[#F8FAFC] text-slate-800 border-slate-200 hover:bg-white hover:border-[#075985]/40'
                      }`}
                    >
                      {guide.symptom}
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-7 space-y-4">
                <div>
                  <h4 className="text-lg font-bold text-[#1F2328]">{selectedFault.symptom}</h4>
                  <p className="text-sm text-slate-600 mt-1">{selectedFault.summary}</p>
                </div>

                <div className="space-y-3">
                  {selectedFault.checks.map((item, idx) => {
                    const key = `${selectedFault.id}-${idx}`;
                    const checked = Boolean(checkedSteps[key]);
                    return (
                      <label
                        key={key}
                        className={`block cursor-pointer rounded-xl border p-4 transition-colors ${
                          checked
                            ? 'bg-emerald-50/60 border-emerald-200'
                            : 'bg-[#F8FAFC] border-slate-200 hover:border-[#075985]/35'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setCheckedSteps((prev) => ({ ...prev, [key]: e.target.checked }))
                            }
                            className="mt-1 h-4 w-4 rounded border-slate-300 text-[#075985] focus:ring-[#075985]"
                          />
                          <div className="space-y-1 text-xs leading-relaxed">
                            <p className={`text-sm font-bold ${checked ? 'line-through text-slate-500' : 'text-[#1F2328]'}`}>
                              {idx + 1}. {item.step}
                            </p>
                            <p className="text-[#075985]">
                              <strong>Expected:</strong> <span className="font-mono">{item.expected}</span>
                            </p>
                            <p className="text-slate-600">
                              <strong>Fix:</strong> {item.fix}
                            </p>
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'bom' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-[#1F2328]">Project Parts List (BOM)</h3>
                  <p className="text-xs text-slate-500">
                    Saved automatically on your device · {bomTotals.doneCount}/{bomItems.length} ready
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    aria-label="Currency"
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                  >
                    <option value="₹">INR (₹)</option>
                    <option value="$">USD ($)</option>
                    <option value="€">EUR (€)</option>
                    <option value="£">GBP (£)</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => void handleCopyBom()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800"
                  >
                    {copiedBom ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedBom ? 'Copied' : 'Copy List'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportBomCsv}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#075985] hover:bg-[#0C4A6E] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              <form onSubmit={handleAddBomItem} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl p-3.5">
                <input
                  type="text"
                  placeholder="Part name (e.g. IRF520 MOSFET)"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="sm:col-span-4 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  required
                />
                <input
                  type="number"
                  min="1"
                  placeholder="Qty"
                  value={newQty}
                  onChange={(e) => setNewQty(e.target.value)}
                  className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900"
                />
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder={`Price (${currency})`}
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900"
                />
                <input
                  type="text"
                  placeholder="Note (optional)"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-[#1F2328] hover:bg-[#075985] px-3 py-2 text-xs font-semibold text-white transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add</span>
                </button>
              </form>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-2.5 px-3 w-10">Done</th>
                      <th className="py-2.5 px-3">Part</th>
                      <th className="py-2.5 px-3 text-right">Qty</th>
                      <th className="py-2.5 px-3 text-right">Unit</th>
                      <th className="py-2.5 px-3 text-right">Subtotal</th>
                      <th className="py-2.5 px-3 w-10" aria-label="Remove" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bomItems.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-slate-500">
                          No parts yet. Add your first component above.
                        </td>
                      </tr>
                    ) : (
                      bomItems.map((item) => (
                        <tr key={item.id} className={item.done ? 'bg-emerald-50/40 text-slate-500' : 'bg-white'}>
                          <td className="py-2.5 px-3">
                            <input
                              type="checkbox"
                              checked={item.done}
                              onChange={() =>
                                setBomItems((prev) =>
                                  prev.map((row) =>
                                    row.id === item.id ? { ...row, done: !row.done } : row
                                  )
                                )
                              }
                              aria-label={`Mark ${item.name} ready`}
                              className="h-4 w-4 rounded border-slate-300 text-[#075985]"
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <span className={`font-semibold ${item.done ? 'line-through' : 'text-[#1F2328]'}`}>
                              {item.name}
                            </span>
                            {item.note && (
                              <span className="block text-[11px] text-slate-500">{item.note}</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">{item.qty}</td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            {currency}{item.unitPrice.toFixed(2)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums">
                            {currency}{(item.qty * item.unitPrice).toFixed(2)}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => setBomItems((prev) => prev.filter((row) => row.id !== item.id))}
                              aria-label={`Remove ${item.name}`}
                              className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  <tfoot className="bg-slate-50 border-t border-slate-200">
                    <tr>
                      <td colSpan={4} className="py-2.5 px-3 text-right font-semibold text-slate-700">
                        Estimated Total
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-[#075985] tabular-nums">
                        {currency}{bomTotals.totalCost.toFixed(2)}
                      </td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
