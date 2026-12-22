import React, { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy, Download, ExternalLink, Github } from 'lucide-react';
import { AjeLogo } from './AjeLogo';
import { LogoShowcaseSection, downloadAjeLogoSvg } from './LogoShowcaseSection';
import { useLanguage } from '../context/LanguageContext';

export const MoreSection: React.FC = () => {
  const { t } = useLanguage();
  const [showLogoDesign, setShowLogoDesign] = useState(false);
  const [copiedClone, setCopiedClone] = useState(false);
  const [copiedWebUrl, setCopiedWebUrl] = useState(false);

  const websiteUrl = typeof window !== 'undefined' ? window.location.href.split('#')[0] : 'https://ais-pre-7khq2no5rbb6mqdnysdxnd-719585603636.asia-northeast1.run.app';
  const cloneCmd = 'git clone https://github.com/aaronjoseph-electronics/st-joseph-esp.git';

  const handleCopyClone = async () => {
    try {
      await navigator.clipboard.writeText(cloneCmd);
      setCopiedClone(true);
      setTimeout(() => setCopiedClone(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleCopyWebUrl = async () => {
    try {
      await navigator.clipboard.writeText(websiteUrl);
      setCopiedWebUrl(true);
      setTimeout(() => setCopiedWebUrl(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <section id="more" className="py-14 lg:py-16 bg-white border-t border-slate-200">
      <div className="max-w-[1200px] mx-auto px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-4">
          <div>
            <p className="text-xs font-medium tracking-wide text-slate-500 mb-2">
              {t.more.kicker}
            </p>
            <h2
              className="text-2xl font-bold tracking-tight text-slate-900"
              style={{ textWrap: 'balance'  }}
            >
              {t.more.heading}
            </h2>
          </div>
          <p className="text-sm text-slate-600 max-w-md">{t.more.subtitle}</p>
        </div>

        {/* GitHub & Open Source Repository Card */}
        <div className="rounded-xl bg-[#F6F7F9] border border-slate-200 p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
                <Github className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">GitHub Repository & Open Source Firmware</h3>
                <p className="text-xs text-slate-500">Official ESP32 DevKit v1 C++ source, schematics, and web simulator.</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href="https://github.com/aaronjoseph-electronics/st-joseph-esp"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-[#D95D16] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Github className="w-4 h-4" aria-hidden="true" />
                <span>Open on GitHub</span>
                <ExternalLink className="w-3.5 h-3.5 ml-0.5" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={handleCopyWebUrl}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {copiedWebUrl ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                    <span className="text-emerald-700">Link Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                    <span>Copy St. Joseph Website Link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="pt-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-white border border-slate-200">
              <span className="text-slate-500 truncate mr-2">Website: {websiteUrl}</span>
              <button
                type="button"
                onClick={handleCopyWebUrl}
                className="text-slate-700 hover:text-slate-900 font-semibold shrink-0"
              >
                {copiedWebUrl ? 'Copied' : 'Copy'}
              </button>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900 text-slate-200">
              <span className="text-amber-400 truncate mr-2">{cloneCmd}</span>
              <button
                type="button"
                onClick={handleCopyClone}
                className="text-slate-300 hover:text-white shrink-0 font-sans text-xs"
              >
                {copiedClone ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        </div>

        {/* Brand & Logo Section */}
        <div className="rounded-xl bg-[#F6F7F9] border border-slate-200 p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-12 rounded-lg bg-[#111318] border border-slate-800 flex items-center justify-center shrink-0">
                <AjeLogo className="w-10 h-7 text-white" primaryColor="#F8FAFC" strokeWidth={11} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">{t.more.logoTitle}</h3>
                <p className="text-xs text-slate-600 mt-0.5">{t.more.logoDesc}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={downloadAjeLogoSvg}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.more.downloadSvg}</span>
              </button>

              <button
                type="button"
                aria-expanded={showLogoDesign}
                onClick={() => setShowLogoDesign((prev) => !prev)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-[#D95D16] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <span>{showLogoDesign ? t.more.hideLogo : t.more.viewLogo}</span>
                {showLogoDesign ? (
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {showLogoDesign && (
            <div className="mt-6">
              <LogoShowcaseSection />
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
