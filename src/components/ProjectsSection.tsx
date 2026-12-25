import React from 'react';
import { ArrowRight } from 'lucide-react';

interface ProjectsSectionProps {
  onNavigate: (view: 'home' | 'st-joseph-esp' | 'port-city-2' | 'st-joseph-app-demo' | 'st-joseph-led' | 'weather-station') => void;
}

const PortCityPreview: React.FC = () => (
  <div className="relative h-36 w-full overflow-hidden rounded-xl bg-gradient-to-b from-[#0f172a] via-[#1e293b] to-[#334155] border border-slate-800/40 select-none" aria-hidden="true">
    <svg viewBox="0 0 360 144" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
      {/* Horizon glow */}
      <defs>
        <linearGradient id="pcSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="62%" stopColor="#0c4a6e" />
          <stop offset="100%" stopColor="#0284c7" stopOpacity="0.45" />
        </linearGradient>
      </defs>
      <rect width="360" height="84" fill="url(#pcSky)" />
      {/* Distant skyline silhouettes */}
      <rect x="28" y="42" width="26" height="42" fill="#0f172a" opacity="0.65" />
      <rect x="60" y="28" width="32" height="56" fill="#0f172a" opacity="0.72" />
      <rect x="102" y="48" width="24" height="36" fill="#0f172a" opacity="0.6" />
      <rect x="234" y="44" width="26" height="40" fill="#0f172a" opacity="0.62" />
      <rect x="266" y="24" width="34" height="60" fill="#0f172a" opacity="0.75" />
      <rect x="308" y="46" width="28" height="38" fill="#0f172a" opacity="0.65" />
      {/* Lit windows */}
      <rect x="68" y="38" width="5" height="6" fill="#38bdf8" opacity="0.55" />
      <rect x="78" y="50" width="5" height="6" fill="#fbbf24" opacity="0.65" />
      <rect x="275" y="36" width="5" height="6" fill="#fbbf24" opacity="0.6" />
      <rect x="286" y="48" width="5" height="6" fill="#38bdf8" opacity="0.5" />
      {/* Ground plane & perspective road */}
      <rect y="84" width="360" height="60" fill="#111827" />
      <polygon points="154,84 206,84 300,144 60,144" fill="#1f2937" />
      <line x1="180" y1="84" x2="180" y2="144" stroke="#f59e0b" strokeWidth="2.5" strokeDasharray="8 8" opacity="0.85" />
      <line x1="154" y1="84" x2="60" y2="144" stroke="#38bdf8" strokeWidth="1.2" opacity="0.45" />
      <line x1="206" y1="84" x2="300" y2="144" stroke="#38bdf8" strokeWidth="1.2" opacity="0.45" />
      {/* Spec label */}
      <text x="16" y="24" fill="#bae6fd" fontSize="10" fontFamily="JetBrains Mono, monospace" opacity="0.9">
        160×128 TFT · 3D RAYCAST
      </text>
    </svg>
  </div>
);

const WeatherStationPreview: React.FC = () => (
  <div className="relative h-36 w-full overflow-hidden rounded-xl bg-weather-radar border border-sky-900/40 select-none flex items-end justify-between p-4" aria-hidden="true">
    <div className="space-y-1">
      <p className="font-mono text-[10px] text-sky-200/85">ESP32 · OLED 128×64</p>
      <p className="font-mono text-3xl font-semibold text-white tabular-nums leading-none">
        28.4°C
      </p>
      <p className="text-[11px] text-sky-100/80">Partly Cloudy · Live Feed</p>
    </div>
    <div className="text-right font-mono text-[11px] text-sky-100/90 tabular-nums space-y-1">
      <p>HUM 72%</p>
      <p>BAR 1012 hPa</p>
      <p>WND 9 km/h</p>
    </div>
  </div>
);

export const ProjectsSection: React.FC<ProjectsSectionProps> = ({ onNavigate }) => {
  const projects = [
    {
      title: 'Port City 2',
      meta: 'Interactive 3D Game · Keyboard & Touch',
      description:
        'Explore the 160×128 raycast city with full-screen play, analog thumbstick controls, and the matching 4×4 keypad layout.',
      action: 'Play Port City 2',
      preview: <PortCityPreview />,
      onClick: () => onNavigate('port-city-2'),
      href: '#/port-city-2',
    },
    {
      title: 'Weather Station',
      meta: 'ESP32 Project · Live Feeds & BLE',
      description:
        'Real-time weather synced from public city feeds or your own ESP32 sensors over Serial and BLE, complete with a 128×64 OLED readout and wiring guide.',
      action: 'Open Weather Station',
      preview: <WeatherStationPreview />,
      onClick: () => onNavigate('weather-station'),
      href: '#/weather-station',
    },
  ];

  return (
    <section id="projects" className="py-16 lg:py-20 bg-white border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-6 space-y-10">
        <div className="max-w-2xl mx-auto text-center space-y-2">
          <h2 className="text-3xl sm:text-4xl font-bold text-[#1F2328] tracking-tight">
            Featured Projects
          </h2>
          <p className="text-base text-slate-600">
            Dedicated interactive builds by Aaron Joseph Electronics—open each one in its own full view.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto items-stretch">
          {projects.map((project) => (
            <article
              key={project.title}
              className="group bg-[#F8FAFC] border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-5 hover:bg-white hover:border-[#075985]/35 hover:shadow-sm transition-all duration-200 hover:-translate-y-0.5"
            >
              <div className="space-y-4">
                {project.preview}
                <div>
                  <p className="text-xs font-medium text-slate-500">{project.meta}</p>
                  <h3 className="text-xl font-bold text-[#1F2328] tracking-tight mt-0.5">
                    {project.title}
                  </h3>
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
                <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
              </a>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
