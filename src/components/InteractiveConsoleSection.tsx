import React, { useEffect, useMemo, useState } from 'react';
import { Bluetooth, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Power, ShieldAlert } from 'lucide-react';
import { AjeLogo } from './AjeLogo';
import {
  EditField,
  LOAD_PROFILES,
  VOLTAGE_PRESETS,
  appendKeypadDecimal,
  appendKeypadDigit,
  backspaceKeypadBuffer,
  calculateSupplyTelemetry,
  clampCurrent,
  clampVoltage,
  commitKeypadEntry,
  encodeBleTelemetryPacket,
} from '../utils/powerSupplyLogic';
import { useLanguage } from '../context/LanguageContext';

interface TracePoint {
  tick: number;
  voltage: number;
  current: number;
}

export const InteractiveConsoleSection: React.FC = () => {
  const { t } = useLanguage();
  const [setVoltage, setSetVoltage] = useState<number>(12.0);
  const [currentLimit, setCurrentLimit] = useState<number>(3.0);
  const [outputEnabled, setOutputEnabled] = useState<boolean>(true);
  const [editField, setEditField] = useState<EditField>('voltage');
  const [entryBuffer, setEntryBuffer] = useState<string>('');
  const [selectedLoadId, setSelectedLoadId] = useState<string>('bench-10');
  const [ocpEnabled, setOcpEnabled] = useState<boolean>(false);
  const [bleStatusText, setBleStatusText] = useState<string>('Simulated ESP32 BLE GATT Link (10 Hz)');
  const [traceHistory, setTraceHistory] = useState<TracePoint[]>(() =>
    Array.from({ length: 24 }, (_, idx) => ({
      tick: idx,
      voltage: 12.0,
      current: 1.2,
    }))
  );

  const selectedLoad = useMemo(
    () => LOAD_PROFILES.find((l) => l.id === selectedLoadId) ?? LOAD_PROFILES[1],
    [selectedLoadId]
  );

  const telemetry = useMemo(
    () =>
      calculateSupplyTelemetry({
        setVoltage,
        currentLimit,
        outputEnabled,
        loadOhms: selectedLoad.resistanceOhms,
        ocpEnabled,
      }),
    [setVoltage, currentLimit, outputEnabled, selectedLoad.resistanceOhms, ocpEnabled]
  );

  const blePacket = useMemo(() => encodeBleTelemetryPacket(telemetry), [telemetry]);

  // Append telemetry sample whenever settings change or on periodic BLE heartbeat
  useEffect(() => {
    setTraceHistory((prev) => {
      const nextTick = prev.length > 0 ? prev[prev.length - 1].tick + 1 : 1;
      const next = [
        ...prev.slice(-23),
        {
          tick: nextTick,
          voltage: telemetry.actualVoltage,
          current: telemetry.actualCurrent,
        },
      ];
      return next;
    });
  }, [telemetry.actualVoltage, telemetry.actualCurrent]);

  useEffect(() => {
    if (!outputEnabled) return;
    const timer = window.setInterval(() => {
      setTraceHistory((prev) => {
        const nextTick = prev.length > 0 ? prev[prev.length - 1].tick + 1 : 1;
        // Subtle 1mV realistic ADC jitter around actual value
        const jitterV = telemetry.actualVoltage > 0 ? Math.round((telemetry.actualVoltage + (Math.random() - 0.5) * 0.04) * 100) / 100 : 0;
        const jitterI = telemetry.actualCurrent > 0 ? Math.round((telemetry.actualCurrent + (Math.random() - 0.5) * 0.02) * 100) / 100 : 0;
        return [
          ...prev.slice(-23),
          {
            tick: nextTick,
            voltage: Math.max(0, jitterV),
            current: Math.max(0, jitterI),
          },
        ];
      });
    }, 900);
    return () => window.clearInterval(timer);
  }, [outputEnabled, telemetry.actualVoltage, telemetry.actualCurrent]);

  const handleDigitPress = (digit: string) => {
    setEntryBuffer((prev) => appendKeypadDigit(prev, digit));
  };

  const handleDecimalPress = () => {
    setEntryBuffer((prev) => appendKeypadDecimal(prev));
  };

  const handleBackspace = () => {
    setEntryBuffer((prev) => backspaceKeypadBuffer(prev));
  };

  const handleCommitOk = () => {
    if (!entryBuffer) {
      return;
    }
    if (editField === 'voltage') {
      setSetVoltage(commitKeypadEntry(entryBuffer, 'voltage', setVoltage));
    } else {
      setCurrentLimit(commitKeypadEntry(entryBuffer, 'current', currentLimit));
    }
    setEntryBuffer('');
  };

  const handleDpadStep = (delta: number) => {
    setEntryBuffer('');
    if (editField === 'voltage') {
      setSetVoltage((prev) => clampVoltage(prev + delta));
    } else {
      setCurrentLimit((prev) => clampCurrent(prev + delta * 0.25));
    }
  };

  const handleWebBluetoothScan = async () => {
    const nav = navigator as Navigator & {
      bluetooth?: {
        requestDevice: (opts: { acceptAllDevices?: boolean; optionalServices?: string[] }) => Promise<{ name?: string }>;
      };
    };

    if (!nav.bluetooth) {
      setBleStatusText('Web Bluetooth not exposed in this browser; running live ESP32 simulation.');
      return;
    }

    try {
      setBleStatusText('Scanning for St. Joseph ESP BLE peripheral...');
      const device = await nav.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: [blePacket.serviceUuid.toLowerCase()],
      });
      setBleStatusText(`Connected to ${device.name || 'St. Joseph ESP'}`);
    } catch {
      setBleStatusText('No physical unit paired; continuing with live BLE simulator.');
    }
  };

  // Build SVG polyline paths for Voltage (0–30V) and Current (0–5A)
  const chartWidth = 480;
  const chartHeight = 140;
  const voltagePoints = traceHistory
    .map((pt, idx) => {
      const x = (idx / Math.max(1, traceHistory.length - 1)) * chartWidth;
      const y = chartHeight - (Math.min(30, pt.voltage) / 30) * (chartHeight - 16) - 8;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const currentPoints = traceHistory
    .map((pt, idx) => {
      const x = (idx / Math.max(1, traceHistory.length - 1)) * chartWidth;
      const y = chartHeight - (Math.min(5, pt.current) / 5) * (chartHeight - 16) - 8;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <section id="ble-console" className="py-16 lg:py-20 border-b border-slate-200 bg-[#F6F7F9]">
      <div className="max-w-[1200px] mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium tracking-wide text-slate-500 mb-2">
              {t.console.kicker}
            </p>
            <h2
              className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900"
              style={{ textWrap: 'balance'  }}
            >
              {t.console.heading}
            </h2>
          </div>
          <p className="text-sm text-slate-600 max-w-md">{t.console.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: Interactive Keypad-Phone Power Supply Unit */}
          <div className="lg:col-span-5 min-w-0 flex justify-center">
            <div
              className="w-full max-w-[380px] rounded-[28px] bg-[#161920] border border-slate-800 p-5 text-slate-100 shadow-sm"
              data-testid="hardware-unit"
            >
              {/* Chassis Top Silkscreen Header */}
              <div className="flex items-center justify-between mb-3 px-1">
                <div className="flex items-center gap-2">
                  <AjeLogo className="w-7 h-5 text-slate-300" strokeWidth={11} />
                  <span className="text-[11px] tracking-wider text-slate-400">
                    ST. JOSEPH ESP
                  </span>
                </div>
                <span className="text-[11px] text-amber-400">
                  {telemetry.mode === 'OFF' ? 'STANDBY' : `${telemetry.mode} ACTIVE`}
                </span>
              </div>

              {/* Crisp OLED Display Screen */}
              <div className="rounded-xl bg-[#0A0C0F] border border-slate-700/80 p-4 mb-4">
                <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
                  <span>BLE GATT · TX 10Hz</span>
                  <span>{telemetry.temperatureC.toFixed(1)} °C</span>
                </div>

                {/* Live Output Readouts */}
                <div className="grid grid-cols-2 gap-3 pb-3 border-b border-slate-800">
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-slate-400">
                      Output V
                    </span>
                    <span
                      className="text-3xl font-semibold text-amber-400"
                      data-testid="oled-voltage"
                    >
                      {telemetry.actualVoltage.toFixed(2)}
                    </span>
                    <span className="text-xs text-slate-400 ml-1">V</span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-slate-400">
                      Output I
                    </span>
                    <span
                      className="text-3xl font-semibold text-sky-400"
                      data-testid="oled-current"
                    >
                      {telemetry.actualCurrent.toFixed(2)}
                    </span>
                    <span className="text-xs text-slate-400 ml-1">A</span>
                  </div>
                </div>

                {/* Setpoints & Keypad Buffer Line */}
                <div className="pt-2.5 flex items-center justify-between text-xs">
                  <div className={editField === 'voltage' ? 'text-amber-300' : 'text-slate-400'}>
                    SET: {entryBuffer && editField === 'voltage' ? `${entryBuffer}_` : setVoltage.toFixed(2)} V
                  </div>
                  <div className={editField === 'current' ? 'text-amber-300' : 'text-slate-400'}>
                    LIM: {entryBuffer && editField === 'current' ? `${entryBuffer}_` : currentLimit.toFixed(2)} A
                  </div>
                  <div className="text-slate-200">{telemetry.powerWatts.toFixed(1)} W</div>
                </div>
              </div>

              {/* Keypad Phone Soft-Keys + D-Pad Cluster */}
              <div className="grid grid-cols-3 gap-2 mb-3">
                <button
                  type="button"
                  onClick={() => {
                    setEditField('voltage');
                    setEntryBuffer('');
                  }}
                  className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                    editField === 'voltage'
                      ? 'bg-slate-700 border-amber-500 text-amber-300'
                      : 'bg-[#222732] border-slate-700 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  V-SET
                </button>

                <button
                  type="button"
                  onClick={() => handleDpadStep(1)}
                  aria-label="Increase selected setpoint"
                  className="py-2 rounded-lg bg-[#222732] hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-200 transition-colors"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditField('current');
                    setEntryBuffer('');
                  }}
                  className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                    editField === 'current'
                      ? 'bg-slate-700 border-amber-500 text-amber-300'
                      : 'bg-[#222732] border-slate-700 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  I-LIM
                </button>

                <button
                  type="button"
                  onClick={() => handleDpadStep(-0.1)}
                  aria-label="Fine decrease setpoint"
                  className="py-2 rounded-lg bg-[#222732] hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-200 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={handleCommitOk}
                  className="py-2 rounded-lg bg-[#D95D16] hover:bg-[#B94B0C] text-white text-xs font-bold transition-colors whitespace-nowrap"
                >
                  OK
                </button>

                <button
                  type="button"
                  onClick={() => handleDpadStep(0.1)}
                  aria-label="Fine increase setpoint"
                  className="py-2 rounded-lg bg-[#222732] hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-200 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setOutputEnabled((prev) => !prev)}
                  className={`py-2 px-2 rounded-lg text-xs font-semibold border flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                    outputEnabled
                      ? 'bg-emerald-900/60 border-emerald-500/70 text-emerald-300 hover:bg-emerald-900'
                      : 'bg-[#222732] border-slate-700 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{outputEnabled ? 'OUT ON' : 'OUT OFF'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDpadStep(-1)}
                  aria-label="Decrease selected setpoint"
                  className="py-2 rounded-lg bg-[#222732] hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-200 transition-colors"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={handleBackspace}
                  className="py-2 px-2 rounded-lg bg-[#222732] hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 transition-colors whitespace-nowrap"
                >
                  CLR
                </button>
              </div>

              {/* 12-Key Numeric Phone Keypad */}
              <div className="grid grid-cols-3 gap-2 mb-4" aria-label="Numeric hardware keypad">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    onClick={() => handleDigitPress(digit)}
                    className="py-2.5 rounded-lg bg-[#252A36] hover:bg-slate-700 active:translate-y-px border border-slate-700/80 text-sm font-semibold text-white transition-colors"
                  >
                    {digit}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleDecimalPress}
                  aria-label="Decimal point"
                  className="py-2.5 rounded-lg bg-[#252A36] hover:bg-slate-700 border border-slate-700/80 text-sm font-semibold text-white transition-colors"
                >
                  .
                </button>
                <button
                  type="button"
                  onClick={() => handleDigitPress('0')}
                  className="py-2.5 rounded-lg bg-[#252A36] hover:bg-slate-700 border border-slate-700/80 text-sm font-semibold text-white transition-colors"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEntryBuffer('');
                    setOutputEnabled(false);
                  }}
                  aria-label="Emergency output cutoff"
                  className="py-2.5 rounded-lg bg-rose-950/70 hover:bg-rose-900 border border-rose-800/70 text-xs font-semibold text-rose-200 transition-colors whitespace-nowrap"
                >
                  STOP
                </button>
              </div>

              {/* Bottom 4mm Banana Terminal Visual */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between px-4 text-[11px] text-slate-400">
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full bg-slate-950 border-2 border-rose-500 inline-block" aria-hidden="true" />
                  <span>OUT +</span>
                </div>
                <span className="text-slate-500">4mm BANANA</span>
                <div className="flex items-center gap-2">
                  <span>GND −</span>
                  <span className="w-4 h-4 rounded-full bg-slate-950 border-2 border-slate-500 inline-block" aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Live BLE Companion Monitor & Bench Load Controls */}
          <div className="lg:col-span-7 min-w-0 flex flex-col gap-6">
            {/* BLE Link & Live Telemetry Strip */}
            <div className="rounded-xl bg-white border border-slate-200 p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Bluetooth className="w-4 h-4 text-blue-700" aria-hidden="true" />
                    <span>ESP32 BLE Telemetry Receiver</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{bleStatusText}</p>
                </div>

                <button
                  type="button"
                  onClick={handleWebBluetoothScan}
                  className="px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  {t.console.scanBtn}
                </button>
              </div>

              {/* 4 Precision Numeric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-b border-slate-200">
                <div>
                  <p className="text-xs text-slate-500">{t.console.regMode}</p>
                  <p className="text-xl font-semibold text-slate-900 mt-1" data-testid="ble-mode">
                    {telemetry.mode}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">{t.console.power}</p>
                  <p className="text-xl font-semibold text-slate-900 mt-1" data-testid="ble-power">
                    {telemetry.powerWatts.toFixed(2)} W
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">{t.console.efficiency}</p>
                  <p className="text-xl font-semibold text-slate-900 mt-1">
                    {telemetry.efficiencyPercent.toFixed(1)} %
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">{t.console.temp}</p>
                  <p className="text-xl font-semibold text-slate-900 mt-1">
                    {telemetry.temperatureC.toFixed(1)} °C
                  </p>
                </div>
              </div>

              {/* Dual-Axis Live SVG Waveform */}
              <div className="pt-5">
                <div className="flex items-center justify-between text-xs mb-3">
                  <span className="font-semibold text-slate-700">Live BLE Notification Trace</span>
                  <div className="flex items-center gap-4 text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-0.5 bg-[#D95D16] inline-block" aria-hidden="true" />
                      Voltage (0–30 V)
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-0.5 bg-[#1D4ED8] inline-block" aria-hidden="true" />
                      Current (0–5 A)
                    </span>
                  </div>
                </div>

                <div className="rounded-lg bg-[#F6F7F9] border border-slate-200 p-3 flex items-stretch gap-2">
                  <div className="flex flex-col justify-between text-[10px] text-slate-400 py-1 select-none">
                    <span>30V</span>
                    <span>15V</span>
                    <span>0V</span>
                  </div>
                  <svg
                    viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                    className="flex-1 min-w-0 w-full h-36"
                    role="img"
                    aria-label="Live voltage and current telemetry chart"
                  >
                    {[0.25, 0.5, 0.75].map((ratio) => (
                      <line
                        key={ratio}
                        x1={0}
                        y1={chartHeight * ratio}
                        x2={chartWidth}
                        y2={chartHeight * ratio}
                        stroke="#CBD5E1"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                      />
                    ))}
                    <polyline
                      fill="none"
                      stroke="#D95D16"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                      points={voltagePoints}
                    />
                    <polyline
                      fill="none"
                      stroke="#1D4ED8"
                      strokeWidth="2"
                      strokeDasharray="5 3"
                      strokeLinejoin="round"
                      points={currentPoints}
                    />
                  </svg>
                  <div className="flex flex-col justify-between text-[10px] text-slate-400 py-1 text-right select-none">
                    <span>5.0A</span>
                    <span>2.5A</span>
                    <span>0.0A</span>
                  </div>
                </div>

                {/* Raw GATT Payload Inspector */}
                <div className="mt-4 p-3.5 rounded-lg bg-slate-900 text-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <span className="text-slate-400">GATT 0xFF01 ({blePacket.byteCount}B)</span>
                  <span className="text-amber-300 tracking-wider">{blePacket.hex}</span>
                </div>
              </div>
            </div>

            {/* Remote BLE Presets & Simulated Bench Load Selector */}
            <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-5">
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-2.5">
                  {t.console.presetsTitle}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {VOLTAGE_PRESETS.map((preset) => {
                    const isActive = Math.abs(setVoltage - preset.voltage) < 0.01;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setEntryBuffer('');
                          setSetVoltage(preset.voltage);
                          setCurrentLimit(preset.currentLimit);
                          setOutputEnabled(true);
                        }}
                        className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                          isActive
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-2.5">
                  <p className="text-xs font-semibold text-slate-500">{t.console.loadTitle}</p>
                  <button
                    type="button"
                    onClick={() => setOcpEnabled((prev) => !prev)}
                    aria-pressed={ocpEnabled}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                      ocpEnabled
                        ? 'bg-amber-50 border-amber-300 text-amber-900'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Strict OCP Cutoff: {ocpEnabled ? 'On' : 'Off'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {LOAD_PROFILES.map((load) => {
                    const active = selectedLoadId === load.id;
                    return (
                      <button
                        key={load.id}
                        type="button"
                        onClick={() => setSelectedLoadId(load.id)}
                        className={`p-3 rounded-lg border text-left transition-colors ${
                          active
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <span className="block text-xs font-semibold">{load.label}</span>
                        <span
                          className={`block text-[11px] mt-0.5 ${
                            active ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          {load.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
