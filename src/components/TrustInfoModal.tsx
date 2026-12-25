import React, { useEffect } from 'react';
import { ExternalLink, Mail, ShieldCheck, TriangleAlert, X } from 'lucide-react';

export type TrustTab = 'privacy' | 'safety' | 'contact';

export const OFFICIAL_GITHUB_REPO =
  'https://github.com/AaronJosephElectronics/Aaron-Joseph-electronics';
export const OFFICIAL_GITHUB_ISSUES = `${OFFICIAL_GITHUB_REPO}/issues`;
export const OFFICIAL_SITE_URL = 'https://aaron-joseph-electronics.onrender.com';

interface TrustInfoModalProps {
  open: boolean;
  activeTab: TrustTab;
  onTabChange: (tab: TrustTab) => void;
  onClose: () => void;
}

const TAB_CONFIG: Array<{ id: TrustTab; label: string; icon: React.ReactNode }> = [
  { id: 'privacy', label: 'Privacy & Permissions', icon: <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" /> },
  { id: 'safety', label: 'Hardware Safety', icon: <TriangleAlert className="w-3.5 h-3.5" aria-hidden="true" /> },
  { id: 'contact', label: 'Contact & Links', icon: <Mail className="w-3.5 h-3.5" aria-hidden="true" /> },
];

export const TrustInfoModal: React.FC<TrustInfoModalProps> = ({
  open,
  activeTab,
  onTabChange,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Privacy, safety, and contact information"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[88vh] flex flex-col rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden text-left">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 shrink-0">
          <div>
            <h2 className="text-base font-bold text-[#1F2328]">
              Aaron Joseph Electronics
            </h2>
            <p className="text-xs text-slate-500">
              Privacy, hardware safety &amp; official project links
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close information window"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 px-5 py-3 bg-slate-50 border-b border-slate-200 shrink-0">
          {TAB_CONFIG.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                  active
                    ? 'bg-[#075985] text-white border-[#075985]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="overflow-y-auto p-5 space-y-4 text-xs text-slate-700 leading-relaxed">
          {activeTab === 'privacy' && (
            <>
              <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/20 p-3.5 text-[#0C4A6E]">
                <p className="font-bold mb-1">Your data stays with you</p>
                <p>
                  This site does not require accounts, does not show ads, and does not sell or
                  share personal data with data brokers.
                </p>
              </div>

              <div className="space-y-2.5">
                <div>
                  <h3 className="font-bold text-slate-900">USB, Bluetooth &amp; Wi-Fi permissions</h3>
                  <p>
                    Browser permissions for USB Serial, Bluetooth (BLE), or local Wi-Fi devices are
                    requested only when you tap a connect button to communicate directly with your
                    own ESP32, Arduino, or bench hardware.
                  </p>
                </div>

                <div>
                  <h3 className="font-bold text-slate-900">Saved preferences</h3>
                  <p>
                    Language choice, saved LED patterns, and tool settings are stored locally inside
                    your browser on your own device so the apps stay fast and work offline.
                  </p>
                </div>

                <div>
                  <h3 className="font-bold text-slate-900">Live weather, news &amp; Q&amp;A</h3>
                  <p>
                    When you load Weather or News, only your chosen city/country is sent to our
                    server to fetch public feeds (Open-Meteo, wttr.in, or public RSS news). If you
                    submit an optional question in the Q&amp;A box, only that question text is sent
                    to generate an answer—never personal passwords or sensitive files.
                  </p>
                </div>

                <div>
                  <h3 className="font-bold text-slate-900">Standard server security</h3>
                  <p>
                    Connections use HTTPS encryption, request rate limits, and protective browser
                    security headers to keep both visitors and the service safe.
                  </p>
                </div>
              </div>
            </>
          )}

          {activeTab === 'safety' && (
            <>
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-amber-950">
                <p className="font-bold mb-1">Work safely with electronics</p>
                <p>
                  Calculators, wiring guides, and simulators are for educational and hobbyist use.
                  Always double-check real circuits with a multimeter before powering them on.
                </p>
              </div>

              <ul className="list-disc pl-4 space-y-2">
                <li>
                  <strong>Disconnect power before rewiring:</strong> Unplug USB and external DC
                  supplies before changing jumpers, sensors, or LED strips.
                </li>
                <li>
                  <strong>Check voltage &amp; polarity twice:</strong> Most ESP32/NodeMCU pins are
                  strictly <strong>3.3V logic</strong>. Connecting 5V or reversed polarity can
                  permanently damage the board.
                </li>
                <li>
                  <strong>Respect current limits (5V LED strips &amp; supplies):</strong> Use thick
                  enough wires, add an inline fuse where appropriate, and never power a large LED
                  strip solely through a NodeMCU board&apos;s USB pin.
                </li>
                <li>
                  <strong>Low-voltage DC only:</strong> Keep these projects separated from mains AC
                  wiring unless you are trained and using properly rated, enclosed hardware.
                </li>
                <li>
                  <strong>Watch for heat:</strong> Immediately power down any regulator, MOSFET,
                  wire, or battery that becomes hot, smells unusual, or sparks.
                </li>
              </ul>
            </>
          )}

          {activeTab === 'contact' && (
            <>
              <p>
                Use only the official links below to access <strong>Aaron Joseph Electronics</strong>,
                check source code, or report a bug.
              </p>

              <div className="space-y-2.5">
                <a
                  href={OFFICIAL_SITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-[#F0F9FF] hover:border-[#075985]/30 p-3 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900">Official Website</p>
                    <p className="text-[11px] text-slate-600 truncate">{OFFICIAL_SITE_URL}</p>
                  </div>
                  <ExternalLink className="w-4 h-4 text-[#075985] shrink-0" aria-hidden="true" />
                </a>

                <a
                  href={OFFICIAL_GITHUB_REPO}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-[#F0F9FF] hover:border-[#075985]/30 p-3 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900">Official GitHub Repository</p>
                    <p className="text-[11px] text-slate-600 truncate">
                      Inspect source code &amp; future official app releases
                    </p>
                  </div>
                  <ExternalLink className="w-4 h-4 text-[#075985] shrink-0" aria-hidden="true" />
                </a>

                <a
                  href={OFFICIAL_GITHUB_ISSUES}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-[#F0F9FF] hover:border-[#075985]/30 p-3 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900">Report a Bug or Ask for Help</p>
                    <p className="text-[11px] text-slate-600 truncate">
                      Open an issue on GitHub Issues
                    </p>
                  </div>
                  <ExternalLink className="w-4 h-4 text-[#075985] shrink-0" aria-hidden="true" />
                </a>
              </div>
            </>
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-lg bg-[#1F2328] hover:bg-[#075985] py-2.5 text-xs font-semibold text-white transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
