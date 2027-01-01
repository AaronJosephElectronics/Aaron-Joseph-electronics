import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Smartphone,
  X,
} from 'lucide-react';

export type InstallableAppKey = 'aje' | 'esp' | 'led' | 'code' | 'cnc' | '3d';

interface AppInstallDetails {
  key: InstallableAppKey;
  name: string;
  shortName: string;
  url: string;
  packageId: string;
  manifestUrl: string;
}

export const PWABUILDER_URL = 'https://www.pwabuilder.com';

export const INSTALLABLE_APPS: Record<InstallableAppKey, AppInstallDetails> = {
  aje: {
    key: 'aje',
    name: 'Aaron Joseph Electronics',
    shortName: 'Aaron Joseph Electronics',
    url: 'https://aaron-joseph-electronics.onrender.com/',
    packageId: 'com.aaronjoseph.electronics',
    manifestUrl: 'https://aaron-joseph-electronics.onrender.com/manifest.webmanifest',
  },
  esp: {
    key: 'esp',
    name: 'St. Joseph ESP',
    shortName: 'St. Joseph ESP',
    url: 'https://aaron-joseph-electronics.onrender.com/st-joseph-esp',
    packageId: 'com.aaronjoseph.stjosephesp',
    manifestUrl: 'https://aaron-joseph-electronics.onrender.com/manifest-st-joseph-esp.json',
  },
  led: {
    key: 'led',
    name: 'St. Joseph LED',
    shortName: 'St. Joseph LED',
    url: 'https://aaron-joseph-electronics.onrender.com/st-joseph-led',
    packageId: 'com.aaronjoseph.stjosephled',
    manifestUrl: 'https://aaron-joseph-electronics.onrender.com/manifest-st-joseph-led.json',
  },
  code: {
    key: 'code',
    name: 'St. Joseph Code',
    shortName: 'St. Joseph Code',
    url: 'https://aaron-joseph-electronics.onrender.com/st-joseph-code',
    packageId: 'com.aaronjoseph.stjosephcode',
    manifestUrl: 'https://aaron-joseph-electronics.onrender.com/manifest-st-joseph-code.json',
  },
  cnc: {
    key: 'cnc',
    name: 'St. Joseph CNC',
    shortName: 'St. Joseph CNC',
    url: 'https://aaron-joseph-electronics.onrender.com/st-joseph-cnc',
    packageId: 'com.aaronjoseph.stjosephcnc',
    manifestUrl: 'https://aaron-joseph-electronics.onrender.com/manifest-st-joseph-cnc.json',
  },
  '3d': {
    key: '3d',
    name: 'St. Joseph 3D',
    shortName: 'St. Joseph 3D',
    url: 'https://aaron-joseph-electronics.onrender.com/st-joseph-3d',
    packageId: 'com.aaronjoseph.stjoseph3d',
    manifestUrl: 'https://aaron-joseph-electronics.onrender.com/manifest-st-joseph-3d.json',
  },
};

const APP_ORDER: InstallableAppKey[] = ['aje', 'esp', 'led', 'code', 'cnc', '3d'];

interface CopyFieldRowProps {
  label: string;
  value: string;
  hint?: string;
}

