import React, { useState } from 'react';
import { Crosshair, Play, Plus, Trash2, Zap } from 'lucide-react';

export interface CncMacro {
  id: string;
  label: string;
  commands: string;
}

export const DEFAULT_CNC_MACROS: CncMacro[] = [
  { id: 'm-settings', label: 'Read $$', commands: '$$' },
  { id: 'm-park', label: 'Park Head', commands: 'G90\nG0 Z10\nG0 X0 Y0' },
  { id: 'm-pen-test', label: 'Pen Lift Test', commands: 'G90\nG0 Z3\nG1 Z0 F180\nG0 Z3' },
  { id: 'm-border', label: 'Dry Corner Check', commands: 'G90\nG0 Z3\nG0 X2 Y2\nG0 X36 Y2\nG0 X36 Y36\nG0 X2 Y36\nG0 X0 Y0' },
];

interface CncAdvancedPanelProps {
  macros: CncMacro[];
  onAddMacro: (label: string, commands: string) => void;
  onDeleteMacro: (id: string) => void;
  onRunMacro: (macro: CncMacro) => Promise<void>;
  onProbeZ: (plateThickness: number, maxTravel: number, probeFeed: number) => Promise<void>;
  isSim: boolean;
}

export const CncAdvancedPanel: React.FC<CncAdvancedPanelProps> = ({
  macros,
  onAddMacro,
  onDeleteMacro,
  onRunMacro,
  onProbeZ,
  isSim,
}) => {
  const [plateThickness, setPlateThickness] = useState(1.6);
  const [maxTravel, setMaxTravel] = useState(15);
  const [probeFeed, setProbeFeed] = useState(60);

  const [addingMacro, setAddingMacro] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newCmds, setNewCmds] = useState('');

  const handleSaveMacro = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newLabel.trim();
    const cmds = newCmds.trim();
    if (!label || !cmds) return;
    onAddMacro(label, cmds);
    setNewLabel('');
    setNewCmds('');
    setAddingMacro(false);
  };

  return (
    <div className="space-y-4">
      {/* Z-Probe (G38.2) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#1F2328] inline-flex items-center gap-1.5">
            <Crosshair className="w-4 h-4 text-[#075985]" aria-hidden="true" />
            <span>Z-Probe (G38.2)</span>
          </h2>
          <span className="text-[11px] text-slate-500">Auto tool height</span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <label className="space-y-1 text-[11px] font-medium text-slate-600">
            <span>Plate (mm)</span>
            <input
              type="number"
              step={0.1}
              min={0}
              max={30}
              value={plateThickness}
              onChange={(e) => setPlateThickness(Math.max(0, Number(e.target.value) || 0))}
              className="w-full min-h-[40px] rounded-lg border border-slate-300 px-2.5 text-sm font-mono tabular-nums text-[#1F2328]"
            />
          </label>
          <label className="space-y-1 text-[11px] font-medium text-slate-600">
            <span>Max (mm)</span>
            <input
              type="number"
              step={1}
              min={1}
              max={60}
              value={maxTravel}
              onChange={(e) => setMaxTravel(Math.max(1, Number(e.target.value) || 10))}
              className="w-full min-h-[40px] rounded-lg border border-slate-300 px-2.5 text-sm font-mono tabular-nums text-[#1F2328]"
            />
          </label>
          <label className="space-y-1 text-[11px] font-medium text-slate-600">
            <span>Feed (mm/m)</span>
            <input
              type="number"
              step={10}
              min={10}
              max={300}
              value={probeFeed}
              onChange={(e) => setProbeFeed(Math.max(10, Number(e.target.value) || 60))}
              className="w-full min-h-[40px] rounded-lg border border-slate-300 px-2.5 text-sm font-mono tabular-nums text-[#1F2328]"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <p className="text-[11px] text-slate-500">
            {isSim
              ? 'Simulator sets Z to plate + 3 mm retract.'
              : 'Connect touch plate to Uno A5 (SCL) and GND.'}
          </p>
          <button
            type="button"
            onClick={() => void onProbeZ(plateThickness, maxTravel, probeFeed)}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg transition-colors whitespace-nowrap"
          >
            <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Probe Z</span>
          </button>
        </div>
      </div>

      {/* Saved Custom Macros */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#1F2328] inline-flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-[#075985]" aria-hidden="true" />
            <span>Quick Macros</span>
          </h2>
          <button
            type="button"
            onClick={() => setAddingMacro((v) => !v)}
            className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 text-xs font-semibold text-[#075985] bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{addingMacro ? 'Cancel' : 'Add Macro'}</span>
          </button>
        </div>

        {addingMacro && (
          <form onSubmit={handleSaveMacro} className="space-y-2.5 rounded-xl bg-slate-50 border border-slate-200 p-3">
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Button name (e.g. Move to Center)"
              className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-[#1F2328]"
            />
            <textarea
              rows={3}
              value={newCmds}
              onChange={(e) => setNewCmds(e.target.value)}
              placeholder={'G90\nG0 Z3\nG0 X19 Y19'}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono text-[#1F2328]"
            />
            <button
              type="submit"
              className="min-h-[40px] px-4 py-1.5 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg"
            >
              Save Macro
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {macros.map((macro) => (
            <div
              key={macro.id}
              className="flex items-stretch rounded-xl border border-slate-200 overflow-hidden bg-white"
            >
              <button
                type="button"
                onClick={() => void onRunMacro(macro)}
                className="flex-1 min-h-[46px] px-3 py-2 flex items-center gap-2 text-left hover:bg-slate-50 transition-colors min-w-0"
              >
                <Play className="w-3.5 h-3.5 text-[#075985] shrink-0 fill-current" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#1F2328] truncate">{macro.label}</div>
                  <div className="text-[10px] font-mono text-slate-500 truncate">
                    {macro.commands.replace(/\n/g, ' · ')}
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => onDeleteMacro(macro.id)}
                aria-label={`Delete ${macro.label} macro`}
                className="px-2.5 text-slate-400 hover:text-red-600 hover:bg-red-50 border-l border-slate-100 transition-colors flex items-center justify-center shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
