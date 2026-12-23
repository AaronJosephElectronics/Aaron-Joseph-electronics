import React from 'react';
import { ArrowRight, Cpu } from 'lucide-react';
import { AjeLogo } from './AjeLogo';
import { AppView } from './Navbar';
import { StandaloneAppIcon, StandaloneAppInstallButton } from './StandaloneAppInstall';

interface StandaloneAppsSectionProps {
  onNavigate: (view: AppView, anchor?: string) => void;
}

export const StandaloneAppsSection: React.FC<StandaloneAppsSectionProps> = ({ onNavigate }) => {
  return (
    <section id="apps" className="py-16 lg:py-20 border-b border-slate-200 bg-apps-grid">
      <div className="max-w-[1200px] mx-auto px-6 space-y-8">
        <div className="max-w-2xl mx-auto text-center space-y-2.5">
          <p className="text-xs font-semibold tracking-wide text-[#075985] uppercase">
            Aaron Joseph Electronics · Official Apps
          </p>
          <h2 className="text-3xl sm:text-4xl font-light text-[#282523] tracking-tight">
            Standalone <strong className="font-bold">Apps</strong>
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">
            Built as standalone apps by <strong className="font-semibold text-slate-900">Aaron Joseph Electronics</strong>—and also included right inside the Aaron Joseph Electronics app and website.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* St. Joseph ESP Standalone App */}
          <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-sm hover:border-[#075985]/40 transition-colors">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <StandaloneAppIcon app="esp" size="md" />
                <span className="text-xs font-semibold text-[#075985] tracking-wide uppercase">
                  Standalone App
                </span>
              </div>

              <div>
                <h3 className="text-2xl font-bold text-[#1F2328] tracking-tight">St. Joseph ESP</h3>
                <p className="text-xs font-medium text-slate-500 mt-1">
                  By Aaron Joseph Electronics · Also built into the AJE App &amp; Website
                </p>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">
                Dedicated phone-first ESP32 companion app with bottom tabs, sticky connection status, low-power checklist, St. Joseph script chips, and live p2/p6 simulation.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onNavigate('st-joseph-app-demo')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg transition-colors"
              >
                <span>Open App</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <StandaloneAppInstallButton
                app="esp"
                onOpenAppPage={() => onNavigate('st-joseph-app-demo')}
              />
              <button
                type="button"
                onClick={() => onNavigate('st-joseph-esp')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-semibold text-[#075985] bg-[#F0F9FF] hover:bg-sky-100 border border-[#075985]/20 rounded-lg transition-colors"
              >
                <Cpu className="w-4 h-4" aria-hidden="true" />
                <span>Hardware Guide</span>
              </button>
            </div>
          </article>

          {/* St. Joseph LED Standalone App */}
          <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-sm hover:border-[#075985]/40 transition-colors">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <StandaloneAppIcon app="led" size="md" />
                <span className="text-xs font-semibold text-[#075985] tracking-wide uppercase">
                  Standalone App
                </span>
              </div>

              <div>
                <h3 className="text-2xl font-bold text-[#1F2328] tracking-tight">St. Joseph LED</h3>
                <p className="text-xs font-medium text-slate-500 mt-1">
                  By Aaron Joseph Electronics · Also built into the AJE App &amp; Website
                </p>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">
                Dedicated phone-first LED strip controller app solving WLED pain points with real hardware photos, pre-flash wiring tests, external 5V safety alerts, USB/OTA upload, Bluetooth remote, and Pattern Maker.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onNavigate('st-joseph-led')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg transition-colors"
              >
                <span>Open App</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <StandaloneAppInstallButton
                app="led"
                onOpenAppPage={() => onNavigate('st-joseph-led')}
              />
            </div>
          </article>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1 text-xs text-slate-600">
          <span className="inline-flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3.5 py-2">
            <AjeLogo className="w-7 h-4 text-[#075985]" strokeWidth={11} />
            <span className="font-semibold text-slate-900">Aaron Joseph Electronics</span>
          </span>
          <span>Use St. Joseph ESP and St. Joseph LED standalone, or right here inside the main website &amp; app.</span>
        </div>
      </div>
    </section>
  );
};
