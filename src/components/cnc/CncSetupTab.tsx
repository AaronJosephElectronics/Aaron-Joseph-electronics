import React, { useMemo, useState } from 'react';
import { Check, Copy, Send, TriangleAlert } from 'lucide-react';
import {
  calcCalibratedSteps,
  calcDriverVref,
  calcPartSplitPlan,
  CNC_MACHINE_PRESETS,
  CncDriverType,
  CncMachineConfig,
  generateGrblConfigCommands,
} from '../../utils/cncGrbl';

interface CncSetupTabProps {
  config: CncMachineConfig;
  isConnected: boolean;
  onUpdateConfig: (patch: Partial<CncMachineConfig>) => void;
  onSendConfigLines: (lines: string[]) => Promise<void>;
}

const DVD_BUILD_PARTS = [
  { part: '3× Desktop DVD/CD-ROM drives', price: '₹0 – ₹300', note: 'Must have 4-pin stepper motors; reuse the metal cases as the frame' },
  { part: 'Arduino Uno R3 (CH340 clone)', price: '₹250 – ₹350', note: 'Flashed with free open-source GRBL 1.1' },
  { part: 'CNC Shield V3 + 3× A4988 drivers', price: '₹300 – ₹450', note: 'Set Vref very low for tiny DVD-drive motors' },
  { part: '12V 2A DC power adapter', price: '₹0 – ₹280', note: 'Reuse an old Wi-Fi router adapter if you already have one' },
  { part: 'M3 screws, jumper wire & tool clamp', price: '₹80 – ₹150', note: 'Keep mount heat-safe if adding a 3D pen accessory' },
  { part: 'Optional 3D Printing Pen (+ PLA)', price: '₹650 – ₹1,200', note: 'Optional accessory — clip on vertically for mini ~38 mm parts' },
];

