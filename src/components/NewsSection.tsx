import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bluetooth,
  Check,
  ChevronDown,
  ChevronUp,
  CloudSun,
  Copy,
  Droplets,
  ExternalLink,
  Globe,
  MapPin,
  Newspaper,
  RefreshCw,
  Send,
  Wind,
} from 'lucide-react';
import {
  COUNTRY_EDITIONS,
  ESP_NEWS_MAX_PAYLOAD_CHARS,
  NewsArticle,
  NewsCategory,
  buildEspNewsCommand,
  getCountryEdition,
  simulateEspNewsLines,
} from '../utils/newsFormatting';
import {
  DEFAULT_INDIA_DISTRICT,
  DEFAULT_INDIA_REGION,
  DEFAULT_INDIA_STATE,
  formatIndianLocationLabel,
  getDistrictInState,
  getIndiaState,
  getRegionInDistrict,
  INDIA_STATES,
  resolveKnownIndianPlace,
  searchIndianLocations,
} from '../utils/locationData';
import { BLE_NORDIC_UART } from '../utils/firmwareGuideData';
import { useLanguage } from '../context/LanguageContext';
import { useSerialHub } from '../context/SerialHubContext';

/**
 * Dedicated News Wire Logo used exclusively inside the News section.
 */
const NewsWireLogo: React.FC = () => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-14 h-14 sm:w-16 sm:h-16 shrink-0"
    role="img"
    aria-label="St. Joseph ESP News Wire Logo"
  >
    <rect x="2" y="2" width="60" height="60" rx="14" fill="#181C24" stroke="#334155" strokeWidth="2" />
    {/* Broadsheet Masthead Block */}
    <rect x="12" y="14" width="28" height="36" rx="4" fill="#F8FAFC" />
    <rect x="16" y="19" width="20" height="6" rx="1.5" fill="#D95D16" />
    <rect x="16" y="29" width="12" height="10" rx="1.5" fill="#0F172A" />
    <line x1="31" y1="30.5" x2="36" y2="30.5" stroke="#475569" strokeWidth="2.2" strokeLinecap="round" />
    <line x1="31" y1="34.5" x2="36" y2="34.5" stroke="#475569" strokeWidth="2.2" strokeLinecap="round" />
    <line x1="31" y1="38.5" x2="36" y2="38.5" stroke="#475569" strokeWidth="2.2" strokeLinecap="round" />
    <line x1="16" y1="43.5" x2="36" y2="43.5" stroke="#94A3B8" strokeWidth="2.2" strokeLinecap="round" />
    {/* Live Broadcast Signal Arcs */}
    <circle cx="47" cy="24" r="3" fill="#F59E0B" />
    <path d="M44 17.5C47.5 17.5 50.5 20.5 50.5 24" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M44 12.5C50.4 12.5 55.5 17.6 55.5 24" stroke="#D95D16" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

interface NewsApiResponse {
  category: NewsCategory;
  regionLabel: string;
  provider: string;
  updatedAt: string;
  articles: NewsArticle[];
  error?: string;
}

interface LiveWeatherBanner {
  cityLabel: string;
  conditionText: string;
  readings: {
    tempC: number;
    humidityPct: number;
    pressureHpa: number;
    windKmh: number;
    rain: 'dry' | 'light' | 'heavy';
  };
}

interface NewsSectionProps {
  onOpenWeatherStation?: () => void;
}

