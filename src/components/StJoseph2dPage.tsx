import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Circle,
  Copy,
  CornerDownRight,
  Download,
  Eraser,
  FilePlus2,
  Grid2x2,
  Layers,
  Minus,
  MousePointer,
  PenTool,
  Plus,
  Redo2,
  Square,
  Trash2,
  Type,
  Undo2,
  X,
} from 'lucide-react';
import { StandaloneAppIcon, StandaloneAppInstallButton } from './StandaloneAppInstall';
import { Canvas2D, Tool2D } from './cad2d/Canvas2D';
import {
  applyLineMetrics,
  CAD2D_COLORS,
  Cad2dItem,
  compute2dBounds,
  convertArcToAngleJoint,
  convertArcToLine,
  convertLineToAngleJoint,
  convertLineToArc,
  create2dId,
  exportItemsToGcode,
  exportItemsToSvg,
  findConnectedLineJoints,
  getLineMetrics,
  mergeLinesIntoAngle,
  parseSvgToCad2dItems,
  round2,
  splitAngleIntoLines,
  translateCad2dItem,
  translateLineStartTo,
} from '../utils/cad2dEngine';
import { saveSynced2dJob } from '../utils/cnc2dSync';
import { CncMachineConfig, DEFAULT_MACHINE_CONFIG, downloadTextFile } from '../utils/cncGrbl';

const PROJECT_STORAGE_KEY = 'aje_st_joseph_2d_project_v1';
const CNC_CONFIG_KEY = 'aje_cnc_config_v1';

interface BedSize {
  label: string;
  x: number;
  y: number;
}

const BED_PRESETS: BedSize[] = [
  { label: 'DVD-Drive 38×38', x: 38, y: 38 },
  { label: 'Mini 100×100', x: 100, y: 100 },
  { label: '3018 (300×180)', x: 300, y: 180 },
];

function loadInitialCncConfig(): CncMachineConfig {
  try {
    const raw = localStorage.getItem(CNC_CONFIG_KEY);
    if (!raw) return DEFAULT_MACHINE_CONFIG;
    return { ...DEFAULT_MACHINE_CONFIG, ...(JSON.parse(raw) as Partial<CncMachineConfig>) };
  } catch {
    return DEFAULT_MACHINE_CONFIG;
  }
}

function loadInitialProject(): { name: string; items: Cad2dItem[] } {
  try {
    const raw = localStorage.getItem(PROJECT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { name?: string; items?: Cad2dItem[] };
      if (Array.isArray(parsed.items)) {
        return { name: parsed.name || 'Drawing 1', items: parsed.items };
      }
    }
  } catch {
    // ignore
  }
  return { name: 'Drawing 1', items: [] };
}

function cloneItems(items: Cad2dItem[]): Cad2dItem[] {
  return items.map((i) => ({ ...i }));
}

