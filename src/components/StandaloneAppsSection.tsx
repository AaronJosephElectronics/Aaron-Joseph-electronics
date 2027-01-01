import React from 'react';
import { ArrowRight } from 'lucide-react';
import { AppView } from './Navbar';
import { StandaloneAppIcon, StandaloneAppInstallButton } from './StandaloneAppInstall';
import { ChromeInstallFallbackButton } from './ApkFallbackGuide';

interface StandaloneAppsSectionProps {
  onNavigate: (view: AppView, anchor?: string) => void;
}

const STANDALONE_CARDS = [
  {
    key: 'esp' as const,
    view: 'st-joseph-esp' as const,
    title: 'St. Joseph ESP',
    subtitle: 'Bench Supply Console · Dual NodeMCU-32S',
    description:
      'Control and simulate the 0.5V–30V bench power supply with live V/A/W readouts, 4×4 keypad, analog thumbstick, and a 1.8" ST7735 display.',
    highlights: [
      'Full-screen TFT simulator & hardware controls',
      'Built-in apps, games & wiring instructions',
      'Works offline once installed',
    ],
  },
  {
    key: 'led' as const,
    view: 'st-joseph-led' as const,
    title: 'St. Joseph LED',
    subtitle: 'LED Strip Controller · ESP32 Companion',
    description:
      'Phone-first LED strip controller designed to simplify wiring tests, 5V power checks, wireless updates, and custom lighting effects.',
    highlights: [
      'Pre-flash wiring tests & 5V safety alerts',
      'USB/OTA upload & Bluetooth remote control',
      'Built-in Pattern Maker saved on your device',
    ],
  },
  {
    key: 'code' as const,
    view: 'st-joseph-code' as const,
    title: 'St. Joseph Code',
    subtitle: 'Sketch, Compile & Upload via USB OTG · No Ads, No Limits',
    description:
      'One of the only apps where you can sketch, compile real ESP32 .bin firmware, and upload straight through USB OTG — with no ads and no compile or upload limits.',
    highlights: [
      'No ads & no limits — write, compile .bin & flash via OTG',
      'Hardware Safety Shield blocks hazardous ESP32 pins & bad .bin files',
      'Arduino IDE + MicroPython + Live .bin Flasher & Serial Monitor',
    ],
  },
  {
    key: 'cnc' as const,
    view: 'st-joseph-cnc' as const,
    title: 'St. Joseph CNC',
    subtitle: 'Simple GRBL Controller · Phone USB OTG & Desktop',
    description:
      'Clean, beginner-friendly CNC controller for salvaged DVD-drive builds or custom machines — runs live in Simulator Mode or over real USB OTG.',
    highlights: [
      'Works on Android (WebUSB OTG) & PC (Web Serial) with GRBL 1.1',
      'Built-in Text Plotter, SVG importer & calibration wizard',
      'Supports Pen, Craft Blade & optional 3D Pen accessory',
    ],
  },
  {
    key: '2d' as const,
    view: 'st-joseph-2d' as const,
    title: 'St. Joseph 2D',
    subtitle: 'Circuit-Style 2D CAD Sketcher & CNC Sync · Offline Ready',
    description:
      'Draw crisp 2D paths using your real mouse pointer or finger — place lines, angles, curves, shapes & text, then click any part to edit exact mm or degrees.',
    highlights: [
      'Real pointer/touch drafting with endpoint & grid snapping',
      'Click any drawn item to adjust length, angle, thickness & color',
      'Open .SVG files, export .SVG/.GCODE & sync straight to St. Joseph CNC',
    ],
  },
];

export const StandaloneAppsSection: React.FC<StandaloneAppsSectionProps> = ({ onNavigate }) => {
  return (
    <section id="apps" className="py-16 lg:py-20 border-b border-slate-200 bg-apps-grid">
      <div className="max-w-[1200px] mx-auto px-6 space-y-10">
        <div className="max-w-2xl mx-auto text-center space-y-2.5">
          <p className="text-xs font-semibold text-[#075985]">
            Aaron Joseph Electronics · Official Apps
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#1F2328] tracking-tight">
            Standalone Apps
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">
            Install these focused hardware apps directly on your phone or use them right here inside the website.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {STANDALONE_CARDS.map((card) => (
            <article
              key={card.key}
              className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#075985]/40 hover:shadow-sm"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <StandaloneAppIcon app={card.key} size="md" />
                  <span className="text-xs font-medium text-slate-500">
                    Standalone App
                  </span>
                </div>

                <div>
                  <h3 className="font-serif text-2xl font-bold text-[#1F2328] tracking-tight">
                    {card.title}
                  </h3>
                  <p className="text-xs font-medium text-slate-500 mt-1">
                    {card.subtitle}
                  </p>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">
                  {card.description}
                </p>

                <ul className="space-y-1.5 text-xs text-slate-700 pt-1">
                  {card.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span aria-hidden="true" className="text-[#075985] font-bold mt-px">·</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onNavigate(card.view)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Open App</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <StandaloneAppInstallButton
                  app={card.key}
                  onOpenAppPage={() => onNavigate(card.view)}
                />
              </div>
            </article>
          ))}
        </div>

        <div className="flex flex-col items-center gap-3 pt-1">
          <ChromeInstallFallbackButton
            defaultApp="esp"
            allowSwitchApp
            variant="inline"
            className="flex flex-col items-center"
          />
        </div>
      </div>
    </section>
  );
};
