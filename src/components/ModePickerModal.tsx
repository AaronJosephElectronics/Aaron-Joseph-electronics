import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, Cpu, GraduationCap } from 'lucide-react';
import { useExperienceMode } from '../context/ExperienceModeContext';
import { AjeLogo } from './AjeLogo';

interface ModePickerModalProps {
  /** Only show automatically on the main site (never block standalone ESP / LED launches). */
  allowAutoOpen?: boolean;
}

export const ModePickerModal: React.FC<ModePickerModalProps> = ({ allowAutoOpen = true }) => {
  const { mode, hasChosenMode, isPickerOpen, setMode, closeModePicker } = useExperienceMode();
  const [step, setStep] = useState<'welcome' | 'mode'>('welcome');

  const visible = isPickerOpen && allowAutoOpen;

  useEffect(() => {
    if (visible) {
      setStep('welcome');
    }
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeModePicker();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible, closeModePicker]);

  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-pcb-hero bg-white px-6 py-10 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="opening-screen-title"
    >
      {step === 'welcome' ? (
        <div className="w-full max-w-lg text-center flex flex-col items-center gap-5 my-auto">
          <AjeLogo className="w-44 sm:w-56 h-auto text-[#075985]" strokeWidth={11} />
          <div className="space-y-2">
            <h1
              id="opening-screen-title"
              className="text-3xl sm:text-4xl font-bold text-[#1F2328] tracking-tight leading-tight"
            >
              Aaron Joseph Electronics
            </h1>
            <p className="text-xl sm:text-2xl font-medium text-slate-600">
              Welcome
            </p>
          </div>

          <div className="pt-4 w-full max-w-xs flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={() => setStep('mode')}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1F2328] hover:bg-[#075985] text-white px-8 py-3.5 text-base font-semibold transition-colors shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#075985]"
            >
              <span>Next</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <p className="text-xs text-slate-500">
              You can turn off this opening screen anytime in the <strong className="text-slate-700">3-lines menu (≡)</strong>.
            </p>
          </div>
        </div>
      ) : (
        <div className="w-full max-w-4xl text-center space-y-6 my-auto">
          <div className="space-y-2 flex flex-col items-center">
            <AjeLogo className="w-16 h-auto text-[#075985]" strokeWidth={11} />
            <h2
              id="opening-screen-title"
              className="text-2xl sm:text-3xl font-bold text-[#1F2328] tracking-tight"
            >
              Do you want to be in:
            </h2>
            <p className="text-sm text-slate-600">
              Pick one to enter Aaron Joseph Electronics.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
            <button
              type="button"
              onClick={() => setMode('beginner')}
              className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-all shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#075985] ${
                hasChosenMode && mode === 'beginner'
                  ? 'border-[#075985] bg-[#F0F9FF] ring-1 ring-[#075985]/25'
                  : 'border-slate-200 bg-white hover:border-[#075985]/60 hover:-translate-y-0.5'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#E0F2FE] text-[#075985] font-mono text-sm font-bold">
                    1
                  </span>
                  {hasChosenMode && mode === 'beginner' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#075985]">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Active</span>
                    </span>
                  ) : (
                    <BookOpen className="w-5 h-5 text-slate-400" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <p className="text-lg font-bold text-[#1F2328]">1. Beginner Mode</p>
                  <p className="text-xs text-slate-600 leading-relaxed mt-1">
                    Simple tips, Ohm Finder, LED Power, board pinouts &amp; starter codes with advanced math tucked away.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center justify-center rounded-xl bg-[#1F2328] hover:bg-[#075985] text-white px-4 py-2.5 text-xs font-semibold transition-colors">
                Start in Beginner Mode
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMode('student')}
              className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-all shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#075985] ${
                hasChosenMode && mode === 'student'
                  ? 'border-[#075985] bg-[#F0F9FF] ring-1 ring-[#075985]/25'
                  : 'border-slate-200 bg-white hover:border-[#075985]/60 hover:-translate-y-0.5'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#E0F2FE] text-[#075985] font-mono text-sm font-bold">
                    2
                  </span>
                  {hasChosenMode && mode === 'student' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#075985]">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Active</span>
                    </span>
                  ) : (
                    <GraduationCap className="w-5 h-5 text-slate-400" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <p className="text-lg font-bold text-[#1F2328]">2. Student Mode</p>
                  <p className="text-xs text-slate-600 leading-relaxed mt-1">
                    School &amp; B.Tech / M.Tech labs: step-by-step solver, quiz, K-Map, Op-Amp Bode, DSP/FFT, MCU registers, viva &amp; printable formulas.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center justify-center rounded-xl bg-[#075985] hover:bg-[#0C4A6E] text-white px-4 py-2.5 text-xs font-semibold transition-colors">
                Start in Student Mode
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMode('pro')}
              className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-all shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#075985] ${
                hasChosenMode && mode === 'pro'
                  ? 'border-[#075985] bg-[#F0F9FF] ring-1 ring-[#075985]/25'
                  : 'border-slate-200 bg-white hover:border-[#075985]/60 hover:-translate-y-0.5'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#E0F2FE] text-[#075985] font-mono text-sm font-bold">
                    3
                  </span>
                  {hasChosenMode && mode === 'pro' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#075985]">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Active</span>
                    </span>
                  ) : (
                    <Cpu className="w-5 h-5 text-slate-400" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <p className="text-lg font-bold text-[#1F2328]">3. Professional Mode</p>
                  <p className="text-xs text-slate-600 leading-relaxed mt-1">
                    Full bench right up front: all 9 calculators, PCB trace width, sleep budgets, Serial Graph Plotter &amp; BOM export.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center justify-center rounded-xl bg-[#1F2328] hover:bg-[#075985] text-white px-4 py-2.5 text-xs font-semibold transition-colors">
                Start in Professional Mode
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-1 text-xs text-slate-500">
            <button
              type="button"
              onClick={() => setStep('welcome')}
              className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-[#075985] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back</span>
            </button>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>Switch mode or turn off this screen in the <strong className="text-slate-700">3-lines menu (≡)</strong></span>
          </div>
        </div>
      )}
    </div>
  );
};
