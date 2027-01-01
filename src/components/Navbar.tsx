import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Check, ChevronDown, Columns2, Cpu, Github, GraduationCap, LayoutList, Menu, Search, X } from 'lucide-react';
import { AjeLogo } from './AjeLogo';
import { OFFICIAL_GITHUB_REPO } from './TrustInfoModal';
import { PWAInstallButton } from '../hooks/usePWAInstall';
import { ExperienceMode, useExperienceMode } from '../context/ExperienceModeContext';
import { useToolFinder } from '../context/ToolFinderContext';

export type AppView = 'home' | 'st-joseph-esp' | 'port-city-2' | 'st-joseph-app-demo' | 'st-joseph-led' | 'st-joseph-code' | 'st-joseph-cnc' | 'st-joseph-2d' | 'weather-station';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView, anchor?: string) => void;
}

const TOOL_LINKS = [
  { href: '#student-lab', label: 'Student Mode Labs', detail: 'Solver, quiz, K-Map, Bode, DSP & formulas' },
  { href: '#hubs', label: 'Serial Hubs', detail: 'USB, BLE & Wi-Fi console' },
  { href: '#calculators', label: 'Calculators', detail: 'Ohm, LED, RC & timer math' },
  { href: '#part-finders', label: 'Part Finders', detail: 'Resistor, SMD, IC & I²C lookup' },
  { href: '#pinouts', label: 'Board Pinouts', detail: 'ESP32, S3, NodeMCU, Uno & Pico' },
  { href: '#wiring-builder', label: 'Safe Pin & Auto-Wiring', detail: 'ESP32, Uno & Pico conflict-free pin builder' },
  { href: '#bench-tools', label: 'Ohm, LED & Power Tools', detail: "Ohm's law, LED, AWG, fuse & BOM" },
  { href: '#beginner-guide', label: 'Beginner Guides', detail: 'Starter builds, errors, meter & safety' },
  { href: '#leds-motors-tools', label: 'LEDs, Audio & Motors', detail: 'Easy RGB, buzzer, servo & relay helpers' },
  { href: '#pro-tools', label: 'Pro Engineering Lab', detail: 'Thermal, CRC, I²C, ADC, Flash & Op-Amp' },
  { href: '#power-tools', label: 'Power & Charging', detail: 'Solar, LiPo, LM317, Buck, Zener & USB' },
  { href: '#passives-tools', label: 'Passives & Timing', detail: 'RC/RLC, snubber, NTC, LDR & coils' },
  { href: '#firmware-tools', label: 'MCU & Firmware', detail: 'ESP32 PWM, sleep, OLED bitmap, UART & IEEE754' },
  { href: '#rf-pcb-tools', label: 'RF, Antennas & PCB', detail: 'Trace width, via current, 50Ω Z₀, antenna & link' },
  { href: '#interactive-bench', label: 'Interactive Bench', detail: 'Signal gen, PWM/SPI scope, reflow timer, stock & caps' },
  { href: '#beginner-helpers', label: 'Wiring & Setup Helpers', detail: 'Breadboard map, pull-up, polarity, logic & smoke test' },
  { href: '#codes', label: 'Example Codes', detail: 'Starter Arduino & ESP32 sketches' },
  { href: '#compilers', label: 'Compilers', detail: 'Quick board & IDE references' },
  { href: '#uploader', label: 'Upload & Flasher', detail: 'Flash firmware over USB' },
];

const PRIMARY_LINKS = [
  { href: '#apps', label: 'Apps' },
  { href: '#projects', label: 'Projects' },
  { href: '#weather-station', label: 'Weather' },
  { href: '#news', label: 'News' },
];

