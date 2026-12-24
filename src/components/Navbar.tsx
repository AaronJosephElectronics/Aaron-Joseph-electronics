import React, { useState } from 'react';
import { Github, Menu, X } from 'lucide-react';
import { AjeLogo } from './AjeLogo';
import { PWAInstallButton } from '../hooks/usePWAInstall';

export type AppView = 'home' | 'st-joseph-esp' | 'port-city-2' | 'st-joseph-app-demo' | 'st-joseph-led' | 'weather-station';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView, anchor?: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeView, onNavigate }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { href: '#weather-station', label: 'Weather' },
    { href: '#hubs', label: 'Hubs' },
    { href: '#calculators', label: 'Calculators' },
    { href: '#part-finders', label: 'Part Finders' },
    { href: '#codes', label: 'Codes' },
    { href: '#compilers', label: 'Compilers' },
    { href: '#uploader', label: 'Uploader' },
    { href: '#apps', label: 'Apps' },
    { href: '#projects', label: 'Projects' },
    { href: '#news', label: 'News' },
  ];

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (activeView !== 'home') {
      e.preventDefault();
      onNavigate('home', href);
    }
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-4 xl:px-6 h-16 flex items-center justify-between gap-4">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('home');
            setMobileMenuOpen(false);
          }}
          className="flex items-center gap-2.5 text-[#1F2328] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#075985] rounded-md py-1"
        >
          <AjeLogo className="w-8 h-5 text-[#075985] shrink-0" strokeWidth={11} />
          <span className="font-serif text-sm xl:text-base font-bold tracking-normal text-[#1F2328] whitespace-nowrap">
            Aaron Joseph Electronics
          </span>
        </a>

        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-2.5 xl:gap-4">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => handleLinkClick(e, item.href)}
              className="text-[13px] xl:text-sm font-medium text-slate-600 hover:text-[#075985] transition-colors whitespace-nowrap shrink-0"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden sm:block">
            <PWAInstallButton compact />
          </div>

          <a
            href="https://github.com/aaronjoseph-electronics/st-joseph-esp"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub Repository"
            className="hidden sm:inline-flex items-center justify-center p-2 rounded-lg border border-slate-300 text-slate-700 hover:text-[#1F2328] hover:bg-slate-100 transition-colors shrink-0"
          >
            <Github className="w-4 h-4" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={() => onNavigate('st-joseph-esp')}
            className="hidden sm:inline-flex items-center justify-center px-3.5 py-2 text-xs font-semibold text-white bg-[#1F2328] hover:bg-[#075985] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            St. Joseph ESP
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#282523] hover:bg-slate-100 transition-colors"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-6 py-4 space-y-2">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => handleLinkClick(e, item.href)}
              className="block py-2 text-sm font-medium text-slate-700 hover:text-[#075985]"
            >
              {item.label}
            </a>
          ))}
          <div className="pt-2 flex flex-wrap items-center gap-2.5">
            <PWAInstallButton compact />
            <a
              href="https://github.com/aaronjoseph-electronics/st-joseph-esp"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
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
              className="flex-1 text-center px-4 py-2 text-sm font-semibold text-white bg-[#1F2328] hover:bg-[#075985] rounded-lg transition-colors"
            >
              St. Joseph ESP
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
