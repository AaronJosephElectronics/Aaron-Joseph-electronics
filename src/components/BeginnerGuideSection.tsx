import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Gauge,
  HelpCircle,
  ListChecks,
  Search,
  ShieldCheck,
  TriangleAlert,
  X,
  ZoomIn,
} from 'lucide-react';
import { useExperienceMode } from '../context/ExperienceModeContext';
import { useToolTabSync } from '../context/ToolFinderContext';
import {
  ERROR_FIXES,
  GLOSSARY_TERMS,
  MULTIMETER_MODELS,
  MULTIMETER_TASK_LABELS,
  MultimeterModel,
  MultimeterTaskId,
  REAL_COMPONENT_CARDS,
  SAFETY_RULES,
  STARTER_BUILDS,
} from './beginnerToolsData';

type BeginnerTab = 'builds' | 'errors' | 'multimeter' | 'parts' | 'safety' | 'glossary';

const BUILD_PROGRESS_KEY = 'aje_starter_builds_v1';

function loadCheckedSteps(): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(BUILD_PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export const BeginnerGuideSection: React.FC = () => {
  const { isPro, setMode } = useExperienceMode();
  const [expandedInPro, setExpandedInPro] = useState(false);
  const [activeTab, setActiveTab] = useState<BeginnerTab>('builds');
  useToolTabSync('beginner-guide', setActiveTab);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Starter builds state
  const [selectedBuildId, setSelectedBuildId] = useState(STARTER_BUILDS[0].id);
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>(loadCheckedSteps);

  useEffect(() => {
    try {
      window.localStorage.setItem(BUILD_PROGRESS_KEY, JSON.stringify(checkedSteps));
    } catch {
      // ignore storage errors
    }
  }, [checkedSteps]);

  const selectedBuild = STARTER_BUILDS.find((b) => b.id === selectedBuildId) ?? STARTER_BUILDS[0];

  // Error fixer state
  const [errorQuery, setErrorQuery] = useState('');
  const [errorTag, setErrorTag] = useState<'All' | 'Upload' | 'Compile' | 'Runtime'>('All');
  const filteredErrors = useMemo(() => {
    const q = errorQuery.trim().toLowerCase();
    return ERROR_FIXES.filter((item) => {
      if (errorTag !== 'All' && item.tag !== errorTag) return false;
      if (!q) return true;
      return (
        item.error.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q) ||
        item.fixes.some((f) => f.toLowerCase().includes(q))
      );
    });
  }, [errorQuery, errorTag]);

  // Multimeter guide state
  const [selectedMeterId, setSelectedMeterId] = useState<MultimeterModel['id']>(MULTIMETER_MODELS[0].id);
  const [selectedTaskId, setSelectedTaskId] = useState<MultimeterTaskId>(MULTIMETER_TASK_LABELS[0].id);
  const [zoomedImage, setZoomedImage] = useState<{
    title: string;
    src: string;
    credit: string;
    sourceUrl: string;
    pins?: {
      dialPoint: { x: number; y: number };
      redJack: { label: string; x: number; y: number };
      blackJack: { label: string; x: number; y: number };
      dialSetting: string;
    };
  } | null>(null);

  const selectedMeter = MULTIMETER_MODELS.find((m) => m.id === selectedMeterId) ?? MULTIMETER_MODELS[0];
  const selectedTaskLabel =
    MULTIMETER_TASK_LABELS.find((t) => t.id === selectedTaskId) ?? MULTIMETER_TASK_LABELS[0];
  const selectedConfig = selectedMeter.tasks[selectedTaskId];

  useEffect(() => {
    if (!zoomedImage) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomedImage(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomedImage]);

  // Glossary state
  const [glossaryQuery, setGlossaryQuery] = useState('');
  const filteredTerms = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase();
    if (!q) return GLOSSARY_TERMS;
    return GLOSSARY_TERMS.filter(
      (g) =>
        g.term.toLowerCase().includes(q) ||
        g.short.toLowerCase().includes(q) ||
        g.example.toLowerCase().includes(q)
    );
  }, [glossaryQuery]);

  const copyCode = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // ignore
    }
  };

  const tabs: Array<{ id: BeginnerTab; label: string; icon: React.ReactNode }> = [
    { id: 'builds', label: 'Starter Builds (5)', icon: <ListChecks className="w-4 h-4" aria-hidden="true" /> },
    { id: 'errors', label: 'Error Fixer', icon: <AlertTriangle className="w-4 h-4" aria-hidden="true" /> },
    { id: 'multimeter', label: 'Multimeter Guide', icon: <Gauge className="w-4 h-4" aria-hidden="true" /> },
    { id: 'parts', label: 'What Is This Part?', icon: <HelpCircle className="w-4 h-4" aria-hidden="true" /> },
    { id: 'safety', label: 'Safety Rules', icon: <ShieldCheck className="w-4 h-4" aria-hidden="true" /> },
    { id: 'glossary', label: 'Words Dictionary', icon: <BookMarked className="w-4 h-4" aria-hidden="true" /> },
  ];

  const showBody = !isPro || expandedInPro;

  return (
    <section id="beginner-guide" className="py-16 lg:py-20 bg-[#F0F9FF]/45 border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#075985]">
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Beginner Starter Hub · 100% Offline</span>
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2328] tracking-tight">
              Learn Electronics Step by Step
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              First 5 guided builds, plain-English error fixes, multimeter dial helper, visual part guide, safety rules, and everyday word definitions.
            </p>
          </div>

          {isPro && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setExpandedInPro((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors"
              >
                <span>{expandedInPro ? 'Hide Beginner Guides' : 'Open Beginner Guides (6)'}</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${expandedInPro ? 'rotate-180' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => setMode('beginner')}
                className="inline-flex items-center justify-center rounded-xl bg-[#075985] hover:bg-[#0C4A6E] px-4 py-2.5 text-xs font-semibold text-white transition-colors"
              >
                Switch to Beginner Mode
              </button>
            </div>
          )}
        </div>

        {!showBody ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-600">
            Collapsed in <strong className="text-[#1F2328]">Pro Mode</strong> to save space. Tap <strong className="text-[#075985]">Open Beginner Guides</strong> anytime you want quick error fixes, starter wiring, or the multimeter dial guide.
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Beginner guides">
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-xs sm:text-sm font-semibold rounded-xl border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#075985] text-white border-[#075985]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-[#075985]/40'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7">
              {/* TAB 1: FIRST 5 STARTER BUILDS */}
              {activeTab === 'builds' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-4 space-y-2">
                    <p className="text-xs font-semibold text-slate-500 mb-2">Pick your build (progress saves on device)</p>
                    {STARTER_BUILDS.map((build) => {
                      const doneCount = build.steps.filter((_, i) => checkedSteps[`${build.id}-${i}`]).length;
                      const isComplete = doneCount === build.steps.length;
                      const active = build.id === selectedBuild.id;
                      return (
                        <button
                          key={build.id}
                          type="button"
                          onClick={() => setSelectedBuildId(build.id)}
                          className={`w-full text-left rounded-xl border px-3.5 py-3 transition-colors flex items-center justify-between gap-3 ${
                            active
                              ? 'bg-[#075985] text-white border-[#075985]'
                              : 'bg-[#F8FAFC] text-slate-800 border-slate-200 hover:bg-white hover:border-[#075985]/40'
                          }`}
                        >
                          <div className="min-w-0">
                            <span className="block text-sm font-bold truncate">
                              {build.number}. {build.title}
                            </span>
                            <span className={`block text-[11px] ${active ? 'text-sky-100' : 'text-slate-500'}`}>
                              {build.time} · {build.board}
                            </span>
                          </div>
                          <span
                            className={`shrink-0 font-mono text-[11px] font-bold px-2 py-0.5 rounded-md ${
                              isComplete
                                ? active
                                  ? 'bg-emerald-400 text-slate-900'
                                  : 'bg-emerald-100 text-emerald-800'
                                : active
                                  ? 'bg-white/20 text-white'
                                  : 'bg-slate-200/80 text-slate-700'
                            }`}
                          >
                            {doneCount}/{build.steps.length}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="lg:col-span-8 space-y-5">
                    <div>
                      <h3 className="text-xl font-bold text-[#1F2328]">
                        {selectedBuild.number}. {selectedBuild.title}
                      </h3>
                      <p className="text-sm text-slate-600 mt-1">{selectedBuild.goal}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-4 space-y-2">
                        <h4 className="text-xs font-bold text-[#1F2328]">Parts You Need</h4>
                        <ul className="space-y-1 text-xs text-slate-700">
                          {selectedBuild.parts.map((p) => (
                            <li key={p} className="flex items-start gap-2">
                              <span className="text-[#075985] font-bold">·</span>
                              <span>{p}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-4 space-y-2">
                        <h4 className="text-xs font-bold text-[#1F2328]">Safe Wiring</h4>
                        <ul className="space-y-1.5 text-xs text-slate-700">
                          {selectedBuild.wiring.map((w, i) => (
                            <li key={i} className="leading-relaxed">
                              <span className="font-mono font-semibold text-[#075985]">{w.from}</span> →{' '}
                              <span className="font-mono font-semibold text-[#1F2328]">{w.to}</span>
                              {w.note && <span className="block text-[11px] text-slate-500">{w.note}</span>}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-[#1F2328]">Step-by-Step Checklist</h4>
                      {selectedBuild.steps.map((step, idx) => {
                        const key = `${selectedBuild.id}-${idx}`;
                        const checked = Boolean(checkedSteps[key]);
                        return (
                          <label
                            key={key}
                            className={`flex items-start gap-3 cursor-pointer rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm transition-colors ${
                              checked ? 'bg-emerald-50/70 border-emerald-200 text-slate-500 line-through' : 'bg-white border-slate-200 text-slate-800 hover:border-[#075985]/40'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => setCheckedSteps((prev) => ({ ...prev, [key]: e.target.checked }))}
                              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#075985]"
                            />
                            <span>{step}</span>
                          </label>
                        );
                      })}
                    </div>

                    <div className="relative">
                      <pre className="rounded-xl bg-[#111318] text-slate-100 p-4 text-[11px] sm:text-xs font-mono overflow-x-auto leading-relaxed">
                        {selectedBuild.snippet}
                      </pre>
                      <button
                        type="button"
                        onClick={() => void copyCode(selectedBuild.id, selectedBuild.snippet)}
                        className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg bg-white/15 hover:bg-white/25 text-white px-2.5 py-1 text-[11px] font-semibold"
                      >
                        {copiedId === selectedBuild.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedId === selectedBuild.id ? 'Copied' : 'Copy Code'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: ERROR MESSAGE FIXER */}
              {activeTab === 'errors' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                      <input
                        type="text"
                        value={errorQuery}
                        onChange={(e) => setErrorQuery(e.target.value)}
                        placeholder="Paste or type an error (e.g. timed out, brownout, COM)..."
                        className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#075985]"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(['All', 'Upload', 'Compile', 'Runtime'] as const).map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setErrorTag(tag)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                            errorTag === tag
                              ? 'bg-[#1F2328] text-white border-[#1F2328]'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {filteredErrors.length === 0 ? (
                      <p className="md:col-span-2 text-center text-sm text-slate-500 py-8">
                        No matching error found. Try shorter words like &quot;port&quot;, &quot;timeout&quot;, or &quot;semicolon&quot;.
                      </p>
                    ) : (
                      filteredErrors.map((err) => (
                        <div key={err.id} className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <code className="text-xs font-mono font-bold text-rose-700 leading-snug break-words">
                              {err.error}
                            </code>
                            <span className="shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                              {err.tag}
                            </span>
                          </div>
                          <p className="text-xs text-slate-700">
                            <strong>What it means:</strong> {err.meaning}
                          </p>
                          <ul className="space-y-1 text-xs text-slate-600 leading-relaxed">
                            {err.fixes.map((fix, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <span className="text-[#075985] font-bold">✓</span>
                                <span>{fix}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: MULTIMETER DIAL GUIDE (REAL PHOTOS + MODEL-SPECIFIC PINS) */}
              {activeTab === 'multimeter' && (
                <div className="space-y-5">
                  {/* Meter Model Picker */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-600">
                        1. Pick your multimeter model
                      </p>
                      <span className="text-[11px] text-slate-500">
                        Real photos · dial &amp; probe spots match each meter
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {MULTIMETER_MODELS.map((meter) => {
                        const active = meter.id === selectedMeter.id;
                        return (
                          <button
                            key={meter.id}
                            type="button"
                            onClick={() => setSelectedMeterId(meter.id)}
                            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                              active
                                ? 'bg-[#1F2328] text-white border-[#1F2328]'
                                : 'bg-[#F8FAFC] text-slate-800 border-slate-200 hover:bg-white hover:border-[#075985]/40'
                            }`}
                          >
                            <span>{meter.name}</span>
                            <span
                              className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                                active
                                  ? meter.type === 'Analog'
                                    ? 'bg-amber-400/25 text-amber-200'
                                    : 'bg-sky-400/25 text-sky-200'
                                  : meter.type === 'Analog'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-slate-200/80 text-slate-600'
                              }`}
                            >
                              {meter.type}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Task Picker */}
                    <div className="lg:col-span-4 space-y-2">
                      <h3 className="text-xs font-semibold text-slate-600">
                        2. What do you want to measure?
                      </h3>
                      {MULTIMETER_TASK_LABELS.map((task) => {
                        const active = task.id === selectedTaskId;
                        return (
                          <button
                            key={task.id}
                            type="button"
                            onClick={() => setSelectedTaskId(task.id)}
                            className={`w-full text-left rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition-colors ${
                              active
                                ? 'bg-[#075985] text-white border-[#075985]'
                                : 'bg-[#F8FAFC] text-slate-800 border-slate-200 hover:bg-white hover:border-[#075985]/40'
                            }`}
                          >
                            {task.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Real Meter Photo + Shrink-Wrapped Overlay Markers */}
                    <div className="lg:col-span-4 flex flex-col items-center gap-2.5">
                      <div className="w-full rounded-2xl border border-slate-200 bg-white p-2.5 flex items-center justify-center">
                        <div className="relative inline-block max-w-full leading-none">
                          <img
                            src={selectedMeter.imageUrl}
                            alt={`${selectedMeter.name} multimeter showing ${selectedConfig.dialSetting}`}
                            className="block w-auto h-auto max-w-full max-h-[360px] rounded-lg select-none"
                          />

                          {/* Dial Pin */}
                          <div
                            style={{
                              left: `${selectedConfig.dialPoint.x}%`,
                              top: `${selectedConfig.dialPoint.y}%`,
                            }}
                            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-20"
                          >
                            <span className="absolute -inset-2 rounded-full bg-sky-400/35 animate-ping" />
                            <span className="relative flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border-[3px] border-sky-500 bg-sky-500/20 shadow-[0_0_0_2px_rgba(255,255,255,0.95)]">
                              <span className="h-2 w-2 rounded-full bg-sky-600 ring-2 ring-white" />
                            </span>
                            <span className="absolute left-1/2 -translate-x-1/2 -top-5 whitespace-nowrap rounded bg-[#075985] px-1.5 py-0.5 font-mono text-[9px] font-bold text-white shadow">
                              DIAL
                            </span>
                          </div>

                          {/* Red Probe Jack Pin */}
                          <div
                            style={{
                              left: `${selectedConfig.redJack.x}%`,
                              top: `${selectedConfig.redJack.y}%`,
                            }}
                            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-20"
                          >
                            <span className="flex h-6 w-6 items-center justify-center rounded-full border-[3px] border-red-600 bg-red-600/25 shadow-[0_0_0_2px_rgba(255,255,255,0.95)]">
                              <span className="font-mono text-[9px] font-extrabold text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]">
                                R
                              </span>
                            </span>
                          </div>

                          {/* Black Probe Jack Pin */}
                          <div
                            style={{
                              left: `${selectedConfig.blackJack.x}%`,
                              top: `${selectedConfig.blackJack.y}%`,
                            }}
                            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-20"
                          >
                            <span className="flex h-6 w-6 items-center justify-center rounded-full border-[3px] border-slate-900 bg-slate-900/35 shadow-[0_0_0_2px_rgba(255,255,255,0.95)]">
                              <span className="font-mono text-[9px] font-extrabold text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]">
                                B
                              </span>
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Pin Legend + Zoom */}
                      <div className="w-full flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 px-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="inline-flex items-center gap-1 font-semibold">
                            <span className="inline-block w-2.5 h-2.5 rounded-full bg-sky-500 ring-1 ring-white shadow-sm" />
                            Dial
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold">
                            <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-red-600 text-[8px] font-mono font-bold text-white">
                              R
                            </span>
                            Red
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold">
                            <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-slate-900 text-[8px] font-mono font-bold text-white">
                              B
                            </span>
                            Black
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setZoomedImage({
                              title: `${selectedMeter.name} — ${selectedTaskLabel.label}`,
                              src: selectedMeter.imageUrl,
                              credit: selectedMeter.credit,
                              sourceUrl: selectedMeter.sourceUrl,
                              pins: {
                                dialPoint: selectedConfig.dialPoint,
                                redJack: selectedConfig.redJack,
                                blackJack: selectedConfig.blackJack,
                                dialSetting: selectedConfig.dialSetting,
                              },
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-[#075985]"
                        >
                          <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Zoom Full Size</span>
                        </button>
                      </div>

                      <a
                        href={selectedMeter.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-[#075985] hover:underline"
                      >
                        <span>Photo: {selectedMeter.credit}</span>
                        <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                      </a>
                    </div>

                    {/* Settings Details */}
                    <div className="lg:col-span-4 space-y-3">
                      <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-4 space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2 border-b border-[#075985]/10 pb-1.5">
                          <span className="font-bold text-[#1F2328] text-sm">{selectedMeter.name}</span>
                          <span
                            className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded ${
                              selectedMeter.type === 'Analog'
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-white text-[#075985] border border-[#075985]/20'
                            }`}
                          >
                            {selectedMeter.type}
                          </span>
                        </div>
                        <p>
                          <strong className="text-[#075985]">Dial setting:</strong>{' '}
                          <span className="font-mono font-bold text-[#1F2328]">{selectedConfig.dialSetting}</span>
                        </p>
                        <p>
                          <strong className="text-[#075985]">Red probe (R):</strong>{' '}
                          <span className="font-mono font-bold text-rose-700">{selectedConfig.redJack.label}</span>
                        </p>
                        <p>
                          <strong className="text-[#075985]">Black probe (B):</strong>{' '}
                          <span className="font-mono font-bold text-slate-900">{selectedConfig.blackJack.label}</span>
                        </p>
                        <p>
                          <strong className="text-[#075985]">Circuit power:</strong>{' '}
                          <span
                            className={`font-bold ${
                              selectedConfig.powerState.includes('OFF') ? 'text-rose-700' : 'text-emerald-800'
                            }`}
                          >
                            {selectedConfig.powerState}
                          </span>
                        </p>
                      </div>

                      {selectedConfig.extraButtonNote && (
                        <div className="rounded-xl bg-sky-50 border border-sky-200 p-3.5 text-xs text-sky-950 leading-relaxed">
                          <strong className="text-[#075985]">Meter button step:</strong>{' '}
                          {selectedConfig.extraButtonNote}
                        </div>
                      )}

                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs space-y-1.5 leading-relaxed">
                        <p>
                          <strong>Expected reading:</strong>{' '}
                          <span className="font-mono">{selectedConfig.expected}</span>
                        </p>
                        <p className="text-slate-600">{selectedConfig.tip}</p>
                      </div>

                      {selectedConfig.warning && (
                        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2 text-xs text-amber-950 leading-relaxed">
                          <TriangleAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{selectedConfig.warning}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: WHAT IS THIS PART? (REAL COMPONENT PHOTOS) */}
              {activeTab === 'parts' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {REAL_COMPONENT_CARDS.map((part) => (
                    <div
                      key={part.id}
                      className="rounded-xl border border-slate-200 bg-[#F8FAFC] overflow-hidden flex flex-col"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setZoomedImage({
                            title: part.name,
                            src: part.imageUrl,
                            credit: part.credit,
                            sourceUrl: part.sourceUrl,
                          })
                        }
                        className="group relative block w-full h-44 bg-white border-b border-slate-200 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#075985]"
                        aria-label={`Zoom photo of ${part.name}`}
                      >
                        <img
                          src={part.imageUrl}
                          alt={part.name}
                          loading="lazy"
                          className="w-full h-full object-contain p-2 transition-transform duration-200 group-hover:scale-105"
                        />
                        <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-slate-900/75 px-2 py-0.5 text-[10px] font-semibold text-white opacity-90 group-hover:opacity-100">
                          <ZoomIn className="w-3 h-3" aria-hidden="true" />
                          Zoom
                        </span>
                      </button>

                      <div className="p-4 space-y-2 flex-1 flex flex-col">
                        <h3 className="text-sm font-bold text-[#1F2328]">{part.name}</h3>
                        <p className="rounded-lg bg-[#F0F9FF] border border-[#075985]/15 px-2.5 py-1.5 text-[11px] font-semibold text-[#0C4A6E]">
                          {part.polarityNote}
                        </p>
                        <p className="text-xs text-slate-600 leading-relaxed flex-1">{part.tip}</p>
                        <a
                          href={part.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-[#075985] hover:underline pt-1"
                        >
                          <span>{part.credit}</span>
                          <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* TAB 5: SAFETY RULES */}
              {activeTab === 'safety' && (
                <div className="space-y-5">
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                        <tr>
                          <th className="py-2.5 px-3">Board</th>
                          <th className="py-2.5 px-3">GPIO Max Voltage</th>
                          <th className="py-2.5 px-3">USB / Power</th>
                          <th className="py-2.5 px-3">Safe Watch-Out</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr>
                          <td className="py-2.5 px-3 font-semibold text-[#1F2328]">ESP32 / NodeMCU-32S / ESP32-S3</td>
                          <td className="py-2.5 px-3 font-mono font-bold text-amber-700">3.3 V ONLY</td>
                          <td className="py-2.5 px-3 font-mono">5 V USB</td>
                          <td className="py-2.5 px-3 text-slate-600">5V sensor output can damage GPIO pins — use divider</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-3 font-semibold text-[#1F2328]">Raspberry Pi Pico</td>
                          <td className="py-2.5 px-3 font-mono font-bold text-amber-700">3.3 V ONLY</td>
                          <td className="py-2.5 px-3 font-mono">5 V VSYS/USB</td>
                          <td className="py-2.5 px-3 text-slate-600">Not 5V tolerant; keep I/O strictly 3.3V</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-3 font-semibold text-[#1F2328]">Arduino Uno / Nano</td>
                          <td className="py-2.5 px-3 font-mono font-bold text-emerald-700">5.0 V</td>
                          <td className="py-2.5 px-3 font-mono">5 V USB / 7–12 V VIN</td>
                          <td className="py-2.5 px-3 text-slate-600">Check if a 3.3V sensor module needs a regulator</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {SAFETY_RULES.map((rule, i) => (
                      <div key={i} className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 flex items-start gap-3">
                        <span className="shrink-0 w-6 h-6 rounded-full bg-[#075985] text-white font-mono text-xs font-bold flex items-center justify-center">
                          {i + 1}
                        </span>
                        <div className="space-y-1 text-xs leading-relaxed">
                          <p className="font-bold text-[#1F2328] text-sm">{rule.title}</p>
                          <p className="text-slate-600">{rule.detail}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 6: WORDS DICTIONARY */}
              {activeTab === 'glossary' && (
                <div className="space-y-4">
                  <div className="relative max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      type="text"
                      value={glossaryQuery}
                      onChange={(e) => setGlossaryQuery(e.target.value)}
                      placeholder="Search any word (e.g. PWM, baud, ground, I2C)..."
                      className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#075985]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {filteredTerms.length === 0 ? (
                      <p className="sm:col-span-2 lg:col-span-3 text-center text-sm text-slate-500 py-6">
                        No matching word found.
                      </p>
                    ) : (
                      filteredTerms.map((item) => (
                        <div key={item.term} className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-1">
                          <h3 className="text-sm font-bold text-[#075985]">{item.term}</h3>
                          <p className="text-xs text-slate-700 leading-relaxed">{item.short}</p>
                          <p className="text-[11px] font-mono text-slate-500 pt-0.5">{item.example}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Full-size Photo Zoom Modal */}
      {zoomedImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={zoomedImage.title}
          onClick={() => setZoomedImage(null)}
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-hidden flex flex-col shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-200">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[#1F2328] truncate">{zoomedImage.title}</h3>
                {zoomedImage.pins && (
                  <p className="text-[11px] font-mono text-[#075985] truncate">
                    Dial: {zoomedImage.pins.dialSetting}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setZoomedImage(null)}
                aria-label="Close zoomed image"
                className="shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-4 bg-slate-50 flex items-center justify-center">
              <div className="relative inline-block max-w-full leading-none">
                <img
                  src={zoomedImage.src}
                  alt={zoomedImage.title}
                  className="block w-auto h-auto max-w-full max-h-[72vh] rounded-lg"
                />
                {zoomedImage.pins && (
                  <>
                    <div
                      style={{
                        left: `${zoomedImage.pins.dialPoint.x}%`,
                        top: `${zoomedImage.pins.dialPoint.y}%`,
                      }}
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-sky-500 bg-sky-500/20 shadow-[0_0_0_2px_rgba(255,255,255,0.95)]">
                        <span className="h-2.5 w-2.5 rounded-full bg-sky-600 ring-2 ring-white" />
                      </span>
                      <span className="absolute left-1/2 -translate-x-1/2 -top-6 whitespace-nowrap rounded bg-[#075985] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white shadow">
                        DIAL
                      </span>
                    </div>
                    <div
                      style={{
                        left: `${zoomedImage.pins.redJack.x}%`,
                        top: `${zoomedImage.pins.redJack.y}%`,
                      }}
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-full border-[3px] border-red-600 bg-red-600/25 shadow-[0_0_0_2px_rgba(255,255,255,0.95)]">
                        <span className="font-mono text-[10px] font-extrabold text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]">
                          R
                        </span>
                      </span>
                    </div>
                    <div
                      style={{
                        left: `${zoomedImage.pins.blackJack.x}%`,
                        top: `${zoomedImage.pins.blackJack.y}%`,
                      }}
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-full border-[3px] border-slate-900 bg-slate-900/35 shadow-[0_0_0_2px_rgba(255,255,255,0.95)]">
                        <span className="font-mono text-[10px] font-extrabold text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]">
                          B
                        </span>
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
            <div className="px-4 py-2.5 border-t border-slate-200 flex items-center justify-between gap-3 text-[11px] text-slate-500">
              <span>{zoomedImage.credit}</span>
              <a
                href={zoomedImage.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#075985] hover:underline"
              >
                <span>View source</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
