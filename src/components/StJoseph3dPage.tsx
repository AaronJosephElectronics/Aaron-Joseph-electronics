import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Box,
  Check,
  ChevronDown,
  ChevronUp,
  Circle,
  Copy,
  Download,
  Eye,
  EyeOff,
  FilePlus2,
  Hexagon,
  Layers,
  PenTool,
  RefreshCw,
  RotateCcw,
  Scissors,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { StandaloneAppIcon, StandaloneAppInstallButton } from './StandaloneAppInstall';
import { CadViewport3D, CadViewportHandle, CameraPreset } from './cad3d/CadViewport3D';
import { SketchPad2D } from './cad3d/SketchPad2D';
import {
  analyzeOverhangs,
  CAD_COLORS,
  CadFeature,
  CadFeatureKind,
  computeFeaturesBounds,
  createFeatureId,
  deleteImportedGeometry,
  exportFeaturesToStlBlob,
  getStarterTemplates,
  importCadModelFile,
  makeDefaultFeature,
  sliceFeaturesToGcode,
  triggerBlobDownload,
} from '../utils/cad3dEngine';
import { saveSyncedJob } from '../utils/cnc3dSync';
import { formatDuration } from '../utils/cncGrbl';

type MobileTab = 'view' | 'features' | 'edit' | 'sync';

const PROJECT_STORAGE_KEY = 'aje_st_joseph_3d_project_v1';
const CNC_CONFIG_KEY = 'aje_cnc_config_v1';

interface BedSize {
  label: string;
  x: number;
  y: number;
  z: number;
}

const BED_PRESETS: BedSize[] = [
  { label: 'DVD-Drive 38×38', x: 38, y: 38, z: 38 },
  { label: 'Mini 100×100', x: 100, y: 100, z: 60 },
  { label: '3018 (300×180)', x: 300, y: 180, z: 45 },
];

function loadInitialBed(): BedSize {
  try {
    const raw = localStorage.getItem(CNC_CONFIG_KEY);
    if (!raw) return BED_PRESETS[0];
    const parsed = JSON.parse(raw) as { bedX?: number; bedY?: number; bedZ?: number };
    if (parsed.bedX && parsed.bedY && parsed.bedZ) {
      return {
        label: `CNC Bed ${parsed.bedX}×${parsed.bedY}`,
        x: Number(parsed.bedX),
        y: Number(parsed.bedY),
        z: Number(parsed.bedZ),
      };
    }
  } catch {
    // ignore storage errors
  }
  return BED_PRESETS[0];
}