export const Navbar: React.FC<NavbarProps> = ({ activeView, onNavigate }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [desktopMenuOpen, setDesktopMenuOpen] = useState(false);
  const [modeMenuExpanded, setModeMenuExpanded] = useState(true);
  const toolsRef = useRef<HTMLDivElement>(null);
  const desktopMenuRef = useRef<HTMLDivElement>(null);
  const { mode, setMode, showOpeningScreen, setShowOpeningScreen, openModePicker } = useExperienceMode();
  const { openSearch, jumpToSection, layoutStyle, setLayoutStyle } = useToolFinder();

  const visibleToolLinks = TOOL_LINKS.filter((item) => {
    if (
      mode === 'beginner' &&
      (item.href === '#student-lab' ||
        item.href === '#pro-tools' ||
        item.href === '#power-tools' ||
        item.href === '#passives-tools' ||
        item.href === '#firmware-tools' ||
        item.href === '#rf-pcb-tools')
    ) {
      return false;
    }
    if (mode === 'pro' && (item.href === '#student-lab' || item.href === '#beginner-guide' || item.href === '#leds-motors-tools' || item.href === '#beginner-helpers')) {
      return false;
    }
    return true;
  });

  const handleSelectMode = (next: ExperienceMode) => {
    setMode(next);
    setDesktopMenuOpen(false);
    setMobileMenuOpen(false);
  };

  useEffect(() => {
    if (!toolsOpen && !desktopMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (toolsRef.current && !toolsRef.current.contains(event.target as Node)) {
        setToolsOpen(false);
      }
      if (desktopMenuRef.current && !desktopMenuRef.current.contains(event.target as Node)) {
        setDesktopMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setToolsOpen(false);
        setDesktopMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [toolsOpen, desktopMenuOpen]);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    if (activeView !== 'home') {
      onNavigate('home', href);
    } else {
      jumpToSection(href);
    }
    setToolsOpen(false);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90">
      <div className="max-w-[1200px] mx-auto px-5 xl:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Clean single-line brand mark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('home');
            setToolsOpen(false);
            setMobileMenuOpen(false);
          }}
          className="flex items-center gap-2.5 text-[#1F2328] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#075985] rounded-md py-1"
        >
          <AjeLogo className="w-8 h-5 text-[#075985] shrink-0" strokeWidth={11} />
          <span className="text-sm sm:text-[15px] font-bold tracking-tight text-[#1F2328] whitespace-nowrap">
            Aaron Joseph Electronics
          </span>
        </a>

        {/* Zone 2: Calm 5-item navigation bar */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
          <div className="relative" ref={toolsRef}>
            <button
              type="button"
              onClick={() => setToolsOpen((prev) => !prev)}
              aria-expanded={toolsOpen}
              aria-haspopup="menu"
              className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-[#075985] transition-colors whitespace-nowrap shrink-0 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#075985] rounded-md"
            >
              <span>Tools</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${toolsOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>

            {toolsOpen && (
              <div
                role="menu"
                className="absolute left-0 top-full mt-2.5 w-64 rounded-xl bg-white border border-slate-200 shadow-lg p-1.5 z-50"
              >
                {visibleToolLinks.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    role="menuitem"
                    onClick={(e) => handleLinkClick(e, item.href)}
                    className="block rounded-lg px-3 py-2 hover:bg-[#F0F9FF] transition-colors group"
                  >
                    <span className="block text-sm font-semibold text-[#1F2328] group-hover:text-[#075985]">
                      {item.label}
                    </span>
                    <span className="block text-[11px] text-slate-500 mt-0.5">
                      {item.detail}
                    </span>
                  </a>
                ))}
              </div>
            )}
          </div>

          {PRIMARY_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => handleLinkClick(e, item.href)}
              className="text-sm font-medium text-slate-600 hover:text-[#075985] hover:underline underline-offset-8 decoration-[#075985]/40 transition-colors whitespace-nowrap shrink-0"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Primary action + 3-lines menu (Mode switcher on both mobile & desktop) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openSearch}
            aria-label="Find any tool (Ctrl+K)"
            title="Find any tool (Ctrl+K)"
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-semibold text-slate-700 bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Search className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
            <span className="hidden sm:inline">Find Tool</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('st-joseph-esp')}
            className="hidden lg:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-[#1F2328] hover:bg-[#075985] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Open St. Joseph ESP
          </button>

          <div className="relative hidden lg:block" ref={desktopMenuRef}>
            <button
              type="button"
              onClick={() => setDesktopMenuOpen((prev) => !prev)}
              aria-expanded={desktopMenuOpen}
              aria-haspopup="menu"
              aria-label={desktopMenuOpen ? 'Close menu' : 'Open menu and select mode'}
              title="Menu · Select Mode"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-[#1F2328] hover:bg-slate-100 hover:border-slate-300 transition-colors"
            >
              {desktopMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

            {desktopMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-2.5 w-64 rounded-xl bg-white border border-slate-200 shadow-lg p-2 z-50 space-y-1.5"
              >
                <button
                  type="button"
                  onClick={() => setModeMenuExpanded((prev) => !prev)}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 rounded-lg"
                >
                  <span>Select Mode</span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#075985]">
                    <span>{mode === 'beginner' ? 'Beginner' : mode === 'student' ? 'Student' : 'Pro'}</span>
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${modeMenuExpanded ? 'rotate-180' : ''}`} />
                  </span>
                </button>
                {modeMenuExpanded && (
                  <div className="grid grid-cols-1 gap-1 px-1 pb-1">
                    {(
                      [
                        { id: 'beginner' as const, label: 'Beginner Mode', desc: 'Guided tips & calm layout', icon: <BookOpen className="w-4 h-4" /> },
                        { id: 'student' as const, label: 'Student Mode', desc: 'School & B.Tech / M.Tech labs', icon: <GraduationCap className="w-4 h-4" /> },
                        { id: 'pro' as const, label: 'Pro Mode', desc: 'All tools & dense specs', icon: <Cpu className="w-4 h-4" /> },
                      ]
                    ).map((opt) => {
                      const active = mode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={active}
                          onClick={() => handleSelectMode(opt.id)}
                          className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                            active
                              ? 'bg-[#F0F9FF] text-[#075985] border border-[#075985]/30'
                              : 'hover:bg-slate-50 text-slate-800 border border-transparent'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span className={active ? 'text-[#075985]' : 'text-slate-500'}>{opt.icon}</span>
                            <span className="min-w-0">
                              <span className="block text-xs font-semibold">{opt.label}</span>
                              <span className="block text-[10px] text-slate-500">{opt.desc}</span>
                            </span>
                          </span>
                          {active && <Check className="w-3.5 h-3.5 shrink-0 text-[#075985]" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="border-t border-slate-100 pt-1.5 px-1 space-y-1.5">
                  <div className="px-1.5 py-1 space-y-1">
                    <span className="block text-[11px] font-semibold text-slate-500">Page Layout</span>
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setLayoutStyle('workbench');
                          setDesktopMenuOpen(false);
                        }}
                        className={`inline-flex items-center justify-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-semibold border transition-colors whitespace-nowrap ${
                          layoutStyle === 'workbench'
                            ? 'bg-[#075985] text-white border-[#075985]'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <Columns2 className="w-3 h-3" aria-hidden="true" />
                        <span>Workbench</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLayoutStyle('tabbed');
                          setDesktopMenuOpen(false);
                        }}
                        className={`inline-flex items-center justify-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-semibold border transition-colors whitespace-nowrap ${
                          layoutStyle === 'tabbed'
                            ? 'bg-[#075985] text-white border-[#075985]'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <LayoutList className="w-3 h-3" aria-hidden="true" />
                        <span>Tabbed</span>
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-1.5 py-1">
                    <span className="text-xs font-semibold text-slate-700">Opening Screen</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={showOpeningScreen}
                      onClick={() => setShowOpeningScreen(!showOpeningScreen)}
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                        showOpeningScreen ? 'bg-[#075985]' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                          showOpeningScreen ? 'translate-x-4.5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDesktopMenuOpen(false);
                      openModePicker();
                    }}
                    className="w-full text-left px-1.5 py-1 text-[11px] font-semibold text-[#075985] hover:underline"
                  >
                    Show opening screen now
                  </button>
                  <div className="border-t border-slate-100 pt-1.5 flex justify-center">
                    <PWAInstallButton compact />
                  </div>
                  <a
                    href={OFFICIAL_GITHUB_REPO}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setDesktopMenuOpen(false)}
                    className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    <Github className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>GitHub Repository</span>
                  </a>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#1F2328] hover:bg-slate-100 transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-5 py-4 space-y-4 max-h-[82vh] overflow-y-auto">
          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5 space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-semibold text-slate-700">Select Mode</span>
              <span className="text-[11px] font-semibold text-[#075985]">
                Currently: {mode === 'beginner' ? 'Beginner' : mode === 'student' ? 'Student' : 'Pro'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'beginner' as const, label: 'Beginner', icon: <BookOpen className="w-3.5 h-3.5" /> },
                  { id: 'student' as const, label: 'Student', icon: <GraduationCap className="w-3.5 h-3.5" /> },
                  { id: 'pro' as const, label: 'Pro', icon: <Cpu className="w-3.5 h-3.5" /> },
                ]
              ).map((opt) => {
                const active = mode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectMode(opt.id)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-[#075985] text-white border-[#075985]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-[#075985]/40'
                    }`}
                  >
                    {opt.icon}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-200/80">
              <button
                type="button"
                onClick={() => {
                  setLayoutStyle('workbench');
                  setMobileMenuOpen(false);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors whitespace-nowrap ${
                  layoutStyle === 'workbench'
                    ? 'bg-[#1F2328] text-white border-[#1F2328]'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Workbench Layout</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLayoutStyle('tabbed');
                  setMobileMenuOpen(false);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors whitespace-nowrap ${
                  layoutStyle === 'tabbed'
                    ? 'bg-[#1F2328] text-white border-[#1F2328]'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                <LayoutList className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Tabbed Layout</span>
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-slate-200/80 pt-2 mt-1 px-1">
              <div className="space-y-0.5">
                <span className="block text-xs font-semibold text-slate-700">Opening Screen</span>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openModePicker();
                  }}
                  className="block text-[11px] font-semibold text-[#075985] hover:underline"
                >
                  Show now
                </button>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={showOpeningScreen}
                aria-label="Toggle opening screen"
                onClick={() => setShowOpeningScreen(!showOpeningScreen)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                  showOpeningScreen ? 'bg-[#075985]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    showOpeningScreen ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {PRIMARY_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleLinkClick(e, item.href)}
                className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-800 bg-slate-50 hover:bg-[#F0F9FF] hover:text-[#075985] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="space-y-1 pt-2 border-t border-slate-100">
            <p className="px-2 text-xs font-medium text-slate-500">Workbench Tools</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
              {visibleToolLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => handleLinkClick(e, item.href)}
                  className="flex items-baseline justify-between gap-2 rounded-lg px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#075985]"
                >
                  <span className="font-medium">{item.label}</span>
                  <span className="text-[11px] text-slate-400 truncate">{item.detail}</span>
                </a>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
            <PWAInstallButton compact />
            <a
              href={OFFICIAL_GITHUB_REPO}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              <Github className="w-4 h-4" aria-hidden="true" />
              <span>GitHub</span>
            </a>
            <button
              type="button"
              onClick={() => {
                onNavigate('st-joseph-esp');
                setMobileMenuOpen(false);
              }}
              className="flex-1 min-w-[160px] text-center px-4 py-2 text-xs font-semibold text-white bg-[#1F2328] hover:bg-[#075985] rounded-lg transition-colors whitespace-nowrap"
            >
              Open St. Joseph ESP
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
