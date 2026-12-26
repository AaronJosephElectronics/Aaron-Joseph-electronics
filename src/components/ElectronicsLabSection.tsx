import React, { useMemo, useState } from 'react';
import {
  calculate555Astable,
  calculate555Monostable,
  calculateCurrentFromPR,
  calculateCurrentFromPV,
  calculateLcResonance,
  calculateLedResistor,
  calculateOhmsLawFromVI,
  calculateOhmsLawFromVR,
  calculatePowerFromIR,
  calculatePowerFromVR,
  calculateRcTimeConstant,
  calculateResistanceFromPI,
  calculateResistanceFromVP,
  calculateVoltageDivider,
  calculateVoltageFromIR,
  calculateVoltageFromPI,
  formatResistance,
  nearestE24Up,
  recommendResistorWattage,
} from '../utils/electronicsCalculators';
import { useLanguage } from '../context/LanguageContext';
import { useExperienceMode } from '../context/ExperienceModeContext';
import { useToolTabSync } from '../context/ToolFinderContext';
import { getResistorKitSnap } from './proToolsMath';
import { UnitConverterPanel } from './UnitConverterPanel';

type CalcTab =
  | 'voltage'
  | 'current'
  | 'ohms'
  | 'watts'
  | 'converter'
  | 'timer555'
  | 'divider'
  | 'lc'
  | 'rc_led';

