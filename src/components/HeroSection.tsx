import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  CloudSun,
  Code2,
  Columns2,
  Cpu,
  GraduationCap,
  LayoutList,
  Search,
  Star,
  Usb,
} from 'lucide-react';
import { AjeLogo } from './AjeLogo';
import { PWAInstallButton } from '../hooks/usePWAInstall';
import { useExperienceMode } from '../context/ExperienceModeContext';
import { useToolFinder } from '../context/ToolFinderContext';
import { TOOL_REGISTRY } from '../utils/toolRegistry';
import { PinnedFavoritesBar } from './PinnedFavoritesBar';
import { AppView } from './Navbar';

interface HeroSectionProps {
  onNavigate: (view: AppView) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onNavigate }) => {
  const { mode, setMode, isBeginner } = useExperienceMode();
  const {
    layoutStyle,
    setLayoutStyle,
    openSearch,
    jumpToTool,
    jumpToSection,
    isFavorite,
    toggleFavorite,
  } = useToolFinder();

  const [heroQuery, setHeroQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const heroMatches = useMemo(() => {
    const q = heroQuery.trim().toLowerCase();
    if (!q) return [];
    return TOOL_REGISTRY.filter(
      (t) =>
        t.label.toLowerCase().includes(q) ||
        t.sectionName.toLowerCase().includes(q) ||
        t.keywords.some((k) => k.includes(q))
    ).slice(0, 6);
  }, [heroQuery]);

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
      <section id="overview" className="bg-pcb-hero border-b border-slate-200/80 py-12 sm:py-16 lg:py-20 px-6">
        <div className="max-w-3xl mx-auto text-center space-y-6">
          <div className="flex flex-col items-center gap-3">
            <AjeLogo className="w-44 sm:w-56 h-auto text-[#075985]" strokeWidth={11} />
            <h1 className="text-4xl sm:text-5xl lg:text-[3.35rem] font-bold text-[#1F2328] tracking-tight leading-[1.1] text-balance">
              Aaron Joseph Electronics
            </h1>
          </div>

          <p className="text-base sm:text-lg font-normal text-slate-700 leading-relaxed max-w-[52ch] mx-auto">
            100+ practical hardware tools, USB/BLE/Wi-Fi serial hubs, calculators, starter ESP32 code,
            and standalone companion apps built for everyday bench work.
          </p>

          {/* Prominent instant search across all 100+ tools */}
          <div className="relative max-w-xl mx-auto text-left">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (heroMatches.length > 0) {
                  jumpToTool(heroMatches[0]);
                  setHeroQuery('');
                } else {
                  openSearch();
                }
              }}
              className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 shadow-sm focus-within:border-[#075985] focus-within:ring-2 focus-within:ring-[#075985]/20"
            >
              <Search className="w-4 h-4 text-[#075985] shrink-0" aria-hidden="true" />
              <input
                type="search"
                value={heroQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => window.setTimeout(() => setSearchFocused(false), 160)}
                onChange={(e) => setHeroQuery(e.target.value)}
                placeholder="Search 100+ tools: LED resistor, ESP32 pins, buck, OLED, 555..."
                aria-label="Search 100+ electronics tools"
                className="w-full bg-transparent text-sm text-[#1F2328] placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={openSearch}
                className="hidden sm:inline-flex items-center px-2 py-1 text-[11px] font-mono text-slate-600 bg-slate-100 hover:bg-slate-200 rounded border border-slate-200 whitespace-nowrap shrink-0"
                title="Open full tool directory (Ctrl+K)"
              >
                Ctrl+K
              </button>
            </form>

            {searchFocused && heroQuery.trim().length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-2 rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden z-30">
                {heroMatches.length === 0 ? (
                  <div className="px-4 py-3 text-xs text-slate-500 flex items-center justify-between gap-2">
                    <span>No direct match — open the full directory to browse all tools.</span>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        openSearch();
                      }}
                      className="font-semibold text-[#075985] hover:underline whitespace-nowrap shrink-0"
                    >
                      Browse All
                    </button>
                  </div>
                ) : (
                  heroMatches.map((item) => {
                    const fav = isFavorite(item.id);
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-slate-100 last:border-b-0 hover:bg-[#F0F9FF]/70"
                      >
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            jumpToTool(item);
                            setHeroQuery('');
                          }}
                          className="flex-1 text-left min-w-0"
                        >
                          <span className="block text-sm font-semibold text-[#1F2328] truncate">
                            {item.label}
                          </span>
                          <span className="block text-[11px] text-slate-500">
                            {item.sectionName}
                          </span>
                        </button>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            toggleFavorite(item.id);
                          }}
                          aria-label={fav ? `Unpin ${item.label}` : `Pin ${item.label}`}
                          className={`p-1.5 rounded-md ${
                            fav ? 'text-amber-500' : 'text-slate-400 hover:text-amber-500'
                          }`}
                        >
                          <Star className={`w-4 h-4 ${fav ? 'fill-amber-500' : ''}`} />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Primary CTAs */}
          <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#hubs"
              onClick={(e) => {
                e.preventDefault();
                jumpToSection('hubs');
              }}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#1F2328] hover:bg-[#075985] rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <span>Open Serial Hubs</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
            <a
              href="#apps"
              onClick={(e) => {
                e.preventDefault();
                jumpToSection('apps');
              }}
              className="inline-flex items-center justify-center px-6 py-2.5 text-sm font-semibold text-[#1F2328] bg-white hover:bg-slate-50 border border-slate-300 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              Browse Standalone Apps
            </a>
          </div>

          {/* Visible Mode & Layout Selector right above the fold */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <div
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-white border border-slate-200 shadow-xs"
              role="group"
              aria-label="Experience mode"
            >
              <button
                type="button"
                onClick={() => setMode('beginner')}
                aria-pressed={isBeginner}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  isBeginner
                    ? 'bg-[#075985] text-white'
                    : 'text-slate-600 hover:text-[#1F2328]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Beginner</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('student')}
                aria-pressed={mode === 'student'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'student'
                    ? 'bg-[#075985] text-white'
                    : 'text-slate-600 hover:text-[#1F2328]'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Student</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('pro')}
                aria-pressed={mode === 'pro'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'pro'
                    ? 'bg-[#1F2328] text-white'
                    : 'text-slate-600 hover:text-[#1F2328]'
                }`}
              >
                <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pro Engineer</span>
              </button>
            </div>

            <div
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-white border border-slate-200 shadow-xs"
              role="group"
              aria-label="Workspace layout selector"
            >
              <button
                type="button"
                onClick={() => setLayoutStyle('workbench')}
                aria-pressed={layoutStyle === 'workbench'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  layoutStyle === 'workbench'
                    ? 'bg-[#075985] text-white'
                    : 'text-slate-600 hover:text-[#1F2328]'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Workbench</span>
              </button>
              <button
                type="button"
                onClick={() => setLayoutStyle('tabbed')}
                aria-pressed={layoutStyle === 'tabbed'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  layoutStyle === 'tabbed'
                    ? 'bg-[#075985] text-white'
                    : 'text-slate-600 hover:text-[#1F2328]'
                }`}
              >
                <LayoutList className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Tabbed</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-1 text-xs text-slate-600">
            <span>100+ tools · Free &amp; open-source</span>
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
            <span aria-hidden="true" className="text-slate-300">·</span>
            <button
              type="button"
              onClick={() => onNavigate('st-joseph-code')}
              className="font-semibold text-[#075985] hover:text-[#0C4A6E] underline underline-offset-4 decoration-[#075985]/35"
            >
              St. Joseph Code
            </button>
            <PWAInstallButton compact />
          </div>
        </div>
      </section>

      <section className="bg-white border-b border-slate-200 py-8 px-6">
        <div className="max-w-[1200px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickCards.map((card) => (
            <a
              key={card.title}
              href={card.href}
              onClick={(e) => {
                e.preventDefault();
                jumpToSection(card.href);
              }}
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
      <PinnedFavoritesBar />
    </>
  );
};

