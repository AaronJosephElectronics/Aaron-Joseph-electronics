import React, { useMemo, useState } from 'react';
import {
  Activity,
  BatteryCharging,
  Cable,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Gauge,
  IndianRupee,
  Search,
  Shield,
  Sliders,
  Sun,
  TriangleAlert,
  Zap,
} from 'lucide-react';
import { useExperienceMode } from '../context/ExperienceModeContext';
import { useToolTabSync } from '../context/ToolFinderContext';
import { formatOhms, getResistorKitSnap } from './proToolsMath';
import {
  AWG_OHM_PER_METER,
  calcAdjustableRegulator,
  calcEnergyCost,
  calcLipoCharge,
  calcRectifierCap,
  calcRippleAndVa,
  calcShuntResistor,
  calcSolarSizing,
  calcSwitchingConverter,
  calcUsbCableDrop,
  calcZenerRegulator,
} from './powerToolsMath';

type PowerToolId =
  | 'solar'
  | 'lipo'
  | 'regulator'
  | 'buckboost'
  | 'zener'
  | 'shunt'
  | 'rectifier'
  | 'ripple'
  | 'usbdrop'
  | 'energy';

const TOOL_ITEMS: Array<{
  id: PowerToolId;
  label: string;
  short: string;
  icon: React.ReactNode;
}> = [
  { id: 'solar', label: 'Solar & Battery', short: 'Panel W, Ah pack & charge controller', icon: <Sun className="w-4 h-4" /> },
  { id: 'lipo', label: 'LiPo Charge & C-Rate', short: 'Charge time, 4.2V/cell & safety check', icon: <BatteryCharging className="w-4 h-4" /> },
  { id: 'regulator', label: 'LM317 / AMS1117 / XL4015', short: 'Adjustable R2 E24 resistor finder', icon: <Sliders className="w-4 h-4" /> },
  { id: 'buckboost', label: 'Buck / Boost', short: 'Inductor µH, peak current & duty cycle', icon: <Cpu className="w-4 h-4" /> },
  { id: 'zener', label: 'Zener Regulator', short: 'Series resistor R & diode wattage', icon: <Shield className="w-4 h-4" /> },
  { id: 'shunt', label: 'Shunt Current Sense', short: 'mΩ resistor & ADC step resolution', icon: <Gauge className="w-4 h-4" /> },
  { id: 'rectifier', label: 'Rectifier & Filter Cap', short: 'Peak DC volts, µF & voltage rating', icon: <Zap className="w-4 h-4" /> },
  { id: 'ripple', label: 'Ripple & VA Sizing', short: 'Vpp ripple & transformer VA sizing', icon: <Activity className="w-4 h-4" /> },
  { id: 'usbdrop', label: 'USB Cable Drop', short: 'AWG voltage loss, efficiency & heat', icon: <Cable className="w-4 h-4" /> },
  { id: 'energy', label: 'Power & Cost', short: 'kWh usage, monthly & yearly bill', icon: <IndianRupee className="w-4 h-4" /> },
];

const REG_PRESETS = [
  { id: 'lm317', label: 'LM317', vref: 1.25, iadjUa: 50, r1: 240, note: 'Linear · ~2V dropout' },
  { id: 'ams1117', label: 'AMS1117-ADJ', vref: 1.25, iadjUa: 55, r1: 120, note: 'LDO · ~1.1V dropout' },
  { id: 'xl4015', label: 'XL4015', vref: 1.25, iadjUa: 0, r1: 1000, note: '5A Buck · high efficiency' },
  { id: 'lm2596', label: 'LM2596-ADJ', vref: 1.23, iadjUa: 0, r1: 1000, note: '3A Buck · 150 kHz' },
];

function num(raw: string, fallback: number): number {
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) ? n : fallback;
}

