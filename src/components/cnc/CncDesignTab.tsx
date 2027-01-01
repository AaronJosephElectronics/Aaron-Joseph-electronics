import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Box, Download, FileCode, Layers, Shapes, Trash2, Type, Upload } from 'lucide-react';
import {
  CncMachineConfig,
  convertSvgToGcode,
  downloadTextFile,
  formatDuration,
  generate3dPenStackGcode,
  generateTestPatternGcode,
  generateTextGcode,
  ParsedGcode,
  StackShapeId,
  TestPatternId,
} from '../../utils/cncGrbl';
import { deleteSyncedJob, listSyncedJobs, subscribeSyncedJobs, SyncedCncJob } from '../../utils/cnc3dSync';

interface CncDesignTabProps {
  config: CncMachineConfig;
  gcode: string;
  parsed: ParsedGcode;
  onChangeGcode: (next: string, jobName?: string) => void;
  onSendToControl: () => void;
}

type DesignSource = 'text' | 'pattern' | 'svg' | '3d-pen' | 'synced' | 'raw';

const PATTERNS: Array<{ id: TestPatternId; label: string; hint: string }> = [
  { id: 'square', label: 'Calibration Square', hint: 'Checks X/Y size & diagonals' },
  { id: 'cross', label: 'Crosshair & Ticks', hint: 'Checks axis alignment & zero' },
  { id: 'circles', label: 'Concentric Circles', hint: 'Checks backlash & smoothness' },
  { id: 'spiral', label: 'Spiral Test', hint: 'Continuous smooth motion' },
  { id: 'star', label: '5-Point Star', hint: 'Fast corner precision test' },
];

