import React, { useMemo, useState } from 'react';
import { Check, Code2, Copy, Download, FileCode2 } from 'lucide-react';
import { CodeCategory, EXAMPLE_SKETCHES, ExampleSketch } from '../utils/exampleCodesData';

const CATEGORY_TABS: Array<{ id: CodeCategory; label: string }> = [
  { id: 'all', label: 'All Examples' },
  { id: 'basics', label: 'Basics' },
  { id: 'sensors', label: 'Sensors' },
  { id: 'comms', label: 'USB / BLE / Wi-Fi' },
];

export const ExampleCodesSection: React.FC = () => {
  const [category, setCategory] = useState<CodeCategory>('all');
  const [selectedId, setSelectedId] = useState<string>(EXAMPLE_SKETCHES[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(
    () => (category === 'all' ? EXAMPLE_SKETCHES : EXAMPLE_SKETCHES.filter((s) => s.category === category)),
    [category]
  );

  const activeSketch: ExampleSketch =
    filtered.find((s) => s.id === selectedId) ?? filtered[0] ?? EXAMPLE_SKETCHES[0];

  const handleCopy = async (sketch: ExampleSketch) => {
    try {
      await navigator.clipboard.writeText(sketch.code);
      setCopiedId(sketch.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownload = (sketch: ExampleSketch) => {
    const blob = new Blob([sketch.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = sketch.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section id="codes" className="py-16 lg:py-20 bg-white border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-6 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl sm:text-4xl font-light text-[#282523] tracking-tight">
              Example <strong className="font-bold">Codes</strong>
            </h2>
            <p className="text-base text-slate-600 mt-2 max-w-2xl">
              Copy or download clean starter sketches for Arduino, ESP32, and Raspberry Pi Pico—from simple LED blinkers to USB, BLE, and Wi-Fi serial receivers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {CATEGORY_TABS.map((tab) => {
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategory(tab.id)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                    active
                      ? 'bg-[#075985] text-white border-[#075985]'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sketch selector list */}
          <div className="lg:col-span-5 grid grid-cols-1 gap-3">
            {filtered.map((sketch) => {
              const active = sketch.id === activeSketch.id;
              return (
                <button
                  key={sketch.id}
                  type="button"
                  onClick={() => setSelectedId(sketch.id)}
                  className={`text-left p-4 rounded-xl border transition-colors ${
                    active
                      ? 'bg-[#F0F9FF] border-[#075985]'
                      : 'bg-[#F4F5F6] border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#1F2328]">{sketch.title}</h3>
                    <span className="text-xs font-medium text-slate-600 shrink-0">{sketch.board}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{sketch.summary}</p>
                </button>
              );
            })}
          </div>

          {/* Code preview card */}
          <div className="lg:col-span-7 bg-[#F4F5F6] border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-[#075985]" aria-hidden="true" />
                  <h3 className="text-base font-bold text-[#1F2328]">{activeSketch.title}</h3>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{activeSketch.filename} · {activeSketch.board}</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopy(activeSketch)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors"
                >
                  {copiedId === activeSketch.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleDownload(activeSketch)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#1F2328] hover:bg-[#075985] rounded-lg transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .ino</span>
                </button>
              </div>
            </div>

            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 text-xs text-slate-700">
              <strong className="text-[#1F2328]">Wiring:</strong> {activeSketch.wiring}
            </div>

            <pre className="p-5 bg-[#1F2328] text-slate-100 text-xs leading-relaxed overflow-x-auto max-h-[380px]">
              <code>{activeSketch.code}</code>
            </pre>
          </div>
        </div>

        {/* St Joseph Language — Coming Next placeholder */}
        <div className="rounded-xl border border-slate-200 bg-[#F4F5F6] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2">
              <FileCode2 className="w-5 h-5 text-[#075985]" aria-hidden="true" />
              <h3 className="text-lg font-bold text-[#1F2328]">St Joseph Coding Language — Coming Next</h3>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              A simple English microcontroller language designed so you can write readable code without boilerplate. The language editor and downloadable compiler file link will be added here next without needing a server.
            </p>
            <div className="pt-2 text-xs text-slate-700 bg-white border border-slate-200 rounded-lg px-4 py-3 whitespace-pre-wrap">
              {'Run forever\nLook p2 for 300ms\nDlook for 200ms\n\nIf p2=high\nThen p6 for 600ms\nTo on\nThen p6 for 400ms\nTo off'}
            </div>
          </div>

          <div className="lg:w-72 shrink-0 bg-white border border-dashed border-slate-300 rounded-xl p-5 text-center space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Compiler File Link</p>
            <p className="text-sm font-bold text-[#1F2328]">Slot Reserved</p>
            <p className="text-xs text-slate-600">
              No server required—your downloadable St Joseph compiler link will appear here once we finish the language tools.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