export const NewsSection: React.FC<NewsSectionProps> = ({ onOpenWeatherStation }) => {
  const { t } = useLanguage();
  const { anyConnected, connectedLabel, sendMessage } = useSerialHub();
  const [liveWeather, setLiveWeather] = useState<LiveWeatherBanner | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherUnit, setWeatherUnit] = useState<'C' | 'F'>('C');
  const [weatherSendMsg, setWeatherSendMsg] = useState('');
  const categoryTabs: { id: NewsCategory; label: string }[] = [
    { id: 'local', label: t.news.local },
    { id: 'national', label: t.news.national },
    { id: 'international', label: t.news.international },
  ];
  const [category, setCategory] = useState<NewsCategory>('local');
  const [countryCode, setCountryCode] = useState<string>('IN');
  const [stateName, setStateName] = useState<string>(DEFAULT_INDIA_STATE);
  const [districtName, setDistrictName] = useState<string>(DEFAULT_INDIA_DISTRICT);
  const [regionName, setRegionName] = useState<string>(DEFAULT_INDIA_REGION);
  const [cityInput, setCityInput] = useState<string>(DEFAULT_INDIA_REGION);
  const [searchFocused, setSearchFocused] = useState<boolean>(false);
  const [activeCity, setActiveCity] = useState<string>(DEFAULT_INDIA_REGION);
  const [activeCoords, setActiveCoords] = useState<{ lat: number; lon: number; label: string } | null>(() => {
    const reg = getRegionInDistrict(DEFAULT_INDIA_STATE, DEFAULT_INDIA_DISTRICT, DEFAULT_INDIA_REGION);
    return {
      lat: reg.lat,
      lon: reg.lon,
      label: formatIndianLocationLabel(DEFAULT_INDIA_STATE, DEFAULT_INDIA_DISTRICT, DEFAULT_INDIA_REGION),
    };
  });

  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [providerLabel, setProviderLabel] = useState<string>('');
  const [regionLabel, setRegionLabel] = useState<string>(() =>
    formatIndianLocationLabel(DEFAULT_INDIA_STATE, DEFAULT_INDIA_DISTRICT, DEFAULT_INDIA_REGION)
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [espScroll, setEspScroll] = useState<number>(0);
  const [copiedCommand, setCopiedCommand] = useState<boolean>(false);
  const [bleSendStatus, setBleSendStatus] = useState<string>('');
  const [sendingBle, setSendingBle] = useState<boolean>(false);

  const fetchNews = useCallback(
    async (cat: NewsCategory, country: string, city: string, forceRefresh = false) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          category: cat,
          country,
        });
        if (cat === 'local' && city.trim()) {
          params.set('city', city.trim());
        }
        if (forceRefresh) {
          params.set('refresh', '1');
        }

        const response = await fetch(`/api/news?${params.toString()}`);
        const data = (await response.json()) as NewsApiResponse;
        if (!response.ok || !Array.isArray(data.articles)) {
          throw new Error(data.error || 'Could not load live news feeds.');
        }

        setArticles(data.articles);
        setProviderLabel(data.provider || 'Live News Wire');
        setRegionLabel(data.regionLabel || '');
        setSelectedIds(data.articles.slice(0, 4).map((a) => a.id));
        setEspScroll(0);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to fetch news feeds right now.';
        setError(msg);
        setArticles([]);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void fetchNews(category, countryCode, activeCity, false);
  }, [category, countryCode, activeCity, fetchNews]);

  const fetchLiveNewsWeather = useCallback(
    async (
      country: string,
      city: string,
      coords: { lat: number; lon: number; label: string } | null,
      forceRefresh = false
    ) => {
      setWeatherLoading(true);
      try {
        const targetCity = city.trim() || getCountryEdition(country).defaultCity || DEFAULT_INDIA_REGION;
        const params = new URLSearchParams({ city: targetCity, country });
        if (coords) {
          params.set('lat', String(coords.lat));
          params.set('lon', String(coords.lon));
          params.set('label', coords.label);
        }
        if (forceRefresh) params.set('refresh', '1');
        const res = await fetch(`/api/weather?${params.toString()}`);
        if (!res.ok) return;
        const data = (await res.json()) as LiveWeatherBanner;
        if (data?.readings) {
          setLiveWeather(data);
        }
      } catch {
        // keep existing live weather if refresh fails
      } finally {
        setWeatherLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const cityToFetch = category === 'local' ? activeCity : getCountryEdition(countryCode).defaultCity;
    const coordsToUse = category === 'local' ? activeCoords : null;
    void fetchLiveNewsWeather(countryCode, cityToFetch, coordsToUse, false);
  }, [category, countryCode, activeCity, activeCoords, fetchLiveNewsWeather]);

  const handleSendWeatherToHub = async () => {
    if (!liveWeather) return;
    if (!anyConnected) {
      setWeatherSendMsg('Connect a board in Serial Hubs above to send live weather.');
      window.setTimeout(() => setWeatherSendMsg(''), 2600);
      return;
    }
    const payload = `WEATHER:${liveWeather.cityLabel}|${liveWeather.readings.tempC}C|${liveWeather.readings.humidityPct}%|${liveWeather.readings.pressureHpa}hPa|${liveWeather.conditionText}`;
    const ok = await sendMessage(payload, '\n');
    setWeatherSendMsg(
      ok ? `Sent live weather via ${connectedLabel}.` : `Failed to send weather via ${connectedLabel}.`
    );
    window.setTimeout(() => setWeatherSendMsg(''), 2600);
  };

  const currentIndiaState = useMemo(() => getIndiaState(stateName), [stateName]);
  const currentIndiaDistrict = useMemo(
    () => getDistrictInState(stateName, districtName),
    [stateName, districtName]
  );

  const selectIndianHierarchy = (nextState: string, nextDistrict: string, nextRegion: string) => {
    const reg = getRegionInDistrict(nextState, nextDistrict, nextRegion);
    const label = formatIndianLocationLabel(nextState, nextDistrict, reg.name);
    setCountryCode('IN');
    setStateName(nextState);
    setDistrictName(nextDistrict);
    setRegionName(reg.name);
    setCityInput(reg.name);
    setCategory('local');
    setActiveCoords({ lat: reg.lat, lon: reg.lon, label });
    if (reg.name === activeCity && category === 'local') {
      void fetchNews('local', 'IN', reg.name, true);
      void fetchLiveNewsWeather('IN', reg.name, { lat: reg.lat, lon: reg.lon, label }, true);
    } else {
      setActiveCity(reg.name);
    }
  };

  const handleCountryChange = (nextCode: string) => {
    const edition = getCountryEdition(nextCode);
    setCountryCode(edition.code);
    if (edition.code === 'IN') {
      selectIndianHierarchy(DEFAULT_INDIA_STATE, DEFAULT_INDIA_DISTRICT, DEFAULT_INDIA_REGION);
    } else {
      setActiveCoords(null);
      setCityInput(edition.defaultCity);
      setActiveCity(edition.defaultCity);
    }
  };

  const applyLocalPlace = (place: string) => {
    const trimmed = place.trim() || getCountryEdition(countryCode).defaultCity;
    const resolved = countryCode === 'IN' ? resolveKnownIndianPlace(trimmed) : null;
    if (resolved) {
      selectIndianHierarchy(resolved.state, resolved.district, resolved.region);
      return;
    }
    setActiveCoords(null);
    setCityInput(trimmed);
    setCategory('local');
    if (trimmed === activeCity && category === 'local') {
      void fetchNews('local', countryCode, trimmed, true);
    } else {
      setActiveCity(trimmed);
    }
  };

  const handleLocalSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    applyLocalPlace(cityInput);
  };

  const toggleArticleSelection = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
    setEspScroll(0);
  };

  const selectedHeadlines = useMemo(() => {
    const idSet = new Set(selectedIds);
    return articles.filter((a) => idSet.has(a.id)).map((a) => a.title);
  }, [articles, selectedIds]);

  const espPacket = useMemo(() => buildEspNewsCommand(selectedHeadlines), [selectedHeadlines]);
  const espScreenLines = useMemo(() => simulateEspNewsLines(espPacket.payload), [espPacket.payload]);
  const maxScroll = Math.max(0, espScreenLines.length - 8);
  const clampedScroll = Math.min(espScroll, maxScroll);
  const visibleEspRows = espScreenLines.slice(clampedScroll, clampedScroll + 8);

  const handleCopyCommand = async () => {
    if (!espPacket.command) return;
    try {
      await navigator.clipboard.writeText(espPacket.command);
      setCopiedCommand(true);
      window.setTimeout(() => setCopiedCommand(false), 1800);
    } catch {
      setCopiedCommand(false);
    }
  };

  const handleSendToEspBle = async () => {
    if (!espPacket.command) {
      setBleSendStatus('Select at least one headline first.');
      return;
    }

    const nav = navigator as Navigator & {
      bluetooth?: {
        requestDevice: (opts: {
          filters?: { namePrefix?: string }[];
          acceptAllDevices?: boolean;
          optionalServices?: string[];
        }) => Promise<{
          name?: string;
          gatt?: {
            connect: () => Promise<{
              getPrimaryService: (uuid: string) => Promise<{
                getCharacteristic: (uuid: string) => Promise<{
                  writeValue: (data: BufferSource) => Promise<void>;
                }>;
              }>;
            }>;
          };
        }>;
      };
    };

    if (!nav.bluetooth) {
      setBleSendStatus('Web Bluetooth is not supported in this browser. Copy the NEWS: command above.');
      return;
    }

    setSendingBle(true);
    setBleSendStatus('Scanning for ST JOSEPH ESP32...');
    try {
      const device = await nav.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: [BLE_NORDIC_UART.serviceUuid],
      });
      const server = await device.gatt?.connect();
      if (!server) throw new Error('GATT connection failed');
      const service = await server.getPrimaryService(BLE_NORDIC_UART.serviceUuid);
      const rxChar = await service.getCharacteristic(BLE_NORDIC_UART.rxCharacteristicUuid);

      const bytes = new TextEncoder().encode(`${espPacket.command}\n`);
      for (let offset = 0; offset < bytes.length; offset += 20) {
        await rxChar.writeValue(bytes.slice(offset, offset + 20));
      }
      setBleSendStatus(`Sent ${espPacket.includedCount} headlines to ${device.name || 'St. Joseph ESP'}.`);
    } catch {
      setBleSendStatus('No ESP32 paired or write canceled. Copy the NEWS: line to send from your phone BLE app.');
    } finally {
      setSendingBle(false);
    }
  };

  const handleSendToActiveHub = async () => {
    if (!espPacket.command) {
      setBleSendStatus('Select at least one headline first.');
      return;
    }
    if (!anyConnected) {
      setBleSendStatus('Connect a board in the USB, BLE, or Wi-Fi Serial Hub section above first.');
      return;
    }
    const ok = await sendMessage(espPacket.command, '\n');
    setBleSendStatus(
      ok
        ? `Sent ${espPacket.includedCount} headlines via ${connectedLabel}. Check the Serial Monitor above.`
        : `Could not send via ${connectedLabel}. Check the Serial Monitor log for details.`
    );
  };

  const edition = getCountryEdition(countryCode);
  const activeCategoryMeta = categoryTabs.find((item) => item.id === category) ?? categoryTabs[0];
  const leadArticle = articles[0] ?? null;
  const remainingArticles = articles.slice(1);

  return (
    <section id="news" className="py-20 lg:py-24 border-b border-slate-200 bg-white">
      <div className="max-w-[1200px] mx-auto px-6">
        {/* Bold High-Visibility Dark Masthead Banner with Dedicated News Logo */}
        <div className="rounded-2xl bg-[#111318] border border-slate-800 p-6 sm:p-8 text-slate-100 mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-800">
            <div className="flex items-start sm:items-center gap-4 sm:gap-5">
              <NewsWireLogo />
              <div>
                <p className="text-xs uppercase tracking-wider text-amber-400 mb-1">
                  {t.news.kicker}
                </p>
                <h2
                  className="text-2xl sm:text-4xl font-bold tracking-tight text-white"
                  style={{ textWrap: 'balance'  }}
                >
                  {t.news.heading}
                </h2>
              </div>
            </div>

            <p className="text-sm sm:text-base text-slate-300 max-w-md leading-relaxed">
              {t.news.subtitle}
            </p>
          </div>

          {/* Spacious Category Tabs & Kerala / India Controls */}
          <div className="pt-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5" role="tablist" aria-label="News categories">
              {categoryTabs.map((tab) => {
                const selected = category === tab.id;
                const subLabel =
                  tab.id === 'local'
                    ? `${activeCity || DEFAULT_INDIA_REGION} ${t.news.localSub}`
                    : tab.id === 'national'
                      ? `${edition.label} ${t.news.nationalSub}`
                      : t.news.internationalSub;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setCategory(tab.id)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-colors whitespace-nowrap ${
                      selected
                        ? 'bg-[#D95D16] text-white border-[#D95D16]'
                        : 'bg-[#181C24] text-slate-200 border-slate-700 hover:border-slate-500 hover:bg-[#1E232D]'
                    }`}
                  >
                    {tab.id === 'local' && <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />}
                    {tab.id === 'national' && <Newspaper className="w-4 h-4 shrink-0" aria-hidden="true" />}
                    {tab.id === 'international' && <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />}
                    <span className="min-w-0">
                      <span className="block text-sm font-bold leading-tight">{tab.label}</span>
                      <span className={`block text-[11px] truncate ${selected ? 'text-amber-100' : 'text-slate-400'}`}>
                        {subLabel}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {category !== 'international' && (
                <div className="flex items-center gap-2">
                  <label htmlFor="news-country" className="text-xs font-medium text-slate-300 whitespace-nowrap">
                    {t.news.country}
                  </label>
                  <select
                    id="news-country"
                    value={countryCode}
                    onChange={(e) => handleCountryChange(e.target.value)}
                    className="px-3 py-2.5 text-xs font-medium rounded-lg border border-slate-700 bg-[#181C24] text-white focus:outline-none focus:ring-2 focus:ring-[#D95D16]"
                  >
                    {COUNTRY_EDITIONS.map((item) => (
                      <option key={item.code} value={item.code}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {category === 'local' && (
                <form onSubmit={handleLocalSubmit} className="flex items-center gap-2">
                  <label htmlFor="news-city" className="sr-only">
                    Region or town
                  </label>
                  <div className="relative">
                    <input
                      id="news-city"
                      type="text"
                      value={cityInput}
                      onFocus={() => setSearchFocused(true)}
                      onBlur={() => window.setTimeout(() => setSearchFocused(false), 150)}
                      onChange={(e) => {
                        setCityInput(e.target.value);
                        setSearchFocused(true);
                      }}
                      placeholder="Kaiparambu, Mundur, Thrissur..."
                      className="w-44 sm:w-52 px-3 py-2.5 text-xs rounded-lg border border-slate-700 bg-[#181C24] text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D95D16]"
                    />
                    {searchFocused && countryCode === 'IN' && (
                      (() => {
                        const suggestions = searchIndianLocations(cityInput, 6);
                        if (suggestions.length === 0) return null;
                        return (
                          <ul
                            role="listbox"
                            className="absolute z-30 left-0 right-0 mt-1 bg-[#181C24] border border-slate-700 rounded-lg shadow-xl py-1 max-h-56 overflow-y-auto"
                          >
                            {suggestions.map((loc) => (
                              <li key={loc.fullLabel}>
                                <button
                                  type="button"
                                  onMouseDown={(ev) => {
                                    ev.preventDefault();
                                    selectIndianHierarchy(loc.state, loc.district, loc.region);
                                    setSearchFocused(false);
                                  }}
                                  className="w-full text-left px-3 py-1.5 text-xs hover:bg-slate-800 flex flex-col"
                                >
                                  <span className="font-semibold text-white">{loc.region}</span>
                                  <span className="text-[11px] text-slate-400">
                                    {loc.district}, {loc.state}
                                  </span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        );
                      })()
                    )}
                  </div>
                  <button
                    type="submit"
                    className="px-3.5 py-2.5 text-xs font-semibold text-slate-900 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    {t.news.loadLocal}
                  </button>
                </form>
              )}

              <button
                type="button"
                onClick={() => void fetchNews(category, countryCode, activeCity, true)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-slate-100 bg-[#181C24] hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>{t.news.refresh}</span>
              </button>
            </div>
          </div>

          {/* State -> District -> Region Hierarchy when Local + India is active */}
          {category === 'local' && countryCode === 'IN' && (
            <div className="mt-4 pt-4 border-t border-slate-800/80 space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <label htmlFor="news-state" className="text-xs font-medium text-slate-400">
                    State
                  </label>
                  <select
                    id="news-state"
                    value={stateName}
                    onChange={(e) => {
                      const st = getIndiaState(e.target.value);
                      const defaultDist = st.name === 'Kerala' ? DEFAULT_INDIA_DISTRICT : st.districts[0].name;
                      const dist = getDistrictInState(st.name, defaultDist);
                      const defaultReg =
                        st.name === 'Kerala' && defaultDist === 'Thrissur'
                          ? DEFAULT_INDIA_REGION
                          : dist.regions[0].name;
                      selectIndianHierarchy(st.name, dist.name, defaultReg);
                    }}
                    className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-700 bg-[#181C24] text-white"
                  >
                    {INDIA_STATES.map((st) => (
                      <option key={st.name} value={st.name}>
                        {st.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="news-district" className="text-xs font-medium text-slate-400">
                    District
                  </label>
                  <select
                    id="news-district"
                    value={districtName}
                    onChange={(e) => {
                      const dist = getDistrictInState(stateName, e.target.value);
                      const defaultReg =
                        stateName === 'Kerala' && dist.name === 'Thrissur'
                          ? DEFAULT_INDIA_REGION
                          : dist.regions[0].name;
                      selectIndianHierarchy(stateName, dist.name, defaultReg);
                    }}
                    className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-700 bg-[#181C24] text-white"
                  >
                    {currentIndiaState.districts.map((dist) => (
                      <option key={dist.name} value={dist.name}>
                        {dist.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="news-region" className="text-xs font-medium text-slate-400">
                    Region
                  </label>
                  <select
                    id="news-region"
                    value={regionName}
                    onChange={(e) => selectIndianHierarchy(stateName, districtName, e.target.value)}
                    className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-700 bg-[#181C24] text-white"
                  >
                    {currentIndiaDistrict.regions.map((reg) => (
                      <option key={reg.name} value={reg.name}>
                        {reg.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-400 mr-1">
                  {districtName} ({stateName}) Regions:
                </span>
                {currentIndiaDistrict.regions.map((reg) => {
                  const isPlaceActive = activeCity.toLowerCase() === reg.name.toLowerCase();
                  return (
                    <button
                      key={reg.name}
                      type="button"
                      onClick={() => selectIndianHierarchy(stateName, districtName, reg.name)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                        isPlaceActive
                          ? 'bg-[#075985] text-white border-[#075985]'
                          : 'bg-[#181C24] text-slate-300 border-slate-700 hover:border-slate-500 hover:text-white'
                      }`}
                    >
                      {reg.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Live Weather Station Strip Synced with News Location */}
        <div className="mb-8 rounded-2xl bg-[#F4F5F6] border border-slate-200 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#075985] text-white flex items-center justify-center shrink-0">
              <CloudSun className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="text-xs font-bold text-[#075985]">Live Weather Station</span>
                <span className="text-xs text-slate-400">·</span>
                <span className="text-xs font-semibold text-[#1F2328]">
                  {liveWeather ? liveWeather.cityLabel : activeCity}
                </span>
                {liveWeather && (
                  <>
                    <span className="text-xs text-slate-400">·</span>
                    <span className="text-xs text-slate-600">{liveWeather.conditionText}</span>
                  </>
                )}
              </div>
              {liveWeather ? (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-700 font-mono tabular-nums">
                  <strong className="text-base text-[#1F2328]">
                    {weatherUnit === 'C'
                      ? `${liveWeather.readings.tempC.toFixed(1)}°C`
                      : `${(liveWeather.readings.tempC * 1.8 + 32).toFixed(1)}°F`}
                  </strong>
                  <span className="inline-flex items-center gap-1">
                    <Droplets className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
                    {liveWeather.readings.humidityPct}% RH
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Wind className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
                    {liveWeather.readings.windKmh} km/h
                  </span>
                  <span>{liveWeather.readings.pressureHpa} hPa</span>
                  <span className="capitalize">Rain: {liveWeather.readings.rain}</span>
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  {weatherLoading ? 'Loading live weather readings...' : 'Live telemetry unavailable right now.'}
                </p>
              )}
              {weatherSendMsg && <p className="text-xs font-medium text-[#075985]">{weatherSendMsg}</p>}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex p-0.5 bg-white border border-slate-200 rounded-lg">
              {(['C', 'F'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setWeatherUnit(u)}
                  className={`h-8 px-2.5 text-xs font-semibold rounded-md transition-colors ${
                    weatherUnit === u ? 'bg-[#075985] text-white' : 'text-slate-600 hover:text-[#1F2328]'
                  }`}
                >
                  °{u}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={weatherLoading}
              onClick={() =>
                void fetchLiveNewsWeather(
                  countryCode,
                  category === 'local' ? activeCity : getCountryEdition(countryCode).defaultCity,
                  category === 'local' ? activeCoords : null,
                  true
                )
              }
              className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-semibold bg-white hover:bg-slate-100 border border-slate-300 rounded-lg text-slate-800 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${weatherLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Sync</span>
            </button>

            <button
              type="button"
              disabled={!liveWeather}
              onClick={() => void handleSendWeatherToHub()}
              className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-semibold bg-[#1F2328] hover:bg-slate-800 text-white rounded-lg disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Send to ESP32</span>
            </button>

            {onOpenWeatherStation && (
              <a
                href="#/weather-station"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenWeatherStation();
                }}
                className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-semibold bg-[#075985] hover:bg-[#0C4A6E] text-white rounded-lg"
              >
                <span>Open Station</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>

        {/* Main 12-Column Grid: Headlines Feed (7) + ESP32 TFT & BLE Sender (5) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Headlines Feed */}
          <div className="lg:col-span-7 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-5 border-b border-slate-200 text-xs text-slate-500">
              <span>
                <strong className="font-semibold text-slate-900 text-sm">{activeCategoryMeta.label}</strong>
                {regionLabel ? ` · ${regionLabel}` : ''}
                {providerLabel ? ` · ${providerLabel}` : ''}
              </span>
              <span>{articles.length} {t.news.stories}</span>
            </div>

            {loading && (
              <div className="space-y-4" aria-live="polite" aria-busy="true">
                <p className="text-sm text-slate-500">Loading {activeCategoryMeta.label.toLowerCase()} headlines...</p>
                {[1, 2, 3, 4].map((item) => (
                  <div key={item} className="p-5 rounded-xl border border-slate-200 bg-[#F6F7F9] animate-pulse space-y-2.5">
                    <div className="h-3 w-36 bg-slate-200 rounded" />
                    <div className="h-5 w-5/6 bg-slate-200 rounded" />
                    <div className="h-3 w-2/3 bg-slate-200 rounded" />
                  </div>
                ))}
              </div>
            )}

            {!loading && error && (
              <div role="alert" className="p-6 rounded-xl border border-rose-200 bg-rose-50 text-sm text-rose-900 space-y-3">
                <p>{error}</p>
                <button
                  type="button"
                  onClick={() => void fetchNews(category, countryCode, activeCity, true)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-lg transition-colors"
                >
                  Try Again
                </button>
              </div>
            )}

            {!loading && !error && articles.length === 0 && (
              <div className="p-6 rounded-xl border border-slate-200 bg-[#F6F7F9] text-sm text-slate-600">
                No headlines were returned for this selection. Try another city or click Refresh.
              </div>
            )}

            {!loading && !error && leadArticle && (
              <div className="space-y-5">
                {/* Featured Lead Story Card */}
                <article
                  className={`rounded-2xl border p-6 sm:p-7 transition-colors ${
                    selectedIds.includes(leadArticle.id)
                      ? 'bg-amber-50/60 border-amber-300'
                      : 'bg-[#F6F7F9] border-slate-200'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <input
                      id={`select-news-${leadArticle.id}`}
                      type="checkbox"
                      checked={selectedIds.includes(leadArticle.id)}
                      onChange={() => toggleArticleSelection(leadArticle.id)}
                      aria-label="Include headline 1 in ESP32 feed"
                      className="mt-1.5 h-4 w-4 rounded border-slate-300 text-[#D95D16] focus:ring-[#D95D16] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mb-2">
                        <span className="font-semibold text-[#D95D16]">{t.news.leadStory} · 01</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-slate-800">{leadArticle.source}</span>
                        <span aria-hidden="true">·</span>
                        <span>{leadArticle.publishedAt}</span>
                      </div>

                      <label
                        htmlFor={`select-news-${leadArticle.id}`}
                        className="block text-xl sm:text-2xl font-bold text-slate-900 leading-snug cursor-pointer"
                      >
                        {leadArticle.title}
                      </label>

                      {leadArticle.summary && (
                        <p className="mt-3 text-sm sm:text-base text-slate-700 leading-relaxed">
                          {leadArticle.summary}
                        </p>
                      )}

                      <div className="mt-4">
                        <a
                          href={leadArticle.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#D95D16] hover:text-[#B94B0C] hover:underline underline-offset-2"
                        >
                          <span>{t.news.readArticle}</span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </div>
                </article>

                {/* Remaining Stories List */}
                {remainingArticles.length > 0 && (
                  <ul className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white overflow-hidden">
                    {remainingArticles.map((article, idx) => {
                      const storyNum = idx + 2;
                      const isSelected = selectedIds.includes(article.id);
                      return (
                        <li
                          key={article.id}
                          className={`p-5 transition-colors ${isSelected ? 'bg-amber-50/50' : 'hover:bg-[#F6F7F9]'}`}
                        >
                          <div className="flex items-start gap-3.5">
                            <input
                              id={`select-news-${article.id}`}
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleArticleSelection(article.id)}
                              aria-label={`Include headline ${storyNum} in ESP32 feed`}
                              className="mt-1 h-4 w-4 rounded border-slate-300 text-[#D95D16] focus:ring-[#D95D16] shrink-0"
                            />

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mb-1.5">
                                <span className="text-slate-400">
                                  {String(storyNum).padStart(2, '0')}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-medium text-slate-700">{article.source}</span>
                                <span aria-hidden="true">·</span>
                                <span>{article.publishedAt}</span>
                              </div>

                              <label
                                htmlFor={`select-news-${article.id}`}
                                className="block text-base sm:text-lg font-semibold text-slate-900 leading-snug cursor-pointer"
                              >
                                {article.title}
                              </label>

                              {article.summary && (
                                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed line-clamp-2">
                                  {article.summary}
                                </p>
                              )}

                              <div className="mt-2.5">
                                <a
                                  href={article.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#D95D16] hover:text-[#B94B0C] hover:underline underline-offset-2"
                                >
                                  <span>Read Full Article</span>
                                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                </a>
                              </div>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Right: ESP32 ST7735 Display Preview & BLE Sender */}
          <div className="lg:col-span-5 min-w-0 space-y-5 lg:sticky lg:top-24">
            {/* Simulated ST7735 TFT NEWS Screen */}
            <div className="rounded-2xl bg-[#111318] border border-slate-800 p-6 text-slate-100">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3.5 mb-4">
                <div>
                  <p className="text-xs uppercase tracking-wider text-amber-400">
                    ST7735 TFT · NEWS Page
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    25-char uppercase wrap · links stay on phone
                  </p>
                </div>
                <span className="text-xs text-slate-400">
                  Row {clampedScroll + 1}–{Math.min(espScreenLines.length, clampedScroll + 8)} / {espScreenLines.length}
                </span>
              </div>

              {/* 128x160 ST7735 Emulated Screen Area */}
              <div
                className="rounded-xl bg-[#05070A] border border-slate-700 p-4 sm:p-5 text-[13px] leading-relaxed min-h-[244px]"
                data-testid="esp-news-screen"
              >
                <div className="flex items-center justify-between text-amber-400 border-b border-slate-800 pb-2 mb-3 text-xs">
                  <span>NEWS</span>
                  <span>
                    {category === 'local'
                      ? (activeCity || DEFAULT_INDIA_REGION).toUpperCase()
                      : category === 'national'
                        ? edition.label.toUpperCase()
                        : 'INTERNATIONAL'}
                  </span>
                </div>
                <div className="space-y-1.5 text-slate-100 tracking-wide">
                  {visibleEspRows.map((line, i) => (
                    <div key={`${clampedScroll + i}-${line}`} className="min-h-[20px] whitespace-pre">
                      {line || ' '}
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEspScroll((s) => Math.max(0, s - 1))}
                    disabled={clampedScroll === 0}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#1F242E] hover:bg-slate-700 disabled:opacity-40 text-xs text-slate-200 transition-colors"
                  >
                    <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>2 · Up</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEspScroll((s) => Math.min(maxScroll, s + 1))}
                    disabled={clampedScroll >= maxScroll}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#1F242E] hover:bg-slate-700 disabled:opacity-40 text-xs text-slate-200 transition-colors"
                  >
                    <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>8 · Down</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedIds(articles.slice(0, 4).map((a) => a.id));
                      setEspScroll(0);
                    }}
                    disabled={articles.length === 0}
                    className="px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white bg-[#1F242E] hover:bg-slate-700 disabled:opacity-40 transition-colors"
                  >
                    {t.news.top4}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedIds([]);
                      setEspScroll(0);
                    }}
                    disabled={selectedIds.length === 0}
                    className="px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white bg-[#1F242E] hover:bg-slate-700 disabled:opacity-40 transition-colors"
                  >
                    {t.news.clear}
                  </button>
                </div>
              </div>
            </div>

            {/* Formatted BLE Command & Push Panel */}
            <div className="rounded-2xl bg-[#F6F7F9] border border-slate-200 p-6 space-y-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-800">ESP32 BLE NEWS Packet</span>
                <span className="text-slate-500">
                  {espPacket.payloadChars} / {ESP_NEWS_MAX_PAYLOAD_CHARS} chars · {espPacket.includedCount} queued
                </span>
              </div>

              <div className="p-3.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-700 break-all max-h-32 overflow-y-auto">
                {espPacket.command || 'Check one or more headlines to build the NEWS: command.'}
              </div>

              {espPacket.truncated && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  Selected text exceeded the 600-character firmware buffer; extra items were omitted automatically.
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                {anyConnected && (
                  <button
                    type="button"
                    onClick={() => void handleSendToActiveHub()}
                    disabled={!espPacket.command}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <span>Send via Active Hub ({connectedLabel})</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleSendToEspBle}
                  disabled={!espPacket.command || sendingBle}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-[#D95D16] hover:bg-[#B94B0C] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Bluetooth className="w-4 h-4" aria-hidden="true" />
                  <span>{sendingBle ? 'Connecting...' : t.news.sendBle}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyCommand()}
                  disabled={!espPacket.command}
                  className="inline-flex items-center gap-1.5 px-4 py-3 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-100 disabled:opacity-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  {copiedCommand ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedCommand ? t.news.copied : t.news.copyNews}</span>
                </button>
              </div>

              {bleSendStatus && <p className="text-xs text-slate-600">{bleSendStatus}</p>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