export const CncDesignTab: React.FC<CncDesignTabProps> = ({
  config,
  gcode,
  parsed,
  onChangeGcode,
  onSendToControl,
}) => {
  const [source, setSource] = useState<DesignSource>('text');
  const [textInput, setTextInput] = useState('ST. JOSEPH\nCNC');
  const [stackShape, setStackShape] = useState<StackShapeId>('box');
  const [stackSize, setStackSize] = useState(Math.min(22, Math.max(8, config.bedX - 12)));
  const [stackHeight, setStackHeight] = useState(4);
  const [layerHeight, setLayerHeight] = useState(0.5);
  const [pauseEachLayer, setPauseEachLayer] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [syncedJobs, setSyncedJobs] = useState<SyncedCncJob[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      void listSyncedJobs().then((jobs) => {
        if (active) setSyncedJobs(jobs);
      });
    };
    refresh();
    const unsub = subscribeSyncedJobs(refresh);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const handleGenerateText = () => {
    setErrorMessage('');
    const next = generateTextGcode(textInput, config);
    onChangeGcode(next, `Text: ${textInput.trim().replace(/\n/g, ' ') || 'AJ CNC'}`);
    setStatusMessage(`Generated text toolpath fitted inside ${config.bedX}×${config.bedY} mm.`);
  };

  const handleGeneratePattern = (id: TestPatternId, label: string) => {
    setErrorMessage('');
    const next = generateTestPatternGcode(id, config);
    onChangeGcode(next, label);
    setStatusMessage(`Loaded ${label} fitted to ${config.bedX}×${config.bedY} mm.`);
  };

  const handleGenerate3dPen = () => {
    setErrorMessage('');
    const next = generate3dPenStackGcode(
      stackShape,
      stackSize,
      stackHeight,
      layerHeight,
      pauseEachLayer,
      config
    );
    onChangeGcode(next, `3D Pen ${stackShape} (${stackSize}mm × ${stackHeight}mm)`);
    setStatusMessage(
      `Generated ${Math.max(1, Math.round(stackHeight / layerHeight))} stacked layers for optional 3D pen accessory.`
    );
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage('');
    setStatusMessage('');
    const text = await file.text();

    if (file.name.toLowerCase().endsWith('.svg')) {
      const result = convertSvgToGcode(text, config);
      if (result.error) {
        setErrorMessage(result.error);
      } else {
        onChangeGcode(result.gcode, file.name);
        setStatusMessage(`Converted ${result.count} SVG shape(s) from ${file.name} to G-code.`);
      }
    } else {
      onChangeGcode(text, file.name);
      setStatusMessage(`Loaded G-code file: ${file.name}.`);
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#1F2328]">Design or Load G-Code</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Make a quick job inside your {config.bedX}×{config.bedY}×{config.bedZ} mm bed, or open any `.gcode` / `.svg` file.
          </p>
        </div>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Upload className="w-4 h-4" aria-hidden="true" />
          <span>Open .gcode / .svg</span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".gcode,.nc,.gc,.txt,.svg"
          onChange={(e) => void handleFilePick(e)}
          className="hidden"
        />
      </div>

      {/* Generator mode tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
        {(
          [
            { id: 'text', label: 'Text Plotter', Icon: Type },
            { id: 'pattern', label: 'Test Shapes', Icon: Shapes },
            { id: 'svg', label: 'Import SVG', Icon: Upload },
            { id: '3d-pen', label: '3D Pen Accessory', Icon: Layers },
            { id: 'synced', label: syncedJobs.length > 0 ? `From 3D (${syncedJobs.length})` : 'From 3D', Icon: Box },
            { id: 'raw', label: 'Raw G-Code', Icon: FileCode },
          ] as Array<{ id: DesignSource; label: string; Icon: React.FC<{ className?: string }> }>
        ).map(({ id, label, Icon }) => {
          const active = source === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSource(id)}
              className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-white text-[#075985] shadow-xs'
                  : 'text-slate-600 hover:text-[#1F2328]'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {statusMessage && (
        <div className="rounded-xl bg-sky-50 border border-sky-200 px-4 py-3 text-sm text-[#0C4A6E]">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900">
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-4">
          {source === 'text' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="cnc-text-input" className="block text-sm font-semibold text-[#1F2328]">
                  Text to write (auto-scaled to fit your bed)
                </label>
                <textarea
                  id="cnc-text-input"
                  rows={3}
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="HELLO CNC"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono text-[#1F2328] focus:outline-none focus:ring-2 focus:ring-[#075985]"
                />
                <p className="text-xs text-slate-500">
                  Supports A–Z, 0–9, spaces, and basic symbols (- + . : / !), up to 4 lines.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleGenerateText}
                  className="min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg transition-colors whitespace-nowrap"
                >
                  Generate Text G-Code
                </button>
                <button
                  type="button"
                  onClick={onSendToControl}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-sm font-semibold text-[#075985] bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Preview &amp; Run</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {source === 'pattern' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#1F2328]">One-tap calibration &amp; test shapes</h3>
              <div className="divide-y divide-slate-100">
                {PATTERNS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleGeneratePattern(item.id, item.label)}
                    className="w-full min-h-[56px] py-3 flex items-center justify-between gap-4 text-left hover:bg-slate-50 px-2 rounded-lg transition-colors"
                  >
                    <div>
                      <div className="text-sm font-semibold text-[#1F2328]">{item.label}</div>
                      <div className="text-xs text-slate-500">{item.hint}</div>
                    </div>
                    <span className="text-xs font-semibold text-[#075985] whitespace-nowrap shrink-0">
                      Load →
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {source === 'svg' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <h3 className="text-sm font-bold text-[#1F2328]">Import a simple SVG drawing</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Pick any `.svg` containing lines, rectangles, circles, polygons, or paths (for example from Inkscape using <strong>Object to Path</strong>). It automatically scales and centers inside your <strong>{config.bedX}×{config.bedY} mm</strong> bed.
              </p>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg transition-colors"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>Choose .svg File</span>
              </button>
            </div>
          )}

          {source === '3d-pen' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-[#1F2328]">Optional 3D Pen Layer Generator</h3>
                <p className="text-xs text-slate-600 mt-1">
                  Simple hollow stacked walls for a mounted 3D printing pen. For complex 3D `.stl` parts, split them in your slicer and load `.gcode` here.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(['box', 'cylinder', 'pyramid'] as StackShapeId[]).map((shape) => (
                  <button
                    key={shape}
                    type="button"
                    onClick={() => setStackShape(shape)}
                    className={`min-h-[44px] px-3 py-2 text-xs font-semibold rounded-lg border transition-colors capitalize ${
                      stackShape === shape
                        ? 'bg-[#075985] text-white border-[#075985]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {shape}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-3">
                <label className="space-y-1 text-xs font-medium text-slate-700">
                  <span>Width (mm)</span>
                  <input
                    type="number"
                    min={4}
                    max={Math.max(10, Math.min(config.bedX, config.bedY) - 2)}
                    value={stackSize}
                    onChange={(e) => setStackSize(Number(e.target.value) || 10)}
                    className="w-full min-h-[42px] rounded-lg border border-slate-300 px-2.5 text-sm font-mono tabular-nums"
                  />
                </label>
                <label className="space-y-1 text-xs font-medium text-slate-700">
                  <span>Height (mm)</span>
                  <input
                    type="number"
                    min={0.5}
                    max={Math.max(2, config.bedZ - 2)}
                    step={0.5}
                    value={stackHeight}
                    onChange={(e) => setStackHeight(Number(e.target.value) || 2)}
                    className="w-full min-h-[42px] rounded-lg border border-slate-300 px-2.5 text-sm font-mono tabular-nums"
                  />
                </label>
                <label className="space-y-1 text-xs font-medium text-slate-700">
                  <span>Layer (mm)</span>
                  <input
                    type="number"
                    min={0.2}
                    max={1.5}
                    step={0.1}
                    value={layerHeight}
                    onChange={(e) => setLayerHeight(Number(e.target.value) || 0.5)}
                    className="w-full min-h-[42px] rounded-lg border border-slate-300 px-2.5 text-sm font-mono tabular-nums"
                  />
                </label>
              </div>
              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pauseEachLayer}
                  onChange={(e) => setPauseEachLayer(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-[#075985] focus:ring-[#075985]"
                />
                <span>Insert pause (`M0`) between layers so you can trigger the 3D pen button by hand (uncheck for relay/optocoupler auto-extrude).</span>
              </label>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleGenerate3dPen}
                  className="min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg transition-colors whitespace-nowrap"
                >
                  Generate Layer G-Code
                </button>
                <button
                  type="button"
                  onClick={onSendToControl}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-sm font-semibold text-[#075985] bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Preview &amp; Run</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {source === 'synced' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#1F2328]">Synced from St. Joseph 3D</h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Models synced from St. Joseph 3D appear here automatically (stored offline on your device).
                  </p>
                </div>
                <a
                  href="/st-joseph-3d"
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-semibold text-[#075985] bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg whitespace-nowrap"
                >
                  <span>Open St. Joseph 3D</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>

              {syncedJobs.length === 0 ? (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-600 leading-relaxed">
                  No synced files yet. Open <strong>St. Joseph 3D</strong>, build or import a `.STL`/`.OBJ`/`.GLTF` model, and tap <strong>Sync with CNC</strong>.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {syncedJobs.map((job) => (
                    <div key={job.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-sm font-semibold text-[#1F2328] truncate">{job.name}</div>
                        <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                          {job.widthMm}×{job.depthMm}×{job.heightMm} mm · {job.layerCount} layers
                          {job.supportsEnabled ? ' · pillar supports' : job.hasOverhang ? ' · overhang warning' : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onChangeGcode(job.gcode, job.name);
                            setStatusMessage(`Loaded "${job.name}" from St. Joseph 3D.`);
                            onSendToControl();
                          }}
                          className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg transition-colors whitespace-nowrap"
                        >
                          Load &amp; Run
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteSyncedJob(job.id)}
                          aria-label={`Remove ${job.name}`}
                          className="min-h-[38px] p-2 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {source === 'raw' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <p className="text-sm text-slate-600">
                Edit or paste your own GRBL-compatible G-code on the right. Every change updates the live preview and bed-fit check immediately.
              </p>
              <button
                type="button"
                onClick={onSendToControl}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg transition-colors"
              >
                <span>Open in Control Tab</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Live summary readout */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center bg-slate-50 border border-slate-200 rounded-2xl p-4">
            <div>
              <div className="text-[11px] text-slate-500">Moves</div>
              <div className="font-mono text-sm font-bold tabular-nums text-[#1F2328]">{parsed.segments.length}</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">Draw Path</div>
              <div className="font-mono text-sm font-bold tabular-nums text-[#1F2328]">{parsed.totalWorkMm.toFixed(1)} mm</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">Est. Time</div>
              <div className="font-mono text-sm font-bold tabular-nums text-[#1F2328]">{formatDuration(parsed.estimatedSeconds)}</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">Bed Fit</div>
              <div className={`font-mono text-sm font-bold ${parsed.exceedsBed ? 'text-amber-700' : 'text-[#075985]'}`}>
                {parsed.exceedsBed ? 'Too Big' : 'Fits'}
              </div>
            </div>
          </div>
          {parsed.warning && (
            <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
              {parsed.warning}
            </p>
          )}
        </div>

        {/* Raw G-code Editor */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-4 py-3 bg-slate-50 border-b border-slate-200">
            <span className="text-xs font-semibold text-slate-700">
              Active G-Code · {parsed.commandCount} commands
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => downloadTextFile('st-joseph-cnc-job.gcode', gcode)}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download</span>
              </button>
              <button
                type="button"
                onClick={onSendToControl}
                className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Control</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
          <textarea
            value={gcode}
            onChange={(e) => onChangeGcode(e.target.value)}
            rows={16}
            spellCheck={false}
            aria-label="G-code editor"
            className="w-full p-4 font-mono text-xs leading-relaxed text-[#1F2328] bg-white focus:outline-none resize-y"
          />
        </div>
      </div>
    </div>
  );
};
