import React, { useState } from 'react';
import { Check, Copy, Github, Globe } from 'lucide-react';
import { AjeLogo } from './AjeLogo';
import { useLanguage } from '../context/LanguageContext';
import { LANGUAGE_OPTIONS } from '../utils/translations';
import { AppView } from './Navbar';
import { OFFICIAL_GITHUB_REPO, TrustInfoModal, TrustTab } from './TrustInfoModal';

interface FooterProps {
  onNavigate?: (view: AppView, anchor?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const { language, setLanguage, t } = useLanguage();
  const [copiedLink, setCopiedLink] = useState(false);
  const [trustModalOpen, setTrustModalOpen] = useState(false);
  const [trustTab, setTrustTab] = useState<TrustTab>('privacy');

  const openTrustTab = (tab: TrustTab) => {
    setTrustTab(tab);
    setTrustModalOpen(true);
  };

  const handleCopyWebsiteLink = async () => {
    try {
      const url = typeof window !== 'undefined' ? window.location.href.split('#')[0] : '';
      if (url) {
        await navigator.clipboard.writeText(url);
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      }
    } catch {
      // ignore clipboard errors
    }
  };

  const go = (e: React.MouseEvent<HTMLAnchorElement>, view: AppView, anchor?: string) => {
    if (onNavigate) {
      e.preventDefault();
      onNavigate(view, anchor);
    }
  };

  return (
    <footer className="bg-white border-t border-slate-200 py-10">
      <div className="max-w-[1200px] mx-auto px-6 space-y-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <AjeLogo className="w-9 h-6 text-[#075985]" strokeWidth={11} />
            <div>
              <p className="text-sm font-bold text-[#1F2328]">Aaron Joseph Electronics</p>
              <p className="text-xs text-slate-500">
                100+ electronics tools, guides, serial hubs, example code &amp; projects
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={OFFICIAL_GITHUB_REPO}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-[#F4F5F6] hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              <Github className="w-4 h-4 text-slate-800" aria-hidden="true" />
              <span>GitHub</span>
            </a>

            <button
              type="button"
              onClick={() => void handleCopyWebsiteLink()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-[#F4F5F6] hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  <span className="text-emerald-700 font-medium">Link Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                  <span>Copy Website Link</span>
                </>
              )}
            </button>

            <div
              className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#F4F5F6] border border-slate-200"
              role="group"
              aria-label={t.footer.languageLabel}
              data-testid="language-switcher"
            >
              <span className="inline-flex items-center gap-1.5 px-2 text-xs font-medium text-slate-600">
                <Globe className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                <span className="hidden sm:inline">{t.footer.languageLabel}:</span>
              </span>
              {LANGUAGE_OPTIONS.map((opt) => {
                const active = language === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setLanguage(opt.code)}
                    data-testid={`lang-btn-${opt.code}`}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#1F2328] text-white'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {opt.nativeLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-5">
            <a href="#overview" onClick={(e) => go(e, 'home', '#overview')} className="hover:text-[#1F2328]">
              Home
            </a>
            <a href="#hubs" onClick={(e) => go(e, 'home', '#hubs')} className="hover:text-[#1F2328]">
              Serial Hubs
            </a>
            <a href="#calculators" onClick={(e) => go(e, 'home', '#calculators')} className="hover:text-[#1F2328]">
              Calculators
            </a>
            <a href="#part-finders" onClick={(e) => go(e, 'home', '#part-finders')} className="hover:text-[#1F2328]">
              Part Finders
            </a>
            <a href="#pinouts" onClick={(e) => go(e, 'home', '#pinouts')} className="hover:text-[#075985] font-medium">
              Board Pinouts
            </a>
            <a href="#bench-tools" onClick={(e) => go(e, 'home', '#bench-tools')} className="hover:text-[#075985] font-medium">
              Wire &amp; Power Tools
            </a>
            <a href="#codes" onClick={(e) => go(e, 'home', '#codes')} className="hover:text-[#1F2328]">
              Example Codes
            </a>
            <a href="#compilers" onClick={(e) => go(e, 'home', '#compilers')} className="hover:text-[#1F2328]">
              Compilers
            </a>
            <a href="#uploader" onClick={(e) => go(e, 'home', '#uploader')} className="hover:text-[#075985] font-medium">
              Upload &amp; Flasher
            </a>
            <a href="#apps" onClick={(e) => go(e, 'home', '#apps')} className="hover:text-[#075985] font-medium">
              Standalone Apps
            </a>
            <a href="#news" onClick={(e) => go(e, 'home', '#news')} className="hover:text-[#1F2328]">
              News
            </a>
            <a href="#/st-joseph-esp" onClick={(e) => go(e, 'st-joseph-esp')} className="hover:text-[#075985] font-medium">
              St. Joseph ESP
            </a>
            <a href="#/port-city-2" onClick={(e) => go(e, 'port-city-2')} className="hover:text-[#075985] font-medium">
              Port City 2
            </a>
            <a href="#/st-joseph-app-demo" onClick={(e) => go(e, 'st-joseph-app-demo')} className="hover:text-[#075985] font-medium">
              Coding App Demo
            </a>
            <a href="#/st-joseph-led" onClick={(e) => go(e, 'st-joseph-led')} className="hover:text-[#075985] font-medium">
              St. Joseph LED
            </a>
            <a href="#/st-joseph-code" onClick={(e) => go(e, 'st-joseph-code')} className="hover:text-[#075985] font-medium">
              St. Joseph Code
            </a>
            <a href="#/st-joseph-cnc" onClick={(e) => go(e, 'st-joseph-cnc')} className="hover:text-[#075985] font-medium">
              St. Joseph CNC
            </a>
            <a href="#/st-joseph-3d" onClick={(e) => go(e, 'st-joseph-3d')} className="hover:text-[#075985] font-medium">
              St. Joseph 3D
            </a>
            <a href="#/weather-station" onClick={(e) => go(e, 'weather-station')} className="hover:text-[#075985] font-medium">
              Weather Station
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => openTrustTab('privacy')}
              className="hover:text-[#075985] font-medium transition-colors"
            >
              Privacy &amp; Permissions
            </button>
            <button
              type="button"
              onClick={() => openTrustTab('safety')}
              className="hover:text-[#075985] font-medium transition-colors"
            >
              Safety Notice
            </button>
            <button
              type="button"
              onClick={() => openTrustTab('contact')}
              className="hover:text-[#075985] font-medium transition-colors"
            >
              Contact &amp; Report Bug
            </button>
            <span>© {new Date().getFullYear()} Aaron Joseph Electronics</span>
          </div>
        </div>
      </div>

      <TrustInfoModal
        open={trustModalOpen}
        activeTab={trustTab}
        onTabChange={setTrustTab}
        onClose={() => setTrustModalOpen(false)}
      />
    </footer>
  );
};
