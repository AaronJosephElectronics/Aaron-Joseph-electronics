import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { AppView, Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { WeatherStationSpotlight } from './components/WeatherStationSpotlight';
import { SerialHubSection } from './components/SerialHubSection';
import { NewsSection } from './components/NewsSection';
import { ElectronicsLabSection } from './components/ElectronicsLabSection';
import { PartFinderSection } from './components/PartFinderSection';
import { ExampleCodesSection } from './components/ExampleCodesSection';
import { CompilersSection } from './components/CompilersSection';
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
import { OfflineIndicator } from './hooks/usePWAInstall';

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
  const [installHighlight, setInstallHighlight] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.location.search.includes('install=1')
  );

  useEffect(() => {
    const onLocationChange = () => {
      setView(viewFromLocation());
      setInstallHighlight(window.location.search.includes('install=1'));
    };
    window.addEventListener('hashchange', onLocationChange);
    window.addEventListener('popstate', onLocationChange);
    return () => {
      window.removeEventListener('hashchange', onLocationChange);
      window.removeEventListener('popstate', onLocationChange);
    };
  }, []);

  useEffect(() => {
    const meta =
      view === 'st-joseph-esp'
        ? {
            manifest: '/manifest-st-joseph-esp.json',
            appleIcon: '/st-joseph-esp-apple.png',
            title: 'St. Joseph ESP — Aaron Joseph Electronics',
            appTitle: 'St. Joseph ESP',
          }
        : view === 'st-joseph-led'
          ? {
              manifest: '/manifest-st-joseph-led.json',
              appleIcon: '/st-joseph-led-apple.png',
              title: 'St. Joseph LED — Aaron Joseph Electronics',
              appTitle: 'St. Joseph LED',
            }
          : {
              manifest: '/manifest.webmanifest',
              appleIcon: '/apple-touch-icon.png',
              title: 'Aaron Joseph Electronics — Tools, Serial Hubs & St. Joseph ESP',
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

  return (
    <div id="top" className="min-h-screen flex flex-col bg-white text-[#1F2328]">
      <Navbar activeView={view} onNavigate={navigate} />

      {view !== 'home' && (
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
              {view === 'st-joseph-esp'
                ? 'Original Standalone App · St. Joseph ESP · Aaron Joseph Electronics'
                : view === 'port-city-2'
                  ? 'Dedicated Game Page · Port City 2'
                  : view === 'st-joseph-led'
                  ? 'Standalone App · St. Joseph LED · Aaron Joseph Electronics'
                  : view === 'weather-station'
                    ? 'Hardware Project · Weather Station'
                    : 'Separate Demo · St. Joseph Coding App Demo'}
            </span>
          </div>
        </div>
      )}

      {installHighlight && (view === 'st-joseph-esp' || view === 'st-joseph-led') && (
        <div className="bg-[#075985] text-white border-b border-sky-900/30">
          <div className="max-w-[1200px] mx-auto px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-medium">
              Ready to install{' '}
              <strong>{view === 'st-joseph-esp' ? 'St. Joseph ESP' : 'St. Joseph LED'}</strong> on
              your device.
            </span>
            <div className="flex items-center gap-2">
              <StandaloneAppInstallButton
                app={view === 'st-joseph-esp' ? 'esp' : 'led'}
                isActiveRoute
                className="!bg-white !text-[#075985] !border-white hover:!bg-sky-50"
              />
              <button
                type="button"
                onClick={() => {
                  setInstallHighlight(false);
                  window.history.replaceState(null, '', window.location.pathname);
                }}
                className="text-xs text-sky-100 hover:text-white underline underline-offset-2 px-1"
              >
                Dismiss
              </button>
            </div>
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
            <ExampleCodesSection />
            <CompilersSection />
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
                    <h1 className="text-2xl sm:text-3xl font-bold text-[#1F2328] tracking-tight">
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

      <Footer onNavigate={navigate} />
      <OfflineIndicator />
    </div>
  );
}