export const StJoseph2dPage: React.FC = () => {
  const initialProject = useMemo(() => loadInitialProject(), []);
  const cncConfig = useMemo(() => loadInitialCncConfig(), []);

  const [projectName, setProjectName] = useState(initialProject.name);
  const [items, setItems] = useState<Cad2dItem[]>(initialProject.items);
  const [historyPast, setHistoryPast] = useState<Cad2dItem[][]>([]);
  const [historyFuture, setHistoryFuture] = useState<Cad2dItem[][]>([]);

  const [tool, setTool] = useState<Tool2D>('line');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [snapMm, setSnapMm] = useState<number>(1);
  const [bed, setBed] = useState<BedSize>(() => {
    const matched = BED_PRESETS.find((b) => b.x === cncConfig.bedX && b.y === cncConfig.bedY);
    return (
      matched ?? {
        label: `CNC Bed ${cncConfig.bedX}×${cncConfig.bedY}`,
        x: cncConfig.bedX,
        y: cncConfig.bedY,
      }
    );
  });

  // Sync / Export modal
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [multiPassThickness, setMultiPassThickness] = useState(true);
  const [toolTipMm, setToolTipMm] = useState(0.6);
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncDone, setSyncDone] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error' | 'info'; text: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify({ name: projectName, items }));
    } catch {
      // ignore
    }
  }, [projectName, items]);

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedId) ?? null,
    [items, selectedId]
  );

  const bounds = useMemo(() => compute2dBounds(items), [items]);

  const handleChangeItems = (next: Cad2dItem[], commitHistory = true) => {
    if (commitHistory) {
      setHistoryPast((p) => [...p.slice(-24), cloneItems(items)]);
      setHistoryFuture([]);
    }
    setItems(next);
    setSyncDone(false);
  };

  const handleUndo = () => {
    if (historyPast.length === 0) return;
    const prev = historyPast[historyPast.length - 1];
    setHistoryPast((p) => p.slice(0, -1));
    setHistoryFuture((f) => [cloneItems(items), ...f.slice(0, 24)]);
    setItems(prev);
    if (selectedId && !prev.some((x) => x.id === selectedId)) setSelectedId(null);
    setSyncDone(false);
  };

  const handleRedo = () => {
    if (historyFuture.length === 0) return;
    const next = historyFuture[0];
    setHistoryFuture((f) => f.slice(1));
    setHistoryPast((p) => [...p.slice(-24), cloneItems(items)]);
    setItems(next);
    setSyncDone(false);
  };

  const updateSelected = (updater: (cur: Cad2dItem) => Cad2dItem) => {
    if (!selectedId) return;
    setItems((prev) => prev.map((it) => (it.id === selectedId ? updater(it) : it)));
    setSyncDone(false);
  };

  const replaceSelectedWithJoint = (otherLineId: string, vertex: { x: number; y: number }, jointStyle: 'angle' | 'curve') => {
    if (!selectedItem || selectedItem.type !== 'line') return;
    const other = items.find((i): i is Extract<Cad2dItem, { type: 'line' }> => i.id === otherLineId && i.type === 'line');
    if (!other) return;
    const jointItem = mergeLinesIntoAngle(selectedItem, other, vertex, jointStyle);
    const next = items.filter((i) => i.id !== selectedItem.id && i.id !== other.id).concat(jointItem);
    handleChangeItems(next, true);
    setSelectedId(jointItem.id);
    setTool('select');
  };

  const handleSplitAngleToLines = () => {
    if (!selectedItem || selectedItem.type !== 'angle') return;
    const [l1, l2] = splitAngleIntoLines(selectedItem);
    const next = items.flatMap((it) => (it.id === selectedItem.id ? [l1, l2] : [it]));
    handleChangeItems(next, true);
    setSelectedId(l1.id);
  };

  const handleNewBlank = () => {
    if (items.length > 0) {
      setHistoryPast((p) => [...p.slice(-24), cloneItems(items)]);
      setHistoryFuture([]);
    }
    setItems([]);
    setSelectedId(null);
    setProjectName('Drawing 1');
    setSyncDone(false);
    setNotice({ kind: 'info', text: 'Started a clean blank 2D canvas.' });
  };

  const handleImportSvgFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = parseSvgToCad2dItems(text, bed.x, bed.y);
      if (res.error) {
        setNotice({ kind: 'error', text: res.error });
      } else {
        handleChangeItems([...items, ...res.items], true);
        setSelectedId(res.items[0]?.id ?? null);
        setNotice({
          kind: 'ok',
          text: `Imported ${res.items.length} shapes from ${file.name}. Tap any line or circle to tweak or drag it.`,
        });
      }
    } catch {
      setNotice({ kind: 'error', text: 'Could not read that file.' });
    }
    e.target.value = '';
  };

  const handleDownloadSvg = () => {
    if (items.length === 0) {
      setNotice({ kind: 'error', text: 'Draw or import something first before exporting .SVG.' });
      return;
    }
    const safe = projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'drawing-2d';
    downloadTextFile(`${safe}.svg`, exportItemsToSvg(items, bed.x, bed.y));
    setNotice({ kind: 'ok', text: `Downloaded ${safe}.svg (${bed.x}×${bed.y} mm).` });
  };

  const handleDownloadGcode = () => {
    if (items.length === 0) {
      setNotice({ kind: 'error', text: 'Draw or import something first before downloading .GCODE.' });
      return;
    }
    const safe = projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'drawing-2d';
    const gcode = exportItemsToGcode(
      items,
      { ...cncConfig, bedX: bed.x, bedY: bed.y },
      projectName,
      multiPassThickness,
      toolTipMm
    );
    downloadTextFile(`${safe}.gcode`, gcode);
    setNotice({ kind: 'ok', text: `Downloaded ${safe}.gcode for St. Joseph CNC.` });
  };

  const handleSyncToCnc = async () => {
    if (items.length === 0) {
      setNotice({ kind: 'error', text: 'Draw something on the canvas first before syncing to CNC.' });
      return;
    }
    setSyncBusy(true);
    try {
      const gcode = exportItemsToGcode(
        items,
        { ...cncConfig, bedX: bed.x, bedY: bed.y },
        projectName,
        multiPassThickness,
        toolTipMm
      );
      const svg = exportItemsToSvg(items, bed.x, bed.y);
      await saveSynced2dJob({
        id: `d2d_${Date.now().toString(36)}`,
        name: projectName.trim() || 'Drawing 1',
        gcode,
        svg,
        source: 'st-joseph-2d',
        widthMm: bounds.widthMm,
        heightMm: bounds.heightMm,
        itemCount: items.length,
        multiPassThickness,
        updatedAt: Date.now(),
      });
      setSyncDone(true);
      setNotice({ kind: 'ok', text: `Synced "${projectName}" to St. Joseph CNC (From 2D tab).` });
    } catch {
      setNotice({ kind: 'error', text: 'Sync failed locally. Try downloading .gcode instead.' });
    } finally {
      setSyncBusy(false);
    }
  };

  const handleDuplicateSelected = () => {
    if (!selectedItem) return;
    const shifted = translateCad2dItem(selectedItem, 3, 3);
    const copy: Cad2dItem = {
      ...shifted,
      id: create2dId(selectedItem.type),
    };
    handleChangeItems([...items, copy], true);
    setSelectedId(copy.id);
  };

  const handleDeleteSelected = () => {
    if (!selectedItem) return;
    handleChangeItems(
      items.filter((i) => i.id !== selectedItem.id),
      true
    );
    setSelectedId(null);
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex flex-col bg-[#F1F5F9] text-[#1F2328]">
      <input
        ref={fileInputRef}
        type="file"
        accept=".svg"
        onChange={(e) => void handleImportSvgFile(e)}
        className="hidden"
      />

      {/* Top Workspace Document Bar */}
      <div className="bg-white border-b border-slate-200 px-3 sm:px-5 py-2">
        <div className="max-w-[1360px] mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="hidden sm:block shrink-0">
              <StandaloneAppIcon app="2d" size="sm" />
            </div>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              aria-label="Drawing name"
              className="text-sm sm:text-base font-bold text-[#1F2328] bg-transparent border-b border-transparent hover:border-slate-300 focus:border-[#075985] focus:outline-none truncate max-w-[150px] sm:max-w-[220px]"
            />
            <div className="flex items-center gap-0.5 pl-1.5 border-l border-slate-200">
              <button
                type="button"
                onClick={handleUndo}
                disabled={historyPast.length === 0}
                title="Undo"
                aria-label="Undo"
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-600 disabled:opacity-30"
              >
                <Undo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={historyFuture.length === 0}
                title="Redo"
                aria-label="Redo"
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-600 disabled:opacity-30"
              >
                <Redo2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleNewBlank}
              className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Blank</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1.5 text-xs font-semibold text-[#075985] bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg whitespace-nowrap"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">+ File</span>
            </button>
            <button
              type="button"
              onClick={() => setSyncModalOpen(true)}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Sync CNC</span>
            </button>
            <div className="hidden lg:block">
              <StandaloneAppInstallButton app="2d" isActiveRoute />
            </div>
          </div>
        </div>
      </div>

      {/* Circuit-Style Component & Drawing Toolbar */}
      <div className="bg-[#F8FAFC] border-b border-slate-200 px-3 py-1.5 overflow-x-auto">
        <div className="max-w-[1360px] mx-auto flex items-center justify-between gap-2 min-w-max">
          <div className="flex items-center gap-1">
            <ToolButton icon={<MousePointer className="w-4 h-4" />} label="Select / Move" active={tool === 'select'} onClick={() => setTool('select')} />
            <span className="w-px h-7 bg-slate-300 mx-0.5" />
            <ToolButton icon={<Minus className="w-4 h-4 -rotate-45" />} label="Line" active={tool === 'line'} onClick={() => { setTool('line'); setSelectedId(null); }} />
            <ToolButton icon={<CornerDownRight className="w-4 h-4" />} label="Angle" active={tool === 'angle'} onClick={() => { setTool('angle'); setSelectedId(null); }} />
            <ToolButton icon={<PenTool className="w-4 h-4" />} label="Arc Curve" active={tool === 'arc'} onClick={() => { setTool('arc'); setSelectedId(null); }} />
            <ToolButton icon={<Square className="w-4 h-4" />} label="Box" active={tool === 'rect'} onClick={() => { setTool('rect'); setSelectedId(null); }} />
            <ToolButton icon={<Circle className="w-4 h-4" />} label="Circle" active={tool === 'circle'} onClick={() => { setTool('circle'); setSelectedId(null); }} />
            <ToolButton icon={<Type className="w-4 h-4" />} label="Text" active={tool === 'text'} onClick={() => { setTool('text'); setSelectedId(null); }} />
            <span className="w-px h-7 bg-slate-300 mx-0.5" />
            <ToolButton icon={<Eraser className="w-4 h-4 text-red-700" />} label="Erase" active={tool === 'erase'} onClick={() => { setTool('erase'); setSelectedId(null); }} />
          </div>

          <div className="flex items-center gap-1.5 pl-2">
            <button
              type="button"
              onClick={() => setSnapMm(snapMm === 1 ? 0.5 : snapMm === 0.5 ? 2 : snapMm === 2 ? 0 : 1)}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 whitespace-nowrap"
            >
              <Grid2x2 className="w-3.5 h-3.5 text-[#075985]" />
              <span>{snapMm === 0 ? 'Snap Off' : `Snap ${snapMm}mm`}</span>
            </button>
            <select
              value={`${bed.x}x${bed.y}`}
              aria-label="Bed size"
              onChange={(e) => {
                const found = BED_PRESETS.find((b) => `${b.x}x${b.y}` === e.target.value);
                if (found) setBed(found);
              }}
              className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-700"
            >
              {BED_PRESETS.map((b) => (
                <option key={b.label} value={`${b.x}x${b.y}`}>
                  {b.label}
                </option>
              ))}
              {!BED_PRESETS.some((b) => b.x === bed.x && b.y === bed.y) && (
                <option value={`${bed.x}x${bed.y}`}>{bed.label}</option>
              )}
            </select>
          </div>
        </div>
      </div>

      {notice && (
        <div
          className={`px-4 py-1.5 text-xs font-medium border-b flex items-center justify-between gap-2 ${
            notice.kind === 'error'
              ? 'bg-red-50 text-red-900 border-red-200'
              : notice.kind === 'ok'
                ? 'bg-sky-50 text-[#075985] border-sky-200'
                : 'bg-slate-100 text-slate-700 border-slate-200'
          }`}
        >
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} className="text-xs font-bold underline shrink-0">
            Hide
          </button>
        </div>
      )}

      {/* Main Drafting Viewport + Click-Only Popover Inspector */}
      <div className="relative flex-1 min-h-[480px] flex flex-col">
        <div className="relative flex-1">
          <Canvas2D
            bedX={bed.x}
            bedY={bed.y}
            tool={tool}
            items={items}
            selectedId={selectedId}
            snapMm={snapMm}
            onSelect={setSelectedId}
            onChangeItems={handleChangeItems}
            onFinishStroke={(next) => {
              setHistoryPast((p) => [...p.slice(-24), cloneItems(next)]);
              setHistoryFuture([]);
            }}
          />

          {/* Circuit-Simulator Click Popup: Appears ONLY when user clicks a drawn component */}
          {selectedItem && (
            <div className="fixed sm:absolute bottom-3 left-3 right-3 sm:left-auto sm:right-4 sm:top-4 sm:bottom-auto z-30 sm:w-[276px] bg-white border border-slate-300 rounded-xl shadow-xl overflow-hidden">
              <div className="px-3.5 py-2 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#1F2328] capitalize">
                  Edit {selectedItem.type === 'arc' ? 'Arc Curve' : selectedItem.type === 'rect' ? 'Box' : selectedItem.type === 'angle' ? (selectedItem.jointStyle === 'curve' ? 'Curve Joint' : 'Angle Joint') : selectedItem.type}
                </span>
                <div className="flex items-center gap-1">
                  {tool !== 'select' && (
                    <button
                      type="button"
                      onClick={() => setTool('select')}
                      title="Drag & move on canvas"
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-[#075985] bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-md whitespace-nowrap"
                    >
                      <MousePointer className="w-3 h-3" />
                      <span>Move</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleDuplicateSelected}
                    title="Duplicate"
                    aria-label="Duplicate selected"
                    className="p-1.5 text-slate-500 hover:text-[#075985] rounded"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteSelected}
                    title="Delete"
                    aria-label="Delete selected"
                    className="p-1.5 text-slate-500 hover:text-red-700 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    title="Done"
                    aria-label="Close inspector"
                    className="p-1.5 text-slate-500 hover:text-slate-900 rounded"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-3.5 space-y-2.5 max-h-[42vh] sm:max-h-[65vh] overflow-y-auto text-xs">
                {selectedItem.type === 'line' &&
                  (() => {
                    const m = getLineMetrics(selectedItem);
                    const joints = findConnectedLineJoints(items, selectedItem.id);
                    return (
                      <div className="space-y-2.5">
                        <div className="space-y-1">
                          <span className="block text-[11px] font-semibold text-slate-600">Segment / Joint Style</span>
                          <div className="grid grid-cols-3 gap-1 bg-slate-100 p-0.5 rounded-lg">
                            <button
                              type="button"
                              className="py-1.5 rounded-md text-[11px] font-semibold bg-white text-[#075985] shadow-xs"
                            >
                              Line
                            </button>
                            <button
                              type="button"
                              onClick={() => updateSelected((cur) => (cur.type === 'line' ? convertLineToAngleJoint(cur, 'angle') : cur))}
                              className="py-1.5 rounded-md text-[11px] font-semibold text-slate-600 hover:text-[#1F2328]"
                            >
                              Angle Joint
                            </button>
                            <button
                              type="button"
                              onClick={() => updateSelected((cur) => (cur.type === 'line' ? convertLineToArc(cur) : cur))}
                              className="py-1.5 rounded-md text-[11px] font-semibold text-slate-600 hover:text-[#1F2328]"
                            >
                              Curve
                            </button>
                          </div>
                        </div>

                        {joints.length > 0 && (
                          <div className="rounded-lg border border-sky-200 bg-sky-50/70 p-2 space-y-1.5">
                            <span className="block text-[11px] font-semibold text-[#075985]">
                              Line Joint at {joints[0].endpoint === 'start' ? 'Start' : 'End'} ({joints[0].bendAngleDeg}°)
                            </span>
                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                onClick={() => replaceSelectedWithJoint(joints[0].otherLineId, joints[0].vertex, 'angle')}
                                className="py-1.5 px-2 rounded-md text-[11px] font-semibold bg-white border border-sky-300 text-[#075985] hover:bg-sky-100"
                              >
                                Joint: Angle
                              </button>
                              <button
                                type="button"
                                onClick={() => replaceSelectedWithJoint(joints[0].otherLineId, joints[0].vertex, 'curve')}
                                className="py-1.5 px-2 rounded-md text-[11px] font-semibold bg-white border border-sky-300 text-[#075985] hover:bg-sky-100"
                              >
                                Joint: Curve
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-2">
                          <NumField
                            label="Length (mm)"
                            value={m.length}
                            min={0.5}
                            max={400}
                            step={0.5}
                            onChange={(len) => updateSelected((cur) => (cur.type === 'line' ? applyLineMetrics(cur, len, m.angleDeg) : cur))}
                          />
                          <NumField
                            label="Angle (°)"
                            value={m.angleDeg}
                            min={-180}
                            max={180}
                            step={5}
                            onChange={(ang) => updateSelected((cur) => (cur.type === 'line' ? applyLineMetrics(cur, m.length, ang) : cur))}
                          />
                          <NumField
                            label="Move X (mm)"
                            value={selectedItem.x1}
                            min={-50}
                            max={400}
                            step={0.5}
                            onChange={(x1) => updateSelected((cur) => (cur.type === 'line' ? translateLineStartTo(cur, x1, cur.y1) : cur))}
                          />
                          <NumField
                            label="Move Y (mm)"
                            value={selectedItem.y1}
                            min={-50}
                            max={400}
                            step={0.5}
                            onChange={(y1) => updateSelected((cur) => (cur.type === 'line' ? translateLineStartTo(cur, cur.x1, y1) : cur))}
                          />
                        </div>
                      </div>
                    );
                  })()}

                {selectedItem.type === 'angle' && (
                  <div className="space-y-2.5">
                    <div className="space-y-1">
                      <span className="block text-[11px] font-semibold text-slate-600">Joint Type (Angle or Curve)</span>
                      <div className="grid grid-cols-2 gap-1 bg-slate-100 p-0.5 rounded-lg">
                        <button
                          type="button"
                          onClick={() =>
                            updateSelected((cur) => (cur.type === 'angle' ? { ...cur, jointStyle: 'angle' } : cur))
                          }
                          className={`py-1.5 rounded-md text-[11px] font-semibold transition-colors ${
                            selectedItem.jointStyle !== 'curve'
                              ? 'bg-white text-[#075985] shadow-xs'
                              : 'text-slate-600 hover:text-[#1F2328]'
                          }`}
                        >
                          Angle
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateSelected((cur) =>
                              cur.type === 'angle'
                                ? { ...cur, jointStyle: 'curve', jointRadius: cur.jointRadius ?? 3 }
                                : cur
                            )
                          }
                          className={`py-1.5 rounded-md text-[11px] font-semibold transition-colors ${
                            selectedItem.jointStyle === 'curve'
                              ? 'bg-white text-[#075985] shadow-xs'
                              : 'text-slate-600 hover:text-[#1F2328]'
                          }`}
                        >
                          Curve
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <NumField
                        label="Bend Angle (°)"
                        value={selectedItem.bendAngleDeg}
                        min={-180}
                        max={180}
                        step={5}
                        onChange={(bendAngleDeg) => updateSelected((cur) => (cur.type === 'angle' ? { ...cur, bendAngleDeg } : cur))}
                      />
                      {selectedItem.jointStyle === 'curve' ? (
                        <NumField
                          label="Curve Radius (mm)"
                          value={selectedItem.jointRadius ?? 3}
                          min={0.5}
                          max={60}
                          step={0.5}
                          onChange={(jointRadius) => updateSelected((cur) => (cur.type === 'angle' ? { ...cur, jointRadius } : cur))}
                        />
                      ) : (
                        <NumField
                          label="Rotate (°)"
                          value={selectedItem.rotDeg}
                          min={-180}
                          max={180}
                          step={5}
                          onChange={(rotDeg) => updateSelected((cur) => (cur.type === 'angle' ? { ...cur, rotDeg } : cur))}
                        />
                      )}
                      {selectedItem.jointStyle === 'curve' && (
                        <NumField
                          label="Rotate (°)"
                          value={selectedItem.rotDeg}
                          min={-180}
                          max={180}
                          step={5}
                          onChange={(rotDeg) => updateSelected((cur) => (cur.type === 'angle' ? { ...cur, rotDeg } : cur))}
                        />
                      )}
                      <NumField
                        label="Side 1 (mm)"
                        value={selectedItem.arm1}
                        min={1}
                        max={300}
                        step={0.5}
                        onChange={(arm1) => updateSelected((cur) => (cur.type === 'angle' ? { ...cur, arm1 } : cur))}
                      />
                      <NumField
                        label="Side 2 (mm)"
                        value={selectedItem.arm2}
                        min={1}
                        max={300}
                        step={0.5}
                        onChange={(arm2) => updateSelected((cur) => (cur.type === 'angle' ? { ...cur, arm2 } : cur))}
                      />
                      <NumField
                        label="Move X (mm)"
                        value={selectedItem.vx}
                        min={-50}
                        max={400}
                        step={0.5}
                        onChange={(vx) => updateSelected((cur) => (cur.type === 'angle' ? { ...cur, vx } : cur))}
                      />
                      <NumField
                        label="Move Y (mm)"
                        value={selectedItem.vy}
                        min={-50}
                        max={400}
                        step={0.5}
                        onChange={(vy) => updateSelected((cur) => (cur.type === 'angle' ? { ...cur, vy } : cur))}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleSplitAngleToLines}
                      className="w-full py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-[11px] font-semibold text-slate-700"
                    >
                      Separate into 2 Lines
                    </button>
                  </div>
                )}

                {selectedItem.type === 'arc' && (
                  <div className="space-y-2.5">
                    <div className="space-y-1">
                      <span className="block text-[11px] font-semibold text-slate-600">Segment / Joint Style</span>
                      <div className="grid grid-cols-3 gap-1 bg-slate-100 p-0.5 rounded-lg">
                        <button
                          type="button"
                          onClick={() => updateSelected((cur) => (cur.type === 'arc' ? convertArcToLine(cur) : cur))}
                          className="py-1.5 rounded-md text-[11px] font-semibold text-slate-600 hover:text-[#1F2328]"
                        >
                          Line
                        </button>
                        <button
                          type="button"
                          onClick={() => updateSelected((cur) => (cur.type === 'arc' ? convertArcToAngleJoint(cur, 'angle') : cur))}
                          className="py-1.5 rounded-md text-[11px] font-semibold text-slate-600 hover:text-[#1F2328]"
                        >
                          Angle Joint
                        </button>
                        <button
                          type="button"
                          className="py-1.5 rounded-md text-[11px] font-semibold bg-white text-[#075985] shadow-xs"
                        >
                          Curve
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <NumField
                        label="Curve Bulge (mm)"
                        value={selectedItem.bulge}
                        min={-150}
                        max={150}
                        step={0.5}
                        onChange={(bulge) => updateSelected((cur) => (cur.type === 'arc' ? { ...cur, bulge } : cur))}
                      />
                      <div className="flex items-end pb-1 text-[11px] text-slate-500">
                        Or drag amber dot
                      </div>
                      <NumField
                        label="Move X (mm)"
                        value={selectedItem.x1}
                        min={-50}
                        max={400}
                        step={0.5}
                        onChange={(x1) => updateSelected((cur) => (cur.type === 'arc' ? translateCad2dItem(cur, x1 - cur.x1, 0) : cur))}
                      />
                      <NumField
                        label="Move Y (mm)"
                        value={selectedItem.y1}
                        min={-50}
                        max={400}
                        step={0.5}
                        onChange={(y1) => updateSelected((cur) => (cur.type === 'arc' ? translateCad2dItem(cur, 0, y1 - cur.y1) : cur))}
                      />
                    </div>
                  </div>
                )}

                {selectedItem.type === 'rect' && (
                  <div className="grid grid-cols-2 gap-2">
                    <NumField
                      label="Width (mm)"
                      value={selectedItem.w}
                      min={1}
                      max={400}
                      step={0.5}
                      onChange={(w) => updateSelected((cur) => (cur.type === 'rect' ? { ...cur, w } : cur))}
                    />
                    <NumField
                      label="Height (mm)"
                      value={selectedItem.h}
                      min={1}
                      max={400}
                      step={0.5}
                      onChange={(h) => updateSelected((cur) => (cur.type === 'rect' ? { ...cur, h } : cur))}
                    />
                    <NumField
                      label="Rotate (°)"
                      value={selectedItem.rotDeg}
                      min={-180}
                      max={180}
                      step={5}
                      onChange={(rotDeg) => updateSelected((cur) => (cur.type === 'rect' ? { ...cur, rotDeg } : cur))}
                    />
                    <NumField
                      label="Corner R (mm)"
                      value={selectedItem.cornerRadius}
                      min={0}
                      max={40}
                      step={0.5}
                      onChange={(cornerRadius) => updateSelected((cur) => (cur.type === 'rect' ? { ...cur, cornerRadius } : cur))}
                    />
                  </div>
                )}

                {selectedItem.type === 'circle' && (
                  <div className="grid grid-cols-2 gap-2">
                    <NumField
                      label="Diameter (mm)"
                      value={round2(selectedItem.r * 2)}
                      min={1}
                      max={400}
                      step={0.5}
                      onChange={(d) => updateSelected((cur) => (cur.type === 'circle' ? { ...cur, r: round2(d / 2) } : cur))}
                    />
                    <NumField
                      label="Radius (mm)"
                      value={selectedItem.r}
                      min={0.5}
                      max={200}
                      step={0.5}
                      onChange={(r) => updateSelected((cur) => (cur.type === 'circle' ? { ...cur, r } : cur))}
                    />
                  </div>
                )}

                {selectedItem.type === 'text' && (
                  <div className="space-y-2">
                    <label className="block space-y-1 text-[11px] font-semibold text-slate-600">
                      <span>Text</span>
                      <input
                        type="text"
                        value={selectedItem.text}
                        maxLength={24}
                        onChange={(e) => updateSelected((cur) => (cur.type === 'text' ? { ...cur, text: e.target.value } : cur))}
                        className="w-full min-h-[36px] rounded-lg border border-slate-300 px-2.5 text-xs font-mono text-[#1F2328]"
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <NumField
                        label="Height (mm)"
                        value={selectedItem.sizeMm}
                        min={2}
                        max={60}
                        step={0.5}
                        onChange={(sizeMm) => updateSelected((cur) => (cur.type === 'text' ? { ...cur, sizeMm } : cur))}
                      />
                      <NumField
                        label="Angle (°)"
                        value={selectedItem.rotDeg}
                        min={-180}
                        max={180}
                        step={5}
                        onChange={(rotDeg) => updateSelected((cur) => (cur.type === 'text' ? { ...cur, rotDeg } : cur))}
                      />
                    </div>
                  </div>
                )}

                {/* Shared Thickness & Color controls */}
                <div className="pt-2 border-t border-slate-200 space-y-2">
                  <NumField
                    label="Thickness (mm)"
                    value={selectedItem.thickness}
                    min={0.3}
                    max={6}
                    step={0.2}
                    onChange={(thickness) => updateSelected((cur) => ({ ...cur, thickness }))}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-600">Color</span>
                    <div className="flex items-center gap-1.5">
                      {CAD2D_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => updateSelected((cur) => ({ ...cur, color: c }))}
                          aria-label={`Color ${c}`}
                          className={`w-5 h-5 rounded-full border ${
                            selectedItem.color === c ? 'border-slate-900 scale-115 ring-2 ring-slate-300' : 'border-slate-300'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Quiet Footer Strip */}
        <div className="bg-white border-t border-slate-200 px-4 py-2">
          <div className="max-w-[1360px] mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <div className="flex items-center gap-3 font-mono tabular-nums">
              <span>Parts: {items.length}</span>
              <span>·</span>
              <span>Size: {bounds.widthMm}×{bounds.heightMm} mm</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadSvg}
                className="inline-flex items-center gap-1 min-h-[34px] px-3 py-1 font-semibold border border-slate-300 bg-white hover:bg-slate-50 rounded-lg text-slate-700"
              >
                <Download className="w-3.5 h-3.5" />
                <span>.SVG</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadGcode}
                className="inline-flex items-center gap-1 min-h-[34px] px-3 py-1 font-semibold border border-slate-300 bg-white hover:bg-slate-50 rounded-lg text-slate-700"
              >
                <Download className="w-3.5 h-3.5" />
                <span>.GCODE</span>
              </button>
              <button
                type="button"
                onClick={() => setSyncModalOpen(true)}
                className="inline-flex items-center gap-1 min-h-[34px] px-3 py-1 font-semibold bg-[#075985] hover:bg-[#0C4A6E] text-white rounded-lg"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Sync with CNC</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Sync with CNC Modal */}
      {syncModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4" role="dialog" aria-modal="true" aria-label="Sync with St. Joseph CNC">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#F8FAFC] border-b border-slate-200">
              <div>
                <h2 className="text-sm font-bold text-[#1F2328]">Send Drawing to St. Joseph CNC</h2>
                <p className="text-[11px] text-slate-500">Saves offline right to the &quot;From 2D&quot; tab in St. Joseph CNC</p>
              </div>
              <button type="button" onClick={() => setSyncModalOpen(false)} className="p-1.5 hover:bg-slate-200 rounded-md">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 border border-slate-200 rounded-xl p-3">
                <div>
                  <div className="text-[11px] text-slate-500">Parts</div>
                  <div className="font-mono text-sm font-bold tabular-nums">{items.length}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Drawing</div>
                  <div className="font-mono text-sm font-bold tabular-nums">{bounds.widthMm}×{bounds.heightMm}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Bed</div>
                  <div className="font-mono text-sm font-bold tabular-nums">{bed.x}×{bed.y}</div>
                </div>
              </div>

              <div className="space-y-2.5 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                <label className="flex items-start gap-2 cursor-pointer text-slate-700">
                  <input
                    type="checkbox"
                    checked={multiPassThickness}
                    onChange={(e) => setMultiPassThickness(e.target.checked)}
                    className="mt-0.5 rounded text-[#075985]"
                  />
                  <span>
                    <strong>Thicker lines make parallel passes</strong> (great for thick marker lines; uncheck for single-line pen/blade)
                  </span>
                </label>

                {multiPassThickness && (
                  <NumField
                    label="Pen / Tip Width (mm)"
                    value={toolTipMm}
                    min={0.2}
                    max={2}
                    step={0.1}
                    onChange={setToolTipMm}
                  />
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleSyncToCnc()}
                  disabled={syncBusy}
                  className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 px-4 text-sm font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg"
                >
                  {syncDone ? <Check className="w-4 h-4" /> : <Layers className="w-4 h-4" />}
                  <span>{syncBusy ? 'Syncing…' : syncDone ? 'Synced!' : 'Sync with CNC'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadGcode}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-3 text-xs font-semibold border border-slate-300 bg-white hover:bg-slate-50 rounded-lg"
                >
                  <Download className="w-4 h-4" />
                  <span>.gcode</span>
                </button>
              </div>

              {syncDone && (
                <a
                  href="/st-joseph-cnc"
                  className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 rounded-lg bg-sky-50 border border-sky-200 text-xs font-semibold text-[#075985] hover:bg-sky-100"
                >
                  <span>Open St. Joseph CNC to Run It</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function ToolButton({
  icon,
  label,
  active,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-[40px] px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
        active
          ? 'bg-[#075985] text-white shadow-xs'
          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

function NumField({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block space-y-1 text-[11px] font-semibold text-slate-600">
      <span className="block truncate">{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => {
          const raw = Number(e.target.value);
          if (Number.isFinite(raw)) onChange(Math.max(min, Math.min(max, raw)));
        }}
        className="w-full min-h-[34px] rounded-lg border border-slate-300 bg-white px-2 text-xs font-mono tabular-nums text-[#1F2328] focus:outline-none focus:ring-1 focus:ring-[#075985]"
      />
    </label>
  );
}