export const ElectronicsLabSection: React.FC = () => {
  const { t } = useLanguage();
  const { isBeginner } = useExperienceMode();
  const [activeTool, setActiveTool] = useState<CalcTab>('voltage');
  useToolTabSync('calculators', setActiveTool);
  const [showAdvancedInBeginner, setShowAdvancedInBeginner] = useState(false);

  const ADVANCED_TABS: CalcTab[] = ['converter', 'timer555', 'divider', 'lc'];

  const tabItems: { id: CalcTab; label: string }[] = [
    { id: 'voltage', label: t.calculators.tabs.voltage },
    { id: 'current', label: t.calculators.tabs.current },
    { id: 'ohms', label: 'Ohm Finder (Ω)' },
    { id: 'watts', label: t.calculators.tabs.watts },
    { id: 'converter', label: t.calculators.tabs.converter },
    { id: 'timer555', label: t.calculators.tabs.timer555 },
    { id: 'divider', label: t.calculators.tabs.divider },
    { id: 'lc', label: t.calculators.tabs.lc },
    { id: 'rc_led', label: t.calculators.tabs.rc_led },
  ];

  const visibleTabs =
    isBeginner && !showAdvancedInBeginner
      ? tabItems.filter((tab) => !ADVANCED_TABS.includes(tab.id))
      : tabItems;

  // Voltage calculator state
  const [voltMode, setVoltMode] = useState<'ir' | 'pi'>('ir');
  const [vCurrentIn, setVCurrentIn] = useState(2.5);
  const [vResistanceIn, setVResistanceIn] = useState(4.8);
  const [vPowerIn, setVPowerIn] = useState(30);

  // Current calculator state
  const [currMode, setCurrMode] = useState<'vr' | 'pv' | 'pr'>('vr');
  const [cVoltageIn, setCVoltageIn] = useState(12);
  const [cResistanceIn, setCResistanceIn] = useState(10);
  const [cPowerIn, setCPowerIn] = useState(36);

  // Ohm Finder (Resistance) calculator state
  const [ohmMode, setOhmMode] = useState<'vi' | 'vp' | 'pi'>('vi');
  const [rVoltageIn, setRVoltageIn] = useState(5);
  const [rCurrentIn, setRCurrentIn] = useState(20);
  const [rCurrentUnit, setRCurrentUnit] = useState<'mA' | 'A'>('mA');
  const [rPowerIn, setRPowerIn] = useState(0.5);

  // Watt / Power calculator state
  const [wattMode, setWattMode] = useState<'vi' | 'ir' | 'vr'>('vi');
  const [wVoltageIn, setWVoltageIn] = useState(24);
  const [wCurrentIn, setWCurrentIn] = useState(3);
  const [wResistanceIn, setWResistanceIn] = useState(8);

  // 555 Timer state
  const [timerMode, setTimerMode] = useState<'astable' | 'monostable'>('astable');
  const [r1Ohms, setR1Ohms] = useState(1000);
  const [r2Ohms, setR2Ohms] = useState(10000);
  const [capUf, setCapUf] = useState(10);
  const [monoROhms, setMonoROhms] = useState(10000);
  const [monoCapUf, setMonoCapUf] = useState(100);

  // Voltage Divider state
  const [divVin, setDivVin] = useState(12);
  const [divR1, setDivR1] = useState(10000);
  const [divR2, setDivR2] = useState(5000);

  // LC Resonance state
  const [inductanceUh, setInductanceUh] = useState(47);
  const [capacitanceNf, setCapacitanceNf] = useState(100);

  // RC & LED state
  const [rcResOhms, setRcResOhms] = useState(1000);
  const [rcCapUf, setRcCapUf] = useState(100);
  const [rcVin, setRcVin] = useState(12);
  const [ledVs, setLedVs] = useState(12);
  const [ledVf, setLedVf] = useState(2.1);
  const [ledIfMa, setLedIfMa] = useState(20);

  const voltageResult = useMemo(
    () =>
      voltMode === 'ir'
        ? calculateVoltageFromIR(vCurrentIn, vResistanceIn)
        : calculateVoltageFromPI(vPowerIn, vCurrentIn),
    [voltMode, vCurrentIn, vResistanceIn, vPowerIn]
  );

  const currentResult = useMemo(() => {
    if (currMode === 'vr') return calculateOhmsLawFromVR(cVoltageIn, cResistanceIn);
    if (currMode === 'pv') return calculateCurrentFromPV(cPowerIn, cVoltageIn);
    return calculateCurrentFromPR(cPowerIn, cResistanceIn);
  }, [currMode, cVoltageIn, cResistanceIn, cPowerIn]);

  const ohmResult = useMemo(() => {
    const amps = rCurrentUnit === 'mA' ? rCurrentIn / 1000 : rCurrentIn;
    if (ohmMode === 'vi') return calculateOhmsLawFromVI(rVoltageIn, amps);
    if (ohmMode === 'vp') return calculateResistanceFromVP(rVoltageIn, rPowerIn);
    return calculateResistanceFromPI(rPowerIn, amps);
  }, [ohmMode, rVoltageIn, rCurrentIn, rCurrentUnit, rPowerIn]);

  const powerResult = useMemo(() => {
    if (wattMode === 'vi') return calculateOhmsLawFromVI(wVoltageIn, wCurrentIn);
    if (wattMode === 'ir') return calculatePowerFromIR(wCurrentIn, wResistanceIn);
    return calculatePowerFromVR(wVoltageIn, wResistanceIn);
  }, [wattMode, wVoltageIn, wCurrentIn, wResistanceIn]);

  const timerAstableResult = useMemo(
    () => calculate555Astable(r1Ohms, r2Ohms, capUf),
    [r1Ohms, r2Ohms, capUf]
  );

  const timerMonoResult = useMemo(
    () => calculate555Monostable(monoROhms, monoCapUf),
    [monoROhms, monoCapUf]
  );

  const dividerResult = useMemo(
    () => calculateVoltageDivider(divVin, divR1, divR2),
    [divVin, divR1, divR2]
  );

  const lcResult = useMemo(
    () => calculateLcResonance(inductanceUh, capacitanceNf),
    [inductanceUh, capacitanceNf]
  );

  const rcResult = useMemo(
    () => calculateRcTimeConstant(rcResOhms, rcCapUf, rcVin),
    [rcResOhms, rcCapUf, rcVin]
  );

  const ledResult = useMemo(
    () => calculateLedResistor(ledVs, ledVf, ledIfMa),
    [ledVs, ledVf, ledIfMa]
  );

  return (
    <section id="calculators" className="py-16 lg:py-20 border-b border-slate-200 bg-blueprint-grid">
      <div className="max-w-[1200px] mx-auto px-6">
        <div className="flex flex-col gap-5 mb-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium tracking-wide text-slate-500 mb-2">
                {t.calculators.kicker}
              </p>
              <h2
                className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900"
                style={{ textWrap: 'balance'  }}
              >
                {t.calculators.heading}
              </h2>
            </div>
            <p className="text-sm text-slate-600 max-w-md">{t.calculators.subtitle}</p>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white rounded-xl border border-slate-200"
            role="tablist"
            aria-label="Electronics calculators"
          >
            {visibleTabs.map((tab) => {
              const selected = activeTool === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTool(tab.id)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    selected
                      ? 'bg-[#075985] text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
            {isBeginner && (
              <button
                type="button"
                onClick={() => {
                  if (showAdvancedInBeginner && ADVANCED_TABS.includes(activeTool)) {
                    setActiveTool('ohms');
                  }
                  setShowAdvancedInBeginner((prev) => !prev);
                }}
                className="px-3 py-2 text-xs font-semibold rounded-lg text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
              >
                {showAdvancedInBeginner ? 'Hide advanced' : 'Show advanced (4)'}
              </button>
            )}
            <a
              href="#part-finders"
              className="ml-auto px-3.5 py-2 text-xs font-semibold rounded-lg text-[#075985] bg-[#F0F9FF] hover:bg-[#E0F2FE] border border-sky-200 transition-colors whitespace-nowrap shrink-0"
            >
              Part Finders ↓
            </a>
          </div>
          {isBeginner && (
            <p className="text-xs text-slate-600 px-1">
              <strong className="text-[#075985]">Beginner tip:</strong> Use <strong>Ohm Finder (Ω)</strong> to find what resistor value you need, and <strong>RC &amp; LED</strong> to protect an LED safely.
            </p>
          )}
        </div>

        {/* UNIT CONVERTER (ALL SI & ELECTRONICS) */}
        {activeTool === 'converter' && <UnitConverterPanel />}

        {/* 1. VOLTAGE CALCULATOR */}
        {activeTool === 'voltage' && (
          <div className="rounded-xl bg-white border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setVoltMode('ir')}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                    voltMode === 'ir'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  V = I × R (Current + Resistance)
                </button>
                <button
                  type="button"
                  onClick={() => setVoltMode('pi')}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                    voltMode === 'pi'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  V = P / I (Power + Current)
                </button>
              </div>
              <span className="text-xs text-slate-500">
                {voltMode === 'ir' ? 'Formula: V = I · R' : 'Formula: V = P ÷ I'}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="vc-i" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Current I (Amps)
                  </label>
                  <input
                    id="vc-i"
                    type="number"
                    min={0.001}
                    step="any"
                    value={vCurrentIn}
                    onChange={(e) => setVCurrentIn(Number.parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                {voltMode === 'ir' ? (
                  <div>
                    <label htmlFor="vc-r" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Resistance R (Ω)
                    </label>
                    <input
                      id="vc-r"
                      type="number"
                      min={0.01}
                      step="any"
                      value={vResistanceIn}
                      onChange={(e) => setVResistanceIn(Number.parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                    />
                  </div>
                ) : (
                  <div>
                    <label htmlFor="vc-p" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Power P (Watts)
                    </label>
                    <input
                      id="vc-p"
                      type="number"
                      min={0}
                      step="any"
                      value={vPowerIn}
                      onChange={(e) => setVPowerIn(Number.parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                    />
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-4 p-5 rounded-xl bg-[#F6F7F9] border border-slate-200">
                <div>
                  <p className="text-xs text-slate-500">Calculated Voltage</p>
                  <p
                    className="text-2xl font-bold text-[#D95D16] mt-1"
                    data-testid="calc-voltage-output"
                  >
                    {voltageResult.valid ? `${voltageResult.voltage} V` : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Power Dissipation</p>
                  <p className="text-xl font-semibold text-slate-900 mt-1">
                    {voltageResult.valid ? `${voltageResult.power} W` : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Load Resistance</p>
                  <p className="text-xl font-semibold text-slate-900 mt-1">
                    {voltageResult.valid ? formatResistance(voltageResult.resistance) : '—'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. CURRENT CALCULATOR */}
        {activeTool === 'current' && (
          <div className="rounded-xl bg-white border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrMode('vr')}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                    currMode === 'vr'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  I = V / R (Voltage + Ohms)
                </button>
                <button
                  type="button"
                  onClick={() => setCurrMode('pv')}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                    currMode === 'pv'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  I = P / V (Watts + Voltage)
                </button>
                <button
                  type="button"
                  onClick={() => setCurrMode('pr')}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                    currMode === 'pr'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  I = √(P / R) (Watts + Ohms)
                </button>
              </div>
              <span className="text-xs text-slate-500">
                {currMode === 'vr' ? 'Formula: I = V ÷ R' : currMode === 'pv' ? 'Formula: I = P ÷ V' : 'Formula: I = √(P ÷ R)'}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {currMode !== 'pr' && (
                  <div>
                    <label htmlFor="cc-v" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Voltage V (Volts)
                    </label>
                    <input
                      id="cc-v"
                      type="number"
                      min={0.01}
                      step="any"
                      value={cVoltageIn}
                      onChange={(e) => setCVoltageIn(Number.parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                    />
                  </div>
                )}
                {currMode !== 'pv' && (
                  <div>
                    <label htmlFor="cc-r" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Resistance R (Ω)
                    </label>
                    <input
                      id="cc-r"
                      type="number"
                      min={0.01}
                      step="any"
                      value={cResistanceIn}
                      onChange={(e) => setCResistanceIn(Number.parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                    />
                  </div>
                )}
                {currMode !== 'vr' && (
                  <div>
                    <label htmlFor="cc-p" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Power P (Watts)
                    </label>
                    <input
                      id="cc-p"
                      type="number"
                      min={0}
                      step="any"
                      value={cPowerIn}
                      onChange={(e) => setCPowerIn(Number.parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                    />
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-4 p-5 rounded-xl bg-[#F6F7F9] border border-slate-200">
                <div>
                  <p className="text-xs text-slate-500">Calculated Current</p>
                  <p
                    className="text-2xl font-bold text-blue-700 mt-1"
                    data-testid="calc-current-output"
                  >
                    {currentResult.valid ? `${currentResult.current} A` : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Equivalent Voltage</p>
                  <p className="text-xl font-semibold text-slate-900 mt-1">
                    {currentResult.valid ? `${currentResult.voltage} V` : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Circuit Power</p>
                  <p className="text-xl font-semibold text-slate-900 mt-1">
                    {currentResult.valid ? `${currentResult.power} W` : '—'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2.5. OHM FINDER (RESISTANCE CALCULATOR) */}
        {activeTool === 'ohms' && (
          <div className="rounded-xl bg-white border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOhmMode('vi')}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                    ohmMode === 'vi'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  R = V / I (Voltage + Current)
                </button>
                <button
                  type="button"
                  onClick={() => setOhmMode('vp')}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                    ohmMode === 'vp'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  R = V² / P (Voltage + Watts)
                </button>
                <button
                  type="button"
                  onClick={() => setOhmMode('pi')}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                    ohmMode === 'pi'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  R = P / I² (Watts + Current)
                </button>
              </div>
              <span className="text-xs text-slate-500">
                {ohmMode === 'vi' ? 'Formula: R = V ÷ I' : ohmMode === 'vp' ? 'Formula: R = V² ÷ P' : 'Formula: R = P ÷ I²'}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {ohmMode !== 'pi' && (
                  <div>
                    <label htmlFor="oc-v" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Voltage V (Volts)
                    </label>
                    <input
                      id="oc-v"
                      type="number"
                      min={0}
                      step="any"
                      value={rVoltageIn}
                      onChange={(e) => setRVoltageIn(Number.parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2.5 text-sm font-mono rounded-lg border border-slate-300"
                    />
                  </div>
                )}
                {ohmMode !== 'vp' && (
                  <div>
                    <label htmlFor="oc-i" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Current I ({rCurrentUnit})
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        id="oc-i"
                        type="number"
                        min={0.001}
                        step="any"
                        value={rCurrentIn}
                        onChange={(e) => setRCurrentIn(Number.parseFloat(e.target.value) || 0)}
                        className="w-full min-w-0 px-3 py-2.5 text-sm font-mono rounded-lg border border-slate-300"
                      />
                      <select
                        value={rCurrentUnit}
                        onChange={(e) => setRCurrentUnit(e.target.value as 'mA' | 'A')}
                        aria-label="Current unit"
                        className="rounded-lg border border-slate-300 bg-slate-50 px-2 text-xs font-semibold text-slate-800"
                      >
                        <option value="mA">mA</option>
                        <option value="A">A</option>
                      </select>
                    </div>
                  </div>
                )}
                {ohmMode !== 'vi' && (
                  <div>
                    <label htmlFor="oc-p" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Power P (Watts)
                    </label>
                    <input
                      id="oc-p"
                      type="number"
                      min={0.001}
                      step="any"
                      value={rPowerIn}
                      onChange={(e) => setRPowerIn(Number.parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2.5 text-sm font-mono rounded-lg border border-slate-300"
                    />
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 rounded-xl bg-[#F6F7F9] border border-slate-200">
                <div>
                  <p className="text-xs text-slate-500">Exact Resistance</p>
                  <p
                    className="text-2xl font-bold font-mono text-[#075985] mt-1 tabular-nums"
                    data-testid="calc-ohm-output"
                  >
                    {ohmResult.valid ? formatResistance(ohmResult.resistance) : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Kit Standard (E12 / E24)</p>
                  <p className="text-lg font-semibold font-mono text-slate-900 mt-1 tabular-nums">
                    {ohmResult.valid ? formatResistance(nearestE24Up(ohmResult.resistance)) : '—'}
                  </p>
                  {ohmResult.valid && getResistorKitSnap(ohmResult.resistance) && (
                    <p className="text-[11px] font-mono text-slate-600 mt-0.5">
                      E12 kit: {getResistorKitSnap(ohmResult.resistance)!.e12Label}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-slate-500">Power Heat</p>
                  <p className="text-lg font-semibold font-mono text-slate-900 mt-1 tabular-nums">
                    {ohmResult.valid ? `${ohmResult.power} W` : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Safe Rating</p>
                  <p className="text-sm font-semibold text-slate-900 mt-1.5">
                    {ohmResult.valid ? recommendResistorWattage(ohmResult.power) : '—'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 3. WATT / POWER CALCULATOR */}
        {activeTool === 'watts' && (
          <div className="rounded-xl bg-white border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWattMode('vi')}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                    wattMode === 'vi'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  P = V × I
                </button>
                <button
                  type="button"
                  onClick={() => setWattMode('ir')}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                    wattMode === 'ir'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  P = I² × R
                </button>
                <button
                  type="button"
                  onClick={() => setWattMode('vr')}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                    wattMode === 'vr'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  P = V² / R
                </button>
              </div>
              <span className="text-xs text-slate-500">
                {wattMode === 'vi' ? 'Formula: P = V · I' : wattMode === 'ir' ? 'Formula: P = I² · R' : 'Formula: P = V² ÷ R'}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {wattMode !== 'ir' && (
                  <div>
                    <label htmlFor="wc-v" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Voltage V (Volts)
                    </label>
                    <input
                      id="wc-v"
                      type="number"
                      min={0}
                      step="any"
                      value={wVoltageIn}
                      onChange={(e) => setWVoltageIn(Number.parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                    />
                  </div>
                )}
                {wattMode !== 'vr' && (
                  <div>
                    <label htmlFor="wc-i" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Current I (Amps)
                    </label>
                    <input
                      id="wc-i"
                      type="number"
                      min={0.001}
                      step="any"
                      value={wCurrentIn}
                      onChange={(e) => setWCurrentIn(Number.parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                    />
                  </div>
                )}
                {wattMode !== 'vi' && (
                  <div>
                    <label htmlFor="wc-r" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Resistance R (Ω)
                    </label>
                    <input
                      id="wc-r"
                      type="number"
                      min={0.01}
                      step="any"
                      value={wResistanceIn}
                      onChange={(e) => setWResistanceIn(Number.parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                    />
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 rounded-xl bg-[#F6F7F9] border border-slate-200">
                <div>
                  <p className="text-xs text-slate-500">Power Output</p>
                  <p
                    className="text-2xl font-bold text-[#D95D16] mt-1"
                    data-testid="calc-watt-output"
                  >
                    {powerResult.valid ? `${powerResult.power} W` : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Voltage</p>
                  <p className="text-lg font-semibold text-slate-900 mt-1">
                    {powerResult.valid ? `${powerResult.voltage} V` : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Current</p>
                  <p className="text-lg font-semibold text-slate-900 mt-1">
                    {powerResult.valid ? `${powerResult.current} A` : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Energy (1 hr)</p>
                  <p className="text-lg font-semibold text-slate-900 mt-1">
                    {powerResult.valid ? `${powerResult.power} Wh` : '—'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 4. 555 TIMER CALCULATOR (ASTABLE + MONOSTABLE) */}
        {activeTool === 'timer555' && (
          <div className="rounded-xl bg-white border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTimerMode('astable')}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                    timerMode === 'astable'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Astable (Square-Wave Oscillator)
                </button>
                <button
                  type="button"
                  onClick={() => setTimerMode('monostable')}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                    timerMode === 'monostable'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Monostable (One-Shot Pulse)
                </button>
              </div>
              <span className="text-xs text-slate-500">
                {timerMode === 'astable'
                  ? 'f = 1.44 / ((R1 + 2·R2) · C)'
                  : 't_pulse = 1.1 · R · C'}
              </span>
            </div>

            {timerMode === 'astable' ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="t555-r1" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      R1 (Ω)
                    </label>
                    <input
                      id="t555-r1"
                      type="number"
                      min={1}
                      value={r1Ohms}
                      onChange={(e) => setR1Ohms(Number.parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label htmlFor="t555-r2" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      R2 (Ω)
                    </label>
                    <input
                      id="t555-r2"
                      type="number"
                      min={1}
                      value={r2Ohms}
                      onChange={(e) => setR2Ohms(Number.parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label htmlFor="t555-c" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Capacitor C (µF)
                    </label>
                    <input
                      id="t555-c"
                      type="number"
                      min={0.001}
                      step="any"
                      value={capUf}
                      onChange={(e) => setCapUf(Number.parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                    />
                  </div>
                </div>

                <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 rounded-xl bg-[#F6F7F9] border border-slate-200">
                  <div>
                    <p className="text-xs text-slate-500">Frequency</p>
                    <p
                      className="text-lg font-bold text-[#D95D16] mt-1"
                      data-testid="calc-555-freq"
                    >
                      {timerAstableResult.valid ? timerAstableResult.formattedFrequency : 'Invalid'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Duty Cycle</p>
                    <p className="text-lg font-semibold text-slate-900 mt-1">
                      {timerAstableResult.valid ? `${timerAstableResult.dutyCyclePercent} %` : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">High Time (T_H)</p>
                    <p className="text-lg font-semibold text-slate-900 mt-1">
                      {timerAstableResult.valid ? `${timerAstableResult.highTimeMs} ms` : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Low Time (T_L)</p>
                    <p className="text-lg font-semibold text-slate-900 mt-1">
                      {timerAstableResult.valid ? `${timerAstableResult.lowTimeMs} ms` : '—'}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="t555-mr" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Timing Resistor R (Ω)
                    </label>
                    <input
                      id="t555-mr"
                      type="number"
                      min={1}
                      value={monoROhms}
                      onChange={(e) => setMonoROhms(Number.parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label htmlFor="t555-mc" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Timing Capacitor C (µF)
                    </label>
                    <input
                      id="t555-mc"
                      type="number"
                      min={0.001}
                      step="any"
                      value={monoCapUf}
                      onChange={(e) => setMonoCapUf(Number.parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                    />
                  </div>
                </div>

                <div className="lg:col-span-7 grid grid-cols-2 gap-4 p-5 rounded-xl bg-[#F6F7F9] border border-slate-200">
                  <div>
                    <p className="text-xs text-slate-500">One-Shot Pulse Width</p>
                    <p className="text-2xl font-bold text-[#D95D16] mt-1">
                      {timerMonoResult.valid ? timerMonoResult.formattedPulseWidth : 'Invalid'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Exact Duration (sec)</p>
                    <p className="text-2xl font-semibold text-slate-900 mt-1">
                      {timerMonoResult.valid ? `${timerMonoResult.pulseWidthSec} s` : '—'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 5. VOLTAGE DIVIDER */}
        {activeTool === 'divider' && (
          <div className="rounded-xl bg-white border border-slate-200 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-4">
              <div>
                <label htmlFor="div-vin" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Input Voltage Vin (V)
                </label>
                <input
                  id="div-vin"
                  type="number"
                  min={0}
                  step="any"
                  value={divVin}
                  onChange={(e) => setDivVin(Number.parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label htmlFor="div-r1" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Top Resistor R1 (Ω)
                </label>
                <input
                  id="div-r1"
                  type="number"
                  min={0}
                  step="any"
                  value={divR1}
                  onChange={(e) => setDivR1(Number.parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label htmlFor="div-r2" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Bottom Resistor R2 (Ω)
                </label>
                <input
                  id="div-r2"
                  type="number"
                  min={0}
                  step="any"
                  value={divR2}
                  onChange={(e) => setDivR2(Number.parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                />
              </div>
            </div>

            <div className="lg:col-span-4 flex justify-center p-4 rounded-xl bg-[#111318] border border-slate-800">
              <svg viewBox="0 0 220 200" className="w-full max-w-[210px] h-auto" role="img" aria-label="Resistive voltage divider diagram">
                <text x="20" y="26" fill="#F8FAFC" fontSize="11">
                  Vin = {divVin}V
                </text>
                <line x1="75" y1="22" x2="105" y2="22" stroke="#F59E0B" strokeWidth="2" />
                <line x1="105" y1="22" x2="105" y2="48" stroke="#F59E0B" strokeWidth="2" />
                <rect x="93" y="48" width="24" height="40" rx="3" fill="#1E293B" stroke="#F59E0B" strokeWidth="2" />
                <text x="126" y="72" fill="#E2E8F0" fontSize="11">
                  R1 {formatResistance(divR1)}
                </text>
                <line x1="105" y1="88" x2="105" y2="114" stroke="#38BDF8" strokeWidth="2" />
                <circle cx="105" cy="101" r="4" fill="#38BDF8" />
                <line x1="105" y1="101" x2="155" y2="101" stroke="#38BDF8" strokeWidth="2" />
                <text x="160" y="105" fill="#38BDF8" fontSize="11" fontWeight="bold">
                  Vout
                </text>
                <rect x="93" y="114" width="24" height="40" rx="3" fill="#1E293B" stroke="#38BDF8" strokeWidth="2" />
                <text x="126" y="138" fill="#E2E8F0" fontSize="11">
                  R2 {formatResistance(divR2)}
                </text>
                <line x1="105" y1="154" x2="105" y2="178" stroke="#94A3B8" strokeWidth="2" />
                <line x1="88" y1="178" x2="122" y2="178" stroke="#94A3B8" strokeWidth="2" />
                <line x1="94" y1="184" x2="116" y2="184" stroke="#94A3B8" strokeWidth="2" />
                <line x1="100" y1="190" x2="110" y2="190" stroke="#94A3B8" strokeWidth="2" />
              </svg>
            </div>

            <div className="lg:col-span-4 space-y-4 p-5 rounded-xl bg-[#F6F7F9] border border-slate-200">
              <div>
                <p className="text-xs text-slate-500">Output Voltage (Vout)</p>
                <p
                  className="text-3xl font-bold text-[#D95D16] mt-1"
                  data-testid="calc-divider-vout"
                >
                  {dividerResult.valid ? `${dividerResult.voutVolts} V` : '—'}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-200">
                <div>
                  <p className="text-xs text-slate-500">Divider Current</p>
                  <p className="text-base font-semibold text-slate-900 mt-0.5">
                    {dividerResult.valid ? `${dividerResult.dividerCurrentMa} mA` : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Ratio (Vout/Vin)</p>
                  <p className="text-base font-semibold text-slate-900 mt-0.5">
                    {dividerResult.valid ? `${(dividerResult.attenuationRatio * 100).toFixed(1)}%` : '—'}
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-500 pt-2 border-t border-slate-200">
                Vout = Vin · R2 / (R1 + R2)
              </p>
            </div>
          </div>
        )}

        {/* 6. LC RESONANCE */}
        {activeTool === 'lc' && (
          <div className="rounded-xl bg-white border border-slate-200 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="lc-l" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Inductance L (µH)
                </label>
                <input
                  id="lc-l"
                  type="number"
                  min={0.01}
                  step="any"
                  value={inductanceUh}
                  onChange={(e) => setInductanceUh(Number.parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label htmlFor="lc-c" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Capacitance C (nF)
                </label>
                <input
                  id="lc-c"
                  type="number"
                  min={0.01}
                  step="any"
                  value={capacitanceNf}
                  onChange={(e) => setCapacitanceNf(Number.parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300"
                />
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-2 gap-4 p-5 rounded-xl bg-[#F6F7F9] border border-slate-200">
              <div>
                <p className="text-xs text-slate-500">Resonant Frequency f₀</p>
                <p className="text-2xl font-bold text-[#D95D16] mt-1">
                  {lcResult.valid ? lcResult.formattedFrequency : 'Invalid'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Tank Impedance Z₀</p>
                <p className="text-2xl font-semibold text-slate-900 mt-1">
                  {lcResult.valid ? `${lcResult.reactanceOhms} Ω` : '—'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 8. RC TIME CONSTANT + LED SERIES RESISTOR */}
        {activeTool === 'rc_led' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* RC Time Constant */}
            <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">RC Time Constant (τ = R · C)</h3>
                <span className="text-xs text-slate-500">f_c = 1/(2πRC)</span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="rc-r" className="block text-xs font-semibold text-slate-700 mb-1">
                    R (Ω)
                  </label>
                  <input
                    id="rc-r"
                    type="number"
                    min={1}
                    value={rcResOhms}
                    onChange={(e) => setRcResOhms(Number.parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label htmlFor="rc-c" className="block text-xs font-semibold text-slate-700 mb-1">
                    C (µF)
                  </label>
                  <input
                    id="rc-c"
                    type="number"
                    min={0.01}
                    step="any"
                    value={rcCapUf}
                    onChange={(e) => setRcCapUf(Number.parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label htmlFor="rc-v" className="block text-xs font-semibold text-slate-700 mb-1">
                    Supply (V)
                  </label>
                  <input
                    id="rc-v"
                    type="number"
                    min={0}
                    step="any"
                    value={rcVin}
                    onChange={(e) => setRcVin(Number.parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 p-4 rounded-xl bg-[#F6F7F9] border border-slate-200">
                <div>
                  <p className="text-xs text-slate-500">1τ Constant</p>
                  <p className="text-base font-bold text-slate-900 mt-1">
                    {rcResult.valid ? rcResult.formattedTau : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">99% Full (5τ)</p>
                  <p className="text-base font-semibold text-slate-900 mt-1">
                    {rcResult.valid ? `${rcResult.fiveTauMs} ms` : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Cutoff (-3 dB)</p>
                  <p className="text-base font-semibold text-slate-900 mt-1">
                    {rcResult.valid ? rcResult.formattedCutoff : '—'}
                  </p>
                </div>
              </div>
            </div>

            {/* LED Series Resistor */}
            <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">LED Current-Limiting Resistor</h3>
                <span className="text-xs text-slate-500">R = (Vs − Vf) / If</span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="led-vs" className="block text-xs font-semibold text-slate-700 mb-1">
                    Supply Vs (V)
                  </label>
                  <input
                    id="led-vs"
                    type="number"
                    min={0.1}
                    step="any"
                    value={ledVs}
                    onChange={(e) => setLedVs(Number.parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label htmlFor="led-vf" className="block text-xs font-semibold text-slate-700 mb-1">
                    LED Vf (V)
                  </label>
                  <input
                    id="led-vf"
                    type="number"
                    min={0.5}
                    step="any"
                    value={ledVf}
                    onChange={(e) => setLedVf(Number.parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label htmlFor="led-if" className="block text-xs font-semibold text-slate-700 mb-1">
                    LED If (mA)
                  </label>
                  <input
                    id="led-if"
                    type="number"
                    min={1}
                    step="any"
                    value={ledIfMa}
                    onChange={(e) => setLedIfMa(Number.parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              {ledResult.valid ? (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-3 gap-3 p-4 rounded-xl bg-[#F6F7F9] border border-slate-200">
                    <div>
                      <p className="text-xs text-slate-500">Resistor Value</p>
                      <p className="text-base font-bold text-[#D95D16] mt-1">
                        {formatResistance(ledResult.exactOhms)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Resistor Loss</p>
                      <p className="text-base font-semibold text-slate-900 mt-1">
                        {ledResult.resistorPowerMw} mW
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Min Rating</p>
                      <p className="text-sm font-semibold text-slate-900 mt-1.5">
                        {ledResult.recommendedWattRating}
                      </p>
                    </div>
                  </div>
                  {getResistorKitSnap(ledResult.exactOhms) && (
                    <p className="text-xs text-slate-600 font-mono px-1">
                      Nearest real kit resistor: <strong className="text-[#075985]">E12 {getResistorKitSnap(ledResult.exactOhms)!.e12Label}</strong> · E24 {getResistorKitSnap(ledResult.exactOhms)!.e24UpLabel} (next safe up)
                    </p>
                  )}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {ledResult.error}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
