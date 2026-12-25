import React from 'react';
import { ArrowRight, Calculator, CloudSun, Code2, Usb } from 'lucide-react';
import { AjeLogo } from './AjeLogo';
import { PWAInstallButton } from '../hooks/usePWAInstall';
import { useExperienceMode } from '../context/ExperienceModeContext';

interface HeroSectionProps {
  onNavigate: (view: 'home' | 'st-joseph-esp' | 'port-city-2' | 'st-joseph-app-demo' | 'st-joseph-led' | 'weather-station') => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onNavigate }) => {
  const { isBeginner } = useExperienceMode();
  const quickCards = [
    {
      title: 'Device Hubs & Serial',
      description: 'Connect boards over USB, BLE, or Wi-Fi and monitor live traffic in one console.',
      href: '#hubs',
      icon: <Usb className="w-5 h-5 text-[#075985]" aria-hidden="true" />,
      cta: 'Open Hubs',
    },
    {
      title: 'Live Weather Station',
      description: 'Real-time temperature, humidity, pressure, and wind synced straight to your ESP32.',
      href: '#weather-station',
      icon: <CloudSun className="w-5 h-5 text-[#075985]" aria-hidden="true" />,
      cta: 'Open Weather Station',
    },
    {
      title: 'Calculators & Part Finders',
      description: 'Circuit math plus resistor, SMD, capacitor, transistor, regulator, diode, IC & I²C lookup.',
      href: '#part-finders',
      icon: <Calculator className="w-5 h-5 text-[#075985]" aria-hidden="true" />,
      cta: 'Open Part Finders',
    },
    {
      title: 'Example Codes & Projects',
      description: 'Ready-to-flash Arduino and ESP32 sketches plus dedicated pages for hardware builds.',
      href: '#codes',
      icon: <Code2 className="w-5 h-5 text-[#075985]" aria-hidden="true" />,
      cta: 'Explore Code',
    },
  ];

  return (
    <>
      <section id="overview" className="bg-pcb-hero border-b border-slate-200/80 py-14 sm:py-20 lg:py-24 px-6">
        <div className="max-w-3xl mx-auto text-center space-y-6">
          <div className="flex flex-col items-center gap-3">
            <AjeLogo className="w-48 sm:w-60 h-auto text-[#075985]" strokeWidth={11} />
            <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold text-[#1F2328] tracking-tight leading-[1.1]">
              Aaron Joseph Electronics
            </h1>
          </div>

          <p className="text-base sm:text-lg font-normal text-slate-700 leading-relaxed max-w-[52ch] mx-auto">
            Practical hardware tools, USB/BLE/Wi-Fi serial hubs, calculators, starter ESP32 code,
            and standalone companion apps built for everyday bench work.
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#hubs"
              className="inline-flex items-center justify-center gap-2 px-7 py-3 text-sm sm:text-[15px] font-semibold text-white bg-[#1F2328] hover:bg-[#075985] rounded-xl transition-colors whitespace-nowrap"
            >
              <span>Open Serial Hubs</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
            <a
              href="#apps"
              className="inline-flex items-center justify-center px-6 py-3 text-sm sm:text-[15px] font-semibold text-[#1F2328] bg-white hover:bg-slate-50 border border-slate-300 rounded-xl transition-colors whitespace-nowrap"
            >
              Browse Standalone Apps
            </a>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-1 text-xs text-slate-600">
            <span>Free &amp; open-source</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <button
              type="button"
              onClick={() => onNavigate('st-joseph-esp')}
              className="font-semibold text-[#075985] hover:text-[#0C4A6E] underline underline-offset-4 decoration-[#075985]/35"
            >
              St. Joseph ESP
            </button>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <button
              type="button"
              onClick={() => onNavigate('st-joseph-led')}
              className="font-semibold text-[#075985] hover:text-[#0C4A6E] underline underline-offset-4 decoration-[#075985]/35"
            >
              St. Joseph LED
            </button>
            <PWAInstallButton compact />
          </div>

          <p className="text-xs text-slate-500 pt-1">
            {isBeginner ? (
              <>
                <strong className="text-[#075985]">Beginner Mode:</strong> Start with Board Pinouts, Ohm Finder, LED Power, or Starter Codes · Switch in the 3-lines menu (≡).
              </>
            ) : (
              <>
                <strong className="text-slate-700">Pro Mode:</strong> Full calculators, PCB trace width, Serial Graph Plotter &amp; BOM export · Switch in the 3-lines menu (≡).
              </>
            )}
          </p>
        </div>
      </section>

      <section className="bg-white border-b border-slate-200 py-10 px-6">
        <div className="max-w-[1200px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickCards.map((card) => (
            <a
              key={card.title}
              href={card.href}
              className="group bg-[#F8FAFC] hover:bg-white border border-slate-200 hover:border-[#075985]/35 rounded-xl p-5 flex flex-col justify-between gap-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm"
            >
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-lg bg-white border border-slate-200/90 flex items-center justify-center group-hover:border-[#075985]/30 transition-colors">
                  {card.icon}
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#1F2328] tracking-tight">{card.title}</h2>
                  <p className="text-xs text-slate-600 leading-relaxed mt-1.5">{card.description}</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#075985]">
                <span>{card.cta}</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </a>
          ))}
        </div>
      </section>
    </>
  );
};
