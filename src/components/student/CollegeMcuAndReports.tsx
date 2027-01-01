import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, Copy, Download, Plus, Printer, Trash2 } from 'lucide-react';
import { FORMULA_SHEET_ITEMS, VIVA_PREP_QUESTIONS, VivaTopic } from './studentContent';
import { printStudentSurface, triggerTextDownload } from './studentMath';

// ==================== 1. MCU REGISTER & INTERRUPT CHEATSHEET ====================
type McuFamily = 'esp32' | 'uno' | 'stm32' | '8051';

interface McuSpec {
  name: string;
  clockMHz: number;
  vcc: string;
  adcBits: number;
  adcVref: number;
  timers: string;
  interrupts: string;
  uartReg: string;
  pwmNote: string;
}

const MCU_SPECS: Record<McuFamily, McuSpec> = {
  esp32: {
    name: 'ESP32 (Xtensa LX6)',
    clockMHz: 80,
    vcc: '3.3 V logic',
    adcBits: 12,
    adcVref: 3.3,
    timers: '4 × 64-bit HW Timers (2 groups, APB 80 MHz)',
    interrupts: 'Every GPIO supports RISING / FALLING / CHANGE (IRAM_ATTR)',
    uartReg: 'Serial.begin(baud) — fractional divider from 80 MHz APB',
    pwmNote: 'LEDC: 16 channels, 1–20 bit resolution',
  },
  uno: {
    name: 'Arduino Uno (ATmega328P)',
    clockMHz: 16,
    vcc: '5.0 V logic',
    adcBits: 10,
    adcVref: 5.0,
    timers: 'Timer0 (8-bit), Timer1 (16-bit), Timer2 (8-bit)',
    interrupts: 'INT0 (D2), INT1 (D3) + PCINT on all pins',
    uartReg: 'UBRR = (F_CPU / (16 × baud)) − 1',
    pwmNote: '6 HW PWM pins: D3, D5, D6, D9, D10, D11 (8-bit default)',
  },
  stm32: {
    name: 'STM32F103 (ARM Cortex-M3)',
    clockMHz: 72,
    vcc: '3.3 V logic',
    adcBits: 12,
    adcVref: 3.3,
    timers: 'TIM1 (advanced) + TIM2/3/4 (16-bit general purpose)',
    interrupts: 'EXTI0–15 shared across GPIO ports (NVIC priority)',
    uartReg: 'USART_BRR = F_PCLK / (16 × baud)',
    pwmNote: 'f_PWM = F_TIM / ((PSC + 1) × (ARR + 1))',
  },
  '8051': {
    name: '8051 (AT89S52 @ 11.0592 MHz)',
    clockMHz: 11.0592,
    vcc: '5.0 V logic',
    adcBits: 8,
    adcVref: 5.0,
    timers: 'Timer 0, 1, 2 (16-bit, 1 machine cycle = 12 clocks)',
    interrupts: 'INT0, TF0, INT1, TF1, RI/TI, TF2 (IE register)',
    uartReg: 'TH1 = 256 − (F_OSC / (384 × baud))  [SMOD=0, Mode 1]',
    pwmNote: 'Software PWM via Timer overflow ISR',
  },
};

