import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CloudSun,
  Droplets,
  Gauge,
  MapPin,
  RefreshCw,
  Thermometer,
  Wind,
} from 'lucide-react';
import {
  DEFAULT_INDIA_DISTRICT,
  DEFAULT_INDIA_REGION,
  DEFAULT_INDIA_STATE,
  formatIndianLocationLabel,
  getRegionInDistrict,
} from '../utils/locationData';
import { fetchWeatherWithFallback, LiveWeatherData } from '../utils/liveWeatherClient';

interface WeatherStationSpotlightProps {
  onOpenWeatherStation: () => void;
}

export const WeatherStationSpotlight: React.FC<WeatherStationSpotlightProps> = ({
  onOpenWeatherStation,
}) => {
  const [weather, setWeather] = useState<LiveWeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadWeather = async (forceRefresh = false) => {
    setLoading(true);
    setError(false);
    try {
      const reg = getRegionInDistrict(
        DEFAULT_INDIA_STATE,
        DEFAULT_INDIA_DISTRICT,
        DEFAULT_INDIA_REGION
      );
      const label = formatIndianLocationLabel(
        DEFAULT_INDIA_STATE,
        DEFAULT_INDIA_DISTRICT,
        reg.name
      );
      const data = await fetchWeatherWithFallback(
        reg.name,
        'IN',
        { lat: reg.lat, lon: reg.lon, label },
        forceRefresh
      );
      setWeather(data);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadWeather(false);
  }, []);

  return (
    <section
      id="weather-station"
      className="bg-weather-radar text-white border-b border-sky-900/40 py-10 lg:py-12"
    >
      <div className="max-w-[1200px] mx-auto px-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          {/* Left: Heading, description & CTA */}
          <div className="space-y-4 max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-sky-200 uppercase">
              <CloudSun className="w-4 h-4 text-amber-300" aria-hidden="true" />
              <span>Pre-Installed · No Coding Needed</span>
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Live Weather Station
              </h2>
              <p className="text-sm sm:text-base text-sky-100/90 leading-relaxed">
                Real-time temperature, humidity, pressure, wind, and forecast telemetry—ready to view right here or stream directly to your ESP32 / St. Joseph ESP screen.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenWeatherStation}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0B2545] bg-amber-300 hover:bg-amber-200 rounded-lg transition-colors shadow-sm whitespace-nowrap"
              >
                <span>Open Full Weather Station</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => void loadWeather(true)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>{loading ? 'Updating...' : 'Refresh Live Data'}</span>
              </button>
            </div>
          </div>

          {/* Right: Live Readings Panel */}
          <div className="w-full lg:w-[480px] shrink-0 rounded-2xl bg-[#071A2F]/80 border border-white/15 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-100 min-w-0">
                <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {weather?.cityLabel || `${DEFAULT_INDIA_REGION}, ${DEFAULT_INDIA_DISTRICT}, ${DEFAULT_INDIA_STATE}`}
                </span>
              </div>
              <span className="text-[11px] font-medium text-sky-200 shrink-0">
                {weather ? weather.conditionText : loading ? 'Loading...' : 'Ready'}
              </span>
            </div>

            {weather ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                  <div className="flex items-center gap-1 text-[11px] text-sky-200">
                    <Thermometer className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                    <span>Temp</span>
                  </div>
                  <p className="text-xl font-bold text-white mt-1 tabular-nums">
                    {weather.readings.tempC}°C
                  </p>
                </div>

                <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                  <div className="flex items-center gap-1 text-[11px] text-sky-200">
                    <Droplets className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
                    <span>Humidity</span>
                  </div>
                  <p className="text-xl font-bold text-white mt-1 tabular-nums">
                    {weather.readings.humidityPct}%
                  </p>
                </div>

                <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                  <div className="flex items-center gap-1 text-[11px] text-sky-200">
                    <Gauge className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                    <span>Pressure</span>
                  </div>
                  <p className="text-lg font-bold text-white mt-1 tabular-nums">
                    {weather.readings.pressureHpa}
                    <span className="text-[10px] font-medium text-sky-200 ml-0.5">hPa</span>
                  </p>
                </div>

                <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                  <div className="flex items-center gap-1 text-[11px] text-sky-200">
                    <Wind className="w-3.5 h-3.5 text-indigo-200" aria-hidden="true" />
                    <span>Wind</span>
                  </div>
                  <p className="text-lg font-bold text-white mt-1 tabular-nums">
                    {weather.readings.windKmh}
                    <span className="text-[10px] font-medium text-sky-200 ml-0.5">km/h</span>
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-white/5 border border-white/10 p-4 text-xs text-sky-100">
                {error
                  ? 'Tap Refresh Live Data or open the full Weather Station to pick any city or run the ESP32 simulator.'
                  : 'Fetching live conditions for Thrissur, Kerala...'}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