export const CncSetupTab: React.FC<CncSetupTabProps> = ({
  config,
  isConnected,
  onUpdateConfig,
  onSendConfigLines,
}) => {
  const [calAxis, setCalAxis] = useState<'x' | 'y' | 'z'>('x');
  const [commandedMm, setCommandedMm] = useState(20);
  const [measuredMm, setMeasuredMm] = useState(20);

  const [driver, setDriver] = useState<CncDriverType>('a4988');
  const [targetAmps, setTargetAmps] = useState(0.15);
  const [rSense, setRSense] = useState(0.1);

  const [objX, setObjX] = useState(90);
  const [objY, setObjY] = useState(60);
  const [objZ, setObjZ] = useState(40);

  const [copiedConfig, setCopiedConfig] = useState(false);
  const [sentNotice, setSentNotice] = useState('');

  const currentSteps =
    calAxis === 'x' ? config.stepsX : calAxis === 'y' ? config.stepsY : config.stepsZ;
  const calibratedSteps = useMemo(
    () => calcCalibratedSteps(currentSteps, commandedMm, measuredMm),
    [currentSteps, commandedMm, measuredMm]
  );

  const vref = useMemo(
    () => calcDriverVref(driver, targetAmps, rSense),
    [driver, targetAmps, rSense]
  );

  const splitPlan = useMemo(
    () => calcPartSplitPlan(objX, objY, objZ, Math.max(10, config.bedX - 3), Math.max(10, config.bedY - 3), Math.max(10, config.bedZ - 3)),
    [objX, objY, objZ, config.bedX, config.bedY, config.bedZ]
  );

  const grblLines = useMemo(() => generateGrblConfigCommands(config), [config]);

  const handleApplyCalibration = () => {
    if (calAxis === 'x') onUpdateConfig({ stepsX: calibratedSteps });
    else if (calAxis === 'y') onUpdateConfig({ stepsY: calibratedSteps });
    else onUpdateConfig({ stepsZ: calibratedSteps });
  };

  const handleCopyConfig = async () => {
    try {
      await navigator.clipboard.writeText(grblLines.map((l) => l.split(';')[0].trim()).join('\n'));
      setCopiedConfig(true);
      window.setTimeout(() => setCopiedConfig(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handlePushConfig = async () => {
    const rawCmds = grblLines.map((l) => l.split(';')[0].trim());
    await onSendConfigLines(rawCmds);
    setSentNotice(`Sent ${rawCmds.length} GRBL settings to your connected board.`);
    window.setTimeout(() => setSentNotice(''), 3000);
  };

  return (
    <div className="space-y-8">
      {/* 1. Machine size presets */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-[#1F2328]">1. Choose or Customize Your CNC Size</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Works for the ₹630–₹900 salvaged DVD-drive build or any custom GRBL machine you make later.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {CNC_MACHINE_PRESETS.map((preset) => {
            const active = config.presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onUpdateConfig({ ...preset.config, presetId: preset.id })}
                className={`text-left rounded-xl p-4 border transition-colors min-h-[76px] ${
                  active
                    ? 'bg-sky-50 border-[#075985] text-[#0C4A6E]'
                    : 'bg-white border-slate-200 hover:bg-slate-50 text-[#1F2328]'
                }`}
              >
                <div className="text-sm font-bold">{preset.label}</div>
                <div className="text-xs text-slate-600 mt-1">{preset.subtitle}</div>
              </button>
            );
          })}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {(
            [
              { key: 'bedX', label: 'Bed X (mm)', min: 10, max: 1000 },
              { key: 'bedY', label: 'Bed Y (mm)', min: 10, max: 1000 },
              { key: 'bedZ', label: 'Bed Z (mm)', min: 10, max: 500 },
              { key: 'maxRateXY', label: 'Max XY (mm/m)', min: 50, max: 8000 },
              { key: 'maxRateZ', label: 'Max Z (mm/m)', min: 30, max: 3000 },
              { key: 'accelXY', label: 'Accel (mm/s²)', min: 5, max: 500 },
            ] as Array<{ key: keyof CncMachineConfig; label: string; min: number; max: number }>
          ).map((field) => (
            <label key={field.key} className="space-y-1 text-xs font-medium text-slate-700">
              <span>{field.label}</span>
              <input
                type="number"
                min={field.min}
                max={field.max}
                value={Number(config[field.key])}
                onChange={(e) =>
                  onUpdateConfig({
                    presetId: 'custom',
                    [field.key]: Math.max(field.min, Number(e.target.value) || field.min),
                  })
                }
                className="w-full min-h-[42px] rounded-lg border border-slate-300 px-2.5 text-sm font-mono tabular-nums text-[#1F2328]"
              />
            </label>
          ))}
        </div>
      </section>

      {/* 2. Calibration & A4988 Vref */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div>
            <h3 className="text-base font-bold text-[#1F2328]">2. Easy Steps/mm Calibration</h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Jog an axis by a known distance, measure with a ruler, and apply the exact value.
            </p>
          </div>
          <div className="flex gap-1 p-1 bg-slate-100 rounded-lg w-fit">
            {(['x', 'y', 'z'] as const).map((ax) => (
              <button
                key={ax}
                type="button"
                onClick={() => setCalAxis(ax)}
                className={`min-h-[38px] px-4 py-1 text-xs font-bold uppercase rounded-md transition-colors ${
                  calAxis === ax ? 'bg-white text-[#075985] shadow-xs' : 'text-slate-600 hover:text-[#1F2328]'
                }`}
              >
                {ax} Axis
              </button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-3">
            <label className="space-y-1 text-xs font-medium text-slate-700">
              <span>Current steps/mm</span>
              <input
                type="number"
                step={0.1}
                value={currentSteps}
                onChange={(e) => {
                  const v = Number(e.target.value) || 0;
                  if (calAxis === 'x') onUpdateConfig({ stepsX: v });
                  else if (calAxis === 'y') onUpdateConfig({ stepsY: v });
                  else onUpdateConfig({ stepsZ: v });
                }}
                className="w-full min-h-[42px] rounded-lg border border-slate-300 px-2.5 text-sm font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700">
              <span>Commanded (mm)</span>
              <input
                type="number"
                step={0.5}
                value={commandedMm}
                onChange={(e) => setCommandedMm(Number(e.target.value) || 1)}
                className="w-full min-h-[42px] rounded-lg border border-slate-300 px-2.5 text-sm font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700">
              <span>Measured (mm)</span>
              <input
                type="number"
                step={0.1}
                value={measuredMm}
                onChange={(e) => setMeasuredMm(Number(e.target.value) || 1)}
                className="w-full min-h-[42px] rounded-lg border border-slate-300 px-2.5 text-sm font-mono tabular-nums"
              />
            </label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div className="text-sm">
              <span className="text-slate-600">New </span>
              <span className="font-mono font-bold text-[#075985]">
                ${calAxis === 'x' ? '100' : calAxis === 'y' ? '101' : '102'} = {calibratedSteps}
              </span>
            </div>
            <button
              type="button"
              onClick={handleApplyCalibration}
              className="min-h-[40px] px-4 py-1.5 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg transition-colors whitespace-nowrap"
            >
              Apply to Config
            </button>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div>
            <h3 className="text-base font-bold text-[#1F2328]">3. Stepper Driver Vref Calculator</h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Prevents tiny DVD-drive stepper coils from overheating. Keep DVD drives around 0.12–0.18 A.
            </p>
          </div>
          <div className="flex gap-1 p-1 bg-slate-100 rounded-lg w-fit">
            {(['a4988', 'drv8825'] as CncDriverType[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDriver(d)}
                className={`min-h-[38px] px-4 py-1 text-xs font-bold uppercase rounded-md transition-colors ${
                  driver === d ? 'bg-white text-[#075985] shadow-xs' : 'text-slate-600 hover:text-[#1F2328]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-xs font-medium text-slate-700">
              <span>Motor Current (A)</span>
              <input
                type="number"
                step={0.05}
                min={0.05}
                max={2}
                value={targetAmps}
                onChange={(e) => setTargetAmps(Number(e.target.value) || 0.1)}
                className="w-full min-h-[42px] rounded-lg border border-slate-300 px-2.5 text-sm font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700">
              <span>Sense Resistor R (Ω)</span>
              <select
                value={rSense}
                onChange={(e) => setRSense(Number(e.target.value))}
                disabled={driver === 'drv8825'}
                className="w-full min-h-[42px] rounded-lg border border-slate-300 px-2.5 text-sm font-mono bg-white disabled:bg-slate-100 disabled:text-slate-400"
              >
                <option value={0.1}>0.10 Ω (R100)</option>
                <option value={0.068}>0.068 Ω (R068)</option>
                <option value={0.05}>0.05 Ω (R050)</option>
              </select>
            </label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <div className="text-sm text-slate-600">
              Set trim pot to{' '}
              <span className="font-mono text-lg font-bold text-[#075985] tabular-nums">{vref.toFixed(3)} V</span>
            </div>
            {targetAmps > 0.25 && config.presetId === 'dvd-38' && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800">
                <TriangleAlert className="w-3.5 h-3.5" aria-hidden="true" />
                <span>High for tiny DVD steppers</span>
              </span>
            )}
          </div>
        </section>
      </div>

      {/* 4. Ready-to-paste GRBL config */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-slate-50 border-b border-slate-200">
          <div>
            <h3 className="text-sm font-bold text-[#1F2328]">4. Ready-to-Send GRBL 1.1 Settings (`$$`)</h3>
            <p className="text-xs text-slate-500">Saved automatically inside the Arduino Uno after sending once.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopyConfig()}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
            >
              {copiedConfig ? <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>{copiedConfig ? 'Copied' : 'Copy Settings'}</span>
            </button>
            <button
              type="button"
              disabled={!isConnected}
              onClick={() => void handlePushConfig()}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isConnected ? 'Send to Board' : 'Connect USB to Send'}</span>
            </button>
          </div>
        </div>
        <pre className="p-5 font-mono text-xs leading-relaxed text-[#1F2328] overflow-x-auto bg-white">
          {grblLines.join('\n')}
        </pre>
        {sentNotice && (
          <div className="px-5 py-2.5 bg-sky-50 border-t border-sky-200 text-xs font-medium text-[#0C4A6E]">
            {sentNotice}
          </div>
        )}
      </section>

      {/* 5. Parts list & optional 3D pen splitter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200">
            <h3 className="text-sm font-bold text-[#1F2328]">DVD-Drive Mini CNC Parts &amp; Cost</h3>
            <p className="text-xs text-slate-500">Base CNC stays under ₹1,000 if you reuse an old 12V 2A adapter and scrap drives.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 px-4 font-semibold">Part</th>
                  <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Est. Price</th>
                  <th className="py-2.5 px-4 font-semibold">Quick Tip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {DVD_BUILD_PARTS.map((row) => (
                  <tr key={row.part}>
                    <td className="py-2.5 px-4 font-medium text-[#1F2328]">{row.part}</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-[#075985] whitespace-nowrap">{row.price}</td>
                    <td className="py-2.5 px-4 text-slate-600">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-600">
            <strong>Finding the 2 stepper coils:</strong> Set a multimeter to Ω (resistance). A 4-pin DVD stepper has 2 separate pairs that each read roughly <strong>10–15 Ω</strong>. Wire Pair 1 to pins 1A/1B and Pair 2 to 2A/2B on the CNC Shield.
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-[#1F2328]">Optional 3D Pen Part Splitter</h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Enter a larger object size to see how many pieces fit inside your current bed (with a 3 mm margin) to print and glue together.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <label className="space-y-1 text-xs font-medium text-slate-700">
              <span>Width (mm)</span>
              <input
                type="number"
                min={5}
                value={objX}
                onChange={(e) => setObjX(Number(e.target.value) || 10)}
                className="w-full min-h-[40px] rounded-lg border border-slate-300 px-2.5 text-sm font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700">
              <span>Depth (mm)</span>
              <input
                type="number"
                min={5}
                value={objY}
                onChange={(e) => setObjY(Number(e.target.value) || 10)}
                className="w-full min-h-[40px] rounded-lg border border-slate-300 px-2.5 text-sm font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-slate-700">
              <span>Height (mm)</span>
              <input
                type="number"
                min={5}
                value={objZ}
                onChange={(e) => setObjZ(Number(e.target.value) || 10)}
                className="w-full min-h-[40px] rounded-lg border border-slate-300 px-2.5 text-sm font-mono tabular-nums"
              />
            </label>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5 text-xs">
            <div className="flex items-baseline justify-between">
              <span className="text-slate-600">Pieces needed</span>
              <span className="font-mono text-lg font-bold text-[#075985] tabular-nums">
                {splitPlan.totalParts} blocks
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Grid (X × Y × Z)</span>
              <span className="font-mono tabular-nums text-[#1F2328]">
                {splitPlan.colsX} × {splitPlan.rowsY} × {splitPlan.layersZ}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Each piece size</span>
              <span className="font-mono tabular-nums text-[#1F2328]">
                {splitPlan.partX} × {splitPlan.partY} × {splitPlan.partZ} mm
              </span>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Safety note: For automatic 3D-pen extrusion, wire a tiny PC817 optocoupler or 5V relay across the pen&apos;s extrude button driven by the CNC Shield <strong>SpnEn</strong> (`M3` = ON, `M5` = OFF) pin. Keep the ~200 °C nozzle clear of plastic/hot glue.
          </p>
        </section>
      </div>
    </div>
  );
};
