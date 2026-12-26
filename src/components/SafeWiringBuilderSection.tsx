import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Copy, Cpu, ShieldCheck, Wifi } from 'lucide-react';
import {
  BOARD_SPECS,
  buildSafeWiringPlan,
  MODULE_OPTIONS,
  WiringBoardId,
  WiringModuleId,
} from './safeWiringMath';

export const SafeWiringBuilderSection: React.FC = () => {
  const [boardId, setBoardId] = useState<WiringBoardId>('esp32');
  const [wifiActive, setWifiActive] = useState(true);
  const [selectedModules, setSelectedModules] = useState<WiringModuleId[]>(['oled', 'hcsr04', 'button']);
  const [copied, setCopied] = useState(false);

  const board = BOARD_SPECS[boardId];

  const toggleModule = (modId: WiringModuleId) => {
    setSelectedModules((prev) => {
      if (prev.includes(modId)) {
        return prev.length > 1 ? prev.filter((id) => id !== modId) : prev;
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), modId];
      }
      return [...prev, modId];
    });
  };

  const plan = useMemo(
    () => buildSafeWiringPlan(boardId, selectedModules, wifiActive),
    [boardId, selectedModules, wifiActive]
  );

  const handleCopySketch = async () => {
    try {
      await navigator.clipboard.writeText(plan.sketch);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section id="wiring-builder" className="py-16 lg:py-20 bg-[#F8FAFC] border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#075985]">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Smart Wiring · ESP32, Uno &amp; Pico Conflict-Free Pin Allocator</span>
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2328] tracking-tight text-balance">
              Safe Pin &amp; Auto-Wiring Builder
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Pick your board and up to 4 modules. It automatically chooses conflict-free pins, avoids ESP32 boot/ADC2 traps, flags 5V safety rules, and writes your pin header code.
            </p>
          </div>
          <p className="text-xs font-medium text-slate-500">
            Works for Beginner &amp; Pro builds · {board.logicV}V logic
          </p>
        </div>

        {/* Board Selector */}
        <div className="flex flex-wrap items-center gap-3">
          {(Object.values(BOARD_SPECS)).map((b) => {
            const active = b.id === boardId;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => setBoardId(b.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#075985] text-white border-[#075985]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-[#075985]/40'
                }`}
              >
                <Cpu className="w-4 h-4" />
                <span>{b.name}</span>
              </button>
            );
          })}

          {board.hasWifi && (
            <button
              type="button"
              onClick={() => setWifiActive((v) => !v)}
              className={`ml-auto inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
                wifiActive
                  ? 'bg-sky-50 text-[#075985] border-[#075985]/40'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              <Wifi className="w-3.5 h-3.5" />
              <span>Wi-Fi Radio: {wifiActive ? 'ON (Protect ADC2)' : 'OFF'}</span>
            </button>
          )}
        </div>

        {/* Main Workspace Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-700">
                Select Modules to Wire Together (<span className="font-mono tabular-nums text-[#075985]">{selectedModules.length}/4</span> selected)
              </p>
              <span className="text-xs text-slate-500">{board.bootTrapNote}</span>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {MODULE_OPTIONS.map((mod) => {
                const selected = selectedModules.includes(mod.id);
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => toggleModule(mod.id)}
                    className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                      selected
                        ? 'bg-[#075985] text-white border-[#075985]'
                        : 'bg-[#F8FAFC] text-slate-700 border-slate-200 hover:border-[#075985]/40'
                    }`}
                  >
                    <span>{mod.label}</span>
                    <span className={`text-[10px] font-mono ${selected ? 'text-sky-100' : 'text-slate-400'}`}>
                      {mod.powerV}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Warnings */}
          {plan.warnings.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {plan.warnings.map((warn, i) => (
                <div
                  key={i}
                  className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-950"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{warn}</span>
                </div>
              ))}
            </div>
          )}

          {/* Output Grid: Pin Table + Merged Code */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-2.5 px-3 font-semibold">Module</th>
                    <th className="py-2.5 px-3 font-semibold">Pin</th>
                    <th className="py-2.5 px-3 font-semibold">Wire To ({board.logicV}V)</th>
                    <th className="py-2.5 px-3 font-semibold">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {plan.connections.map((row, idx) => (
                    <tr key={`${row.moduleName}-${row.modulePin}-${idx}`} className="hover:bg-slate-50/70">
                      <td className="py-2 px-3 font-semibold text-slate-900 whitespace-nowrap">{row.moduleName}</td>
                      <td className="py-2 px-3 font-mono text-slate-700 whitespace-nowrap">{row.modulePin}</td>
                      <td className="py-2 px-3 font-mono font-bold text-[#075985] whitespace-nowrap">{row.boardPin}</td>
                      <td className="py-2 px-3 text-slate-600">{row.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="lg:col-span-5 bg-slate-900 text-slate-100 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  <span>Auto-Assigned Pin Definitions</span>
                </span>
                <button
                  type="button"
                  onClick={handleCopySketch}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-xs font-semibold text-white transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy Code'}</span>
                </button>
              </div>
              <pre className="text-xs font-mono text-sky-200 overflow-x-auto leading-relaxed">{plan.sketch}</pre>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
