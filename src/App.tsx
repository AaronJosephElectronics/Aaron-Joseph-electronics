import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { AppView, Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { WeatherStationSpotlight } from './components/WeatherStationSpotlight';
import { SerialHubSection } from './components/SerialHubSection';
import { NewsSection } from './components/NewsSection';
import { ElectronicsLabSection } from './components/ElectronicsLabSection';
import { PartFinderSection } from './components/PartFinderSection';
import { BoardPinoutSection } from './components/BoardPinoutSection';
import { BenchToolsSection } from './components/BenchToolsSection';
import { PowerBatteriesSection } from './components/PowerBatteriesSection';
import { PassivesTimingSection } from './components/PassivesTimingSection';
import { FirmwareMcuSection } from './components/FirmwareMcuSection';
import { RfPcbSection } from './components/RfPcbSection';
import { InteractiveBenchSection } from './components/InteractiveBenchSection';
import { BeginnerGuideSection } from './components/BeginnerGuideSection';
import { BeginnerMediaMotorsSection } from './components/BeginnerMediaMotorsSection';
import { BeginnerHelpersSection } from './components/BeginnerHelpersSection';
import { ProWorkbenchSection } from './components/ProWorkbenchSection';
import { ExampleCodesSection } from './components/ExampleCodesSection';
import { CompilersSection } from './components/CompilersSection';
import { UploadCodeSection } from './components/UploadCodeSection';
import { StandaloneAppsSection } from './components/StandaloneAppsSection';
import { StandaloneAppIcon, StandaloneAppInstallButton } from './components/StandaloneAppInstall';
import { ProjectsSection } from './components/ProjectsSection';
import { CodingDemoSection } from './components/CodingDemoSection';
import { InteractiveConsoleSection } from './components/InteractiveConsoleSection';
import { ProjectSimulatorSection } from './components/ProjectSimulatorSection';
import { HowToMakeSection } from './components/HowToMakeSection';
import { PortCity2Page } from './components/PortCity2Page';
import { StJosephAppDemoPage } from './components/StJosephAppDemoPage';
import { StJosephLedDemoPage } from './components/StJosephLedDemoPage';
import { WeatherStationPage } from './components/WeatherStationPage';
import { Footer } from './components/Footer';
import { TrustInfoModal, TrustTab } from './components/TrustInfoModal';
import { ModePickerModal } from './components/ModePickerModal';
import { InstallStatusBanner, OfflineIndicator, usePWAInstall } from './hooks/usePWAInstall';

function viewFromLocation(): AppView {
  if (typeof window === 'undefined') return 'home';
  const path = window.location.pathname;
  const hash = window.location.hash;
  if (path === '/st-joseph-esp' || hash.startsWith('#/st-joseph-esp')) return 'st-joseph-esp';
  if (path === '/st-joseph-led' || hash.startsWith('#/st-joseph-led')) return 'st-joseph-led';
  if (hash.startsWith('#/port-city-2')) return 'port-city-2';
  if (hash.startsWith('#/st-joseph-app-demo')) return 'st-joseph-app-demo';
  if (hash.startsWith('#/weather-station')) return 'weather-station';
  return 'home';
}

export default function App() {
  const [view, setView] = useState<AppView>(() => viewFromLocation());
  const [trustModalOpen, setTrustModalOpen] = useState(false);
  const [trustTab, setTrustTab] = useState<TrustTab>('privacy');
  const { installPhase, resetInstallStatus } = usePWAInstall();

  const openTrustTab = (tab: TrustTab) => {
    setTrustTab(tab);
    setTrustModalOpen(true);
  };

  useEffect(() => {
    const onLocationChange = () => {
      setView(viewFromLocation());
    };
    window.addEventListener('hashchange', onLocationChange);
    window.addEventListener('popstate', onLocationChange);
    return () => {
      window.removeEventListener('hashchange', onLocationChange);
      window.removeEventListener('popstate', onLocationChange);
    };
  }, []);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !navigator.onLine ||
      !('serviceWorker' in navigator)
    ) {
      return;
    }
    let cancelled = false;
    void navigator.serviceWorker.ready
      .then(async () => {
        if (cancelled || !navigator.onLine) return;
        await Promise.allSettled([
          fetch('/st-joseph-esp', { credentials: 'same-origin' }),
          fetch('/st-joseph-led', { credentials: 'same-origin' }),
        ]);
      })
      .catch(() => {
        // Ignore offline/SW pre-warm errors
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const meta =
      view === 'st-joseph-esp'
        ? {
            manifest: '/manifest-st-joseph-esp.json',
            appleIcon: '/st-joseph-esp-apple.png',
            icon: '/st-joseph-esp-192.png',
            title: 'St. Joseph ESP — Aaron Joseph Electronics',
            appTitle: 'St. Joseph ESP',
          }
        : view === 'st-joseph-led'
          ? {
              manifest: '/manifest-st-joseph-led.json',
              appleIcon: '/st-joseph-led-apple.png',
              icon: '/st-joseph-led-192.png',
              title: 'St. Joseph LED — Aaron Joseph Electronics',
              appTitle: 'St. Joseph LED',
            }
          : {
              manifest: '/manifest.webmanifest',
              appleIcon: '/apple-touch-icon.png',
              icon: '/pwa-192x192.png',
              title: 'Aaron Joseph Electronics — Tools, Serial Hubs & Apps',
              appTitle: 'Aaron Joseph Electronics',
            };

    document.title = meta.title;

    const manifestLink = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    if (manifestLink) {
      manifestLink.setAttribute('href', meta.manifest);
    }

    const appleIconLink = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
    if (appleIconLink) {
      appleIconLink.setAttribute('href', meta.appleIcon);
    }

    const pngIconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"][type="image/png"]');
    if (pngIconLink) {
      pngIconLink.setAttribute('href', meta.icon);
    }

    const svgIconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"][type="image/svg+xml"]');
    if (svgIconLink) {
      if (view === 'st-joseph-esp' || view === 'st-joseph-led') {
        svgIconLink.setAttribute('type', 'image/png');
        svgIconLink.setAttribute('href', meta.icon);
      } else {
        svgIconLink.setAttribute('type', 'image/svg+xml');
        svgIconLink.setAttribute('href', '/icon.svg');
      }
    }

    const appleTitleMeta = document.querySelector<HTMLMetaElement>(
      'meta[name="apple-mobile-web-app-title"]'
    );
    if (appleTitleMeta) {
      appleTitleMeta.setAttribute('content', meta.appTitle);
    }
  }, [view]);

  const navigate = useCallback((nextView: AppView, anchor?: string) => {
    if (nextView === 'st-joseph-esp' && window.location.pathname !== '/st-joseph-esp') {
      // Full page navigation so the server injects the St. Joseph ESP standalone manifest natively.
      window.location.assign('/st-joseph-esp');
      return;
    }
    if (nextView === 'st-joseph-led' && window.location.pathname !== '/st-joseph-led') {
      // Full page navigation so the server injects the St. Joseph LED standalone manifest natively.
      window.location.assign('/st-joseph-led');
      return;
    }
    if (
      nextView === 'home' &&
      (window.location.pathname === '/st-joseph-esp' ||
        window.location.pathname === '/st-joseph-led')
    ) {
      window.location.assign(anchor ? `/${anchor}` : '/');
      return;
    }

    setView(nextView);
    if (nextView === 'st-joseph-esp') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (nextView === 'port-city-2') {
      window.location.hash = '#/port-city-2';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (nextView === 'st-joseph-app-demo') {
      window.location.hash = '#/st-joseph-app-demo';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (nextView === 'st-joseph-led') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (nextView === 'weather-station') {
      window.location.hash = '#/weather-station';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (anchor) {
      window.history.replaceState(null, '', anchor);
      window.setTimeout(() => {
        document.querySelector(anchor)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
    } else {
      window.history.replaceState(null, '', window.location.pathname);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const isIndependentApp = view === 'st-joseph-esp' || view === 'st-joseph-led';
  const ajeWebsiteUrl = 'https://aaron-joseph-electronics.onrender.com/';

  return (
    <div id="top" className="min-h-screen flex flex-col bg-white text-[#1F2328]">
      {!isIndependentApp && <Navbar activeView={view} onNavigate={navigate} />}

      {isIndependentApp && (
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/st-joseph-photo.png"
                alt={view === 'st-joseph-esp' ? 'St. Joseph ESP logo' : 'St. Joseph LED logo'}
                className="w-7 h-8 object-contain shrink-0"
              />
              <span className="font-serif text-sm sm:text-base font-bold text-[#1F2328] truncate">
                {view === 'st-joseph-esp' ? 'St. Joseph ESP' : 'St. Joseph LED'}
              </span>
              <span className="hidden sm:inline text-xs font-medium text-slate-500 whitespace-nowrap">
                · Independent App
              </span>
            </div>
            <a
              href={ajeWebsiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#075985] hover:text-[#0C4A6E] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Aaron Joseph Electronics Website</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </header>
      )}

      {view !== 'home' && !isIndependentApp && (
        <div className="bg-[#F4F5F6] border-b border-slate-200">
          <div className="max-w-[1200px] mx-auto px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#075985] hover:text-[#0C4A6E] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Aaron Joseph Electronics</span>
            </button>
            <span className="text-xs font-medium text-slate-600">
              {view === 'port-city-2'
                ? 'Dedicated Game Page · Port City 2'
                : view === 'weather-station'
                  ? 'Hardware Project · Weather Station'
                  : 'Separate Demo · St. Joseph Coding App Demo'}
            </span>
          </div>
        </div>
      )}

      <main className="flex-1">
        {view === 'home' && (
          <>
            <HeroSection onNavigate={navigate} />
            <WeatherStationSpotlight onOpenWeatherStation={() => navigate('weather-station')} />
            <SerialHubSection />
            <ElectronicsLabSection />
            <PartFinderSection />
            <BoardPinoutSection />
            <BenchToolsSection />
            <BeginnerGuideSection />
            <BeginnerMediaMotorsSection />
            <ProWorkbenchSection />
            <PowerBatteriesSection />
            <PassivesTimingSection />
            <FirmwareMcuSection />
            <RfPcbSection />
            <InteractiveBenchSection />
            <BeginnerHelpersSection />
            <ExampleCodesSection />
            <CompilersSection />
            <UploadCodeSection />
            <StandaloneAppsSection onNavigate={navigate} />
            <ProjectsSection onNavigate={navigate} />
            <NewsSection onOpenWeatherStation={() => navigate('weather-station')} />
            <CodingDemoSection onNavigate={navigate} />
          </>
        )}

        {view === 'st-joseph-esp' && (
          <>
            <div className="bg-white border-b border-slate-200 py-6 px-6">
              <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <StandaloneAppIcon app="esp" size="sm" />
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-xs font-semibold text-[#075985]">
                      Original Standalone App · Aaron Joseph Electronics
                    </p>
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F2328] tracking-normal">
                      St. Joseph ESP
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-600">
                      Dual NodeMCU-32S bench supply console, 1.8&quot; ST7735 TFT simulator, built-in apps &amp; wiring guide.
                    </p>
                  </div>
                </div>
                <StandaloneAppInstallButton app="esp" isActiveRoute className="shrink-0" />
              </div>
            </div>
            <InteractiveConsoleSection />
            <ProjectSimulatorSection />
            <HowToMakeSection />
          </>
        )}

        {view === 'port-city-2' && <PortCity2Page />}
        {view === 'st-joseph-app-demo' && <StJosephAppDemoPage />}
        {view === 'st-joseph-led' && <StJosephLedDemoPage />}
        {view === 'weather-station' && <WeatherStationPage />}
      </main>

      {isIndependentApp ? (
        <footer className="bg-white border-t border-slate-200 py-6">
          <div className="max-w-[1200px] mx-auto px-6 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-2 font-serif font-bold text-[#1F2328]">
              <img
                src="/st-joseph-photo.png"
                alt={view === 'st-joseph-esp' ? 'St. Joseph ESP logo' : 'St. Joseph LED logo'}
                className="w-5 h-6 object-contain shrink-0"
              />
              <span>{view === 'st-joseph-esp' ? 'St. Joseph ESP' : 'St. Joseph LED'}</span>
            </span>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => openTrustTab('privacy')}
                className="hover:text-[#075985] font-medium transition-colors"
              >
                Privacy
              </button>
              <button
                type="button"
                onClick={() => openTrustTab('safety')}
                className="hover:text-[#075985] font-medium transition-colors"
              >
                Safety
              </button>
              <button
                type="button"
                onClick={() => openTrustTab('contact')}
                className="hover:text-[#075985] font-medium transition-colors"
              >
                Contact
              </button>
              <a
                href={ajeWebsiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-[#075985] hover:text-[#0C4A6E] transition-colors"
              >
                <span>aaron-joseph-electronics.onrender.com</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>
          <TrustInfoModal
            open={trustModalOpen}
            activeTab={trustTab}
            onTabChange={setTrustTab}
            onClose={() => setTrustModalOpen(false)}
          />
        </footer>
      ) : (
        <Footer onNavigate={navigate} />
      )}
      <InstallStatusBanner
        appName={
          view === 'st-joseph-esp'
            ? 'St. Joseph ESP'
            : view === 'st-joseph-led'
              ? 'St. Joseph LED'
              : 'Aaron Joseph Electronics'
        }
        phase={installPhase}
        onDismiss={resetInstallStatus}
      />
      <OfflineIndicator />
      <ModePickerModal allowAutoOpen={!isIndependentApp} />
    </div>
  );
}