export const PowerBatteriesSection: React.FC = () => {
  const { isBeginner } = useExperienceMode();
  const [activeId, setActiveId] = useState<PowerToolId>('solar');
  useToolTabSync('power-tools', setActiveId);
  const [filter, setFilter] = useState('');

  const filteredTools = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return TOOL_ITEMS;
    return TOOL_ITEMS.filter(
      (t) => t.label.toLowerCase().includes(q) || t.short.toLowerCase().includes(q)
    );
  }, [filter]);

  const activeIndex = TOOL_ITEMS.findIndex((t) => t.id === activeId);
  const activeMeta = TOOL_ITEMS[activeIndex] ?? TOOL_ITEMS[0];

  // 1. Solar
  const [solarLoadMode, setSolarLoadMode] = useState<'wh' | 'ma'>('wh');
  const [solarDailyWh, setSolarDailyWh] = useState('120');
  const [solarAvgMa, setSolarAvgMa] = useState('120');
  const [solarLoadV, setSolarLoadV] = useState('5');
  const [solarSunH, setSolarSunH] = useState('4.5');
  const [solarAutonomy, setSolarAutonomy] = useState('2');
  const [solarBatV, setSolarBatV] = useState('12');
  const [solarDod, setSolarDod] = useState('80');
  const [solarEff, setSolarEff] = useState('75');

  const solarResult = useMemo(() => {
    const dailyWh =
      solarLoadMode === 'wh'
        ? num(solarDailyWh, 120)
        : ((num(solarAvgMa, 120) / 1000) * num(solarLoadV, 5)) * 24;
    return {
      dailyWh,
      ...calcSolarSizing({
        dailyWh,
        sunHours: num(solarSunH, 4.5),
        autonomyDays: num(solarAutonomy, 2),
        batteryVoltage: num(solarBatV, 12),
        dodPct: num(solarDod, 80),
        efficiencyPct: num(solarEff, 75),
      }),
    };
  }, [solarLoadMode, solarDailyWh, solarAvgMa, solarLoadV, solarSunH, solarAutonomy, solarBatV, solarDod, solarEff]);

  // 2. LiPo Charge
  const [lipoCap, setLipoCap] = useState('2200');
  const [lipoCells, setLipoCells] = useState('1');
  const [lipoChargeMa, setLipoChargeMa] = useState('1000');
  const [lipoEff, setLipoEff] = useState('85');
  const lipoResult = useMemo(
    () =>
      calcLipoCharge({
        capacityMah: num(lipoCap, 2200),
        cells: num(lipoCells, 1),
        chargeMa: num(lipoChargeMa, 1000),
        efficiencyPct: num(lipoEff, 85),
      }),
    [lipoCap, lipoCells, lipoChargeMa, lipoEff]
  );

  // 3. Adjustable Regulator
  const [regPreset, setRegPreset] = useState('lm317');
  const [regVref, setRegVref] = useState('1.25');
  const [regIadj, setRegIadj] = useState('50');
  const [regR1, setRegR1] = useState('240');
  const [regVout, setRegVout] = useState('5.0');
  const [regVin, setRegVin] = useState('12');
  const regResult = useMemo(
    () =>
      calcAdjustableRegulator({
        vref: num(regVref, 1.25),
        iadjUa: num(regIadj, 50),
        r1Ohms: num(regR1, 240),
        voutTarget: num(regVout, 5),
        vin: num(regVin, 12),
      }),
    [regVref, regIadj, regR1, regVout, regVin]
  );

  // 4. Buck / Boost
  const [swMode, setSwMode] = useState<'buck' | 'boost'>('buck');
  const [swVin, setSwVin] = useState('12');
  const [swVout, setSwVout] = useState('5');
  const [swIout, setSwIout] = useState('2');
  const [swFreq, setSwFreq] = useState('150');
  const [swRipple, setSwRipple] = useState('30');
  const [swEff, setSwEff] = useState('90');
  const swResult = useMemo(
    () =>
      calcSwitchingConverter({
        mode: swMode,
        vin: num(swVin, 12),
        vout: num(swVout, 5),
        ioutA: num(swIout, 2),
        freqKhz: num(swFreq, 150),
        ripplePct: num(swRipple, 30),
        efficiencyPct: num(swEff, 90),
      }),
    [swMode, swVin, swVout, swIout, swFreq, swRipple, swEff]
  );

  // 5. Zener
  const [zVinMin, setZVinMin] = useState('9');
  const [zVinMax, setZVinMax] = useState('14');
  const [zVz, setZVz] = useState('5.1');
  const [zIlMin, setZIlMin] = useState('5');
  const [zIlMax, setZIlMax] = useState('40');
  const [zIzMin, setZIzMin] = useState('5');
  const zResult = useMemo(
    () =>
      calcZenerRegulator({
        vinMin: num(zVinMin, 9),
        vinMax: num(zVinMax, 14),
        vz: num(zVz, 5.1),
        iloadMinMa: num(zIlMin, 5),
        iloadMaxMa: num(zIlMax, 40),
        izMinMa: num(zIzMin, 5),
      }),
    [zVinMin, zVinMax, zVz, zIlMin, zIlMax, zIzMin]
  );

  // 6. Shunt
  const [shImax, setShImax] = useState('5');
  const [shDropMv, setShDropMv] = useState('100');
  const [shGain, setShGain] = useState('20');
  const [shVref, setShVref] = useState('3.3');
  const [shBits, setShBits] = useState('12');
  const [shMeasMv, setShMeasMv] = useState('42');
  const shResult = useMemo(
    () =>
      calcShuntResistor({
        maxCurrentA: num(shImax, 5),
        targetDropMv: num(shDropMv, 100),
        gain: num(shGain, 20),
        adcVref: num(shVref, 3.3),
        adcBits: num(shBits, 12),
        measuredMv: num(shMeasMv, 42),
      }),
    [shImax, shDropMv, shGain, shVref, shBits, shMeasMv]
  );

  // 7. Bridge Rectifier
  const [rcVrms, setRcVrms] = useState('12');
  const [rcHz, setRcHz] = useState<50 | 60>(50);
  const [rcTopo, setRcTopo] = useState<'bridge' | 'schottky' | 'centertap' | 'halfwave'>('bridge');
  const [rcLoadA, setRcLoadA] = useState('1');
  const [rcRipple, setRcRipple] = useState('1.0');
  const rcResult = useMemo(
    () =>
      calcRectifierCap({
        vrms: num(rcVrms, 12),
        mainsHz: rcHz,
        topology: rcTopo,
        loadA: num(rcLoadA, 1),
        maxRippleVpp: num(rcRipple, 1),
      }),
    [rcVrms, rcHz, rcTopo, rcLoadA, rcRipple]
  );

  // 8. Ripple & Transformer VA
  const [rpCap, setRpCap] = useState('2200');
  const [rpLoadA, setRpLoadA] = useState('1.5');
  const [rpHz, setRpHz] = useState<50 | 60>(50);
  const [rpHalfWave, setRpHalfWave] = useState(false);
  const [rpDcV, setRpDcV] = useState('12');
  const rpResult = useMemo(
    () =>
      calcRippleAndVa({
        capUf: num(rpCap, 2200),
        loadA: num(rpLoadA, 1.5),
        mainsHz: rpHz,
        halfWave: rpHalfWave,
        dcOutV: num(rpDcV, 12),
      }),
    [rpCap, rpLoadA, rpHz, rpHalfWave, rpDcV]
  );

  // 9. USB Cable Drop
  const [usbV, setUsbV] = useState('5');
  const [usbI, setUsbI] = useState('3');
  const [usbLen, setUsbLen] = useState('1.5');
  const [usbAwg, setUsbAwg] = useState('24');
  const [usbContact, setUsbContact] = useState('0.05');
  const usbResult = useMemo(
    () =>
      calcUsbCableDrop({
        sourceV: num(usbV, 5),
        currentA: num(usbI, 3),
        lengthM: num(usbLen, 1.5),
        awg: usbAwg,
        contactOhms: num(usbContact, 0.05),
      }),
    [usbV, usbI, usbLen, usbAwg, usbContact]
  );

  // 10. Energy Cost
  const [enCurrency, setEnCurrency] = useState('₹');
  const [enActiveW, setEnActiveW] = useState('15');
  const [enHours, setEnHours] = useState('8');
  const [enStandbyW, setEnStandbyW] = useState('1.5');
  const [enRate, setEnRate] = useState('8');
  const [enDays, setEnDays] = useState('30');
  const enResult = useMemo(
    () =>
      calcEnergyCost({
        activeWatts: num(enActiveW, 15),
        activeHoursPerDay: num(enHours, 8),
        standbyWatts: num(enStandbyW, 1.5),
        ratePerKwh: num(enRate, 8),
        daysPerMonth: num(enDays, 30),
      }),
    [enActiveW, enHours, enStandbyW, enRate, enDays]
  );

  if (isBeginner) {
    return null;
  }

  return (
    <section id="power-tools" className="py-16 lg:py-20 bg-white border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#075985]">
              <BatteryCharging className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Pro Section 1 · Power, Batteries &amp; Charging</span>
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2328] tracking-tight">
              Power Supply &amp; Battery Toolkit
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Size solar panels, LiPo charging, voltage regulators, buck/boost coils, zeners, shunts, rectifiers, USB cables, and electricity costs.
            </p>
          </div>
          <div className="relative w-full md:w-64 shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter power tools..."
              className="w-full rounded-xl border border-slate-300 bg-white pl-8 pr-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#075985]"
            />
          </div>
        </div>

        {/* Compact Spaced Tab Selector */}
        <div className="flex flex-wrap items-center gap-3" role="tablist" aria-label="Power, Batteries and Charging tools">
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

          {/* 1. SOLAR PANEL & BATTERY SIZING */}
          {activeId === 'solar' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-[#1F2328]">Solar Panel &amp; Battery Sizing</h3>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-semibold">
                    {([['wh', 'Daily Wh'], ['ma', '24h mA Load']] as const).map(([m, label]) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setSolarLoadMode(m)}
                        className={`px-2.5 py-1 rounded-md ${solarLoadMode === m ? 'bg-[#075985] text-white' : 'text-slate-600'}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  {solarLoadMode === 'wh' ? (
                    <label className="space-y-1 text-xs font-semibold text-slate-700">
                      <span>Daily Load (Wh/day)</span>
                      <input type="number" step="1" value={solarDailyWh} onChange={(e) => setSolarDailyWh(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                    </label>
                  ) : (
                    <>
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>Avg Draw (mA)</span>
                        <input type="number" step="10" value={solarAvgMa} onChange={(e) => setSolarAvgMa(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-slate-700">
                        <span>Load Volts (V)</span>
                        <input type="number" step="0.1" value={solarLoadV} onChange={(e) => setSolarLoadV(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                      </label>
                    </>
                  )}
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Peak Sun Hours</span>
                    <input type="number" step="0.5" value={solarSunH} onChange={(e) => setSolarSunH(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Backup Days</span>
                    <input type="number" step="0.5" value={solarAutonomy} onChange={(e) => setSolarAutonomy(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Battery Volts</span>
                    <select value={solarBatV} onChange={(e) => setSolarBatV(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold">
                      <option value="3.7">3.7 V (1S Li-Ion)</option>
                      <option value="6">6 V</option>
                      <option value="12">12 V</option>
                      <option value="24">24 V</option>
                      <option value="48">48 V</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Usable DoD (%)</span>
                    <select value={solarDod} onChange={(e) => setSolarDod(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold">
                      <option value="85">85% (LiFePO4)</option>
                      <option value="80">80% (Li-Ion / LiPo)</option>
                      <option value="50">50% (Lead-Acid)</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>System Eff. (%)</span>
                    <input type="number" step="5" value={solarEff} onChange={(e) => setSolarEff(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                </div>
              </div>

              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">Recommended Panel</p>
                  <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{solarResult.recommendedPanelW} W</p>
                  <p className="text-[11px] text-slate-600 mt-0.5">Raw min: {solarResult.requiredSolarW.toFixed(1)} W (+25%)</p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Battery Needed</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{solarResult.requiredBatteryAh.toFixed(1)} Ah</p>
                  <p className="text-[11px] text-slate-600 mt-0.5">{solarResult.requiredBatteryWh.toFixed(0)} Wh at {solarBatV}V</p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Charge Controller</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">≥ {solarResult.minControllerA.toFixed(1)} A</p>
                  <p className="text-[11px] text-slate-600 mt-0.5">MPPT or PWM at {solarBatV}V</p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Est. Daily Harvest</p>
                  <p className="font-mono text-xl font-bold text-emerald-700 mt-0.5">{solarResult.dailyHarvestWh.toFixed(0)} Wh</p>
                  <p className="text-[11px] text-slate-600 mt-0.5">Load: {solarResult.dailyWh.toFixed(1)} Wh/day</p>
                </div>
              </div>
            </div>
          )}

          {/* 2. LIPO / LI-ION CHARGE TIME & C-RATE */}
          {activeId === 'lipo' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">LiPo / Li-Ion Charge Time &amp; C-Rate</h3>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: '0.5C Gentle', mult: 0.5 },
                    { label: '1C Standard', mult: 1.0 },
                    { label: '2C Fast', mult: 2.0 },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setLipoChargeMa(String(Math.round(num(lipoCap, 2200) * p.mult)))}
                      className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-slate-200 bg-white hover:border-[#075985]/40 text-slate-700"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Capacity (mAh)</span>
                    <input type="number" step="100" value={lipoCap} onChange={(e) => setLipoCap(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Series Cells (1S–6S)</span>
                    <select value={lipoCells} onChange={(e) => setLipoCells(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold">
                      {[1, 2, 3, 4, 5, 6].map((s) => (
                        <option key={s} value={String(s)}>{s}S ({(s * 3.7).toFixed(1)}V nom / {(s * 4.2).toFixed(1)}V full)</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Charge Current (mA)</span>
                    <input type="number" step="100" value={lipoChargeMa} onChange={(e) => setLipoChargeMa(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Charger Eff. (%)</span>
                    <input type="number" step="5" value={lipoEff} onChange={(e) => setLipoEff(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-3.5">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5">
                    <p className="text-[11px] font-medium text-[#075985]">Charge Rate</p>
                    <p className={`font-mono text-xl font-bold mt-0.5 ${lipoResult.safety === 'danger' ? 'text-rose-700' : lipoResult.safety === 'fast' ? 'text-amber-700' : 'text-[#0C4A6E]'}`}>
                      {lipoResult.cRate.toFixed(2)} C
                    </p>
                    <p className="text-[11px] text-slate-600">{lipoResult.fullVoltage.toFixed(2)} V full</p>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200 p-3.5">
                    <p className="text-[11px] font-medium text-slate-500">Est. Charge Time</p>
                    <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{lipoResult.fullHours.toFixed(2)} h</p>
                    <p className="text-[11px] text-slate-600">0–80%: ~{lipoResult.ccHours.toFixed(2)} h</p>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200 p-3.5 col-span-2 sm:col-span-1">
                    <p className="text-[11px] font-medium text-slate-500">Input Power</p>
                    <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{lipoResult.inputWatts.toFixed(1)} W</p>
                    <p className="text-[11px] text-slate-600">Incl. CV tail</p>
                  </div>
                </div>
                <div className={`rounded-xl border p-3.5 flex items-start gap-2.5 text-xs leading-relaxed ${lipoResult.safety === 'danger' ? 'bg-rose-50 border-rose-200 text-rose-950' : lipoResult.safety === 'fast' ? 'bg-amber-50 border-amber-200 text-amber-950' : 'bg-emerald-50 border-emerald-200 text-emerald-950'}`}>
                  <TriangleAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    {lipoResult.safety === 'safe'
                      ? 'Safe standard charge rate (≤ 1C). Always use a proper CC/CV LiPo charger with balance leads for 2S+ packs.'
                      : lipoResult.safety === 'fast'
                        ? 'Fast charging (1–2C): only use if your battery datasheet allows 2C, and watch temperature.'
                        : 'Over 2C — unsafe for most Li-Ion/18650 cells! Lower charge current to 0.5C–1C.'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 3. ADJUSTABLE VOLTAGE REGULATOR */}
          {activeId === 'regulator' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Adjustable Regulator Resistor Calc</h3>
                <div className="flex flex-wrap gap-2">
                  {REG_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setRegPreset(p.id);
                        setRegVref(String(p.vref));
                        setRegIadj(String(p.iadjUa));
                        setRegR1(String(p.r1));
                      }}
                      className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border transition-colors ${
                        regPreset === p.id ? 'bg-[#1F2328] text-white border-[#1F2328]' : 'bg-white text-slate-700 border-slate-200 hover:border-[#075985]/40'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Target Vout (V)</span>
                    <input type="number" step="0.1" value={regVout} onChange={(e) => setRegVout(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Input Vin (V)</span>
                    <input type="number" step="0.5" value={regVin} onChange={(e) => setRegVin(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>R1 (Ω)</span>
                    <input type="number" step="10" value={regR1} onChange={(e) => setRegR1(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Vref (V)</span>
                    <input type="number" step="0.01" value={regVref} onChange={(e) => setRegVref(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Iadj (µA)</span>
                    <input type="number" step="5" value={regIadj} onChange={(e) => setRegIadj(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                </div>
                <p className="text-[11px] font-mono text-slate-500">
                  Formula: Vout = Vref × (1 + R2 / R1) + Iadj × R2
                </p>
              </div>

              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">Best Standard R2 (E24)</p>
                  <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{formatOhms(regResult.r2E24)}</p>
                  <p className="text-[11px] text-slate-600">
                    Exact: {formatOhms(regResult.r2Exact)} · E12 kit: {getResistorKitSnap(regResult.r2Exact)?.e12Label ?? '—'}
                  </p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Actual Vout</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{regResult.voutActual.toFixed(2)} V</p>
                  <p className="text-[11px] text-slate-600">Error: {regResult.errorPct >= 0 ? '+' : ''}{regResult.errorPct.toFixed(2)}%</p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 col-span-2 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-500 block text-[11px]">Divider Bias Current</span>
                    <span className="font-mono font-bold text-[#1F2328]">{regResult.dividerMa.toFixed(2)} mA</span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-500 block text-[11px]">Vin − Vout Headroom</span>
                    <span className={`font-mono font-bold ${regResult.headroomV < 2 ? 'text-amber-700' : 'text-emerald-700'}`}>
                      {regResult.headroomV.toFixed(2)} V
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 4. BUCK / BOOST CONVERTER HELPER */}
          {activeId === 'buckboost' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-[#1F2328]">Buck / Boost Inductor Helper</h3>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-semibold">
                    {([['buck', 'Buck (Down)'], ['boost', 'Boost (Up)']] as const).map(([m, label]) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setSwMode(m);
                          if (m === 'buck') { setSwVin('12'); setSwVout('5'); }
                          else { setSwVin('5'); setSwVout('12'); }
                        }}
                        className={`px-2.5 py-1 rounded-md ${swMode === m ? 'bg-[#075985] text-white' : 'text-slate-600'}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Vin (V)</span>
                    <input type="number" step="0.5" value={swVin} onChange={(e) => setSwVin(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Vout (V)</span>
                    <input type="number" step="0.5" value={swVout} onChange={(e) => setSwVout(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Iout (A)</span>
                    <input type="number" step="0.2" value={swIout} onChange={(e) => setSwIout(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Freq (kHz)</span>
                    <input type="number" step="50" value={swFreq} onChange={(e) => setSwFreq(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Ripple (%)</span>
                    <input type="number" step="5" value={swRipple} onChange={(e) => setSwRipple(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Eff. (%)</span>
                    <input type="number" step="2" value={swEff} onChange={(e) => setSwEff(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                </div>
              </div>

              <div className="lg:col-span-6">
                {!swResult.valid ? (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-950">
                    {swMode === 'buck'
                      ? 'For a Buck converter, Vin must be higher than Vout.'
                      : 'For a Boost converter, Vout must be higher than Vin.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3.5">
                    <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                      <p className="text-[11px] font-medium text-[#075985]">Recommended Inductor</p>
                      <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{swResult.recommendedUh} µH</p>
                      <p className="text-[11px] text-slate-600">Calc: {swResult.inductorUh.toFixed(1)} µH</p>
                    </div>
                    <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                      <p className="text-[11px] font-medium text-slate-500">Duty Cycle</p>
                      <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{swResult.dutyPct.toFixed(1)}%</p>
                      <p className="text-[11px] text-slate-600">ΔIL ripple: {swResult.deltaIlA.toFixed(2)} A</p>
                    </div>
                    <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                      <p className="text-[11px] font-medium text-slate-500">Inductor Peak Current</p>
                      <p className="font-mono text-lg font-bold text-[#1F2328] mt-0.5">≥ {swResult.iPeakA.toFixed(2)} A</p>
                      <p className="text-[11px] text-slate-600">Pick saturation Isat higher</p>
                    </div>
                    <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                      <p className="text-[11px] font-medium text-slate-500">Avg Input Current</p>
                      <p className="font-mono text-lg font-bold text-[#1F2328] mt-0.5">{swResult.iinA.toFixed(2)} A</p>
                      <p className="text-[11px] text-slate-600">Diode V ≥ {swResult.minDiodeV.toFixed(0)} V</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 5. ZENER DIODE SHUNT REGULATOR */}
          {activeId === 'zener' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Zener Diode Shunt Regulator</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Vin Min (V)</span>
                    <input type="number" step="0.5" value={zVinMin} onChange={(e) => setZVinMin(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Vin Max (V)</span>
                    <input type="number" step="0.5" value={zVinMax} onChange={(e) => setZVinMax(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Zener Vz (V)</span>
                    <input type="number" step="0.1" value={zVz} onChange={(e) => setZVz(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Iload Min (mA)</span>
                    <input type="number" step="1" value={zIlMin} onChange={(e) => setZIlMin(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Iload Max (mA)</span>
                    <input type="number" step="5" value={zIlMax} onChange={(e) => setZIlMax(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Iz Min (mA)</span>
                    <input type="number" step="1" value={zIzMin} onChange={(e) => setZIzMin(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                </div>
              </div>
              <div className="lg:col-span-6">
                {!zResult.valid ? (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-950">
                    Vin Min must be higher than Zener voltage Vz so the diode can regulate.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3.5">
                    <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                      <p className="text-[11px] font-medium text-[#075985]">Series Resistor (Rs)</p>
                      <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{formatOhms(zResult.rsE24)}</p>
                      <p className="text-[11px] text-slate-600">
                        Max safe: {formatOhms(zResult.rsMax)} · E12 kit: {getResistorKitSnap(zResult.rsE24)?.e12Label ?? '—'}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                      <p className="text-[11px] font-medium text-slate-500">Rs Rating (2× margin)</p>
                      <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{zResult.rsWatt}</p>
                      <p className="text-[11px] text-slate-600">Max heat: {zResult.pRsW.toFixed(2)} W</p>
                    </div>
                    <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                      <p className="text-[11px] font-medium text-slate-500">Zener Rating (2× margin)</p>
                      <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{zResult.zenerWatt}</p>
                      <p className="text-[11px] text-slate-600">Max heat: {zResult.pZenerW.toFixed(2)} W</p>
                    </div>
                    <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                      <p className="text-[11px] font-medium text-slate-500">Max Zener Current</p>
                      <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{zResult.izMaxMa.toFixed(1)} mA</p>
                      <p className="text-[11px] text-slate-600">At Vin Max &amp; Iload Min</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 6. SHUNT RESISTOR CURRENT SENSE */}
          {activeId === 'shunt' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Shunt Resistor Current-Sense</h3>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: '50 mV (low loss)', mv: '50', g: '20' },
                    { label: '75 mV (panel meter)', mv: '75', g: '1' },
                    { label: '320 mV (INA219)', mv: '320', g: '1' },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => { setShDropMv(p.mv); setShGain(p.g); }}
                      className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-slate-200 bg-white hover:border-[#075985]/40 text-slate-700"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Max Current (A)</span>
                    <input type="number" step="0.5" value={shImax} onChange={(e) => setShImax(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Target Drop (mV)</span>
                    <input type="number" step="10" value={shDropMv} onChange={(e) => setShDropMv(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Amp Gain (×)</span>
                    <input type="number" step="1" value={shGain} onChange={(e) => setShGain(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>ADC Vref (V)</span>
                    <select value={shVref} onChange={(e) => setShVref(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold">
                      <option value="3.3">3.3 V (ESP32)</option>
                      <option value="5">5.0 V (Uno)</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>ADC Bits</span>
                    <select value={shBits} onChange={(e) => setShBits(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold">
                      <option value="10">10-bit</option>
                      <option value="12">12-bit</option>
                      <option value="16">16-bit</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Check mV → A</span>
                    <input type="number" step="1" value={shMeasMv} onChange={(e) => setShMeasMv(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">Shunt Value</p>
                  <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{shResult.rMilliohms.toFixed(1)} mΩ</p>
                  <p className="text-[11px] text-slate-600">{shResult.rOhms.toFixed(4)} Ω</p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Power &amp; Rating</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{shResult.wattRating}</p>
                  <p className="text-[11px] text-slate-600">Loss at max: {shResult.powerW.toFixed(2)} W</p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">ADC Resolution</p>
                  <p className="font-mono text-lg font-bold text-[#1F2328] mt-0.5">{shResult.maPerStep.toFixed(2)} mA/step</p>
                  <p className={`text-[11px] ${shResult.overVref ? 'text-rose-700 font-semibold' : 'text-slate-600'}`}>
                    Out max: {shResult.ampOutputV.toFixed(2)} V {shResult.overVref ? '(clips!)' : ''}
                  </p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">{shMeasMv} mV Equals</p>
                  <p className="font-mono text-lg font-bold text-emerald-700 mt-0.5">{shResult.measuredCurrentA.toFixed(2)} A</p>
                  <p className="text-[11px] text-slate-600">Instant bench check</p>
                </div>
              </div>
            </div>
          )}

          {/* 7. BRIDGE RECTIFIER & SMOOTHING CAPACITOR */}
          {activeId === 'rectifier' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Bridge Rectifier &amp; Filter Capacitor</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Transformer Vrms (AC)</span>
                    <input type="number" step="1" value={rcVrms} onChange={(e) => setRcVrms(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Mains Freq</span>
                    <select value={rcHz} onChange={(e) => setRcHz(Number(e.target.value) as 50 | 60)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold">
                      <option value={50}>50 Hz (IN/EU)</option>
                      <option value={60}>60 Hz (US)</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Rectifier</span>
                    <select value={rcTopo} onChange={(e) => setRcTopo(e.target.value as typeof rcTopo)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold">
                      <option value="bridge">Full Bridge (1.4V)</option>
                      <option value="schottky">Schottky (0.7V)</option>
                      <option value="centertap">Center-Tap (0.7V)</option>
                      <option value="halfwave">Half-Wave (0.7V)</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Load Current (A)</span>
                    <input type="number" step="0.2" value={rcLoadA} onChange={(e) => setRcLoadA(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Max Ripple (Vpp)</span>
                    <input type="number" step="0.1" value={rcRipple} onChange={(e) => setRcRipple(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">Recommended Filter Cap</p>
                  <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{rcResult.standardCapUf} µF</p>
                  <p className="text-[11px] text-slate-600">Rated ≥ <strong className="text-[#1F2328]">{rcResult.minCapVolts} V</strong> (exact {Math.round(rcResult.capUf)} µF)</p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">DC Peak (No Load)</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{rcResult.vPeakNoLoad.toFixed(1)} V</p>
                  <p className="text-[11px] text-slate-600">After {rcResult.diodeDrop}V diode drop</p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 col-span-2 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-500 block text-[11px]">Under-Load DC Range</span>
                    <span className="font-mono font-bold text-[#1F2328]">{rcResult.vMin.toFixed(1)} V – {rcResult.vPeakNoLoad.toFixed(1)} V (avg {rcResult.vAvg.toFixed(1)} V)</span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-500 block text-[11px]">Ripple Freq</span>
                    <span className="font-mono font-bold text-[#075985]">{rcResult.fRipple} Hz</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 8. PSU RIPPLE & TRANSFORMER VA */}
          {activeId === 'ripple' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">Power Supply Ripple &amp; Transformer VA</h3>
                <div className="grid grid-cols-2 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Filter Cap (µF)</span>
                    <input type="number" step="100" value={rpCap} onChange={(e) => setRpCap(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Load Current (A)</span>
                    <input type="number" step="0.2" value={rpLoadA} onChange={(e) => setRpLoadA(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>DC Voltage (V)</span>
                    <input type="number" step="1" value={rpDcV} onChange={(e) => setRpDcV(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Mains Freq</span>
                    <select value={rpHz} onChange={(e) => setRpHz(Number(e.target.value) as 50 | 60)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold">
                      <option value={50}>50 Hz</option>
                      <option value={60}>60 Hz</option>
                    </select>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 pt-1 col-span-2">
                    <input type="checkbox" checked={rpHalfWave} onChange={(e) => setRpHalfWave(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-[#075985]" />
                    <span>Half-wave rectifier (unchecked = Full bridge)</span>
                  </label>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">Ripple (Vpp)</p>
                  <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{rpResult.rippleVpp.toFixed(2)} V</p>
                  <p className="text-[11px] text-slate-600">{rpResult.rippleVrms.toFixed(2)} Vrms ({rpResult.ripplePct.toFixed(1)}%)</p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Recommended Transformer</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{rpResult.recommendedVa} VA</p>
                  <p className="text-[11px] text-slate-600">Min: {rpResult.minVa.toFixed(1)} VA ({rpResult.fRipple} Hz)</p>
                </div>
              </div>
            </div>
          )}

          {/* 9. USB PD / FAST-CHARGE CABLE DROP */}
          {activeId === 'usbdrop' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-lg font-bold text-[#1F2328]">USB PD / Fast-Charge Cable Drop</h3>
                <div className="flex flex-wrap gap-2">
                  {['5', '9', '12', '15', '20'].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setUsbV(v)}
                      className={`px-2.5 py-1.5 text-[11px] font-mono font-semibold rounded-lg border ${usbV === v ? 'bg-[#1F2328] text-white border-[#1F2328]' : 'bg-white text-slate-700 border-slate-200'}`}
                    >
                      {v}V
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Current (A)</span>
                    <input type="number" step="0.5" value={usbI} onChange={(e) => setUsbI(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Cable Length (m)</span>
                    <input type="number" step="0.25" value={usbLen} onChange={(e) => setUsbLen(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Power Wire AWG</span>
                    <select value={usbAwg} onChange={(e) => setUsbAwg(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold">
                      {Object.keys(AWG_OHM_PER_METER).map((g) => (
                        <option key={g} value={g}>{g} AWG</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Plug Contact (Ω)</span>
                    <input type="number" step="0.01" value={usbContact} onChange={(e) => setUsbContact(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                </div>
              </div>
              <div className="lg:col-span-6 space-y-3.5">
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                    <p className="text-[11px] font-medium text-[#075985]">Voltage at Device</p>
                    <p className={`font-mono text-xl font-bold mt-0.5 ${usbResult.grade === 'poor' ? 'text-rose-700' : usbResult.grade === 'fair' ? 'text-amber-700' : 'text-[#0C4A6E]'}`}>
                      {usbResult.loadV.toFixed(2)} V
                    </p>
                    <p className="text-[11px] text-slate-600">Drop: −{usbResult.dropV.toFixed(2)} V ({usbResult.dropPct.toFixed(1)}%)</p>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                    <p className="text-[11px] font-medium text-slate-500">Cable Loss (Heat)</p>
                    <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{usbResult.lossW.toFixed(2)} W</p>
                    <p className="text-[11px] text-slate-600">Out: {usbResult.deliveredW.toFixed(1)} W ({usbResult.efficiencyPct.toFixed(1)}%)</p>
                  </div>
                </div>
                <p className={`rounded-xl border p-3.5 text-xs leading-relaxed ${usbResult.grade === 'good' ? 'bg-emerald-50 border-emerald-200 text-emerald-950' : usbResult.grade === 'fair' ? 'bg-amber-50 border-amber-200 text-amber-950' : 'bg-rose-50 border-rose-200 text-rose-950'}`}>
                  Loop resistance: <strong className="font-mono">{usbResult.loopOhms.toFixed(3)} Ω</strong> ·{' '}
                  {usbResult.grade === 'good'
                    ? 'Great cable for fast charging!'
                    : usbResult.grade === 'fair'
                      ? 'Noticeable drop — shorter or thicker (20–22 AWG) cable will charge faster.'
                      : 'Too much voltage drop! Swap to a thicker 18–22 AWG cable or use higher PD voltage.'}
                </p>
              </div>
            </div>
          )}

          {/* 10. ELECTRICITY COST & STANDBY POWER */}
          {activeId === 'energy' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-[#1F2328]">Electricity Cost &amp; Standby Estimator</h3>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-bold">
                    {['₹', '$', '€', '£'].map((sym) => (
                      <button
                        key={sym}
                        type="button"
                        onClick={() => setEnCurrency(sym)}
                        className={`px-2.5 py-1 rounded-md ${enCurrency === sym ? 'bg-[#075985] text-white' : 'text-slate-600'}`}
                      >
                        {sym}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Active Power (W)</span>
                    <input type="number" step="1" value={enActiveW} onChange={(e) => setEnActiveW(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Active Hrs / Day</span>
                    <input type="number" step="0.5" max="24" value={enHours} onChange={(e) => setEnHours(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Standby (W)</span>
                    <input type="number" step="0.5" value={enStandbyW} onChange={(e) => setEnStandbyW(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Rate ({enCurrency}/kWh)</span>
                    <input type="number" step="0.5" value={enRate} onChange={(e) => setEnRate(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-slate-700">
                    <span>Days / Month</span>
                    <input type="number" step="1" value={enDays} onChange={(e) => setEnDays(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm" />
                  </label>
                </div>
              </div>
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-[#075985]">Monthly Cost</p>
                  <p className="font-mono text-xl font-bold text-[#0C4A6E] mt-0.5">{enCurrency}{enResult.monthlyCost.toFixed(2)}</p>
                  <p className="text-[11px] text-slate-600">{enResult.totalKwhMonth.toFixed(2)} kWh/mo</p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4">
                  <p className="text-[11px] font-medium text-slate-500">Yearly Cost</p>
                  <p className="font-mono text-xl font-bold text-[#1F2328] mt-0.5">{enCurrency}{enResult.yearlyCost.toFixed(2)}</p>
                  <p className="text-[11px] text-slate-600">{enResult.totalKwhYear.toFixed(1)} kWh/yr</p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 col-span-2 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-500 block text-[11px]">Standby Only ({enResult.standbyH.toFixed(1)} h/day)</span>
                    <span className="font-mono font-bold text-amber-700">{enCurrency}{enResult.standbyCostYear.toFixed(2)} / year wasted</span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-500 block text-[11px]">Active / Standby kWh</span>
                    <span className="font-mono font-semibold text-slate-800">{enResult.activeKwhMonth.toFixed(2)} / {enResult.standbyKwhMonth.toFixed(2)}</span>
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
