import React from 'react';
import { ArrowRight, Calculator, CloudSun, Code2, Usb } from 'lucide-react';
import { AjeLogo } from './AjeLogo';

interface HeroSectionProps {
  onNavigate: (view: 'home' | 'st-joseph-esp' | 'port-city-2' | 'st-joseph-app-demo' | 'st-joseph-led' | 'weather-station') => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onNavigate }) => {
  const quickCards = [
    {
      title: 'Device Hubs & Serial',
      description: 'Connect boards over USB, BLE, or Wi-Fi and monitor live traffic in one place.',
      href: '#hubs',
      icon: <Usb className="w-5 h-5 text-[#075985]" aria-hidden="true" />,
      cta: 'Open Hubs',
    },
    {
      title: 'Live Weather Station',
      description: 'Real-time temperature, humidity, pressure, and wind—ready for your ESP32 with no coding.',
      href: '#weather-station',
      icon: <CloudSun className="w-5 h-5 text-[#075985]" aria-hidden="true" />,
      cta: 'Open Weather Station',
    },
    {
      title: 'Calculators & Part Finders',
      description: 'Circuit math plus dedicated resistor, SMD, capacitor, transistor, regulator, diode, IC & I²C finders.',
      href: '#part-finders',
      icon: <Calculator className="w-5 h-5 text-[#075985]" aria-hidden="true" />,
      cta: 'Open Part Finders',
    },
    {
      title: 'Example Codes & Projects',
      description: 'Starter sketches, helpful guides, and dedicated pages like St. Joseph ESP.',
      href: '#codes',
      icon: <Code2 className="w-5 h-5 text-[#075985]" aria-hidden="true" />,
      cta: 'Explore Code',
    },
  ];

  return (
    <>
      <section id="overview" className="bg-pcb-hero border-b border-slate-200/80 py-16 sm:py-24 px-6">
        <div className="max-w-2xl mx-auto text-center space-y-6">
          <div className="flex flex-col items-center gap-1.5">
            <AjeLogo className="w-64 sm:w-80 h-auto text-[#075985]" strokeWidth={11} />
            <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#282523] tracking-normal leading-[1.15]">
              Aaron Joseph Electronics
            </h1>
          </div>

          <p className="text-base sm:text-lg font-normal text-[#282523]/90 leading-relaxed max-w-[46ch] mx-auto">
            A clean home for calculators, live news packets, USB/BLE/Wi-Fi serial hubs, starter microcontroller sketches, helpful guides, and separate pages for hardware builds like{' '}
            <button
              type="button"
              onClick={() => onNavigate('st-joseph-esp')}
              className="font-semibold text-[#282523] underline decoration-[#282523]/40 underline-offset-4 hover:text-[#075985] hover:decoration-[#075985] transition-colors"
            >
              St. Joseph ESP
            </button>
            .
          </p>

          <div className="pt-2">
            <a
              href="#hubs"
              className="inline-flex items-center justify-center px-8 py-3.5 text-base font-semibold text-white bg-[#282523] hover:bg-[#141211] rounded-full transition-colors whitespace-nowrap"
            >
              Open Serial Hubs
            </a>
          </div>
        </div>
      </section>

      <section className="bg-white border-b border-slate-200 py-10 px-6">
        <div className="max-w-[1200px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickCards.map((card) => (
            <a
              key={card.title}
              href={card.href}
              className="group bg-[#F4F5F6] hover:bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors"
            >
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center">
                  {card.icon}
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[#282523]">{card.title}</h2>
                  <p className="text-xs text-slate-600 leading-relaxed mt-1">{card.description}</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#075985]">
                <span>{card.cta}</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </a>
          ))}
        </div>
      </section>
    </>
  );
};