const CopyFieldRow: React.FC<CopyFieldRowProps> = ({ label, value, hint }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older mobile WebViews where navigator.clipboard may be restricted
      try {
        const input = document.createElement('textarea');
        input.value = value;
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      } catch {
        // ignore copy errors
      }
    }
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-slate-700">{label}</span>
        {hint && <span className="text-[10px] text-slate-500">{hint}</span>}
      </div>
      <div className="flex items-center gap-1.5">
        <code className="flex-1 min-w-0 truncate rounded-md bg-white border border-slate-200 px-2.5 py-1.5 text-[11px] text-slate-900 select-all">
          {value}
        </code>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 rounded-md bg-[#075985] hover:bg-[#0C4A6E] px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors shrink-0"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

interface ApkFallbackGuideContentProps {
  defaultApp: InstallableAppKey;
  allowSwitchApp?: boolean;
}

export const ApkFallbackGuideContent: React.FC<ApkFallbackGuideContentProps> = ({
  defaultApp,
  allowSwitchApp = true,
}) => {
  const [selectedApp, setSelectedApp] = useState<InstallableAppKey>(defaultApp);
  const [copiedAll, setCopiedAll] = useState(false);
  const app = INSTALLABLE_APPS[selectedApp];

  const handleCopyAllForApp = async () => {
    const text = [
      `${app.name} — Android APK Details`,
      `PWABuilder Website: ${PWABUILDER_URL}`,
      `PWA App Link: ${app.url}`,
      `Android Package ID: ${app.packageId}`,
      `App Name / Short Name: ${app.name}`,
      `PWA Manifest Link: ${app.manifestUrl}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedAll(true);
      window.setTimeout(() => setCopiedAll(false), 2000);
    } catch {
      try {
        const input = document.createElement('textarea');
        input.value = text;
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
        setCopiedAll(true);
        window.setTimeout(() => setCopiedAll(false), 2000);
      } catch {
        // ignore copy errors
      }
    }
  };

  return (
    <div className="space-y-4 text-left">
      <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 space-y-1.5">
        <p className="text-xs font-bold text-amber-950">What is PWABuilder?</p>
        <p className="text-xs text-amber-900 leading-relaxed">
          <strong>PWABuilder</strong> is a free, safe website made by Microsoft that converts a
          web app (PWA) link into a normal Android app file (<strong>.apk</strong>). Use it if your
          phone or Chrome browser does not show the <strong>Install app</strong> button.
        </p>
        <div className="pt-1">
          <a
            href={PWABUILDER_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md bg-white border border-amber-300 hover:bg-amber-100 px-2.5 py-1.5 text-[11px] font-semibold text-amber-950 transition-colors"
          >
            <span>Open PWABuilder ({PWABUILDER_URL.replace('https://', '')})</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        </div>
      </div>

      {allowSwitchApp && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold text-slate-700">
            Choose which app you want to install:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {APP_ORDER.map((key) => {
              const info = INSTALLABLE_APPS[key];
              const active = selectedApp === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedApp(key)}
                  className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border transition-colors ${
                    active
                      ? 'bg-[#075985] text-white border-[#075985]'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {info.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="text-xs font-bold text-[#075985]">
            PWA links &amp; Package ID for {app.name}
          </p>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => void handleCopyAllForApp()}
              className="inline-flex items-center gap-1 rounded-md bg-[#075985] hover:bg-[#0C4A6E] px-2.5 py-1 text-[11px] font-semibold text-white transition-colors"
            >
              {copiedAll ? (
                <>
                  <Check className="w-3 h-3" aria-hidden="true" />
                  <span>Copied All</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" aria-hidden="true" />
                  <span>Copy All</span>
                </>
              )}
            </button>
            <a
              href={PWABUILDER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md bg-white border border-[#075985]/30 hover:bg-[#E0F2FE] px-2.5 py-1 text-[11px] font-semibold text-[#075985] transition-colors"
            >
              <span>Open PWABuilder</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          </div>
        </div>

        <CopyFieldRow
          label="PWABuilder Website Link"
          value={PWABUILDER_URL}
          hint="Open in Chrome"
        />
        <CopyFieldRow
          label="PWA App Link (paste in PWABuilder)"
          value={app.url}
          hint="Required"
        />
        <CopyFieldRow
          label="Android Package ID"
          value={app.packageId}
          hint="Prevents conflicts"
        />
        <CopyFieldRow
          label="App Name & Short Name"
          value={app.name}
        />
        <CopyFieldRow
          label="PWA Manifest Link (optional check)"
          value={app.manifestUrl}
        />
      </div>

      {allowSwitchApp && (
        <div className="rounded-xl bg-white border border-slate-200 p-3.5 space-y-2.5">
          <p className="text-xs font-bold text-slate-900">
            All Standalone App PWA Links &amp; Package IDs
          </p>
          <p className="text-[11px] text-slate-500">
            Each app has its own link and unique Package ID so you can install them all at the same
            time on your phone.
          </p>
          <div className="space-y-3">
            {APP_ORDER.map((key) => {
              const info = INSTALLABLE_APPS[key];
              return (
                <div
                  key={key}
                  className="rounded-lg bg-slate-50 border border-slate-200 p-2.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#075985]">{info.name}</span>
                    <a
                      href={info.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 hover:text-[#075985]"
                    >
                      <span>Open</span>
                      <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                    </a>
                  </div>
                  <CopyFieldRow label="PWA Link" value={info.url} />
                  <CopyFieldRow label="Package ID" value={info.packageId} />
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5 text-xs text-slate-700 leading-relaxed">
        <p className="font-bold text-slate-900">
          Step-by-step instructions (Android APK via PWABuilder)
        </p>
        <ol className="list-decimal pl-4 space-y-1.5">
          <li>
            Tap <strong>Open PWABuilder</strong> above (or open{' '}
            <strong>pwabuilder.com</strong> in Chrome).
          </li>
          <li>
            Copy the <strong>PWA App Link</strong> above (<code className="break-all">{app.url}</code>), paste it into the box on PWABuilder, and tap{' '}
            <strong>Start</strong>.
          </li>
          <li>
            Wait a few seconds for the report card to load, then tap{' '}
            <strong>Package for stores</strong> → choose <strong>Android</strong> →{' '}
            <strong>Generate Package</strong> (or <strong>Options</strong>).
          </li>
          <li>
            <strong>Important:</strong> Replace the default <strong>Package ID</strong> with the
            exact unique ID copied above (<code className="break-all">{app.packageId}</code>). If you leave the default ID,
            Android will say <em>&quot;App not installed — conflicts with an existing package&quot;</em>{' '}
            when installing more than one app.
          </li>
          <li>
            Confirm <strong>App name</strong> and <strong>Short name</strong> are{' '}
            <strong>{app.name}</strong>, keep <strong>Signing key</strong> set to{' '}
            <strong>Create new</strong>, and tap <strong>Download Package</strong>.
          </li>
          <li>
            Open your phone&apos;s <strong>Files / Downloads</strong> app, find the downloaded{' '}
            <strong>.zip</strong> file, and extract (unzip) it.
          </li>
          <li>
            Open the extracted folder and tap the <strong>.apk</strong> file inside (usually the
            signed APK).
          </li>
          <li>
            If Android shows a security popup, tap <strong>Settings</strong> → turn on{' '}
            <strong>Allow from this source</strong> → go back and tap <strong>Install</strong>.
          </li>
          <li>
            <strong>Put the icon on your Home Screen:</strong> Swipe up from the bottom of your
            screen to open the <strong>App Drawer</strong>, find <strong>{app.name}</strong>, then
            press and hold the icon and drag it onto your Home Screen.
          </li>
        </ol>
        <p className="text-[11px] text-slate-600 pt-1 border-t border-slate-200">
          <strong>Updating later:</strong> If you ever update the app logo or name, uninstall the old
          APK first, generate a fresh APK with the same Package ID, and install the new one.
        </p>
        <p className="text-[11px] text-slate-600">
          <strong>Why does Android show a warning?</strong> Android shows the &quot;unknown
          source&quot; popup for any app installed outside the Google Play Store. Always make sure
          you only copy the official links shown on this page (
          <a
            href="https://github.com/AaronJosephElectronics/Aaron-Joseph-electronics"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#075985] font-semibold underline hover:text-[#0C4A6E]"
          >
            open-source on GitHub
          </a>
          ).
        </p>
      </div>
    </div>
  );
};

interface ChromeInstallFallbackButtonProps {
  defaultApp: InstallableAppKey;
  allowSwitchApp?: boolean;
  /** 'inline' expands directly below the button; 'modal' opens a scrollable overlay */
  variant?: 'inline' | 'modal';
  className?: string;
}

export const ChromeInstallFallbackButton: React.FC<ChromeInstallFallbackButtonProps> = ({
  defaultApp,
  allowSwitchApp = true,
  variant = 'inline',
  className = '',
}) => {
  const [open, setOpen] = useState(false);

  if (variant === 'modal') {
    return (
      <>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#075985]/30 bg-[#F0F9FF] hover:bg-[#E0F2FE] px-3.5 py-2.5 text-xs font-semibold text-[#075985] transition-colors ${className}`}
        >
          <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Can&apos;t install it from Chrome? Click here</span>
        </button>

        {open && (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Manual Android APK install instructions"
          >
            <div className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden text-left">
              <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 shrink-0">
                <div>
                  <h3 className="text-base font-bold text-[#1F2328]">
                    Can&apos;t install from Chrome?
                  </h3>
                  <p className="text-xs text-slate-500">
                    Copy links, Package ID &amp; install as an Android APK
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close manual install instructions"
                  className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="overflow-y-auto p-5">
                <ApkFallbackGuideContent
                  defaultApp={defaultApp}
                  allowSwitchApp={allowSwitchApp}
                />
              </div>

              <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 shrink-0">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-full rounded-lg bg-[#1F2328] hover:bg-[#075985] py-2.5 text-xs font-semibold text-white transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <div className={`w-full space-y-3 ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-[#075985]/35 bg-white hover:bg-[#F0F9FF] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#075985] transition-colors shadow-xs"
      >
        <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Can&apos;t install it from Chrome? Click here</span>
        {open ? (
          <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
        ) : (
          <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div className="max-w-2xl mx-auto rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-sm">
          <ApkFallbackGuideContent defaultApp={defaultApp} allowSwitchApp={allowSwitchApp} />
        </div>
      )}
    </div>
  );
};
