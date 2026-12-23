import React from 'react';
import { ArrowRight, Code2 } from 'lucide-react';
import { AppView } from './Navbar';

interface CodingDemoSectionProps {
  onNavigate: (view: AppView, anchor?: string) => void;
}

export const CodingDemoSection: React.FC<CodingDemoSectionProps> = ({ onNavigate }) => {
  return (
    <section id="demos" className="py-16 lg:py-20 bg-[#F4F5F6] border-t border-slate-200">
      <div className="max-w-[1200px] mx-auto px-6 space-y-6">
        <div className="max-w-2xl mx-auto text-center space-y-2">
          <p className="text-xs font-semibold tracking-wide text-[#075985] uppercase">
            Separate Demo
          </p>
          <h2 className="text-2xl sm:text-3xl font-light text-[#282523] tracking-tight">
            Coding App <strong className="font-bold">Demo</strong>
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            Try the separate phone-first St. Joseph coding app demo separately from the original St. Joseph ESP app above.
          </p>
        </div>

        <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#F0F9FF] border border-[#075985]/15 flex items-center justify-center shrink-0">
              <Code2 className="w-5 h-5 text-[#075985]" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-[#1F2328]">St. Joseph Coding App Demo</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Mobile script editor &amp; simulator with bottom tabs, low-power checklist, script command chips, and live p2/p6 testing.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('st-joseph-app-demo')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <span>Open Demo</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
};
