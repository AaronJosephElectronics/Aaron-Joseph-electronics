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
  error?: string;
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

async function fetchDirectFromOpenMeteo(
  city: string,
  country: string,
  coords: { lat: number; lon: number; label: string } | null
): Promise<LiveWeatherData> {
  const edition = getCountryEdition(country);
  const cityClean = city.trim() || edition.defaultCity || 'Mundur';
  const cityLower = cityClean.toLowerCase();
  const knownPlace = edition.code === 'IN' ? resolveKnownIndianPlace(cityClean) : null;

  let lat: number;
  let lon: number;
  let cityLabel: string;

  if (coords && Number.isFinite(coords.lat) && Number.isFinite(coords.lon)) {
    lat = coords.lat;
    lon = coords.lon;
    cityLabel = coords.label || knownPlace?.fullLabel || cityClean;
  } else if (knownPlace) {
    lat = knownPlace.lat;
    lon = knownPlace.lon;
    cityLabel = knownPlace.fullLabel;
  } else {
    const searchQuery = cityLower === 'kerala' || cityLower === 'keralam' ? 'Thrissur' : cityClean;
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

    lat = preferred?.latitude ?? (edition.code === 'IN' ? 10.5914 : 51.5072);
    lon = preferred?.longitude ?? (edition.code === 'IN' ? 76.159 : -0.1276);
    cityLabel = preferred
      ? [preferred.name, preferred.admin1, preferred.country].filter(Boolean).join(', ')
      : cityClean;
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

export async function fetchWeatherWithFallback(
  city: string,
  country: string,
  coords: { lat: number; lon: number; label: string } | null,
  forceRefresh = false
): Promise<LiveWeatherData> {
  // 1. Try our server-cached /api/weather endpoint first
  try {
    const params = new URLSearchParams({
      city: city.trim() || 'Mundur',
      country,
    });
    if (coords) {
      params.set('lat', String(coords.lat));
      params.set('lon', String(coords.lon));
      params.set('label', coords.label);
    }
    if (forceRefresh) params.set('refresh', '1');

    const res = await fetch(`/api/weather?${params.toString()}`);
    if (res.ok) {
      const data = (await res.json()) as LiveWeatherData;
      if (data?.readings) return data;
    }
  } catch {
    // Fall through to browser-direct fetch
  }

  // 2. Fallback: fetch Open-Meteo directly from the user's browser (bypasses shared Render IP rate limits)
  return fetchDirectFromOpenMeteo(city, country, coords);
}