function loadInitialProject(): { name: string; features: CadFeature[] } {
  try {
    const raw = localStorage.getItem(PROJECT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { name?: string; features?: CadFeature[] };
      if (Array.isArray(parsed.features) && parsed.features.length > 0) {
        // Skip imported meshes whose in-memory geometry cannot persist across reloads
        const usable = parsed.features.filter((f) => f.kind !== 'imported');
        if (usable.length > 0) {
          return { name: parsed.name || 'My 3D Part', features: usable };
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  const starter = getStarterTemplates()[0];
  return { name: starter.label, features: starter.features };
}

export const StJoseph3dPage: React.FC = () => {
  const initialProject = useMemo(() => loadInitialProject(), []);
  const [projectName, setProjectName] = useState(initialProject.name);
  const [features, setFeatures] = useState<CadFeature[]>(initialProject.features);
  const [selectedId, setSelectedId] = useState<string | null>(initialProject.features[0]?.id ?? null);

  const [bed, setBed] = useState<BedSize>(loadInitialBed);
  const [mobileTab, setMobileTab] = useState<MobileTab>('view');
  const [dockExpanded, setDockExpanded] = useState(true);
  const [templateMenuOpen, setTemplateMenuOpen] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);

  // Slicer & preview controls
  const [showSlicePreview, setShowSlicePreview] = useState(false);
  const [showOverhangs, setShowOverhangs] = useState(true);
  const [includeSupports, setIncludeSupports] = useState(false);
  const [layerHeight, setLayerHeight] = useState(0.5);
  const [feedRate, setFeedRate] = useState(320);
  const [zHopMm, setZHopMm] = useState(1.2);
  const [pauseEachLayer, setPauseEachLayer] = useState(true);
  const [centerOnBed, setCenterOnBed] = useState(true);
  const [selectedBlockX, setSelectedBlockX] = useState(-1);
  const [selectedBlockY, setSelectedBlockY] = useState(-1);
  const [previewLayer, setPreviewLayer] = useState(999);

  // Status feedback
  const [notice, setNotice] = useState<{ kind: 'info' | 'error' | 'ok'; text: string } | null>(null);
  const [syncDone, setSyncDone] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false);

  const viewportRef = useRef<CadViewportHandle>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const templates = useMemo(() => getStarterTemplates(), []);

  useEffect(() => {
    try {
      const saveable = features.filter((f) => f.kind !== 'imported');
      localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify({ name: projectName, features: saveable }));
    } catch {
      // ignore storage errors
    }
  }, [projectName, features]);

  const selectedFeature = useMemo(
    () => features.find((f) => f.id === selectedId) ?? null,
    [features, selectedId]
  );

  const bounds = useMemo(() => computeFeaturesBounds(features), [features]);
  const overhangReport = useMemo(() => analyzeOverhangs(features), [features]);

  const sliceResult = useMemo(
    () =>
      sliceFeaturesToGcode(
        features,
        {
          bedX: bed.x,
          bedY: bed.y,
          bedZ: bed.z,
          layerHeight,
          feedRate,
          zHopMm,
          pauseEachLayer,
          includeSupports,
          centerOnBed,
          splitBlockSizeMm: Math.max(10, Math.min(bed.x, bed.y) - 3),
          selectedBlockX,
          selectedBlockY,
        },
        overhangReport
      ),
    [features, bed, layerHeight, feedRate, zHopMm, pauseEachLayer, includeSupports, centerOnBed, selectedBlockX, selectedBlockY, overhangReport]
  );

  const effectivePreviewLayer = Math.min(
    Math.max(1, previewLayer),
    Math.max(1, sliceResult.layerCount)
  );

  const updateFeature = (id: string, patch: Partial<CadFeature>) => {
    setFeatures((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
    setSyncDone(false);
  };

  const addFeature = (kind: CadFeatureKind) => {
    const feat = makeDefaultFeature(kind, features.length + 1);
    setFeatures((prev) => [...prev, feat]);
    setSelectedId(feat.id);
    setSyncDone(false);
    setNotice({ kind: 'info', text: `Added ${feat.name}. Adjust size and position in Edit.` });
    if (window.innerWidth < 1024) setMobileTab('edit');
  };

  const duplicateFeature = (feat: CadFeature) => {
    const copy: CadFeature = {
      ...feat,
      id: createFeatureId(feat.kind),
      name: `${feat.name} Copy`,
      posX: feat.posX + 4,
      posZ: feat.posZ + 4,
      sketchPoints: feat.sketchPoints.map((p) => ({ ...p })),
      revolvePoints: feat.revolvePoints.map((p) => ({ ...p })),
    };
    setFeatures((prev) => [...prev, copy]);
    setSelectedId(copy.id);
    setSyncDone(false);
  };

  const removeFeature = (feat: CadFeature) => {
    if (feat.importedKey) deleteImportedGeometry(feat.importedKey);
    setFeatures((prev) => {
      const next = prev.filter((f) => f.id !== feat.id);
      if (selectedId === feat.id) {
        setSelectedId(next[0]?.id ?? null);
      }
      return next;
    });
    setSyncDone(false);
  };

  const loadTemplate = (templateId: string) => {
    const tpl = templates.find((t) => t.id === templateId);
    if (!tpl) return;
    setProjectName(tpl.label);
    const cloned = tpl.features.map((f) => ({
      ...f,
      id: createFeatureId(f.kind),
      sketchPoints: f.sketchPoints.map((p) => ({ ...p })),
      revolvePoints: f.revolvePoints.map((p) => ({ ...p })),
    }));
    setFeatures(cloned);
    setSelectedId(cloned[0]?.id ?? null);
    setSelectedBlockX(-1);
    setSelectedBlockY(-1);
    setTemplateMenuOpen(false);
    setSyncDone(false);
    setNotice({ kind: 'ok', text: `Loaded starter template: ${tpl.label}.` });
    window.setTimeout(() => viewportRef.current?.setCameraPreset('iso'), 60);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setNotice({ kind: 'info', text: `Loading ${file.name}…` });
    try {
      const imported = await importCadModelFile(file, Math.max(18, Math.min(bed.x, bed.y) - 6));
      const feat: CadFeature = {
        ...makeDefaultFeature('imported', features.length + 1),
        name: imported.name,
        importedKey: imported.key,
        scaleFactor: 1,
      };
      setFeatures((prev) => [...prev, feat]);
      setSelectedId(feat.id);
      setProjectName(imported.name);
      setSyncDone(false);
      setNotice({
        kind: 'ok',
        text: imported.autoScaled
          ? `Imported ${file.name} and auto-fitted it inside your ${bed.x}×${bed.y} mm bed (original: ${imported.originalSizeMm.x}×${imported.originalSizeMm.z}×${imported.originalSizeMm.y} mm).`
          : `Imported ${file.name} (${imported.originalSizeMm.x}×${imported.originalSizeMm.z}×${imported.originalSizeMm.y} mm).`,
      });
      window.setTimeout(() => viewportRef.current?.setCameraPreset('iso'), 60);
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Could not open that 3D model file.',
      });
    }
    e.target.value = '';
  };

  const handleDownloadStl = () => {
    const blob = exportFeaturesToStlBlob(features);
    if (!blob) {
      setNotice({ kind: 'error', text: 'Add at least one visible solid part before exporting .STL.' });
      return;
    }
    const safeName = projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'st-joseph-part';
    triggerBlobDownload(blob, `${safeName}.stl`);
    setNotice({ kind: 'ok', text: `Downloaded ${safeName}.stl (open in Cura or PrusaSlicer for full supports & infill).` });
  };

  const handleDownloadGcode = () => {
    const safeName = projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'st-joseph-part';
    triggerBlobDownload(new Blob([sliceResult.gcode], { type: 'text/plain;charset=utf-8' }), `${safeName}.gcode`);
    setNotice({ kind: 'ok', text: `Downloaded ${safeName}.gcode (${sliceResult.layerCount} layers).` });
  };

  const handleSyncToCnc = async () => {
    if (sliceResult.layerCount === 0) {
      setNotice({ kind: 'error', text: 'Add a visible 3D solid part before syncing to CNC.' });
      return;
    }
    setSyncBusy(true);
    try {
      const id = `sync_${Date.now().toString(36)}`;
      const blockLabel =
        selectedBlockX >= 0 && selectedBlockY >= 0 && (sliceResult.splitBlocksX > 1 || sliceResult.splitBlocksY > 1)
          ? ` (Block ${selectedBlockX + 1},${selectedBlockY + 1})`
          : '';
      await saveSyncedJob({
        id,
        name: `${projectName}${blockLabel}`,
        gcode: sliceResult.gcode,
        source: 'st-joseph-3d',
        widthMm: sliceResult.widthMm,
        depthMm: sliceResult.depthMm,
        heightMm: sliceResult.heightMm,
        layerCount: sliceResult.layerCount,
        hasOverhang: overhangReport.hasOverhang,
        supportsEnabled: includeSupports,
        updatedAt: Date.now(),
        notes: includeSupports
          ? 'Includes simple pillar supports'
          : overhangReport.hasOverhang
            ? 'Overhang warning: flip flat or split if printing with a 3D pen'
            : 'Flat bottom, no supports needed',
      });
      setSyncDone(true);
      setNotice({
        kind: 'ok',
        text: `Synced "${projectName}${blockLabel}" to St. Joseph CNC! Open St. Joseph CNC to preview and run it.`,
      });
    } catch {
      setNotice({ kind: 'error', text: 'Could not save synced file locally. Try downloading .gcode instead.' });
    } finally {
      setSyncBusy(false);
    }
  };

  const renderFeatureTreePanel = () => (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#1F2328]">Add Feature</span>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#075985] bg-sky-50 hover:bg-sky-100 rounded-md transition-colors whitespace-nowrap"
          >
            <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>+ File</span>
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { kind: 'extrude-rect', label: 'Box', Icon: Box },
              { kind: 'extrude-circle', label: 'Cylinder', Icon: Circle },
              { kind: 'extrude-polygon', label: 'Polygon', Icon: Hexagon },
              { kind: 'sketch-extrude', label: 'Sketch', Icon: PenTool },
              { kind: 'revolve', label: 'Revolve', Icon: RefreshCw },
            ] as Array<{ kind: CadFeatureKind; label: string; Icon: React.FC<{ className?: string }> }>
          ).map(({ kind, label, Icon }) => (
            <button
              key={kind}
              type="button"
              onClick={() => addFeature(kind)}
              className="flex flex-col items-center justify-center gap-1 min-h-[52px] rounded-lg border border-slate-200 bg-white hover:border-[#075985]/50 hover:bg-sky-50/50 text-slate-700 hover:text-[#075985] transition-colors px-1 py-1.5"
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span className="text-[11px] font-semibold whitespace-nowrap">{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 px-1 pb-1">
          <span>Feature Tree</span>
          <span className="font-mono tabular-nums">{features.length}</span>
        </div>
        {features.length === 0 && (
          <p className="text-xs text-slate-500 px-2 py-4 text-center">
            No features yet. Add a Box, Sketch, Revolve, or import a `.stl` / `.obj` / `.glb` file.
          </p>
        )}
        {features.map((feat) => {
          const active = feat.id === selectedId;
          return (
            <div
              key={feat.id}
              onClick={() => {
                setSelectedId(feat.id);
                if (window.innerWidth < 1024) setMobileTab('edit');
              }}
              className={`group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 border cursor-pointer transition-colors ${
                active
                  ? 'bg-sky-50 border-[#075985]/40 text-[#075985]'
                  : 'bg-white border-transparent hover:bg-slate-50 text-slate-700'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: feat.mode === 'cut' ? '#DC2626' : feat.color }}
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{feat.name}</div>
                  <div className="text-[10px] text-slate-500">
                    {feat.mode === 'cut' ? 'Cut Hole' : 'Solid'} · {feat.kind.replace('extrude-', '')}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    updateFeature(feat.id, { visible: !feat.visible });
                  }}
                  aria-label={feat.visible ? `Hide ${feat.name}` : `Show ${feat.name}`}
                  className="p-1.5 rounded hover:bg-slate-200/70 text-slate-500"
                >
                  {feat.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    duplicateFeature(feat);
                  }}
                  aria-label={`Duplicate ${feat.name}`}
                  className="p-1.5 rounded hover:bg-slate-200/70 text-slate-500"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFeature(feat);
                  }}
                  aria-label={`Delete ${feat.name}`}
                  className="p-1.5 rounded hover:bg-red-100 text-slate-500 hover:text-red-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="p-3 border-t border-slate-200 bg-slate-50 text-[11px] text-slate-600 space-y-1 font-mono tabular-nums">
        <div className="flex justify-between">
          <span>Model Size</span>
          <span className="font-semibold text-[#1F2328]">
            {bounds.widthMm}×{bounds.depthMm}×{bounds.heightMm} mm
          </span>
        </div>
        <div className="flex justify-between">
          <span>Active Bed</span>
          <span>{bed.x}×{bed.y}×{bed.z} mm</span>
        </div>
      </div>
    </div>
  );

  const renderInspectorPanel = () => {
    if (!selectedFeature) {
      return (
        <div className="p-5 text-sm text-slate-500 text-center">
          Select a part in the 3D view or Feature Tree to edit its dimensions, holes, pattern, or position.
        </div>
      );
    }

    const f = selectedFeature;
    return (
      <div className="h-full overflow-y-auto p-4 space-y-4">
        <div className="space-y-2">
          <label className="block text-[11px] font-semibold text-slate-500">
            Feature Name
            <input
              type="text"
              value={f.name}
              onChange={(e) => updateFeature(f.id, { name: e.target.value })}
              className="mt-1 w-full min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 text-sm font-medium text-[#1F2328] focus:outline-none focus:ring-2 focus:ring-[#075985]"
            />
          </label>

          {f.kind !== 'imported' && (
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => updateFeature(f.id, { mode: 'add' })}
                className={`min-h-[34px] text-xs font-semibold rounded-md transition-colors ${
                  f.mode === 'add' ? 'bg-white text-[#075985] shadow-xs' : 'text-slate-600'
                }`}
              >
                Add Solid
              </button>
              <button
                type="button"
                onClick={() => updateFeature(f.id, { mode: 'cut' })}
                className={`min-h-[34px] text-xs font-semibold rounded-md transition-colors ${
                  f.mode === 'cut' ? 'bg-white text-red-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                Cut Hole
              </button>
            </div>
          )}

          {f.mode === 'add' && (
            <div className="flex items-center gap-1.5 pt-0.5">
              {CAD_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => updateFeature(f.id, { color: hex })}
                  aria-label={`Set color ${hex}`}
                  className={`w-6 h-6 rounded-md border transition-transform ${
                    f.color === hex ? 'border-[#1F2328] scale-110' : 'border-slate-300'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Shape-specific dimensions */}
        <div className="space-y-2.5 pt-3 border-t border-slate-200">
          <div className="text-xs font-bold text-[#1F2328]">Dimensions (mm)</div>

          {f.kind === 'extrude-rect' && (
            <div className="grid grid-cols-2 gap-2">
              <NumField label="Width (X)" value={f.width} min={2} max={300} step={1} onChange={(v) => updateFeature(f.id, { width: v })} />
              <NumField label="Depth (Y)" value={f.depth} min={2} max={300} step={1} onChange={(v) => updateFeature(f.id, { depth: v })} />
              <NumField label="Height (Z)" value={f.height} min={0.5} max={200} step={0.5} onChange={(v) => updateFeature(f.id, { height: v })} />
              <NumField label="Corner Radius" value={f.cornerRadius} min={0} max={20} step={0.5} onChange={(v) => updateFeature(f.id, { cornerRadius: v })} />
              <NumField label="Wall (0=solid)" value={f.wallThickness} min={0} max={20} step={0.5} onChange={(v) => updateFeature(f.id, { wallThickness: v })} />
              <NumField label="Bevel" value={f.bevel} min={0} max={2} step={0.1} onChange={(v) => updateFeature(f.id, { bevel: v })} />
            </div>
          )}

          {f.kind === 'extrude-circle' && (
            <div className="grid grid-cols-2 gap-2">
              <NumField label="Outer Radius" value={f.radius} min={1} max={150} step={0.5} onChange={(v) => updateFeature(f.id, { radius: v })} />
              <NumField label="Inner Hole R" value={f.innerRadius} min={0} max={140} step={0.5} onChange={(v) => updateFeature(f.id, { innerRadius: v })} />
              <NumField label="Height (Z)" value={f.height} min={0.5} max={200} step={0.5} onChange={(v) => updateFeature(f.id, { height: v })} />
              <NumField label="Bevel" value={f.bevel} min={0} max={2} step={0.1} onChange={(v) => updateFeature(f.id, { bevel: v })} />
            </div>
          )}

          {f.kind === 'extrude-polygon' && (
            <div className="grid grid-cols-2 gap-2">
              <NumField label="Sides" value={f.sides} min={3} max={12} step={1} onChange={(v) => updateFeature(f.id, { sides: v })} />
              <NumField label="Outer Radius" value={f.radius} min={2} max={150} step={0.5} onChange={(v) => updateFeature(f.id, { radius: v })} />
              <NumField label="Inner Hole R" value={f.innerRadius} min={0} max={140} step={0.5} onChange={(v) => updateFeature(f.id, { innerRadius: v })} />
              <NumField label="Height (Z)" value={f.height} min={0.5} max={200} step={0.5} onChange={(v) => updateFeature(f.id, { height: v })} />
            </div>
          )}

          {f.kind === 'sketch-extrude' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <NumField label="Extrude Height" value={f.height} min={0.5} max={200} step={0.5} onChange={(v) => updateFeature(f.id, { height: v })} />
                <NumField label="Bevel" value={f.bevel} min={0} max={2} step={0.1} onChange={(v) => updateFeature(f.id, { bevel: v })} />
              </div>
              <SketchPad2D
                points={f.sketchPoints}
                onChangePoints={(pts) => updateFeature(f.id, { sketchPoints: pts })}
              />
            </div>
          )}

          {f.kind === 'revolve' && (
            <div className="space-y-2">
              <p className="text-[11px] text-slate-500">
                Profile points (Radius, Height) spun 360° around center axis:
              </p>
              <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                {f.revolvePoints.map((pt, idx) => (
                  <div key={idx} className="grid grid-cols-[1fr_1fr_auto] gap-1.5 items-center">
                    <input
                      type="number"
                      step={0.5}
                      min={0}
                      max={100}
                      aria-label={`Point ${idx + 1} radius`}
                      value={pt.r}
                      onChange={(e) => {
                        const next = f.revolvePoints.map((p, i) =>
                          i === idx ? { ...p, r: Math.max(0, Number(e.target.value) || 0) } : p
                        );
                        updateFeature(f.id, { revolvePoints: next });
                      }}
                      className="min-h-[34px] rounded border border-slate-300 px-2 text-xs font-mono tabular-nums"
                    />
                    <input
                      type="number"
                      step={0.5}
                      min={0}
                      max={150}
                      aria-label={`Point ${idx + 1} height`}
                      value={pt.y}
                      onChange={(e) => {
                        const next = f.revolvePoints.map((p, i) =>
                          i === idx ? { ...p, y: Math.max(0, Number(e.target.value) || 0) } : p
                        );
                        updateFeature(f.id, { revolvePoints: next });
                      }}
                      className="min-h-[34px] rounded border border-slate-300 px-2 text-xs font-mono tabular-nums"
                    />
                    <button
                      type="button"
                      disabled={f.revolvePoints.length <= 3}
                      onClick={() =>
                        updateFeature(f.id, {
                          revolvePoints: f.revolvePoints.filter((_, i) => i !== idx),
                        })
                      }
                      aria-label="Remove profile point"
                      className="p-1.5 text-slate-400 hover:text-red-600 disabled:opacity-30"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  const last = f.revolvePoints[f.revolvePoints.length - 1] ?? { r: 6, y: 10 };
                  updateFeature(f.id, {
                    revolvePoints: [...f.revolvePoints, { r: last.r, y: last.y + 3 }],
                  });
                }}
                className="w-full min-h-[34px] text-xs font-semibold text-[#075985] bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors"
              >
                + Add Profile Point
              </button>
            </div>
          )}

          {f.kind === 'imported' && (
            <div className="space-y-2">
              <NumField
                label="Scale Multiplier"
                value={f.scaleFactor ?? 1}
                min={0.1}
                max={10}
                step={0.1}
                onChange={(v) => updateFeature(f.id, { scaleFactor: v })}
              />
              <button
                type="button"
                onClick={() => {
                  const maxSpan = Math.max(bounds.widthMm, bounds.depthMm, 1);
                  const fit = Math.max(0.1, ((Math.min(bed.x, bed.y) - 6) / maxSpan) * (f.scaleFactor ?? 1));
                  updateFeature(f.id, { scaleFactor: +fit.toFixed(2) });
                }}
                className="w-full min-h-[36px] text-xs font-semibold text-[#075985] bg-sky-50 hover:bg-sky-100 rounded-lg"
              >
                Fit Inside {bed.x}×{bed.y} mm Bed
              </button>
            </div>
          )}
        </div>

        {/* Position & Rotation */}
        <div className="space-y-2 pt-3 border-t border-slate-200">
          <div className="text-xs font-bold text-[#1F2328]">Move &amp; Rotate</div>
          <div className="grid grid-cols-2 gap-2">
            <NumField label="Move X" value={f.posX} min={-150} max={150} step={1} onChange={(v) => updateFeature(f.id, { posX: v })} />
            <NumField label="Move Y" value={f.posZ} min={-150} max={150} step={1} onChange={(v) => updateFeature(f.id, { posZ: v })} />
            <NumField label="Height Z" value={f.posY} min={0} max={150} step={0.5} onChange={(v) => updateFeature(f.id, { posY: v })} />
            <NumField label="Rotate (°)" value={f.rotYDeg} min={-180} max={180} step={15} onChange={(v) => updateFeature(f.id, { rotYDeg: v })} />
          </div>
        </div>

        {/* Linear Pattern */}
        <div className="space-y-2 pt-3 border-t border-slate-200">
          <div className="text-xs font-bold text-[#1F2328]">Linear Pattern</div>
          <div className="grid grid-cols-2 gap-2">
            <NumField label="Copies X" value={f.patternXCount} min={1} max={6} step={1} onChange={(v) => updateFeature(f.id, { patternXCount: v })} />
            <NumField label="Gap X (mm)" value={f.patternXSpacing} min={2} max={120} step={1} onChange={(v) => updateFeature(f.id, { patternXSpacing: v })} />
            <NumField label="Copies Y" value={f.patternZCount} min={1} max={6} step={1} onChange={(v) => updateFeature(f.id, { patternZCount: v })} />
            <NumField label="Gap Y (mm)" value={f.patternZSpacing} min={2} max={120} step={1} onChange={(v) => updateFeature(f.id, { patternZSpacing: v })} />
          </div>
        </div>
      </div>
    );
  };

  const renderSyncPanel = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="space-y-1 text-xs font-semibold text-slate-700">
          <span>Target CNC Bed</span>
          <select
            value={`${bed.x}x${bed.y}x${bed.z}`}
            onChange={(e) => {
              const found = BED_PRESETS.find((b) => `${b.x}x${b.y}x${b.z}` === e.target.value);
              if (found) setBed(found);
            }}
            className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-2.5 text-sm font-medium text-[#1F2328]"
          >
            {BED_PRESETS.map((b) => (
              <option key={b.label} value={`${b.x}x${b.y}x${b.z}`}>
                {b.label}
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-3 gap-2">
          <NumField label="Layer (mm)" value={layerHeight} min={0.2} max={1.5} step={0.1} onChange={setLayerHeight} />
          <NumField label="Feed (mm/m)" value={feedRate} min={60} max={1200} step={20} onChange={setFeedRate} />
          <NumField label="Z-Hop (mm)" value={zHopMm} min={0.4} max={8} step={0.2} onChange={setZHopMm} />
        </div>
      </div>

      {/* Overhang Check Banner */}
      <div
        className={`rounded-xl border p-3.5 text-xs space-y-1.5 ${
          overhangReport.hasOverhang
            ? 'bg-amber-50 border-amber-200 text-amber-950'
            : 'bg-sky-50 border-sky-200 text-[#0C4A6E]'
        }`}
      >
        <div className="flex items-center gap-2 font-bold">
          {overhangReport.hasOverhang ? (
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
          ) : (
            <Check className="w-4 h-4 text-[#075985] shrink-0" aria-hidden="true" />
          )}
          <span>{overhangReport.message}</span>
        </div>
        <p className="leading-relaxed opacity-90">{overhangReport.tip}</p>
      </div>

      {/* Simple Pillar Support & Extrude Toggles */}
      <div className="space-y-2.5 bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-700">
        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={includeSupports}
            onChange={(e) => setIncludeSupports(e.target.checked)}
            className="mt-0.5 rounded border-slate-300 text-[#075985]"
          />
          <span>
            <strong className="text-[#1F2328]">Add simple pillar supports</strong> (basic vertical bars under flat overhangs — best only when you can&apos;t flip or split the part).
          </span>
        </label>
        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={pauseEachLayer}
            onChange={(e) => setPauseEachLayer(e.target.checked)}
            className="mt-0.5 rounded border-slate-300 text-[#075985]"
          />
          <span>
            <strong className="text-[#1F2328]">Pause between layers (M0)</strong> so you can press the 3D pen button by hand (uncheck for relay/auto M3/M5).
          </span>
        </label>
        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={centerOnBed}
            onChange={(e) => setCenterOnBed(e.target.checked)}
            className="mt-0.5 rounded border-slate-300 text-[#075985]"
          />
          <span>Center part automatically inside the {bed.x}×{bed.y} mm bed.</span>
        </label>
      </div>

      {/* Optional Part Splitter if bigger than bed */}
      {(sliceResult.splitBlocksX > 1 || sliceResult.splitBlocksY > 1) && (
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#1F2328]">
            <Scissors className="w-4 h-4 text-[#075985]" aria-hidden="true" />
            <span>
              Part Splitter ({sliceResult.splitBlocksX}×{sliceResult.splitBlocksY} blocks fit your bed)
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSelectedBlockX(-1);
                setSelectedBlockY(-1);
              }}
              className={`min-h-[34px] px-2.5 py-1 text-xs font-semibold rounded-md border ${
                selectedBlockX === -1
                  ? 'bg-[#075985] text-white border-[#075985]'
                  : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              Whole Model
            </button>
            {Array.from({ length: sliceResult.splitBlocksX }, (_, bx) =>
              Array.from({ length: sliceResult.splitBlocksY }, (_, by) => {
                const active = selectedBlockX === bx && selectedBlockY === by;
                return (
                  <button
                    key={`${bx}_${by}`}
                    type="button"
                    onClick={() => {
                      setSelectedBlockX(bx);
                      setSelectedBlockY(by);
                    }}
                    className={`min-h-[34px] px-2.5 py-1 text-xs font-semibold rounded-md border ${
                      active
                        ? 'bg-[#075985] text-white border-[#075985]'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    Block {bx + 1},{by + 1}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Slice Summary */}
      <div className="grid grid-cols-3 gap-2 text-center bg-white border border-slate-200 rounded-xl p-3">
        <div>
          <div className="text-[11px] text-slate-500">Layers</div>
          <div className="font-mono text-sm font-bold tabular-nums text-[#1F2328]">{sliceResult.layerCount}</div>
        </div>
        <div>
          <div className="text-[11px] text-slate-500">Est. Time</div>
          <div className="font-mono text-sm font-bold tabular-nums text-[#1F2328]">{formatDuration(sliceResult.estimatedSeconds)}</div>
        </div>
        <div>
          <div className="text-[11px] text-slate-500">Bed Fit</div>
          <div className={`font-mono text-sm font-bold ${sliceResult.exceedsBed ? 'text-amber-700' : 'text-[#075985]'}`}>
            {sliceResult.exceedsBed ? 'Too Big' : 'Fits'}
          </div>
        </div>
      </div>

      {sliceResult.warning && (
        <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          {sliceResult.warning}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void handleSyncToCnc()}
          disabled={syncBusy}
          className="flex-1 min-w-[180px] min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg transition-colors"
        >
          <Layers className="w-4 h-4" aria-hidden="true" />
          <span>{syncBusy ? 'Syncing…' : syncDone ? 'Synced to CNC!' : 'Sync with CNC'}</span>
        </button>
        <button
          type="button"
          onClick={handleDownloadGcode}
          className="min-h-[46px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>.gcode</span>
        </button>
        <button
          type="button"
          onClick={handleDownloadStl}
          className="min-h-[46px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>.STL</span>
        </button>
      </div>

      {syncDone && (
        <a
          href="/st-joseph-cnc"
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-sky-50 border border-sky-200 text-sm font-semibold text-[#075985] hover:bg-sky-100 transition-colors"
        >
          <span>Open St. Joseph CNC to Run It</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </a>
      )}
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex flex-col bg-[#F8FAFC] text-[#1F2328] pb-16 lg:pb-0">
      {/* Hidden file picker for + File */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".stl,.obj,.gltf,.glb"
        onChange={(e) => void handleImportFile(e)}
        className="hidden"
      />

      {/* Compact Onshape-style Top Bar */}
      <div className="bg-white border-b border-slate-200 px-3 sm:px-5 py-2.5">
        <div className="max-w-[1600px] mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="hidden sm:block shrink-0">
              <StandaloneAppIcon app="3d" size="sm" />
            </div>
            <div className="min-w-0">
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                aria-label="Project name"
                className="font-serif text-base sm:text-lg font-bold text-[#1F2328] bg-transparent border-b border-transparent hover:border-slate-300 focus:border-[#075985] focus:outline-none truncate max-w-[180px] sm:max-w-[260px]"
              />
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Onshape-style parametric CAD · {bounds.widthMm}×{bounds.depthMm}×{bounds.heightMm} mm · Offline sync with CNC
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setTemplateMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1 min-h-[38px] px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Templates</span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              {templateMenuOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-60 rounded-xl bg-white border border-slate-200 shadow-lg p-1.5 z-50 space-y-1">
                  {templates.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => loadTemplate(tpl.id)}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-sky-50 transition-colors"
                    >
                      <div className="text-xs font-bold text-[#1F2328]">{tpl.label}</div>
                      <div className="text-[11px] text-slate-500">{tpl.description}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-semibold text-[#075985] bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-colors whitespace-nowrap"
            >
              <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>+ File</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadStl}
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>.STL</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSyncModalOpen(true);
                setShowSlicePreview(true);
              }}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg transition-colors whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sync with CNC</span>
            </button>

            <div className="hidden md:block">
              <StandaloneAppInstallButton app="3d" isActiveRoute />
            </div>
          </div>
        </div>
      </div>

      {notice && (
        <div
          className={`px-4 py-2 text-xs font-medium border-b flex items-center justify-between gap-3 ${
            notice.kind === 'error'
              ? 'bg-red-50 text-red-900 border-red-200'
              : notice.kind === 'ok'
                ? 'bg-sky-50 text-[#0C4A6E] border-sky-200'
                : 'bg-slate-100 text-slate-700 border-slate-200'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs font-bold underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main 3-Pane CAD Workbench (Desktop) / Tabbed (Mobile) */}
      <div className="flex-1 flex flex-col lg:grid lg:grid-cols-[248px_1fr_276px] min-h-[540px] lg:h-[calc(100vh-8.75rem)]">
        {/* Left Feature Tree (Desktop) */}
        <aside className="hidden lg:flex flex-col bg-white border-r border-slate-200 overflow-hidden">
          {renderFeatureTreePanel()}
        </aside>

        {/* Center 3D Viewport */}
        <section
          className={`relative flex-1 min-h-[460px] lg:min-h-0 ${
            mobileTab === 'view' ? 'block' : 'hidden lg:block'
          }`}
        >
          <CadViewport3D
            ref={viewportRef}
            features={features}
            selectedId={selectedId}
            onSelectFeature={(id) => setSelectedId(id)}
            bedX={bed.x}
            bedY={bed.y}
            bedZ={bed.z}
            showSlicePreview={showSlicePreview}
            sliceLayers={sliceResult.layers}
            maxVisibleLayer={effectivePreviewLayer}
            showOverhangs={showOverhangs}
            overhangReport={overhangReport}
            showSupports={includeSupports}
          />

          {/* Compact Top-Right Camera View Buttons (solid, no backdrop-blur over WebGL) */}
          <div className="absolute top-3 right-3 z-10 flex items-center gap-1 bg-white/95 border border-slate-200 rounded-lg p-1 shadow-xs">
            {(['iso', 'top', 'front', 'right'] as CameraPreset[]).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => viewportRef.current?.setCameraPreset(preset)}
                className="px-2 py-1 text-[11px] font-semibold capitalize text-slate-700 hover:bg-sky-50 hover:text-[#075985] rounded transition-colors"
              >
                {preset}
              </button>
            ))}
            <button
              type="button"
              onClick={() => viewportRef.current?.setCameraPreset('iso')}
              aria-label="Reset camera"
              className="p-1 text-slate-600 hover:text-[#075985] rounded"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Overhang static status hint in top-left */}
          {overhangReport.hasOverhang && (
            <div className="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 bg-amber-50 border border-amber-300 text-amber-900 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold shadow-xs">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Overhang detected</span>
            </div>
          )}

          {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 w-[calc(100%-24px)] max-w-[680px]">
            <div className="flex justify-center mb-1">
              <button
                type="button"
                onClick={() => setDockExpanded((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 rounded-t-lg shadow-xs hover:text-[#075985]"
              >
                {dockExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
                <span>{dockExpanded ? 'Hide Controls' : 'Show Slice Controls'}</span>
              </button>
            </div>
            {dockExpanded && (
              <div className="bg-white border border-slate-200 rounded-xl shadow-md px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setShowSlicePreview((v) => !v)}
                    className={`min-h-[34px] px-2.5 py-1 rounded-md font-semibold border transition-colors whitespace-nowrap ${
                      showSlicePreview
                        ? 'bg-[#075985] text-white border-[#075985]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Slice Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowOverhangs((v) => !v)}
                    className={`min-h-[34px] px-2.5 py-1 rounded-md font-semibold border transition-colors whitespace-nowrap ${
                      showOverhangs
                        ? 'bg-amber-100 text-amber-900 border-amber-300'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Overhang Check
                  </button>
                  <button
                    type="button"
                    onClick={() => setIncludeSupports((v) => !v)}
                    className={`min-h-[34px] px-2.5 py-1 rounded-md font-semibold border transition-colors whitespace-nowrap ${
                      includeSupports
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Pillar Supports
                  </button>
                </div>

                {showSlicePreview && sliceResult.layerCount > 0 && (
                  <label className="flex items-center gap-2 min-w-[170px] flex-1">
                    <span className="text-[11px] font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      Layer {effectivePreviewLayer}/{sliceResult.layerCount}
                    </span>
                    <input
                      type="range"
                      min={1}
                      max={sliceResult.layerCount}
                      value={effectivePreviewLayer}
                      onChange={(e) => setPreviewLayer(Number(e.target.value))}
                      className="flex-1 accent-[#075985]"
                    />
                  </label>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Right Inspector (Desktop) */}
        <aside className="hidden lg:flex flex-col bg-white border-l border-slate-200 overflow-hidden">
          {renderInspectorPanel()}
        </aside>

        {/* Mobile Tab Content */}
        {mobileTab === 'features' && (
          <div className="lg:hidden flex-1 bg-white overflow-y-auto">{renderFeatureTreePanel()}</div>
        )}
        {mobileTab === 'edit' && (
          <div className="lg:hidden flex-1 bg-white overflow-y-auto">{renderInspectorPanel()}</div>
        )}
        {mobileTab === 'sync' && (
          <div className="lg:hidden flex-1 bg-white p-4 overflow-y-auto">{renderSyncPanel()}</div>
        )}
      </div>

      {/* Sync with CNC Modal (Desktop / Top Bar trigger) */}
      {syncModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Sync with St. Joseph CNC"
        >
          <div className="w-full max-w-lg max-h-[90vh] flex flex-col bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 shrink-0">
              <div>
                <h2 className="text-base font-bold text-[#1F2328]">Slice &amp; Sync with CNC</h2>
                <p className="text-xs text-slate-500">
                  Outline layer G-code for 3D pen + .STL export for full slicers
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSyncModalOpen(false)}
                className="px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-md"
              >
                Close
              </button>
            </div>
            <div className="p-5 overflow-y-auto">{renderSyncPanel()}</div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="3D Studio tabs"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white border-t border-slate-200 grid grid-cols-4"
      >
        {(
          [
            { id: 'view', label: '3D View', Icon: Box },
            { id: 'features', label: 'Parts', Icon: FilePlus2 },
            { id: 'edit', label: 'Edit', Icon: SlidersHorizontal },
            { id: 'sync', label: 'Sync CNC', Icon: Layers },
          ] as Array<{ id: MobileTab; label: string; Icon: React.FC<{ className?: string }> }>
        ).map(({ id, label, Icon }) => {
          const active = mobileTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setMobileTab(id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                active ? 'text-[#075985]' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

interface NumFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}

const NumField: React.FC<NumFieldProps> = ({ label, value, min, max, step, onChange }) => (
  <label className="block space-y-1 text-[11px] font-medium text-slate-600">
    <span className="truncate block">{label}</span>
    <input
      type="number"
      min={min}
      max={max}
      step={step}
      value={Number.isFinite(value) ? value : 0}
      onChange={(e) => {
        const raw = Number(e.target.value);
        if (Number.isFinite(raw)) {
          onChange(Math.max(min, Math.min(max, raw)));
        }
      }}
      className="w-full min-h-[38px] rounded-lg border border-slate-300 bg-white px-2 text-xs font-mono tabular-nums text-[#1F2328] focus:outline-none focus:ring-2 focus:ring-[#075985]"
    />
  </label>
);