export const McuCheatsheetPanel: React.FC = () => {
  const [family, setFamily] = useState<McuFamily>('esp32');
  const [prescaler, setPrescaler] = useState('80');
  const [arrVal, setArrVal] = useState('1000');
  const [baud, setBaud] = useState('115200');
  const [maskBits, setMaskBits] = useState(0b00100101);
  const [regName, setRegName] = useState('PORTB');
  const [copiedKey, setCopiedKey] = useState('');

  const spec = MCU_SPECS[family];
  const fClkHz = spec.clockMHz * 1e6;
  const psc = Math.max(1, parseFloat(prescaler) || 1);
  const arr = Math.max(1, parseFloat(arrVal) || 1);
  const timerFreqHz = family === '8051' ? fClkHz / 12 / (65536 - Math.min(65535, arr)) : fClkHz / (psc * arr);
  const timerPeriodMs = timerFreqHz > 0 ? 1000 / timerFreqHz : 0;

  const targetBaud = Math.max(300, parseFloat(baud) || 9600);
  const baudCalc = useMemo(() => {
    if (family === 'uno') {
      const ubrr = Math.max(0, Math.round(fClkHz / (16 * targetBaud) - 1));
      const actual = fClkHz / (16 * (ubrr + 1));
      const err = ((actual - targetBaud) / targetBaud) * 100;
      return { label: `UBRR = ${ubrr}`, actual: `${actual.toFixed(1)} bps`, error: `${err.toFixed(2)}%` };
    }
    if (family === '8051') {
      const th1 = Math.max(0, Math.min(255, Math.round(256 - fClkHz / (384 * targetBaud))));
      const actual = fClkHz / (384 * Math.max(1, 256 - th1));
      const err = ((actual - targetBaud) / targetBaud) * 100;
      return {
        label: `TH1 = 0x${th1.toString(16).toUpperCase().padStart(2, '0')} (${th1})`,
        actual: `${actual.toFixed(1)} bps`,
        error: `${err.toFixed(2)}%`,
      };
    }
    const div = fClkHz / (16 * targetBaud);
    return { label: `Divisor ≈ ${div.toFixed(2)}`, actual: `${targetBaud.toFixed(0)} bps (fractional)`, error: '< 0.2%' };
  }, [family, fClkHz, targetBaud]);

  const adcStepMv = (spec.adcVref * 1000) / ((1 << spec.adcBits) - 1);
  const maskHex = `0x${(maskBits >>> 0).toString(16).toUpperCase().padStart(2, '0')}`;
  const maskBin = `0b${(maskBits >>> 0).toString(2).padStart(8, '0')}`;

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(''), 1500);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200 w-fit">
        {(Object.keys(MCU_SPECS) as McuFamily[]).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setFamily(id)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap ${
              family === id ? 'bg-white text-[#075985] shadow-xs' : 'text-slate-600 hover:text-[#1F2328]'
            }`}
          >
            {MCU_SPECS[id].name.split(' ')[0]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Reference Specs Table */}
        <div className="lg:col-span-6 border border-slate-200 rounded-xl bg-white p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#1F2328]">{spec.name} — Quick Reference</h3>
          <dl className="divide-y divide-slate-100 text-xs">
            {[
              ['Clock / Logic', `${spec.clockMHz} MHz · ${spec.vcc}`],
              ['ADC Resolution', `${spec.adcBits}-bit (${1 << spec.adcBits} levels) · ${adcStepMv.toFixed(3)} mV/LSB`],
              ['Timers', spec.timers],
              ['Interrupts', spec.interrupts],
              ['UART Formula', spec.uartReg],
              ['PWM', spec.pwmNote],
            ].map(([k, v]) => (
              <div key={k} className="py-2 flex flex-col sm:flex-row sm:justify-between gap-1">
                <dt className="font-semibold text-slate-600 shrink-0">{k}</dt>
                <dd className="font-mono text-[#1F2328] sm:text-right">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Live Timer & UART Baud Calculator */}
        <div className="lg:col-span-6 border border-slate-200 rounded-xl bg-white p-5 space-y-4">
          <h3 className="text-sm font-bold text-[#1F2328]">Timer &amp; UART Baud Calculator</h3>
          <div className="grid grid-cols-3 gap-2.5">
            {family !== '8051' && (
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-slate-600">Prescaler</span>
                <input
                  type="number"
                  value={prescaler}
                  onChange={(e) => setPrescaler(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-[#F8FAFC] border border-slate-300 rounded-lg"
                />
              </label>
            )}
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-600">
                {family === '8051' ? 'Preload (TH/TL)' : 'Reload (ARR)'}
              </span>
              <input
                type="number"
                value={arrVal}
                onChange={(e) => setArrVal(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-[#F8FAFC] border border-slate-300 rounded-lg"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-600">Target Baud</span>
              <select
                value={baud}
                onChange={(e) => setBaud(e.target.value)}
                className="w-full px-2 py-1.5 text-xs font-mono bg-[#F8FAFC] border border-slate-300 rounded-lg"
              >
                {['9600', '19200', '38400', '57600', '115200'].map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs font-mono tabular-nums">
            <div className="p-3 rounded-lg bg-[#F0F9FF] border border-[#075985]/20">
              <span className="block text-[10px] text-[#075985] font-semibold">Timer Overflow</span>
              <span className="font-bold text-[#1F2328]">{timerFreqHz.toFixed(2)} Hz</span>
              <span className="block text-[10px] text-slate-600">Period: {timerPeriodMs.toFixed(3)} ms</span>
            </div>
            <div className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200">
              <span className="block text-[10px] text-slate-500 font-semibold">{baudCalc.label}</span>
              <span className="font-bold text-[#1F2328]">{baudCalc.actual}</span>
              <span className="block text-[10px] text-slate-600">Error: {baudCalc.error}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Bit-Mask Generator */}
      <div className="border border-slate-200 rounded-xl bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#1F2328]">Register Bit-Mask Generator (C Snippets)</h3>
            <p className="text-xs text-slate-500 mt-0.5">Tap bits to build your mask: {maskHex} · {maskBin}</p>
          </div>
          <input
            type="text"
            value={regName}
            onChange={(e) => setRegName(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '') || 'REG')}
            aria-label="Register name"
            className="w-32 px-2.5 py-1.5 text-xs font-mono font-bold bg-[#F8FAFC] border border-slate-300 rounded-lg"
          />
        </div>

        <div className="grid grid-cols-8 gap-1.5 max-w-lg">
          {[7, 6, 5, 4, 3, 2, 1, 0].map((bit) => {
            const on = ((maskBits >> bit) & 1) === 1;
            return (
              <button
                key={bit}
                type="button"
                onClick={() => setMaskBits((m) => m ^ (1 << bit))}
                className={`h-11 rounded-lg border font-mono text-xs font-bold transition-colors ${
                  on
                    ? 'bg-[#075985] text-white border-[#075985]'
                    : 'bg-[#F8FAFC] text-slate-500 border-slate-200 hover:border-[#075985]/40'
                }`}
              >
                <span className="block leading-none">{on ? 1 : 0}</span>
                <span className="block text-[9px] opacity-75">b{bit}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {[
            { key: 'set', title: 'SET bits', code: `${regName} |= ${maskHex};` },
            { key: 'clr', title: 'CLEAR bits', code: `${regName} &= ~${maskHex};` },
            { key: 'tog', title: 'TOGGLE bits', code: `${regName} ^= ${maskHex};` },
            { key: 'chk', title: 'READ / TEST', code: `if (${regName} & ${maskHex})` },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => void copyText(item.code, item.key)}
              className="text-left p-3 rounded-lg bg-[#F8FAFC] hover:bg-[#F0F9FF] border border-slate-200 transition-colors"
            >
              <span className="flex items-center justify-between text-[10px] font-semibold text-slate-500">
                <span>{item.title}</span>
                {copiedKey === item.key ? (
                  <Check className="w-3 h-3 text-emerald-700" aria-hidden="true" />
                ) : (
                  <Copy className="w-3 h-3" aria-hidden="true" />
                )}
              </span>
              <code className="block mt-1 text-xs font-mono font-bold text-[#1F2328] truncate">
                {item.code}
              </code>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

// ==================== 2. LAB REPORT BUILDER (SCHOOL & COLLEGE) + VIVA PREP ====================
interface ReadingRow {
  id: string;
  label: string;
  theoretical: string;
  measured: string;
}

interface LabRecordData {
  studentName: string;
  idOrClass: string;
  courseOrSubject: string;
  date: string;
  title: string;
  aim: string;
  apparatus: string;
  theoryOrProcedure: string;
  rows: ReadingRow[];
  result: string;
}

const DEFAULT_SCHOOL_RECORD: LabRecordData = {
  studentName: '',
  idOrClass: 'Class 10 · Roll 12',
  courseOrSubject: 'Physics / Electronics',
  date: new Date().toISOString().slice(0, 10),
  title: 'Verification of Ohm’s Law',
  aim: 'To verify the linear relationship between voltage (V) and current (I) across a fixed resistor.',
  apparatus: 'DC Power Supply (0–12 V), 100 Ω Resistor, Voltmeter, Ammeter, Breadboard, Jumper Wires',
  theoryOrProcedure: '1. Connect the resistor and ammeter in series with the battery.\n2. Connect the voltmeter in parallel across the resistor.\n3. Increase voltage in steps and record I.',
  rows: [
    { id: 'r1', label: 'Reading 1 (2 V)', theoretical: '0.020', measured: '0.019' },
    { id: 'r2', label: 'Reading 2 (4 V)', theoretical: '0.040', measured: '0.039' },
    { id: 'r3', label: 'Reading 3 (6 V)', theoretical: '0.060', measured: '0.059' },
  ],
  result: 'The ratio V/I remained nearly constant (~100 Ω), verifying Ohm’s Law.',
};

const DEFAULT_COLLEGE_RECORD: LabRecordData = {
  studentName: '',
  idOrClass: 'B.Tech ECE · Sem 4',
  courseOrSubject: 'EC204 · Analog Circuits Lab',
  date: new Date().toISOString().slice(0, 10),
  title: 'Frequency Response of 1st-Order RC Low-Pass Filter',
  aim: 'To design an RC low-pass filter (fc ≈ 1.59 kHz), measure gain vs frequency, and verify -3 dB cutoff.',
  apparatus: 'Function Generator, DSO, R = 1 kΩ (±1%), C = 100 nF, Breadboard, BNC Probes',
  theoryOrProcedure: 'Governing equation: fc = 1 / (2πRC),  |H(jω)| = 1 / √(1 + (f/fc)²),  A_dB = 20·log₁₀(V_out / V_in).',
  rows: [
    { id: 'c1', label: 'f = 100 Hz (dB)', theoretical: '-0.02', measured: '-0.05' },
    { id: 'c2', label: 'f = 1.59 kHz (dB)', theoretical: '-3.01', measured: '-3.15' },
    { id: 'c3', label: 'f = 15.9 kHz (dB)', theoretical: '-20.04', measured: '-20.30' },
  ],
  result: 'Measured -3 dB cutoff matched the theoretical value within component tolerance.',
};

export const LabReportBuilderPanel: React.FC<{ variant: 'school' | 'college' }> = ({ variant }) => {
  const storageKey = `aje_student_lab_record_${variant}_v1`;
  const [record, setRecord] = useState<LabRecordData>(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) return JSON.parse(saved) as LabRecordData;
    } catch {
      // ignore storage errors
    }
    return variant === 'college' ? DEFAULT_COLLEGE_RECORD : DEFAULT_SCHOOL_RECORD;
  });

  const [vivaFilter, setVivaFilter] = useState<'All' | VivaTopic>('All');
  const [openVivaIdx, setOpenVivaIdx] = useState<number | null>(0);

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(record));
    } catch {
      // ignore storage errors
    }
  }, [record, storageKey]);

  const calcErrorPct = (theo: string, meas: string) => {
    const t = parseFloat(theo);
    const m = parseFloat(meas);
    if (!Number.isFinite(t) || !Number.isFinite(m) || t === 0) return '—';
    return `${(((m - t) / Math.abs(t)) * 100).toFixed(2)}%`;
  };

  const handleDownloadMarkdown = () => {
    const tableLines = record.rows.map(
      (r) => `| ${r.label} | ${r.theoretical} | ${r.measured} | ${calcErrorPct(r.theoretical, r.measured)} |`
    );
    const md = [
      `# ${record.title}`,
      `**Student:** ${record.studentName || '—'} · **Class/Course:** ${record.idOrClass} · **Subject:** ${record.courseOrSubject} · **Date:** ${record.date}`,
      '',
      `## Aim\n${record.aim}`,
      `## Apparatus\n${record.apparatus}`,
      `## ${variant === 'college' ? 'Theory & Equations' : 'Procedure'}\n${record.theoryOrProcedure}`,
      '',
      '## Observations',
      '| Parameter | Theoretical | Measured | % Error |',
      '| --- | --- | --- | --- |',
      ...tableLines,
      '',
      `## Result & Conclusion\n${record.result}`,
      '',
      '_Generated locally on Aaron Joseph Electronics (Student Mode)_',
    ].join('\n');
    triggerTextDownload(
      `${variant}-lab-report-${record.date}.md`,
      md,
      'text/markdown;charset=utf-8'
    );
  };

  const filteredViva = useMemo(
    () => (vivaFilter === 'All' ? VIVA_PREP_QUESTIONS : VIVA_PREP_QUESTIONS.filter((v) => v.topic === vivaFilter)),
    [vivaFilter]
  );

  return (
    <div className="space-y-6">
      <div className="student-print-surface border border-slate-200 rounded-xl bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-medium text-[#075985]">
              {variant === 'college' ? 'B.Tech / M.Tech Lab Record Sheet' : 'School Lab Notebook Sheet'}
            </p>
            <h3 className="text-lg font-bold text-[#1F2328] mt-0.5">{record.title || 'Untitled Experiment'}</h3>
          </div>
          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={printStudentSurface}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download .md</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <label className="space-y-1">
            <span className="font-medium text-slate-600">Student Name</span>
            <input
              type="text"
              value={record.studentName}
              onChange={(e) => setRecord((r) => ({ ...r, studentName: e.target.value }))}
              placeholder="Your name"
              className="w-full px-2.5 py-2 bg-[#F8FAFC] border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-600">{variant === 'college' ? 'Program / Semester' : 'Class / Roll No.'}</span>
            <input
              type="text"
              value={record.idOrClass}
              onChange={(e) => setRecord((r) => ({ ...r, idOrClass: e.target.value }))}
              className="w-full px-2.5 py-2 bg-[#F8FAFC] border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-600">{variant === 'college' ? 'Course Code / Lab' : 'Subject'}</span>
            <input
              type="text"
              value={record.courseOrSubject}
              onChange={(e) => setRecord((r) => ({ ...r, courseOrSubject: e.target.value }))}
              className="w-full px-2.5 py-2 bg-[#F8FAFC] border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-600">Date</span>
            <input
              type="date"
              value={record.date}
              onChange={(e) => setRecord((r) => ({ ...r, date: e.target.value }))}
              className="w-full px-2.5 py-2 bg-[#F8FAFC] border border-slate-300 rounded-lg font-mono"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1">
            <span className="font-medium text-slate-600">Experiment Title</span>
            <input
              type="text"
              value={record.title}
              onChange={(e) => setRecord((r) => ({ ...r, title: e.target.value }))}
              className="w-full px-2.5 py-2 bg-[#F8FAFC] border border-slate-300 rounded-lg font-semibold"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-600">Apparatus / Components</span>
            <input
              type="text"
              value={record.apparatus}
              onChange={(e) => setRecord((r) => ({ ...r, apparatus: e.target.value }))}
              className="w-full px-2.5 py-2 bg-[#F8FAFC] border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-600">Aim</span>
            <textarea
              rows={2}
              value={record.aim}
              onChange={(e) => setRecord((r) => ({ ...r, aim: e.target.value }))}
              className="w-full px-2.5 py-2 bg-[#F8FAFC] border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-600">
              {variant === 'college' ? 'Theory & Governing Equations' : 'Procedure'}
            </span>
            <textarea
              rows={2}
              value={record.theoryOrProcedure}
              onChange={(e) => setRecord((r) => ({ ...r, theoryOrProcedure: e.target.value }))}
              className="w-full px-2.5 py-2 bg-[#F8FAFC] border border-slate-300 rounded-lg font-mono"
            />
          </label>
        </div>

        {/* Readings Table with Live % Error */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#1F2328]">
              Observations &amp; Auto % Error Table
            </span>
            <button
              type="button"
              onClick={() =>
                setRecord((r) => ({
                  ...r,
                  rows: [...r.rows, { id: `row-${Date.now()}`, label: `Reading ${r.rows.length + 1}`, theoretical: '', measured: '' }],
                }))
              }
              className="no-print inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#075985] bg-[#F0F9FF] hover:bg-sky-100 rounded-lg border border-[#075985]/25"
            >
              <Plus className="w-3 h-3" aria-hidden="true" />
              <span>Add Row</span>
            </button>
          </div>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs">
              <thead className="bg-[#F8FAFC] border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2 px-3 text-left">Parameter / Trial</th>
                  <th className="py-2 px-3 text-left">Theoretical</th>
                  <th className="py-2 px-3 text-left">Measured</th>
                  <th className="py-2 px-3 text-right">% Error</th>
                  <th className="no-print py-2 px-2 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {record.rows.map((row) => (
                  <tr key={row.id}>
                    <td className="p-2">
                      <input
                        type="text"
                        value={row.label}
                        onChange={(e) =>
                          setRecord((r) => ({
                            ...r,
                            rows: r.rows.map((x) => (x.id === row.id ? { ...x, label: e.target.value } : x)),
                          }))
                        }
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="text"
                        value={row.theoretical}
                        onChange={(e) =>
                          setRecord((r) => ({
                            ...r,
                            rows: r.rows.map((x) => (x.id === row.id ? { ...x, theoretical: e.target.value } : x)),
                          }))
                        }
                        className="w-full px-2 py-1 font-mono tabular-nums bg-white border border-slate-200 rounded"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="text"
                        value={row.measured}
                        onChange={(e) =>
                          setRecord((r) => ({
                            ...r,
                            rows: r.rows.map((x) => (x.id === row.id ? { ...x, measured: e.target.value } : x)),
                          }))
                        }
                        className="w-full px-2 py-1 font-mono tabular-nums bg-white border border-slate-200 rounded"
                      />
                    </td>
                    <td className="p-2 text-right font-mono font-bold text-[#075985] tabular-nums">
                      {calcErrorPct(row.theoretical, row.measured)}
                    </td>
                    <td className="no-print p-2 text-center">
                      <button
                        type="button"
                        onClick={() => setRecord((r) => ({ ...r, rows: r.rows.filter((x) => x.id !== row.id) }))}
                        aria-label="Remove row"
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <label className="block space-y-1 text-xs">
          <span className="font-medium text-slate-600">Result &amp; Conclusion</span>
          <textarea
            rows={2}
            value={record.result}
            onChange={(e) => setRecord((r) => ({ ...r, result: e.target.value }))}
            className="w-full px-2.5 py-2 bg-[#F8FAFC] border border-slate-300 rounded-lg"
          />
        </label>
        <p className="no-print text-[11px] text-slate-500">
          Saved automatically in this browser so you won&apos;t lose your lab record on refresh.
        </p>
      </div>

      {/* College Viva Prep Q&A */}
      {variant === 'college' && (
        <div className="border border-slate-200 rounded-xl bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#1F2328]">Viva Voce Prep Questions</h3>
              <p className="text-xs text-slate-500">Common external examiner questions with concise answers.</p>
            </div>
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
              {(['All', 'Circuits', 'Op-Amps', 'Digital', 'MCU', 'DSP', 'Control'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setVivaFilter(t);
                    setOpenVivaIdx(0);
                  }}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md whitespace-nowrap ${
                    vivaFilter === t ? 'bg-white text-[#075985] shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {filteredViva.map((v, i) => {
              const open = openVivaIdx === i;
              return (
                <div key={v.question} className="bg-white">
                  <button
                    type="button"
                    onClick={() => setOpenVivaIdx(open ? null : i)}
                    className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 hover:bg-[#F8FAFC]"
                  >
                    <span className="text-xs sm:text-sm font-semibold text-[#1F2328]">
                      <span className="text-[11px] font-mono text-[#075985] mr-2">{v.topic}</span>
                      {v.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                  {open && (
                    <div className="px-4 pb-3 text-xs sm:text-sm text-slate-700 leading-relaxed bg-[#F8FAFC]/60">
                      {v.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

// ==================== 3. FORMULA SHEET & PRINTABLE CHEAT CARD ====================
export const FormulaSheetPanel: React.FC = () => {
  const [filter, setFilter] = useState<'all' | 'school' | 'college'>('all');

  const items = useMemo(
    () => (filter === 'all' ? FORMULA_SHEET_ITEMS : FORMULA_SHEET_ITEMS.filter((f) => f.level === filter)),
    [filter]
  );

  const grouped = useMemo(() => {
    const map = new Map<string, typeof items>();
    for (const item of items) {
      const list = map.get(item.category);
      if (list) list.push(item);
      else map.set(item.category, [item]);
    }
    return Array.from(map.entries());
  }, [items]);

  const downloadSheet = () => {
    const lines = ['# Electronics & Engineering Formula Cheat Card', ''];
    for (const [cat, list] of grouped) {
      lines.push(`## ${cat}`);
      for (const f of list) {
        lines.push(`- **${f.name}:** \`${f.formula}\` — ${f.notes}`);
      }
      lines.push('');
    }
    triggerTextDownload('aje-formula-cheat-card.md', lines.join('\n'));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200">
          {(
            [
              { id: 'all', label: 'All Formulas' },
              { id: 'school', label: 'School Core' },
              { id: 'college', label: 'B.Tech / M.Tech' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter(opt.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap ${
                filter === opt.id ? 'bg-white text-[#075985] shadow-xs' : 'text-slate-600'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={printStudentSurface}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print Cheat Card</span>
          </button>
          <button
            type="button"
            onClick={downloadSheet}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download .md</span>
          </button>
        </div>
      </div>

      <div className="student-print-surface grid grid-cols-1 md:grid-cols-2 gap-4">
        {grouped.map(([category, list]) => (
          <div key={category} className="border border-slate-200 rounded-xl bg-white p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-[#075985] border-b border-slate-100 pb-1.5">
              {category}
            </h3>
            <ul className="divide-y divide-slate-100">
              {list.map((f) => (
                <li key={f.name} className="py-2 space-y-0.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold text-[#1F2328]">{f.name}</span>
                    <code className="text-xs font-mono font-bold text-[#075985]">{f.formula}</code>
                  </div>
                  <p className="text-[11px] text-slate-500">{f.notes}</p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
};
