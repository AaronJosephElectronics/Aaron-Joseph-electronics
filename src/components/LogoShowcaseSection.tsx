import React, { useState } from 'react';
import { AjeLogo, LogoLayerFocus, getAjeLogoSvgString } from './AjeLogo';

type SurfaceFinish = 'light' | 'slate' | 'pcb';

interface LayerModeOption {
  id: LogoLayerFocus;
  label: string;
  heading: string;
  explanation: string;
}

const LAYER_MODES: LayerModeOption[] = [
  {
    id: 'all',
    label: 'Full AJE Mark',
    heading: 'Unified Ash-Style A+J+E Monogram',
    explanation:
      'Inspired by the Old English ash ligature, the three initials of Aaron Joseph Electronics fuse into a single continuous architectural stroke with balanced cap height and baseline anchors.',
  },
  {
    id: 'aj',
    label: 'A + J Connection',
    heading: 'Right Leg of A Flows Into Left U of J',
    explanation:
      'The descending right leg of the letter A does not terminate flat—it bends seamlessly downward into the left U-hook of J, bridging the first two initials without breaking stroke weight.',
  },
  {
    id: 'je',
    label: 'J + E Shared Stem',
    heading: 'J and E Share One Central Vertical Spine',
    explanation:
      'The right vertical stem rising from J’s U-hook is the exact same vertical spine as the left side of E, allowing all three horizontal bars of E to extend cleanly right.',
  },
  {
    id: 'blueprint',
    label: 'Blueprint Grid',
    heading: 'Geometric Construction & Tangent Anchors',
    explanation:
      'Constructed on a 184×120 engineering grid with 10-unit round-capped strokes, an optical U-overshoot at y=101, and tangent anchor nodes at x=68 and x=110.',
  },
];

const FINISH_STYLES: Record<
  SurfaceFinish,
  {
    label: string;
    containerClass: string;
    primaryColor: string;
    accentColor: string;
    mutedColor: string;
    captionClass: string;
  }
> = {
  light: {
    label: 'Lab White',
    containerClass: 'bg-white border-slate-200 text-slate-900',
    primaryColor: '#0F172A',
    accentColor: '#D95D16',
    mutedColor: 'rgba(15, 23, 42, 0.22)',
    captionClass: 'text-slate-500',
  },
  slate: {
    label: 'Anodized Slate',
    containerClass: 'bg-[#111318] border-slate-800 text-slate-100',
    primaryColor: '#F8FAFC',
    accentColor: '#F97316',
    mutedColor: 'rgba(248, 250, 252, 0.22)',
    captionClass: 'text-slate-400',
  },
  pcb: {
    label: 'PCB Copper',
    containerClass: 'bg-[#0F1E17] border-emerald-950 text-amber-200',
    primaryColor: '#EAB308',
    accentColor: '#F97316',
    mutedColor: 'rgba(234, 179, 8, 0.24)',
    captionClass: 'text-emerald-200/70',
  },
};

export function downloadAjeLogoSvg() {
  const svgText = getAjeLogoSvgString('#0F172A');
  const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'aaron-joseph-electronics-aje-logo.svg';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const LogoShowcaseSection: React.FC = () => {
  const [layerFocus, setLayerFocus] = useState<LogoLayerFocus>('all');
  const [finish, setFinish] = useState<SurfaceFinish>('slate');

  const activeLayer = LAYER_MODES.find((m) => m.id === layerFocus) ?? LAYER_MODES[0];
  const activeFinish = FINISH_STYLES[finish];

  return (
    <div className="pt-6 border-t border-slate-200">
      <div className="mb-6">
        <h3 className="text-base font-bold text-slate-900">
          AJE Ash-Style Ligature Design &amp; Construction
        </h3>
        <p className="text-xs text-slate-600 mt-0.5">
          Inspect how the Aaron Joseph Electronics monogram was constructed and preview surface finishes.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Logo Specimen Canvas */}
        <div className="lg:col-span-7 flex flex-col">
          <div
            className={`flex-1 rounded-xl border p-8 sm:p-10 flex flex-col items-center justify-center min-h-[280px] transition-colors ${activeFinish.containerClass}`}
          >
            <AjeLogo
              className="w-full max-w-[320px] h-auto"
              layerFocus={layerFocus}
              primaryColor={activeFinish.primaryColor}
              accentColor={activeFinish.accentColor}
              mutedColor={activeFinish.mutedColor}
              strokeWidth={10}
              title="Aaron Joseph Electronics AJE Ligature Specimen"
            />

            <div className={`mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs ${activeFinish.captionClass}`}>
              <span>AARON JOSEPH ELECTRONICS</span>
              <span aria-hidden="true">·</span>
              <span>A + J + E LIGATURE</span>
              <span aria-hidden="true">·</span>
              <span>{activeFinish.label.toUpperCase()}</span>
            </div>
          </div>
        </div>

        {/* Geometry & Surface Controls */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-6">
          <div>
            <p className="text-xs font-semibold text-slate-500 mb-2.5">Inspect Ligature Geometry</p>
            <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Logo geometry layers">
              {LAYER_MODES.map((mode) => {
                const selected = layerFocus === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setLayerFocus(mode.id)}
                    className={`px-3.5 py-2.5 text-xs font-semibold rounded-lg border text-left transition-colors whitespace-nowrap truncate ${
                      selected
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 p-4 rounded-xl bg-[#F6F7F9] border border-slate-200">
              <h4 className="text-sm font-semibold text-slate-900 mb-1.5">{activeLayer.heading}</h4>
              <p className="text-sm text-slate-600 leading-relaxed">{activeLayer.explanation}</p>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-500 mb-2.5">Chassis &amp; Silkscreen Finish</p>
            <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200">
              {(Object.keys(FINISH_STYLES) as SurfaceFinish[]).map((key) => {
                const active = finish === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFinish(key)}
                    className={`flex-1 px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white text-slate-900 border border-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {FINISH_STYLES[key].label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
