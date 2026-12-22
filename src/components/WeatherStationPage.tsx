import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Check,
  CloudRain,
  Code2,
  Copy,
  Cpu,
  Droplets,
  Gauge,
  Globe,
  MapPin,
  Radio,
  RefreshCw,
  Send,
  Sliders,
  Sun,
  Thermometer,
  Wind,
  Wrench,
} from 'lucide-react';
import { useSerialHub } from '../context/SerialHubContext';
import {
  calcDewPointC,
  cToF,
  describeForecast,
  RainState,
  WEATHER_ARDUINO_SKETCH,
  WEATHER_MODULES,
  WEATHER_PRESETS,
  WEATHER_WIRING_ROWS,
  WeatherPresetId,
  WeatherReadings,
} from '../utils/weatherStationData';
import { COUNTRY_EDITIONS, getCountryEdition } from '../utils/newsFormatting';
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

type WeatherTab = 'telemetry' | 'wiring' | 'code';
type WeatherSourceMode = 'live-api' | 'live-esp32' | 'simulator';

interface SamplePoint {
  tempC: number;
  humidityPct: number;
}

interface WeatherApiResponse {
  cityLabel: string;
  provider: string;
  updatedAt: string;
  conditionText: string;
  readings: WeatherReadings;
  history: SamplePoint[];
  error?: string;
}

const ModulePhoto: React.FC<{ src: string; alt: string; title: string }> = ({ src, alt, title }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-20 sm:w-full h-16 rounded-lg bg-slate-100 border border-slate-200 flex flex-col items-center justify-center p-1.5 text-center shrink-0">
        <Cpu className="w-4 h-4 text-[#075985]" aria-hidden="true" />
        <span className="text-[11px] font-semibold text-slate-700 mt-0.5 truncate max-w-full">{title}</span>
      </div>
    );
  }

  return (
    <div className="w-20 sm:w-full h-16 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover object-center"
      />
    </div>
  );
};

