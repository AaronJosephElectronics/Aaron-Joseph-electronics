import { resolveKnownIndianPlace } from './locationData';
import { getCountryEdition } from './newsFormatting';

export interface LiveWeatherData {
  cityLabel: string;
  provider: string;
  updatedAt: string;
  conditionText: string;
  readings: {
    tempC: number;
    humidityPct: number;
    pressureHpa: number;
    windKmh: number;
    rain: 'dry' | 'light' | 'heavy';
    lightLux: number;
  };
  history: Array<{ tempC: number; humidityPct: number }>;
  fallback?: string;
  error?: string;
}

const CACHE_TTL_MS = 10 * 60 * 1000;
const inFlightRequests = new Map<string, Promise<LiveWeatherData>>();
const memoryCache = new Map<string, { expiresAt: number; data: LiveWeatherData }>();

function storageKey(cacheKey: string): string {
  return `aje_wx_v1_${cacheKey}`;
}

function readCachedWeather(cacheKey: string, allowStale = false): LiveWeatherData | null {
  const mem = memoryCache.get(cacheKey);
  if (mem && (allowStale || mem.expiresAt > Date.now())) {
    return mem.data;
  }
  try {
    const raw = window.localStorage.getItem(storageKey(cacheKey));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { expiresAt: number; data: LiveWeatherData };
    if (!parsed?.data?.readings) return null;
    if (allowStale || parsed.expiresAt > Date.now()) {
      memoryCache.set(cacheKey, parsed);
      return parsed.data;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeCachedWeather(cacheKey: string, data: LiveWeatherData): void {
  const entry = { expiresAt: Date.now() + CACHE_TTL_MS, data };
  memoryCache.set(cacheKey, entry);
  try {
    window.localStorage.setItem(storageKey(cacheKey), JSON.stringify(entry));
  } catch {
    // ignore storage quota errors
  }
}

function wmoCodeToCondition(code: number, isDay: number): { text: string; luxBase: number } {
  if (code === 0) return { text: isDay ? 'Clear Sky' : 'Clear Night', luxBase: isDay ? 72000 : 12 };
  if (code === 1 || code === 2) return { text: 'Partly Cloudy', luxBase: isDay ? 42000 : 8 };
  if (code === 3) return { text: 'Overcast', luxBase: isDay ? 14000 : 4 };
  if (code === 45 || code === 48) return { text: 'Fog / Mist', luxBase: isDay ? 9000 : 3 };
  if (code >= 51 && code <= 57) return { text: 'Drizzle', luxBase: isDay ? 8000 : 3 };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { text: 'Rain', luxBase: isDay ? 6000 : 2 };
  if (code >= 71 && code <= 77) return { text: 'Snow', luxBase: isDay ? 18000 : 5 };
  if (code >= 95) return { text: 'Thunderstorm', luxBase: isDay ? 3500 : 2 };
  return { text: 'Fair', luxBase: isDay ? 32000 : 6 };
}

function resolveCoordsAndLabel(
  city: string,
  country: string,
  coords: { lat: number; lon: number; label: string } | null
): { lat: number; lon: number; cityLabel: string; knownOrExplicit: boolean } {
  const edition = getCountryEdition(country);
  const cityClean = city.trim() || edition.defaultCity || 'Mundur';
  const knownPlace = edition.code === 'IN' ? resolveKnownIndianPlace(cityClean) : null;

  if (coords && Number.isFinite(coords.lat) && Number.isFinite(coords.lon)) {
    return {
      lat: coords.lat,
      lon: coords.lon,
      cityLabel: coords.label || knownPlace?.fullLabel || cityClean,
      knownOrExplicit: true,
    };
  }
  if (knownPlace) {
    return {
      lat: knownPlace.lat,
      lon: knownPlace.lon,
      cityLabel: knownPlace.fullLabel,
      knownOrExplicit: true,
    };
  }
  return {
    lat: edition.code === 'IN' ? 10.5914 : 51.5072,
    lon: edition.code === 'IN' ? 76.159 : -0.1276,
    cityLabel: cityClean,
    knownOrExplicit: false,
  };
}

async function fetchDirectFromOpenMeteo(
  city: string,
  country: string,
  coords: { lat: number; lon: number; label: string } | null
): Promise<LiveWeatherData> {
  const edition = getCountryEdition(country);
  const cityClean = city.trim() || edition.defaultCity || 'Mundur';
  const resolved = resolveCoordsAndLabel(cityClean, country, coords);
  let { lat, lon, cityLabel } = resolved;

  if (!resolved.knownOrExplicit) {
    const searchQuery =
      cityClean.toLowerCase() === 'kerala' || cityClean.toLowerCase() === 'keralam'
        ? 'Thrissur'
        : cityClean;
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      searchQuery
    )}&count=8&language=en&format=json`;
    const geoRes = await fetch(geoUrl);
    if (!geoRes.ok) throw new Error(`Geocoding HTTP ${geoRes.status}`);
    const geoJson = (await geoRes.json()) as {
      results?: Array<{
        name: string;
        country?: string;
        country_code?: string;
        admin1?: string;
        latitude: number;
        longitude: number;
      }>;
    };
    const list = Array.isArray(geoJson.results) ? geoJson.results : [];
    const preferred =
      list.find((r) => (r.country_code || '').toUpperCase() === edition.code) || list[0];
    if (preferred) {
      lat = preferred.latitude;
      lon = preferred.longitude;
      cityLabel = [preferred.name, preferred.admin1, preferred.country].filter(Boolean).join(', ');
    }
  }

  const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,surface_pressure,wind_speed_10m,rain,precipitation,weather_code,is_day&hourly=temperature_2m,relative_humidity_2m&past_hours=15&forecast_hours=1&timezone=auto`;
  const wxRes = await fetch(wxUrl);
  if (!wxRes.ok) throw new Error(`Weather HTTP ${wxRes.status}`);
  const wxJson = (await wxRes.json()) as {
    current?: {
      temperature_2m?: number;
      relative_humidity_2m?: number;
      surface_pressure?: number;
      wind_speed_10m?: number;
      rain?: number;
      precipitation?: number;
      weather_code?: number;
      is_day?: number;
    };
    hourly?: {
      temperature_2m?: number[];
      relative_humidity_2m?: number[];
    };
  };

  const cur = wxJson.current;
  if (!cur || typeof cur.temperature_2m !== 'number') {
    throw new Error('Incomplete weather telemetry');
  }

  const rainMm = Math.max(cur.rain ?? 0, cur.precipitation ?? 0);
  const rainState: 'dry' | 'light' | 'heavy' =
    rainMm >= 2.5 ? 'heavy' : rainMm > 0 || (cur.weather_code ?? 0) >= 51 ? 'light' : 'dry';
  const wmo = wmoCodeToCondition(cur.weather_code ?? 0, cur.is_day ?? 1);

  const temps = wxJson.hourly?.temperature_2m || [];
  const hums = wxJson.hourly?.relative_humidity_2m || [];
  const history: Array<{ tempC: number; humidityPct: number }> = [];
  const len = Math.min(temps.length, hums.length);
  for (let i = Math.max(0, len - 16); i < len; i++) {
    history.push({
      tempC: +(temps[i] ?? cur.temperature_2m).toFixed(1),
      humidityPct: Math.round(hums[i] ?? cur.relative_humidity_2m ?? 60),
    });
  }
  if (history.length === 0) {
    history.push({
      tempC: +cur.temperature_2m.toFixed(1),
      humidityPct: Math.round(cur.relative_humidity_2m ?? 60),
    });
  }

  return {
    cityLabel,
    provider: 'Open-Meteo Live Weather',
    updatedAt: new Date().toISOString(),
    conditionText: wmo.text,
    readings: {
      tempC: +cur.temperature_2m.toFixed(1),
      humidityPct: Math.round(cur.relative_humidity_2m ?? 60),
      pressureHpa: Math.round(cur.surface_pressure ?? 1013),
      windKmh: Math.round(cur.wind_speed_10m ?? 0),
      rain: rainState,
      lightLux: wmo.luxBase,
    },
    history,
  };
}

async function fetchDirectFromWttr(
  city: string,
  country: string,
  coords: { lat: number; lon: number; label: string } | null
): Promise<LiveWeatherData> {
  const { lat, lon, cityLabel } = resolveCoordsAndLabel(city, country, coords);
  const res = await fetch(`https://wttr.in/${lat.toFixed(4)},${lon.toFixed(4)}?format=j1`);
  if (!res.ok) throw new Error(`wttr HTTP ${res.status}`);
  const json = (await res.json()) as {
    current_condition?: Array<{
      temp_C?: string;
      humidity?: string;
      pressure?: string;
      windspeedKmph?: string;
      precipMM?: string;
      weatherDesc?: Array<{ value?: string }>;
    }>;
    weather?: Array<{
      hourly?: Array<{ tempC?: string; humidity?: string }>;
    }>;
  };
  const cur = json.current_condition?.[0];
  if (!cur || cur.temp_C === undefined) throw new Error('Incomplete wttr telemetry');
  const tempC = Number.parseFloat(cur.temp_C);
  const humidityPct = Math.round(Number.parseFloat(cur.humidity ?? '60'));
  const pressureHpa = Math.round(Number.parseFloat(cur.pressure ?? '1013'));
  const windKmh = Math.round(Number.parseFloat(cur.windspeedKmph ?? '0'));
  const precipMm = Number.parseFloat(cur.precipMM ?? '0');
  const conditionText = cur.weatherDesc?.[0]?.value?.trim() || 'Fair';
  const condLower = conditionText.toLowerCase();
  const rainState: 'dry' | 'light' | 'heavy' =
    precipMm >= 2.5 || condLower.includes('heavy')
      ? 'heavy'
      : precipMm > 0 || condLower.includes('rain') || condLower.includes('drizzle') || condLower.includes('shower')
        ? 'light'
        : 'dry';
  const lightLux = condLower.includes('clear') || condLower.includes('sun')
    ? 55000
    : condLower.includes('rain') || condLower.includes('overcast')
      ? 9000
      : 28000;

  const hourlyRaw = json.weather?.[0]?.hourly ?? [];
  const history = hourlyRaw.slice(0, 8).map((h) => ({
    tempC: Number.parseFloat(h.tempC ?? String(tempC)),
    humidityPct: Math.round(Number.parseFloat(h.humidity ?? String(humidityPct))),
  }));
  if (history.length === 0) {
    history.push({ tempC: +tempC.toFixed(1), humidityPct });
  }

  return {
    cityLabel,
    provider: 'wttr.in Live Weather',
    updatedAt: new Date().toISOString(),
    conditionText,
    readings: {
      tempC: +tempC.toFixed(1),
      humidityPct,
      pressureHpa,
      windKmh,
      rain: rainState,
      lightLux,
    },
    history,
  };
}

export async function fetchWeatherWithFallback(
  city: string,
  country: string,
  coords: { lat: number; lon: number; label: string } | null,
  forceRefresh = false
): Promise<LiveWeatherData> {
  const cleanCity = city.trim() || 'Mundur';
  const cacheKey = coords
    ? `${country}:${coords.lat.toFixed(3)},${coords.lon.toFixed(3)}`
    : `${country}:${cleanCity.toLowerCase()}`;

  if (!forceRefresh) {
    const cached = readCachedWeather(cacheKey, false);
    if (cached) return cached;
  }

  // Deduplicate simultaneous calls for the same location (e.g. Spotlight + News mounting together)
  const existing = inFlightRequests.get(cacheKey);
  if (existing) return existing;

  const promise = (async () => {
    // 1. Server route (Open-Meteo with 5-min 429 cooldown + wttr.in backup + cache)
    try {
      const params = new URLSearchParams({ city: cleanCity, country });
      if (coords) {
        params.set('lat', String(coords.lat));
        params.set('lon', String(coords.lon));
        params.set('label', coords.label);
      }
      if (forceRefresh) params.set('refresh', '1');

      const res = await fetch(`/api/weather?${params.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as LiveWeatherData;
        if (data?.readings) {
          writeCachedWeather(cacheKey, data);
          return data;
        }
      }
    } catch {
      // fall through
    }

    // 2. Direct browser Open-Meteo (bypasses shared server IP rate limit)
    try {
      const data = await fetchDirectFromOpenMeteo(cleanCity, country, coords);
      writeCachedWeather(cacheKey, data);
      return data;
    } catch {
      // fall through
    }

    // 3. Direct browser wttr.in fallback
    try {
      const data = await fetchDirectFromWttr(cleanCity, country, coords);
      writeCachedWeather(cacheKey, data);
      return data;
    } catch {
      const stale = readCachedWeather(cacheKey, true);
      if (stale) return stale;
      throw new Error('Could not reach live weather right now. Try refreshing in a moment.');
    }
  })().finally(() => {
    inFlightRequests.delete(cacheKey);
  });

  inFlightRequests.set(cacheKey, promise);
  return promise;
}
