import React from 'react';
import { ArrowRight, CloudSun, Cpu, Gamepad2, Lightbulb, Smartphone } from 'lucide-react';

interface ProjectsSectionProps {
  onNavigate: (view: 'home' | 'st-joseph-esp' | 'port-city-2' | 'st-joseph-app-demo' | 'st-joseph-led' | 'weather-station') => void;
}

export const ProjectsSection: React.FC<ProjectsSectionProps> = ({ onNavigate }) => {
  const projects = [
    {
      title: 'St. Joseph ESP',
      tag: 'Hardware Project · V17 Dual NodeMCU-32S',
      description:
        'Programmable ESP32 enclosure project with built-in 4×4 membrane keypad, KY-023 joystick, and 1.8" ST7735 TFT screen (V17 uses 2× NodeMCU-32S with 16 exposed GPIOs).',
      action: 'Open Project Page',
      icon: <Cpu className="w-6 h-6 text-[#075985]" aria-hidden="true" />,
      onClick: () => onNavigate('st-joseph-esp'),
      href: '#/st-joseph-esp',
    },
    {
      title: 'Port City 2',
      tag: 'Dedicated Game Page',
      description:
        'Play the 160×128 3D raycast adventure on its own page with Keyboard & Mouse (including Full Screen) or Touch Controls.',
      action: 'Play Port City 2',
      icon: <Gamepad2 className="w-6 h-6 text-[#075985]" aria-hidden="true" />,
      onClick: () => onNavigate('port-city-2'),
      href: '#/port-city-2',
    },
    {
      title: 'St Joseph App Demo',
      tag: 'Interactive Mobile Demo',
      description:
        'Try the planned phone-first app layout with bottom tabs, sticky status bar, low-power checklist, St Joseph script chips, and live p2/p6 simulation.',
      action: 'Open App Demo',
      icon: <Smartphone className="w-6 h-6 text-[#075985]" aria-hidden="true" />,
      onClick: () => onNavigate('st-joseph-app-demo'),
      href: '#/st-joseph-app-demo',
    },
    {
      title: 'St joseph LED',
      tag: 'LED Controller App Demo',
      description:
        'Phone-first LED strip controller demo solving WLED pain points with real hardware photos, pre-flash wiring tests, external 5V safety alerts, USB/OTA upload, Bluetooth remote, and Pattern Maker.',
      action: 'Open LED App Demo',
      icon: <Lightbulb className="w-6 h-6 text-[#075985]" aria-hidden="true" />,
      onClick: () => onNavigate('st-joseph-led'),
      href: '#/st-joseph-led',
    },
    {
      title: 'Weather Station',
      tag: 'Live Weather & ESP32 Project',
      description:
        'Live weather station synced with real city feeds and ESP32 sensor telemetry over Serial/BLE, plus 128×64 OLED readout, wiring guide, and offline simulator.',
      action: 'Open Weather Station',
      icon: <CloudSun className="w-6 h-6 text-[#075985]" aria-hidden="true" />,
      onClick: () => onNavigate('weather-station'),
      href: '#/weather-station',
    },
  ];

  return (
    <section id="projects" className="py-16 lg:py-20 bg-white border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-6 space-y-8">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-light text-[#282523] tracking-tight">
            Projects &amp; <strong className="font-bold">Dedicated Pages</strong>
          </h2>
          <p className="text-base text-slate-600 mt-2">
            Explore St. Joseph ESP, play Port City 2, try the St Joseph Mobile App &amp; LED demos, or check out the ESP32 Weather Station.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((project) => (
            <div
              key={project.title}
              className="bg-[#F4F5F6] border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5 hover:bg-white hover:border-slate-300 transition-colors"
            >
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-lg bg-[#F0F9FF] flex items-center justify-center">
                  {project.icon}
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">{project.tag}</p>
                  <h3 className="text-lg font-bold text-[#1F2328] mt-0.5">{project.title}</h3>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">{project.description}</p>
              </div>

              <a
                href={project.href}
                onClick={(e) => {
                  e.preventDefault();
                  project.onClick();
                }}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#075985] hover:text-[#0C4A6E] transition-colors"
              >
                <span>{project.action}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