export const WeatherStationPage: React.FC = () => {
  const { anyConnected, connectedLabel, logs, sendMessage } = useSerialHub();

  const [sourceMode, setSourceMode] = useState<WeatherSourceMode>('live-api');
  const [activeTab, setActiveTab] = useState<WeatherTab>('telemetry');
  const [unit, setUnit] = useState<'C' | 'F'>('C');

  // Live Open-Meteo state (Country -> State -> District -> Region)
  const [countryCode, setCountryCode] = useState('IN');
  const [stateName, setStateName] = useState(DEFAULT_INDIA_STATE);
  const [districtName, setDistrictName] = useState(DEFAULT_INDIA_DISTRICT);
  const [regionName, setRegionName] = useState(DEFAULT_INDIA_REGION);
  const [cityInput, setCityInput] = useState(DEFAULT_INDIA_REGION);
  const [searchFocused, setSearchFocused] = useState(false);
  const [activeCity, setActiveCity] = useState(DEFAULT_INDIA_REGION);
  const [activeCoords, setActiveCoords] = useState<{ lat: number; lon: number; label: string } | null>(() => {
    const reg = getRegionInDistrict(DEFAULT_INDIA_STATE, DEFAULT_INDIA_DISTRICT, DEFAULT_INDIA_REGION);
    return {
      lat: reg.lat,
      lon: reg.lon,
      label: formatIndianLocationLabel(DEFAULT_INDIA_STATE, DEFAULT_INDIA_DISTRICT, DEFAULT_INDIA_REGION),
    };
  });
  const [liveCityLabel, setLiveCityLabel] = useState(() =>
    formatIndianLocationLabel(DEFAULT_INDIA_STATE, DEFAULT_INDIA_DISTRICT, DEFAULT_INDIA_REGION)
  );
  const [liveCondition, setLiveCondition] = useState('Loading...');
  const [liveUpdated, setLiveUpdated] = useState<string>('');
  const [loadingLive, setLoadingLive] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);

  // Readings + history
  const [activePreset, setActivePreset] = useState<WeatherPresetId>('clear');
  const [readings, setReadings] = useState<WeatherReadings>(WEATHER_PRESETS[0].readings);
  const [history, setHistory] = useState<SamplePoint[]>(() =>
    Array.from({ length: 16 }, (_, i) => ({
      tempC: +(22.0 + Math.sin(i * 0.4) * 0.6).toFixed(1),
      humidityPct: Math.round(54 + Math.cos(i * 0.35) * 2),
    }))
  );
  const [espPacketCount, setEspPacketCount] = useState(0);
  const [copiedCode, setCopiedCode] = useState(false);
  const [packetStatus, setPacketStatus] = useState<string | null>(null);

  const fetchLiveWeather = useCallback(
    async (
      cityQuery: string,
      country: string,
      coords: { lat: number; lon: number; label: string } | null,
      forceRefresh = false
    ) => {
      setLoadingLive(true);
      setLiveError(null);
      try {
        const params = new URLSearchParams({
          city: cityQuery.trim() || DEFAULT_INDIA_REGION,
          country,
        });
        if (coords) {
          params.set('lat', String(coords.lat));
          params.set('lon', String(coords.lon));
          params.set('label', coords.label);
        }
        if (forceRefresh) params.set('refresh', '1');
        const res = await fetch(`/api/weather?${params.toString()}`);
        const data = (await res.json()) as WeatherApiResponse;
        if (!res.ok || !data.readings) {
          throw new Error(data.error || 'Could not load live weather.');
        }
        setLiveCityLabel(data.cityLabel);
        setLiveCondition(data.conditionText);
        setLiveUpdated(new Date(data.updatedAt).toLocaleTimeString());
        setReadings(data.readings);
        if (Array.isArray(data.history) && data.history.length > 0) {
          setHistory(data.history);
        }
      } catch (err) {
        setLiveError(err instanceof Error ? err.message : 'Unable to reach live weather.');
      } finally {
        setLoadingLive(false);
      }
    },
    []
  );

  // Load real live weather on mount and when selected place changes in Live API mode
  useEffect(() => {
    if (sourceMode === 'live-api') {
      void fetchLiveWeather(activeCity, countryCode, activeCoords, false);
    }
  }, [sourceMode, activeCity, countryCode, activeCoords, fetchLiveWeather]);

  const currentStateObj = useMemo(() => getIndiaState(stateName), [stateName]);
  const currentDistrictObj = useMemo(
    () => getDistrictInState(stateName, districtName),
    [stateName, districtName]
  );

  const selectIndianLocation = (nextState: string, nextDistrict: string, nextRegion: string) => {
    const reg = getRegionInDistrict(nextState, nextDistrict, nextRegion);
    const label = formatIndianLocationLabel(nextState, nextDistrict, reg.name);
    setCountryCode('IN');
    setStateName(nextState);
    setDistrictName(nextDistrict);
    setRegionName(reg.name);
    setCityInput(reg.name);
    setActiveCity(reg.name);
    setActiveCoords({ lat: reg.lat, lon: reg.lon, label });
  };

  const handleCountrySwitch = (nextCode: string) => {
    const edition = getCountryEdition(nextCode);
    setCountryCode(edition.code);
    if (edition.code === 'IN') {
      selectIndianLocation(DEFAULT_INDIA_STATE, DEFAULT_INDIA_DISTRICT, DEFAULT_INDIA_REGION);
    } else {
      setCityInput(edition.defaultCity);
      setActiveCity(edition.defaultCity);
      setActiveCoords(null);
    }
  };

  // Listen for real incoming ESP32 JSON telemetry lines when in Live ESP32 Hardware mode
  useEffect(() => {
    if (sourceMode !== 'live-esp32') return;
    const rxLogs = logs.filter((entry) => entry.direction === 'rx');
    if (rxLogs.length === 0) return;

    for (let i = rxLogs.length - 1; i >= 0; i--) {
      const text = rxLogs[i].text.trim();
      const start = text.indexOf('{');
      const end = text.lastIndexOf('}');
      if (start !== -1 && end > start) {
        try {
          const parsed = JSON.parse(text.slice(start, end + 1)) as Partial<{
            temp: number;
            hum: number;
            hpa: number;
            wind: number;
            rain: RainState;
          }>;
          if (typeof parsed.temp === 'number') {
            setReadings((prev) => ({
              tempC: +parsed.temp!.toFixed(1),
              humidityPct: typeof parsed.hum === 'number' ? Math.round(parsed.hum) : prev.humidityPct,
              pressureHpa: typeof parsed.hpa === 'number' ? Math.round(parsed.hpa) : prev.pressureHpa,
              windKmh: typeof parsed.wind === 'number' ? Math.round(parsed.wind) : prev.windKmh,
              rain:
                parsed.rain === 'dry' || parsed.rain === 'light' || parsed.rain === 'heavy'
                  ? parsed.rain
                  : prev.rain,
              lightLux: prev.lightLux,
            }));
            setHistory((prev) => [
              ...prev.slice(1),
              {
                tempC: +parsed.temp!.toFixed(1),
                humidityPct:
                  typeof parsed.hum === 'number' ? Math.round(parsed.hum) : prev[prev.length - 1]?.humidityPct ?? 60,
              },
            ]);
            setEspPacketCount((c) => c + 1);
            setLiveUpdated(rxLogs[i].time);
            break;
          }
        } catch {
          // ignore non-JSON serial lines
        }
      }
    }
  }, [logs, sourceMode]);

  const handleSelectPreset = (id: WeatherPresetId) => {
    const found = WEATHER_PRESETS.find((p) => p.id === id);
    if (!found) return;
    setSourceMode('simulator');
    setActivePreset(id);
    setReadings(found.readings);
    setHistory((prev) => [
      ...prev.slice(1),
      { tempC: found.readings.tempC, humidityPct: found.readings.humidityPct },
    ]);
  };

  const forecast = useMemo(() => describeForecast(readings), [readings]);
  const dewPointC = useMemo(
    () => calcDewPointC(readings.tempC, readings.humidityPct),
    [readings.tempC, readings.humidityPct]
  );

  const displayTemp = unit === 'C' ? readings.tempC.toFixed(1) : cToF(readings.tempC).toFixed(1);
  const displayDew = unit === 'C' ? dewPointC.toFixed(1) : cToF(dewPointC).toFixed(1);

  const jsonPacket = useMemo(
    () =>
      JSON.stringify({
        city: sourceMode === 'live-api' ? liveCityLabel : sourceMode === 'live-esp32' ? 'ESP32' : 'SIM',
        temp: +readings.tempC.toFixed(1),
        hum: readings.humidityPct,
        hpa: readings.pressureHpa,
        wind: readings.windKmh,
        rain: readings.rain,
      }),
    [sourceMode, liveCityLabel, readings]
  );

  const handleSendToSerial = async () => {
    if (!anyConnected) {
      setPacketStatus('Connect an ESP32 or Arduino in the Serial Hubs section first to send this packet.');
      window.setTimeout(() => setPacketStatus(null), 3200);
      return;
    }
    const ok = await sendMessage(jsonPacket, '\n');
    setPacketStatus(
      ok
        ? `Sent live weather via ${connectedLabel}: ${jsonPacket}`
        : 'Could not transmit packet — verify board connection.'
    );
    window.setTimeout(() => setPacketStatus(null), 3200);
  };

  const handleCopySketch = async () => {
    try {
      await navigator.clipboard.writeText(WEATHER_ARDUINO_SKETCH);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const chartPaths = useMemo(() => {
    const w = 460;
    const h = 110;
    const padX = 12;
    const padY = 12;
    const innerW = w - padX * 2;
    const innerH = h - padY * 2;

    const toPoint = (idx: number, ratio: number) => {
      const x = padX + (idx / Math.max(1, history.length - 1)) * innerW;
      const y = padY + (1 - Math.max(0, Math.min(1, ratio))) * innerH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    };

    const tempLine = history.map((pt, i) => toPoint(i, (pt.tempC + 5) / 50)).join(' ');
    const humLine = history.map((pt, i) => toPoint(i, pt.humidityPct / 100)).join(' ');

    return { w, h, tempLine, humLine };
  }, [history]);

  return (
    <section className="py-6 sm:py-8 bg-[#F4F5F6] min-h-[calc(100vh-4rem)]">
      <div className="max-w-[1140px] mx-auto px-4 sm:px-5 space-y-4">
        {/* Header Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="space-y-1 max-w-2xl">
            <p className="text-[11px] font-semibold text-[#075985]">
              {sourceMode === 'live-api'
                ? `Live Weather · ${liveCityLabel} · Open-Meteo`
                : sourceMode === 'live-esp32'
                  ? 'Live ESP32 Hardware · Listening to Incoming Serial JSON'
                  : 'Offline Sensor Simulator'}
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1F2328] tracking-tight">
              Weather Station
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-snug">
              Streams real-time weather by city (same live setup as the News wire) or live JSON packets straight from your connected ESP32 hardware.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex p-1 bg-[#F4F5F6] border border-slate-200 rounded-lg">
              {(['C', 'F'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnit(u)}
                  className={`h-8 px-3 text-xs font-semibold rounded-md transition-colors ${
                    unit === u
                      ? 'bg-[#075985] text-white shadow-sm'
                      : 'text-slate-600 hover:text-[#1F2328]'
                  }`}
                >
                  °{u}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => void handleSendToSerial()}
              className="h-10 inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold text-white bg-[#1F2328] hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Send to Serial Hub</span>
            </button>
          </div>
        </div>

        {/* Source Switcher (Solid Blue Box on Selected Mode) */}
        <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F4F5F6] border border-slate-200 rounded-lg">
            {(
              [
                { id: 'live-api', label: 'Live Weather', icon: <Globe className="w-3.5 h-3.5" /> },
                { id: 'live-esp32', label: 'Live ESP32', icon: <Radio className="w-3.5 h-3.5" /> },
                { id: 'simulator', label: 'Simulator', icon: <Sliders className="w-3.5 h-3.5" /> },
              ] as const
            ).map((m) => {
              const active = sourceMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSourceMode(m.id)}
                  className={`h-9 inline-flex items-center justify-center gap-1.5 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#075985] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-white hover:text-[#1F2328]'
                  }`}
                >
                  {m.icon}
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          {sourceMode === 'live-api' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const clean = cityInput.trim() || DEFAULT_INDIA_REGION;
                const resolved = countryCode === 'IN' ? resolveKnownIndianPlace(clean) : null;
                if (resolved) {
                  selectIndianLocation(resolved.state, resolved.district, resolved.region);
                  if (resolved.region === activeCity) {
                    void fetchLiveWeather(
                      resolved.region,
                      'IN',
                      { lat: resolved.lat, lon: resolved.lon, label: resolved.fullLabel },
                      true
                    );
                  }
                } else {
                  setActiveCoords(null);
                  if (clean === activeCity) {
                    void fetchLiveWeather(clean, countryCode, null, true);
                  } else {
                    setActiveCity(clean);
                  }
                }
              }}
              className="flex flex-wrap items-center gap-2"
            >
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="text"
                  value={cityInput}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => window.setTimeout(() => setSearchFocused(false), 150)}
                  onChange={(e) => {
                    setCityInput(e.target.value);
                    setSearchFocused(true);
                  }}
                  placeholder="Kaiparambu, Mundur, Thrissur..."
                  aria-label="Search region or city"
                  className="h-9 w-48 sm:w-56 pl-8 pr-3 text-xs bg-[#F4F5F6] border border-slate-300 rounded-lg text-[#1F2328]"
                />
                {searchFocused && countryCode === 'IN' && (
                  (() => {
                    const suggestions = searchIndianLocations(cityInput, 6);
                    if (suggestions.length === 0) return null;
                    return (
                      <ul
                        role="listbox"
                        className="absolute z-30 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg py-1 max-h-56 overflow-y-auto"
                      >
                        {suggestions.map((loc) => (
                          <li key={loc.fullLabel}>
                            <button
                              type="button"
                              onMouseDown={(ev) => {
                                ev.preventDefault();
                                selectIndianLocation(loc.state, loc.district, loc.region);
                                setSearchFocused(false);
                              }}
                              className="w-full text-left px-3 py-1.5 text-xs hover:bg-[#F0F9FF] flex flex-col"
                            >
                              <span className="font-semibold text-[#1F2328]">{loc.region}</span>
                              <span className="text-[11px] text-slate-500">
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
                disabled={loadingLive}
                className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] disabled:opacity-60 rounded-lg"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingLive ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>{loadingLive ? 'Loading...' : 'Load Live Weather'}</span>
              </button>
            </form>
          )}

          {sourceMode === 'live-esp32' && (
            <p className="text-xs text-slate-600">
              {anyConnected
                ? `Listening on ${connectedLabel} (${espPacketCount} JSON sensor packets received)`
                : 'Connect your ESP32 in Serial Hubs to stream live BME280/DHT22 readings.'}
            </p>
          )}
        </div>

        {liveError && sourceMode === 'live-api' && (
          <div className="bg-rose-50 border border-rose-200 rounded-lg px-4 py-2.5 text-xs font-medium text-rose-900">
            {liveError}
          </div>
        )}

        {packetStatus && (
          <div className="bg-[#F0F9FF] border border-sky-200 rounded-lg px-4 py-2.5 text-xs font-medium text-[#075985]">
            {packetStatus}
          </div>
        )}

        {/* Real Hardware Modules Strip (Medium Wikimedia Commons Photos) */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-[#1F2328]">Hardware Sensors Used (Real Photos)</h2>
            <span className="text-[11px] text-slate-500">3.3V I2C + Pulse + ADC</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {WEATHER_MODULES.map((mod) => (
              <div
                key={mod.id}
                className="p-2.5 rounded-lg bg-[#F4F5F6] border border-slate-200 flex sm:flex-col items-center sm:items-stretch gap-2.5"
              >
                <ModulePhoto src={mod.imageUrl} alt={mod.name} title={mod.name} />
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-bold text-[#1F2328] truncate">{mod.name}</p>
                  <p className="text-[11px] font-medium text-[#075985] truncate">{mod.pins}</p>
                  <p className="text-[11px] text-slate-600 leading-tight line-clamp-2">{mod.purpose}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Asymmetric Split Telemetry Workbench */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Controls Column */}
          <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 space-y-4">
            {sourceMode === 'live-api' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-[#1F2328]">Location Hierarchy</h2>
                  <span className="text-[11px] font-semibold text-emerald-700">Live Open-Meteo</span>
                </div>
                <div className="bg-[#F0F9FF] border border-sky-200 rounded-lg p-3 space-y-1 text-xs">
                  <p className="font-bold text-[#1F2328]">{liveCityLabel}</p>
                  <p className="text-slate-700">Condition: {liveCondition}</p>
                  {liveUpdated && (
                    <p className="text-[11px] text-slate-500">Updated: {liveUpdated}</p>
                  )}
                </div>

                {/* Country -> State -> District -> Region selectors */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="wx-country" className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Country
                    </label>
                    <select
                      id="wx-country"
                      value={countryCode}
                      onChange={(e) => handleCountrySwitch(e.target.value)}
                      className="w-full h-9 px-2.5 text-xs font-medium bg-[#F4F5F6] border border-slate-300 rounded-lg text-[#1F2328]"
                    >
                      {COUNTRY_EDITIONS.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {countryCode === 'IN' && (
                    <div>
                      <label htmlFor="wx-state" className="block text-[11px] font-semibold text-slate-600 mb-1">
                        State
                      </label>
                      <select
                        id="wx-state"
                        value={stateName}
                        onChange={(e) => {
                          const st = getIndiaState(e.target.value);
                          const defaultDist = st.name === 'Kerala' ? DEFAULT_INDIA_DISTRICT : st.districts[0].name;
                          const dist = getDistrictInState(st.name, defaultDist);
                          const defaultReg =
                            st.name === 'Kerala' && defaultDist === 'Thrissur'
                              ? DEFAULT_INDIA_REGION
                              : dist.regions[0].name;
                          selectIndianLocation(st.name, dist.name, defaultReg);
                        }}
                        className="w-full h-9 px-2.5 text-xs font-medium bg-[#F4F5F6] border border-slate-300 rounded-lg text-[#1F2328]"
                      >
                        {INDIA_STATES.map((st) => (
                          <option key={st.name} value={st.name}>
                            {st.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {countryCode === 'IN' && (
                    <div>
                      <label htmlFor="wx-district" className="block text-[11px] font-semibold text-slate-600 mb-1">
                        District
                      </label>
                      <select
                        id="wx-district"
                        value={districtName}
                        onChange={(e) => {
                          const dist = getDistrictInState(stateName, e.target.value);
                          const defaultReg =
                            stateName === 'Kerala' && dist.name === 'Thrissur'
                              ? DEFAULT_INDIA_REGION
                              : dist.regions[0].name;
                          selectIndianLocation(stateName, dist.name, defaultReg);
                        }}
                        className="w-full h-9 px-2.5 text-xs font-medium bg-[#F4F5F6] border border-slate-300 rounded-lg text-[#1F2328]"
                      >
                        {currentStateObj.districts.map((d) => (
                          <option key={d.name} value={d.name}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {countryCode === 'IN' && (
                    <div>
                      <label htmlFor="wx-region" className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Region / Locality
                      </label>
                      <select
                        id="wx-region"
                        value={regionName}
                        onChange={(e) => selectIndianLocation(stateName, districtName, e.target.value)}
                        className="w-full h-9 px-2.5 text-xs font-medium bg-[#F4F5F6] border border-slate-300 rounded-lg text-[#1F2328]"
                      >
                        {currentDistrictObj.regions.map((r) => (
                          <option key={r.name} value={r.name}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {countryCode === 'IN' && (
                  <div className="space-y-1.5 pt-1">
                    <span className="text-xs font-semibold text-slate-700 block">
                      Regions in {districtName} ({stateName})
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {currentDistrictObj.regions.map((reg) => {
                        const selected = activeCity.toLowerCase() === reg.name.toLowerCase();
                        return (
                          <button
                            key={reg.name}
                            type="button"
                            onClick={() => selectIndianLocation(stateName, districtName, reg.name)}
                            className={`h-8 px-2 text-xs font-semibold rounded-lg border truncate ${
                              selected
                                ? 'bg-[#075985] text-white border-[#075985]'
                                : 'bg-[#F4F5F6] text-slate-700 border-slate-200 hover:bg-white'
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
            )}

            {sourceMode === 'live-esp32' && (
              <div className="space-y-2 text-xs text-slate-600">
                <h2 className="text-sm font-bold text-[#1F2328]">Hardware Serial Listener</h2>
                <p>
                  Plug in an ESP32 running the weather sketch from the <strong>ESP32 Code</strong> tab and connect via <strong>Serial Hubs</strong>. Any line like:
                </p>
                <code className="block p-2 rounded bg-[#F4F5F6] border border-slate-200 font-mono text-[11px] text-slate-800 break-all">
                  {`{"temp":28.4,"hum":74,"hpa":1010,"wind":12,"rain":"dry"}`}
                </code>
                <p>updates every metric, the OLED display, and the chart automatically.</p>
              </div>
            )}

            {sourceMode === 'simulator' && (
              <>
                <div className="space-y-2">
                  <h2 className="text-sm font-bold text-[#1F2328]">Offline Simulator Presets</h2>
                  <div className="grid grid-cols-2 gap-1.5">
                    {WEATHER_PRESETS.map((preset) => {
                      const active = activePreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleSelectPreset(preset.id)}
                          className={`h-9 px-2.5 text-xs font-semibold rounded-lg border transition-colors ${
                            active
                              ? 'bg-[#075985] text-white border-[#075985] shadow-sm'
                              : 'bg-[#F4F5F6] text-slate-700 border-slate-200 hover:bg-white'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-slate-200">
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-slate-700">
                      <span>Temperature</span>
                      <span className="font-mono tabular-nums text-[#075985]">
                        {displayTemp} °{unit}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-5}
                      max={45}
                      step={0.5}
                      value={readings.tempC}
                      onChange={(e) => setReadings((r) => ({ ...r, tempC: Number(e.target.value) }))}
                      className="w-full accent-[#075985]"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-slate-700">
                      <span>Humidity</span>
                      <span className="font-mono tabular-nums text-[#075985]">{readings.humidityPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      step={1}
                      value={readings.humidityPct}
                      onChange={(e) => setReadings((r) => ({ ...r, humidityPct: Number(e.target.value) }))}
                      className="w-full accent-[#075985]"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-slate-700">
                      <span>Pressure</span>
                      <span className="font-mono tabular-nums text-[#075985]">{readings.pressureHpa} hPa</span>
                    </div>
                    <input
                      type="range"
                      min={980}
                      max={1035}
                      step={1}
                      value={readings.pressureHpa}
                      onChange={(e) => setReadings((r) => ({ ...r, pressureHpa: Number(e.target.value) }))}
                      className="w-full accent-[#075985]"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-slate-700">
                      <span>Wind Speed</span>
                      <span className="font-mono tabular-nums text-[#075985]">{readings.windKmh} km/h</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={80}
                      step={1}
                      value={readings.windKmh}
                      onChange={(e) => setReadings((r) => ({ ...r, windKmh: Number(e.target.value) }))}
                      className="w-full accent-[#075985]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-xs font-semibold text-slate-700 block">Rain Plate Sensor</span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['dry', 'light', 'heavy'] as RainState[]).map((state) => (
                        <button
                          key={state}
                          type="button"
                          onClick={() => setReadings((r) => ({ ...r, rain: state }))}
                          className={`h-8 text-xs font-semibold rounded-lg border capitalize ${
                            readings.rain === state
                              ? 'bg-[#075985] text-white border-[#075985]'
                              : 'bg-[#F4F5F6] text-slate-700 border-slate-200 hover:bg-white'
                          }`}
                        >
                          {state}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Forecast / Alert Callout */}
            <div
              className={`p-3 rounded-lg border text-xs space-y-1 ${
                forecast.tone === 'alert'
                  ? 'bg-rose-50 border-rose-200 text-rose-900'
                  : forecast.tone === 'warn'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              <p className="font-bold">Station Status: {forecast.status}</p>
              <p className="leading-snug">{forecast.advice}</p>
            </div>
          </aside>

          {/* Right Telemetry Stage, OLED Preview, Wiring & Sketch */}
          <div className="lg:col-span-7 space-y-4">
            <nav
              aria-label="Weather station views"
              className="grid grid-cols-3 gap-1.5 p-1 bg-white border border-slate-200 rounded-xl"
            >
              {(
                [
                  { id: 'telemetry', label: 'Telemetry & OLED', icon: <Gauge className="w-3.5 h-3.5" /> },
                  { id: 'wiring', label: 'Wiring Pinout', icon: <Wrench className="w-3.5 h-3.5" /> },
                  { id: 'code', label: 'ESP32 Code', icon: <Code2 className="w-3.5 h-3.5" /> },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 px-2.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#075985] text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-[#1F2328]'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {activeTab === 'telemetry' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Temperature</span>
                      <Thermometer className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
                    </div>
                    <p className="text-2xl font-mono font-bold text-[#1F2328] tabular-nums mt-1">
                      {displayTemp}
                      <span className="text-xs font-normal text-slate-500 ml-1">°{unit}</span>
                    </p>
                    <p className="text-[11px] font-mono text-slate-500 mt-0.5 tabular-nums">
                      Dew Point: {displayDew}°{unit}
                    </p>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Humidity</span>
                      <Droplets className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
                    </div>
                    <p className="text-2xl font-mono font-bold text-[#1F2328] tabular-nums mt-1">
                      {readings.humidityPct}
                      <span className="text-xs font-normal text-slate-500 ml-1">%</span>
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {sourceMode === 'live-api' ? liveCondition : 'Sensor RH'}
                    </p>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Pressure</span>
                      <Gauge className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
                    </div>
                    <p className="text-2xl font-mono font-bold text-[#1F2328] tabular-nums mt-1">
                      {readings.pressureHpa}
                      <span className="text-xs font-normal text-slate-500 ml-1">hPa</span>
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {readings.pressureHpa <= 1002
                        ? 'Falling fast'
                        : readings.pressureHpa >= 1018
                          ? 'High ridge'
                          : 'Steady'}
                    </p>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Wind Speed</span>
                      <Wind className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
                    </div>
                    <p className="text-2xl font-mono font-bold text-[#1F2328] tabular-nums mt-1">
                      {readings.windKmh}
                      <span className="text-xs font-normal text-slate-500 ml-1">km/h</span>
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">10m surface wind</p>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Precipitation</span>
                      <CloudRain className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
                    </div>
                    <p className="text-xl font-mono font-bold text-[#1F2328] capitalize mt-1">
                      {readings.rain}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">Rain status</p>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Daylight Lux</span>
                      <Sun className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
                    </div>
                    <p className="text-2xl font-mono font-bold text-[#1F2328] tabular-nums mt-1">
                      {(readings.lightLux / 1000).toFixed(1)}
                      <span className="text-xs font-normal text-slate-500 ml-1">klx</span>
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">Ambient light</p>
                  </div>
                </div>

                {/* Live OLED 128x64 Screen + Trend Chart */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-5 bg-[#0F172A] text-sky-200 border border-slate-800 rounded-xl p-4 font-mono space-y-2">
                    <div className="flex items-center justify-between text-[10px] text-slate-400 border-b border-slate-800 pb-1">
                      <span>SSD1306 128×64 OLED</span>
                      <span>I2C 0x3C</span>
                    </div>
                    <div className="text-xs leading-relaxed space-y-0.5 tabular-nums">
                      <p className="font-bold text-white truncate">
                        {sourceMode === 'live-api' ? liveCityLabel.toUpperCase() : 'ST JOSEPH WEATHER'}
                      </p>
                      <p>
                        TEMP: {displayTemp} {unit}   HUM: {readings.humidityPct}%
                      </p>
                      <p>BARO: {readings.pressureHpa} hPa</p>
                      <p>
                        WIND: {readings.windKmh} km/h  RAIN: {readings.rain.toUpperCase()}
                      </p>
                      <p className="text-amber-300 pt-1">STAT: {forecast.status.toUpperCase()}</p>
                    </div>
                  </div>

                  <div className="md:col-span-7 bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#1F2328]">
                        {sourceMode === 'live-api' ? 'Hourly Trend (Past 16h)' : 'Rolling Trace (16 Samples)'}
                      </span>
                      <div className="flex items-center gap-3 text-[11px] font-medium">
                        <span className="text-[#075985]">— Temp</span>
                        <span className="text-amber-600">— Humidity</span>
                      </div>
                    </div>
                    <svg
                      viewBox={`0 0 ${chartPaths.w} ${chartPaths.h}`}
                      className="w-full h-28 bg-[#F4F5F6] rounded-lg border border-slate-200"
                      role="img"
                      aria-label="Temperature and humidity chart"
                    >
                      <line x1="12" y1="55" x2="448" y2="55" stroke="#CBD5E1" strokeDasharray="4 4" strokeWidth="1" />
                      <polyline
                        fill="none"
                        stroke="#D97706"
                        strokeWidth="2"
                        strokeLinejoin="round"
                        points={chartPaths.humLine}
                      />
                      <polyline
                        fill="none"
                        stroke="#075985"
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                        points={chartPaths.tempLine}
                      />
                    </svg>
                  </div>
                </div>

                {/* Live Telemetry Packet Strip */}
                <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-slate-700 min-w-0">
                    <Activity className="w-4 h-4 text-[#075985] shrink-0" aria-hidden="true" />
                    <code className="font-mono text-[11px] truncate">{jsonPacket}</code>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    {anyConnected ? `Ready (${connectedLabel})` : 'ESP32 Serial JSON packet'}
                  </span>
                </div>
              </div>
            )}

            {activeTab === 'wiring' && (
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div>
                  <h2 className="text-sm font-bold text-[#1F2328]">ESP32 Weather Station Wiring Pinout</h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Both the BME280 and SSD1306 OLED share the ESP32 hardware I2C bus (GPIO 21 SDA, GPIO 22 SCL). Power outdoor sensors cleanly on 3.3V with a shared GND.
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 pr-3 font-semibold">Module</th>
                        <th className="py-2 pr-3 font-semibold">Sensor Pins</th>
                        <th className="py-2 pr-3 font-semibold">ESP32 Pins</th>
                        <th className="py-2 font-semibold">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {WEATHER_WIRING_ROWS.map((row) => (
                        <tr key={row.module}>
                          <td className="py-2.5 pr-3 font-semibold text-[#1F2328] whitespace-nowrap">{row.module}</td>
                          <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-700">{row.pin}</td>
                          <td className="py-2.5 pr-3 font-mono text-[11px] font-semibold text-[#075985]">
                            {row.esp32}
                          </td>
                          <td className="py-2.5 text-slate-600">{row.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'code' && (
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-[#1F2328]">ESP32 Arduino Weather Sketch</h2>
                    <p className="text-xs text-slate-500">
                      Reads BME280, rain ADC, and wind pulses, draws to SSD1306 OLED, and prints JSON to Serial Hub
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopySketch()}
                    className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copied Sketch</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy .ino Code</span>
                      </>
                    )}
                  </button>
                </div>

                <pre className="p-3.5 rounded-lg bg-[#0F172A] text-slate-100 text-xs font-mono overflow-x-auto leading-relaxed">
                  {WEATHER_ARDUINO_SKETCH}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
