import 'dotenv/config';
import dotenv from 'dotenv';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import zlib from 'node:zlib';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { NewsArticle, NewsCategory, getCountryEdition } from './src/utils/newsFormatting';
import { parseRssXml } from './src/utils/newsRssParser';
import { resolveKnownIndianPlace } from './src/utils/locationData';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Standard protective response headers (keep framing allowed for preview & do not block WebUSB/BLE)
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=(), accelerometer=(), gyroscope=()'
    );
    res.setHeader(
      'Content-Security-Policy',
      "object-src 'none'; base-uri 'self'; form-action 'self'"
    );
    if (isProduction && (req.secure || req.headers['x-forwarded-proto'] === 'https')) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  app.use(express.json({ limit: '64kb' }));

  const MAX_RATE_ENTRIES = 2000;
  function createRateLimiter(options: { windowMs: number; maxRequests: number; message: string }) {
    const hits = new Map<string, { count: number; resetAt: number }>();

    return (req: express.Request, res: express.Response, next: express.NextFunction) => {
      const now = Date.now();
      if (hits.size >= MAX_RATE_ENTRIES) {
        for (const [key, entry] of hits) {
          if (entry.resetAt <= now) hits.delete(key);
        }
        while (hits.size >= MAX_RATE_ENTRIES) {
          const oldestKey = hits.keys().next().value;
          if (!oldestKey) break;
          hits.delete(oldestKey);
        }
      }

      const ip = req.ip || req.socket.remoteAddress || 'unknown';
      const existing = hits.get(ip);
      if (!existing || existing.resetAt <= now) {
        hits.set(ip, { count: 1, resetAt: now + options.windowMs });
        next();
        return;
      }

      if (existing.count >= options.maxRequests) {
        const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
        res.setHeader('Retry-After', String(retryAfterSec));
        res.status(429).json({ error: options.message });
        return;
      }

      existing.count += 1;
      next();
    };
  }

  function setBoundedCache<T extends { expiresAt: number }>(
    cache: Map<string, T>,
    key: string,
    value: T,
    maxEntries: number
  ) {
    const now = Date.now();
    if (cache.size >= maxEntries) {
      for (const [k, entry] of cache) {
        if (entry.expiresAt <= now) cache.delete(k);
      }
      while (cache.size >= maxEntries) {
        const oldestKey = cache.keys().next().value;
        if (!oldestKey) break;
        cache.delete(oldestKey);
      }
    }
    cache.set(key, value);
  }

  function cleanTextParam(raw: unknown, maxLen: number): string {
    if (typeof raw !== 'string') return '';
    return raw.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, maxLen);
  }

  const publicApiLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 45,
    message: 'Too many requests right now. Please wait a moment and try again.',
  });

  const geminiApiLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 12,
    message: 'Too many questions sent in a minute. Please wait a moment and try again.',
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  const newsCache = new Map<string, { expiresAt: number; payload: { category: NewsCategory; regionLabel: string; provider: string; updatedAt: string; articles: NewsArticle[] } }>();

  async function fetchRssSource(
    url: string,
    category: NewsCategory,
    fallbackSource: string
  ): Promise<NewsArticle[]> {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(7000),
      headers: {
        'User-Agent': 'AaronJosephElectronics-StJosephESP/1.0 (+https://aaron-joseph-electronics.onrender.com)',
        Accept: 'application/rss+xml, application/xml, text/xml, */*',
      },
    });
    if (!response.ok) {
      throw new Error(`Feed HTTP ${response.status}`);
    }
    const xml = await response.text();
    return parseRssXml(xml, category, fallbackSource, 10);
  }

  app.get('/api/news', publicApiLimiter, async (req, res) => {
    const rawCat = cleanTextParam(req.query.category, 24).toLowerCase() || 'international';
    const category: NewsCategory =
      rawCat === 'local' || rawCat === 'national' || rawCat === 'international' ? rawCat : 'international';

    const edition = getCountryEdition(cleanTextParam(req.query.country, 8) || 'IN');
    const rawCity = cleanTextParam(req.query.city, 64);
    const city = rawCity || edition.defaultCity;
    const forceRefresh = req.query.refresh === '1';

    const cacheKey =
      category === 'local'
        ? `local:${edition.code}:${city.toLowerCase()}`
        : category === 'national'
          ? `national:${edition.code}`
          : 'international';

    const cached = newsCache.get(cacheKey);
    if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
      res.json(cached.payload);
      return;
    }

    const candidates: { url: string; sourceLabel: string; providerName: string }[] = [];
    const cityLower = city.toLowerCase();
    const knownIndianPlace = edition.code === 'IN' ? resolveKnownIndianPlace(city) : null;
    const isKeralaRegion =
      knownIndianPlace?.state === 'Kerala' ||
      cityLower.includes('kerala') ||
      [
        'kochi',
        'cochin',
        'thiruvananthapuram',
        'trivandrum',
        'kozhikode',
        'calicut',
        'thrissur',
        'kaiparambu',
        'kiparmbu',
        'kaiparamba',
        'mundur',
        'mundoor',
        'guruvayoor',
        'kunnamkulam',
        'chalakudy',
        'irinjalakuda',
        'kodungallur',
        'wadakkanchery',
        'kannur',
        'kottayam',
        'kollam',
        'alappuzha',
        'palakkad',
        'malappuram',
        'ernakulam',
        'idukki',
        'wayanad',
        'kasaragod',
        'pathanamthitta',
      ].some((place) => cityLower.includes(place));

    if (category === 'local') {
      if (cityLower === 'kerala' || cityLower === 'keralam') {
        candidates.push({
          url: 'https://www.thehindu.com/news/national/kerala/feeder/default.rss',
          sourceLabel: 'The Hindu · Kerala',
          providerName: 'The Hindu Kerala',
        });
      }
      if (knownIndianPlace && knownIndianPlace.region !== knownIndianPlace.district) {
        candidates.push({
          url: `https://news.google.com/rss/search?q=${encodeURIComponent(
            `${knownIndianPlace.region} ${knownIndianPlace.district} ${knownIndianPlace.state} news`
          )}&hl=${edition.hl}&gl=${edition.gl}&ceid=${edition.ceid}`,
          sourceLabel: `${knownIndianPlace.region} · ${knownIndianPlace.district}`,
          providerName: `Google News · ${knownIndianPlace.region}, ${knownIndianPlace.district}`,
        });
        candidates.push({
          url: `https://news.google.com/rss/search?q=${encodeURIComponent(
            `${knownIndianPlace.district} ${knownIndianPlace.state} news`
          )}&hl=${edition.hl}&gl=${edition.gl}&ceid=${edition.ceid}`,
          sourceLabel: `${knownIndianPlace.district} · ${knownIndianPlace.state}`,
          providerName: `Google News · ${knownIndianPlace.district} District`,
        });
      }
      candidates.push({
        url: `https://news.google.com/rss/search?q=${encodeURIComponent(`${city} news`)}&hl=${edition.hl}&gl=${edition.gl}&ceid=${edition.ceid}`,
        sourceLabel: `${city} News`,
        providerName: `Google News · ${city}`,
      });
      candidates.push({
        url: `https://news.google.com/rss/headlines/section/geo/${encodeURIComponent(
          knownIndianPlace?.district || city
        )}?hl=${edition.hl}&gl=${edition.gl}&ceid=${edition.ceid}`,
        sourceLabel: `${knownIndianPlace?.district || city} Local`,
        providerName: `Google News Geo · ${knownIndianPlace?.district || city}`,
      });
      if (isKeralaRegion && cityLower !== 'kerala' && cityLower !== 'keralam') {
        candidates.push({
          url: 'https://www.thehindu.com/news/national/kerala/feeder/default.rss',
          sourceLabel: 'The Hindu · Kerala',
          providerName: 'The Hindu Kerala',
        });
      }
    } else if (category === 'national') {
      if (edition.code === 'IN') {
        candidates.push({
          url: 'https://www.thehindu.com/news/national/feeder/default.rss',
          sourceLabel: 'The Hindu · National',
          providerName: 'The Hindu National',
        });
        candidates.push({
          url: 'https://timesofindia.indiatimes.com/rssfeedstopstories.cms',
          sourceLabel: 'Times of India',
          providerName: 'Times of India',
        });
        candidates.push({
          url: 'https://feeds.feedburner.com/ndtvnews-india-news',
          sourceLabel: 'NDTV India',
          providerName: 'NDTV India',
        });
      } else if (edition.code === 'GB') {
        candidates.push({
          url: 'https://feeds.bbci.co.uk/news/uk/rss.xml',
          sourceLabel: 'BBC UK',
          providerName: 'BBC News UK',
        });
      } else if (edition.code === 'US') {
        candidates.push({
          url: 'https://feeds.npr.org/1001/rss.xml',
          sourceLabel: 'NPR News',
          providerName: 'NPR National',
        });
      }
      candidates.push({
        url: `https://news.google.com/rss?hl=${edition.hl}&gl=${edition.gl}&ceid=${edition.ceid}`,
        sourceLabel: `${edition.label} Wire`,
        providerName: `Google News · ${edition.label}`,
      });
    } else {
      candidates.push({
        url: 'https://feeds.bbci.co.uk/news/world/rss.xml',
        sourceLabel: 'BBC World',
        providerName: 'BBC World News',
      });
      candidates.push({
        url: 'https://www.thehindu.com/news/international/feeder/default.rss',
        sourceLabel: 'The Hindu · World',
        providerName: 'The Hindu International',
      });
      candidates.push({
        url: 'https://www.aljazeera.com/xml/rss/all.xml',
        sourceLabel: 'Al Jazeera',
        providerName: 'Al Jazeera English',
      });
    }

    for (const candidate of candidates) {
      try {
        const articles = await fetchRssSource(candidate.url, category, candidate.sourceLabel);
        if (articles.length > 0) {
          const regionLabel =
            category === 'local'
              ? knownIndianPlace?.fullLabel ?? city
              : category === 'national'
                ? edition.label
                : 'Global Edition';
          const payload = {
            category,
            regionLabel,
            provider: candidate.providerName,
            updatedAt: new Date().toISOString(),
            articles,
          };
          setBoundedCache(
            newsCache,
            cacheKey,
            { expiresAt: Date.now() + 3 * 60 * 1000, payload },
            120
          );
          res.json(payload);
          return;
        }
      } catch {
        // Try next candidate feed
      }
    }

    res.status(502).json({
      error: 'Could not reach live news feeds right now. Check connection and try refreshing.',
    });
  });

  interface WeatherApiPayload {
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
  }

  const weatherCache = new Map<string, { expiresAt: number; payload: WeatherApiPayload }>();
  let openMeteoCooldownUntil = 0;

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

  async function fetchWttrFallback(
    lat: number,
    lon: number,
    cityLabel: string
  ): Promise<WeatherApiPayload> {
    const wttrUrl = `https://wttr.in/${lat.toFixed(4)},${lon.toFixed(4)}?format=j1`;
    const wttrRes = await fetch(wttrUrl, {
      signal: AbortSignal.timeout(9000),
      headers: { 'User-Agent': 'AaronJosephElectronics-Weather/1.0' },
    });
    if (!wttrRes.ok) {
      throw new Error(`wttr HTTP ${wttrRes.status}`);
    }
    const wttrJson = (await wttrRes.json()) as {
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
    const cur = wttrJson.current_condition?.[0];
    if (!cur || cur.temp_C === undefined) {
      throw new Error('Incomplete wttr telemetry');
    }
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

    const hourlyRaw = wttrJson.weather?.[0]?.hourly ?? [];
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

  app.get('/api/weather', publicApiLimiter, async (req, res) => {
    const edition = getCountryEdition(cleanTextParam(req.query.country, 8) || 'IN');
    const rawCity = cleanTextParam(req.query.city, 64);
    const city = rawCity || edition.defaultCity || 'Mundur';
    const rawLat = typeof req.query.lat === 'string' ? Number(req.query.lat) : NaN;
    const rawLon = typeof req.query.lon === 'string' ? Number(req.query.lon) : NaN;
    const rawLabel = cleanTextParam(req.query.label, 96);
    const hasExplicitCoords =
      Number.isFinite(rawLat) &&
      Number.isFinite(rawLon) &&
      rawLat >= -90 &&
      rawLat <= 90 &&
      rawLon >= -180 &&
      rawLon <= 180;
    const forceRefresh = req.query.refresh === '1';

    const cacheKey = hasExplicitCoords
      ? `${edition.code}:${rawLat.toFixed(3)},${rawLon.toFixed(3)}:${rawLabel || city}`
      : `${edition.code}:${city.toLowerCase()}`;
    const cached = weatherCache.get(cacheKey);
    if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
      res.json(cached.payload);
      return;
    }

    const cityLower = city.toLowerCase();
    const knownPlace = edition.code === 'IN' ? resolveKnownIndianPlace(city) : null;

    let lat: number = hasExplicitCoords
      ? rawLat
      : knownPlace?.lat ?? (edition.code === 'IN' ? 10.5914 : 51.5072);
    let lon: number = hasExplicitCoords
      ? rawLon
      : knownPlace?.lon ?? (edition.code === 'IN' ? 76.159 : -0.1276);
    let cityLabel: string = hasExplicitCoords
      ? rawLabel || knownPlace?.fullLabel || city
      : knownPlace
        ? rawLabel || knownPlace.fullLabel
        : city;

    try {
      if (!hasExplicitCoords && !knownPlace && Date.now() >= openMeteoCooldownUntil) {
        const searchQuery = cityLower === 'kerala' || cityLower === 'keralam' ? 'Thrissur' : city;
        const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          searchQuery
        )}&count=8&language=en&format=json`;
        const geoRes = await fetch(geoUrl, {
          signal: AbortSignal.timeout(9000),
          headers: { 'User-Agent': 'AaronJosephElectronics-Weather/1.0' },
        });
        if (geoRes.status === 429) {
          openMeteoCooldownUntil = Date.now() + 5 * 60 * 1000;
        } else if (geoRes.ok) {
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
            cityLabel =
              rawLabel ||
              [preferred.name, preferred.admin1, preferred.country].filter(Boolean).join(', ');
          }
        }
      }

      if (Date.now() >= openMeteoCooldownUntil) {
        const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,surface_pressure,wind_speed_10m,rain,precipitation,weather_code,is_day&hourly=temperature_2m,relative_humidity_2m&past_hours=15&forecast_hours=1&timezone=auto`;
        const wxRes = await fetch(wxUrl, {
          signal: AbortSignal.timeout(9000),
          headers: { 'User-Agent': 'AaronJosephElectronics-Weather/1.0' },
        });

        if (wxRes.status === 429) {
          // Activate 5-minute cooldown and fall through to wttr.in backup
          openMeteoCooldownUntil = Date.now() + 5 * 60 * 1000;
        } else if (wxRes.ok) {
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
          if (cur && typeof cur.temperature_2m === 'number') {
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

            const payload: WeatherApiPayload = {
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

            setBoundedCache(
              weatherCache,
              cacheKey,
              { expiresAt: Date.now() + 10 * 60 * 1000, payload },
              200
            );
            res.json(payload);
            return;
          }
        }
      }

      // Secondary live weather fallback when Open-Meteo is rate-limited (429) or unreachable
      const wttrPayload = await fetchWttrFallback(lat, lon, cityLabel);
      setBoundedCache(
        weatherCache,
        cacheKey,
        { expiresAt: Date.now() + 10 * 60 * 1000, payload: wttrPayload },
        200
      );
      res.json(wttrPayload);
    } catch {
      if (cached) {
        res.json(cached.payload);
        return;
      }
      // Return 200 fallback hint so the client silently fetches directly from Open-Meteo without noisy 502 errors
      res.json({
        fallback: 'client',
        error: 'Server weather temporarily rate-limited; using direct browser fetch.',
      });
    }
  });

  app.post('/api/ask-gemini', geminiApiLimiter, async (req, res) => {
    const question = cleanTextParam(req.body?.question, 801);
    if (!question) {
      res.status(400).json({ error: 'Please enter a technical question before submitting.' });
      return;
    }
    if (question.length > 800) {
      res.status(400).json({ error: 'Please keep your question under 800 characters.' });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'The Q&A service is not configured right now.',
      });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: question,
        config: {
          systemInstruction:
            'You are a concise, practical electronics engineering assistant for Aaron Joseph Electronics and the St. Joseph ESP smart variable DC power supply (0.5V-30V, 0.05A-5A, keypad control, BLE telemetry). Give clear, accurate answers on voltage/current/watt math, 555 timers, inductors, magnetic fields around current-carrying wires, RC transients, and DC power electronics in plain text.',
        },
      });

      const answer = response.text?.trim();
      if (!answer) {
        res.status(502).json({ error: 'Received an empty response. Please try again.' });
        return;
      }

      res.json({ answer });
    } catch (error) {
      console.error('Failed to process /api/ask-gemini request:', error);
      res.status(502).json({ error: 'Could not generate an answer right now. Please try again later.' });
    }
  });

  // ---- Optional Free GitHub Actions ESP32 .ino -> .bin Cloud Compiler ----
  const CLOUD_COMPILE_BOARDS: Record<string, { fqbn: string; defaultOffset: string }> = {
    esp32: { fqbn: 'esp32:esp32:esp32', defaultOffset: '0x0' },
    esp32s3: { fqbn: 'esp32:esp32:esp32s3', defaultOffset: '0x0' },
    esp32c3: { fqbn: 'esp32:esp32:esp32c3', defaultOffset: '0x0' },
  };

  interface CloudCompileStepSummary {
    name: string;
    status: string;
    conclusion: string | null;
    startedAt?: string | null;
    completedAt?: string | null;
  }

  interface CloudCompileJobRecord {
    jobId: string;
    boardId: 'esp32' | 'esp32s3' | 'esp32c3';
    sketchName: string;
    createdAt: number;
    runId?: string;
    flashOffset?: string;
    compilerLogs?: string[];
  }

  const cloudCompileJobs = new Map<string, CloudCompileJobRecord>();
  const cloudCompileLimiter = createRateLimiter({
    windowMs: 2 * 60 * 1000,
    maxRequests: 6,
    message: 'Too many cloud compile requests. Please wait a minute before compiling again.',
  });

  function stripWrappingQuotes(value: string): string {
    const trimmed = value.trim();
    if (
      (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'"))
    ) {
      return trimmed.slice(1, -1).trim();
    }
    return trimmed;
  }

  function readRenderSecretsMap(): { values: Record<string, string>; fileNames: string[]; parsedKeys: string[] } {
    const values: Record<string, string> = {};
    const fileNames: string[] = [];
    const parsedKeys: string[] = [];

    const tryAddParsed = (rawText: string) => {
      try {
        const parsed = dotenv.parse(rawText);
        for (const [k, v] of Object.entries(parsed)) {
          const upper = k.trim().toUpperCase();
          if (upper && typeof v === 'string' && v.trim()) {
            values[upper] = stripWrappingQuotes(v);
            if (!parsedKeys.includes(k.trim())) parsedKeys.push(k.trim().slice(0, 64));
          }
        }
      } catch {
        // ignore malformed lines
      }
    };

    const secretDirs = ['/etc/secrets', process.cwd()];
    for (const dir of secretDirs) {
      if (!fs.existsSync(dir)) continue;
      try {
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        for (const entry of entries) {
          if (!entry.isFile()) continue;
          const base = entry.name;
          if (dir === '/etc/secrets' && fileNames.length < 10) {
            fileNames.push(base.slice(0, 64));
          }
          const isDotEnvLike =
            base === '.env' ||
            base === '.env.local' ||
            base === '.env.production' ||
            (dir === '/etc/secrets' && (/^(?:\.?env(?:\..*)?|.*\.env)$/i.test(base)));
          const isDirectKeyFile =
            dir === '/etc/secrets' &&
            /^(?:GITHUB_COMPILE_TOKEN|GITHUB_COMPILE_REPO|GITHUB_COMPILE_WORKFLOW|GITHUB_COMPILE_REF)$/i.test(base);

          if (!isDotEnvLike && !isDirectKeyFile) continue;

          const fullPath = path.join(dir, base);
          const stat = fs.statSync(fullPath);
          if (stat.size > 16 * 1024) continue;
          const content = fs.readFileSync(fullPath, 'utf8');

          if (isDirectKeyFile && !content.includes('=')) {
            const val = stripWrappingQuotes(content);
            if (val) values[base.toUpperCase()] = val;
          } else {
            tryAddParsed(content);
          }
        }
      } catch {
        // ignore unreadable secret dir
      }
    }

    return { values, fileNames, parsedKeys };
  }

  function findCloudEnvValue(
    canonicalName: string,
    secretFileValues: Record<string, string>
  ): string {
    const exact = process.env[canonicalName];
    if (typeof exact === 'string' && exact.trim()) {
      return stripWrappingQuotes(exact);
    }
    const targetUpper = canonicalName.toUpperCase();
    for (const key of Object.keys(process.env)) {
      if (key.trim().toUpperCase() === targetUpper) {
        const val = process.env[key];
        if (typeof val === 'string' && val.trim()) {
          return stripWrappingQuotes(val);
        }
      }
    }
    if (secretFileValues[targetUpper]) {
      return secretFileValues[targetUpper];
    }
    return '';
  }

  function getGithubEnvKeyHints(secretParsedKeys: string[]): string[] {
    // Only returns user-defined variable NAMES (never values) to diagnose missing or misspelled keys on Render.
    const systemKeyPattern =
      /^(?:npm_|NODE_|RENDER|PATH$|HOME$|PWD$|OLDPWD$|USER$|LOGNAME$|SHELL$|TERM$|COLORTERM$|FORCE_COLOR$|LANG$|LC_|HOSTNAME$|HOST$|PORT$|XDG_|SHLVL$|_$|INIT_CWD$|COLOR$|EDITOR$|PNPM_|YARN_|BUN_|NVM_|COREPACK_|TMPDIR$|TEMP$|TMP$|TZ$|SSL_|GPG_|DEBIAN_|APT_|UID$|GID$|LS_COLORS$|IS_PULL_REQUEST$)/i;
    const matches: string[] = [];
    for (const key of Object.keys(process.env)) {
      const clean = key.trim();
      if (!clean || systemKeyPattern.test(clean)) continue;
      matches.push(clean.slice(0, 64));
      if (matches.length >= 15) break;
    }
    for (const k of secretParsedKeys) {
      if (!matches.includes(k) && matches.length < 15) {
        matches.push(k);
      }
    }
    return matches;
  }

  function getCloudCompileEnv() {
    const secrets = readRenderSecretsMap();
    const token = findCloudEnvValue('GITHUB_COMPILE_TOKEN', secrets.values);
    const rawRepo = findCloudEnvValue('GITHUB_COMPILE_REPO', secrets.values);
    const repo = rawRepo
      .replace(/\\/g, '/')
      .replace(/^https?:\/\/(?:www\.)?github\.com\//i, '')
      .replace(/^(?:www\.)?github\.com\//i, '')
      .replace(/\.git$/i, '')
      .replace(/\/(?:tree|blob|actions|settings|issues|pulls)\/.*$/i, '')
      .replace(/\/+$/, '');
    const workflow = findCloudEnvValue('GITHUB_COMPILE_WORKFLOW', secrets.values) || 'compile-esp32.yml';
    const rawRef = findCloudEnvValue('GITHUB_COMPILE_REF', secrets.values);
    const ref = rawRef || 'main';

    const validRepo = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo);
    const validWorkflow = /^[A-Za-z0-9_.-]+\.ya?ml$/.test(workflow);
    const validRef = /^[A-Za-z0-9_./-]{1,100}$/.test(ref) && !ref.includes('..');

    const issues: string[] = [];
    if (!token) {
      issues.push('GITHUB_COMPILE_TOKEN is missing or empty');
    }
    if (!rawRepo) {
      issues.push('GITHUB_COMPILE_REPO is missing or empty');
    } else if (!validRepo) {
      issues.push('GITHUB_COMPILE_REPO must be in owner/repo format (for example: myname/my-repo)');
    }
    if (!validWorkflow) {
      issues.push('GITHUB_COMPILE_WORKFLOW must be a workflow filename like compile-esp32.yml');
    }
    if (!validRef) {
      issues.push('GITHUB_COMPILE_REF contains invalid characters');
    }

    const configured = Boolean(token && validRepo && validWorkflow && validRef);
    const envKeyHints = configured ? [] : getGithubEnvKeyHints(secrets.parsedKeys);

    return {
      configured,
      token,
      repo: validRepo ? repo : '',
      workflow: validWorkflow ? workflow : 'compile-esp32.yml',
      ref: validRef ? ref : 'main',
      explicitRef: Boolean(rawRef),
      issues,
      envKeyHints,
      secretFilesFound: configured ? [] : secrets.fileNames,
      renderService: process.env.RENDER_SERVICE_NAME || null,
    };
  }

  function isAllowedArtifactUrl(rawUrl: string): boolean {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'https:') return false;
      const host = parsed.hostname.toLowerCase();
      if (
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host === '::1' ||
        /^\d{1,3}(\.\d{1,3}){3}$/.test(host)
      ) {
        return false;
      }
      return (
        host.endsWith('.githubusercontent.com') ||
        host.endsWith('.github.com') ||
        host.endsWith('.blob.core.windows.net')
      );
    } catch {
      return false;
    }
  }

  function extractBinFromZip(zipBuf: Buffer): { name: string; bytes: Buffer; offset: string } {
    const MAX_UNCOMPRESSED_BIN = 16 * 1024 * 1024;
    // Locate End of Central Directory (0x06054b50) — works cleanly with streaming ZIP descriptors
    const minPos = Math.max(0, zipBuf.length - 65557);
    let eocdOffset = -1;
    for (let i = zipBuf.length - 22; i >= minPos; i--) {
      if (zipBuf.readUInt32LE(i) === 0x06054b50) {
        eocdOffset = i;
        break;
      }
    }
    if (eocdOffset === -1) {
      throw new Error('Downloaded artifact is not a valid ZIP archive.');
    }

    const totalEntries = zipBuf.readUInt16LE(eocdOffset + 10);
    const cdOffset = zipBuf.readUInt32LE(eocdOffset + 16);
    if (cdOffset >= zipBuf.length) {
      throw new Error('ZIP central directory is out of bounds.');
    }

    let pos = cdOffset;
    for (let idx = 0; idx < totalEntries && pos + 46 <= zipBuf.length; idx++) {
      if (zipBuf.readUInt32LE(pos) !== 0x02014b50) break;
      const method = zipBuf.readUInt16LE(pos + 10);
      const compSize = zipBuf.readUInt32LE(pos + 20);
      const uncompSize = zipBuf.readUInt32LE(pos + 24);
      const nameLen = zipBuf.readUInt16LE(pos + 28);
      const extraLen = zipBuf.readUInt16LE(pos + 30);
      const commentLen = zipBuf.readUInt16LE(pos + 32);
      const localOffset = zipBuf.readUInt32LE(pos + 42);

      const entryName = zipBuf.subarray(pos + 46, pos + 46 + nameLen).toString('utf8');
      pos += 46 + nameLen + extraLen + commentLen;

      const baseName = path.posix.basename(entryName.replace(/\\/g, '/'));
      if (!baseName.toLowerCase().endsWith('.bin') || entryName.includes('__MACOSX')) {
        continue;
      }
      if (uncompSize === 0 || uncompSize > MAX_UNCOMPRESSED_BIN || compSize > 20 * 1024 * 1024) {
        throw new Error('Compiled .bin exceeds safety size limits.');
      }
      if (localOffset + 30 > zipBuf.length || zipBuf.readUInt32LE(localOffset) !== 0x04034b50) {
        throw new Error('Invalid local ZIP file header.');
      }
      const localNameLen = zipBuf.readUInt16LE(localOffset + 26);
      const localExtraLen = zipBuf.readUInt16LE(localOffset + 28);
      const dataStart = localOffset + 30 + localNameLen + localExtraLen;
      const dataEnd = dataStart + compSize;
      if (dataEnd > zipBuf.length) {
        throw new Error('Truncated ZIP entry.');
      }

      const compSlice = zipBuf.subarray(dataStart, dataEnd);
      let rawBytes: Buffer;
      if (method === 0) {
        rawBytes = Buffer.from(compSlice);
      } else if (method === 8) {
        rawBytes = zlib.inflateRawSync(compSlice, { maxOutputLength: MAX_UNCOMPRESSED_BIN });
      } else {
        throw new Error(`Unsupported ZIP compression method (${method}).`);
      }

      const isMerged = baseName.toLowerCase().includes('.merged.') ||
        (rawBytes.length > 0x1000 && rawBytes[0] === 0xff && rawBytes[0x1000] === 0xe9);
      const hasValidMagic = rawBytes[0] === 0xe9 || (rawBytes.length > 0x1000 && rawBytes[0x1000] === 0xe9);
      if (!hasValidMagic) {
        throw new Error('Extracted file did not pass ESP32 firmware header verification (0xE9).');
      }

      const safeFileName = baseName.replace(/[^A-Za-z0-9_.-]/g, '_').slice(0, 64) || 'firmware.bin';
      return {
        name: safeFileName,
        bytes: rawBytes,
        offset: isMerged ? '0x0' : '0x10000',
      };
    }

    throw new Error('No compiled .bin file was found inside the GitHub Actions artifact.');
  }

  function trimCloudJobs() {
    const cutoff = Date.now() - 2 * 60 * 60 * 1000;
    for (const [key, job] of cloudCompileJobs) {
      if (job.createdAt < cutoff) cloudCompileJobs.delete(key);
    }
    while (cloudCompileJobs.size > 200) {
      const oldest = cloudCompileJobs.keys().next().value;
      if (!oldest) break;
      cloudCompileJobs.delete(oldest);
    }
  }

  function ghHeaders(token: string) {
    return {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'AaronJosephElectronics-CloudCompile/1.0',
    };
  }

  app.get('/api/cloud-compile/config', (_req, res) => {
    const env = getCloudCompileEnv();
    res.json({
      configured: env.configured,
      repo: env.configured ? env.repo : null,
      workflow: env.workflow,
      issues: env.configured ? [] : env.issues,
      detectedKeyNames: env.configured ? [] : env.envKeyHints,
      secretFilesFound: env.configured ? [] : env.secretFilesFound,
      renderService: env.renderService,
    });
  });

  app.post('/api/cloud-compile/start', cloudCompileLimiter, async (req, res) => {
    const env = getCloudCompileEnv();
    if (!env.configured) {
      const detail = env.issues.length > 0 ? env.issues.join('; ') : 'Missing GitHub compiler settings.';
      const keyHintText =
        env.envKeyHints.length > 0
          ? ` Found similar key name(s): ${env.envKeyHints.join(', ')}. Rename them to GITHUB_COMPILE_TOKEN and GITHUB_COMPILE_REPO.`
          : ` No GITHUB_* variables reached${env.renderService ? ` Render service "${env.renderService}"` : ' this server'} (save them under Environment Variables on this exact Web Service and click Save, rebuild, and deploy).`;
      res.status(503).json({
        error: `Online compiler is not active on this server: ${detail}.${keyHintText}`,
        issues: env.issues,
        detectedKeyNames: env.envKeyHints,
        secretFilesFound: env.secretFilesFound,
        renderService: env.renderService,
      });
      return;
    }

    const rawBoardId = cleanTextParam(req.body?.boardId, 16).toLowerCase();
    const boardMeta = CLOUD_COMPILE_BOARDS[rawBoardId];
    if (!boardMeta) {
      res.status(400).json({ error: 'Only ESP32, ESP32-S3, and ESP32-C3 are supported for cloud compile.' });
      return;
    }

    const sketchCode = typeof req.body?.sketchCode === 'string' ? req.body.sketchCode : '';
    if (!sketchCode.trim()) {
      res.status(400).json({ error: 'Sketch code cannot be empty.' });
      return;
    }
    if (Buffer.byteLength(sketchCode, 'utf8') > 36 * 1024) {
      res.status(400).json({ error: 'Sketch is too large (maximum 36 KB for free GitHub Actions dispatch).' });
      return;
    }

    const rawName = cleanTextParam(req.body?.sketchName, 40).replace(/\.ino$/i, '');
    const sketchName = rawName.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32) || 'sketch';
    const jobId = crypto.randomUUID();
    const sketchB64 = Buffer.from(sketchCode, 'utf8').toString('base64');

    try {
      const dispatchUrl = `https://api.github.com/repos/${env.repo}/actions/workflows/${encodeURIComponent(
        env.workflow
      )}/dispatches`;

      const sendDispatch = (branchRef: string) =>
        fetch(dispatchUrl, {
          method: 'POST',
          signal: AbortSignal.timeout(12000),
          headers: {
            ...ghHeaders(env.token),
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ref: branchRef,
            inputs: {
              job_id: jobId,
              sketch_name: sketchName,
              fqbn: boardMeta.fqbn,
              sketch_b64: sketchB64,
            },
          }),
        });

      let usedRef = env.ref;
      let ghRes = await sendDispatch(usedRef);
      let errBody = '';

      if (!ghRes.ok) {
        errBody = await ghRes.text().catch(() => '');
        if (
          ghRes.status === 422 &&
          !env.explicitRef &&
          usedRef === 'main' &&
          /no ref found/i.test(errBody)
        ) {
          usedRef = 'master';
          ghRes = await sendDispatch(usedRef);
          if (!ghRes.ok) {
            errBody = await ghRes.text().catch(() => '');
          }
        }
      }

      if (!ghRes.ok) {
        let ghMessage = '';
        try {
          const parsedErr = JSON.parse(errBody) as { message?: string };
          if (typeof parsedErr?.message === 'string') {
            ghMessage = cleanTextParam(parsedErr.message, 180);
          }
        } catch {
          ghMessage = cleanTextParam(errBody.replace(/<[^>]*>/g, ' '), 160);
        }
        console.error('GitHub dispatch failed:', ghRes.status, ghMessage || errBody.slice(0, 200));
        res.status(502).json({
          error:
            ghRes.status === 404
              ? `Could not find workflow "${env.workflow}" in ${env.repo}. Check that .github/workflows/compile-esp32.yml exists on branch "${usedRef}".`
              : ghRes.status === 401 || ghRes.status === 403
                ? `GitHub rejected the compile token (${ghMessage || `HTTP ${ghRes.status}`}). Check that GITHUB_COMPILE_TOKEN is valid and has Actions (Read & Write) permission on ${env.repo}.`
                : `GitHub Actions returned HTTP ${ghRes.status}${ghMessage ? `: ${ghMessage}` : ''}.`,
        });
        return;
      }

      trimCloudJobs();
      cloudCompileJobs.set(jobId, {
        jobId,
        boardId: rawBoardId as 'esp32' | 'esp32s3' | 'esp32c3',
        sketchName,
        createdAt: Date.now(),
        flashOffset: boardMeta.defaultOffset,
      });

      res.json({
        jobId,
        boardId: rawBoardId,
        flashOffset: boardMeta.defaultOffset,
        sketchName,
      });
    } catch (err) {
      console.error('Cloud compile start error:', err);
      res.status(502).json({ error: 'Could not reach GitHub Actions right now. Please try again.' });
    }
  });

  function sanitizeCompilerLogText(raw: string): string[] {
    const noAnsi = raw.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '');
    const allLines = noAnsi
      .split(/\r?\n/)
      .map((line) =>
        line
          // Strip GitHub Actions UTC timestamp prefix (2026-12-28T06:45:12.1234567Z )
          .replace(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z\s?/, '')
          .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '')
          .trimEnd()
      )
      .filter((line) => line.length > 0);

    // Focus on the actual compile step lines if present so output feels like ArduinoDroid
    const compileStartIdx = allLines.findIndex(
      (l) => /arduino-cli compile/i.test(l) || /##\[group\]Compile sketch/i.test(l)
    );
    const relevantRaw = compileStartIdx >= 0 ? allLines.slice(compileStartIdx) : allLines;

    const cleaned = relevantRaw
      .filter((l) => !/^##\[(debug|command)\]/i.test(l))
      .map((l) => l.replace(/^##\[(group|endgroup)\]/i, '').replace(/^##\[error\]/i, 'ERROR: ').trim())
      .filter((l) => l.length > 0)
      .map((l) => (l.length > 220 ? `${l.slice(0, 217)}...` : l));

    const maxLines = 140;
    const sliced = cleaned.length > maxLines ? cleaned.slice(cleaned.length - maxLines) : cleaned;
    return sliced;
  }

  async function fetchRunStepsAndLogs(
    env: { repo: string; token: string },
    runIdStr: string,
    includeLogs: boolean
  ): Promise<{ steps: CloudCompileStepSummary[]; compilerLogs: string[] }> {
    if (!/^\d{1,20}$/.test(runIdStr)) {
      return { steps: [], compilerLogs: [] };
    }
    try {
      const jobsUrl = `https://api.github.com/repos/${env.repo}/actions/runs/${runIdStr}/jobs?per_page=5`;
      const jobsRes = await fetch(jobsUrl, {
        signal: AbortSignal.timeout(9000),
        headers: ghHeaders(env.token),
      });
      if (!jobsRes.ok) {
        return { steps: [], compilerLogs: [] };
      }
      const jobsJson = (await jobsRes.json()) as {
        jobs?: Array<{
          id: number;
          steps?: Array<{
            name?: string;
            status?: string;
            conclusion?: string | null;
            started_at?: string | null;
            completed_at?: string | null;
          }>;
        }>;
      };
      const primaryJob = jobsJson.jobs?.[0];
      if (!primaryJob) {
        return { steps: [], compilerLogs: [] };
      }

      const steps: CloudCompileStepSummary[] = (primaryJob.steps || [])
        .filter((s) => Boolean(s.name) && !/^Set up job$|^Complete job$|^Post /i.test(s.name || ''))
        .map((s) => ({
          name: cleanTextParam(s.name || 'Step', 80),
          status: cleanTextParam(s.status || 'queued', 24),
          conclusion: s.conclusion ? cleanTextParam(s.conclusion, 24) : null,
          startedAt: typeof s.started_at === 'string' ? s.started_at : null,
          completedAt: typeof s.completed_at === 'string' ? s.completed_at : null,
        }));

      let compilerLogs: string[] = [];
      if (includeLogs && /^\d{1,20}$/.test(String(primaryJob.id))) {
        try {
          const logUrl = `https://api.github.com/repos/${env.repo}/actions/jobs/${primaryJob.id}/logs`;
          const logRedirectRes = await fetch(logUrl, {
            redirect: 'manual',
            signal: AbortSignal.timeout(9000),
            headers: ghHeaders(env.token),
          });
          let logRes: Response;
          if (logRedirectRes.status >= 300 && logRedirectRes.status < 400) {
            const loc = logRedirectRes.headers.get('location') || '';
            if (!isAllowedArtifactUrl(loc)) {
              return { steps, compilerLogs: [] };
            }
            logRes = await fetch(loc, { signal: AbortSignal.timeout(12000) });
          } else {
            logRes = logRedirectRes;
          }
          if (logRes.ok) {
            const text = await logRes.text();
            const capped = text.length > 500_000 ? text.slice(text.length - 500_000) : text;
            compilerLogs = sanitizeCompilerLogText(capped);
          }
        } catch {
          // Optional log excerpt; steps remain available
        }
      }

      return { steps, compilerLogs };
    } catch {
      return { steps: [], compilerLogs: [] };
    }
  }

  app.get('/api/cloud-compile/status/:jobId', publicApiLimiter, async (req, res) => {
    const env = getCloudCompileEnv();
    if (!env.configured) {
      res.status(503).json({ error: 'Cloud compiler is not configured.' });
      return;
    }

    const jobId = cleanTextParam(req.params.jobId, 64);
    if (!/^[0-9a-fA-F-]{8,64}$/.test(jobId)) {
      res.status(400).json({ error: 'Invalid compile job ID.' });
      return;
    }

    const job = cloudCompileJobs.get(jobId);

    try {
      const runsUrl = `https://api.github.com/repos/${env.repo}/actions/workflows/${encodeURIComponent(
        env.workflow
      )}/runs?event=workflow_dispatch&per_page=30`;
      const ghRes = await fetch(runsUrl, {
        signal: AbortSignal.timeout(10000),
        headers: ghHeaders(env.token),
      });
      if (!ghRes.ok) {
        res.status(502).json({ error: `Could not read workflow status (HTTP ${ghRes.status}).` });
        return;
      }

      const data = (await ghRes.json()) as {
        workflow_runs?: Array<{
          id: number;
          name?: string;
          display_title?: string;
          status?: string;
          conclusion?: string | null;
          html_url?: string;
        }>;
      };

      const matched = (data.workflow_runs || []).find(
        (r) =>
          (r.name && r.name.includes(jobId)) ||
          (r.display_title && r.display_title.includes(jobId))
      );

      if (!matched) {
        res.json({
          jobId,
          status: 'queued',
          conclusion: null,
          runId: null,
          htmlUrl: null,
          artifactReady: false,
          flashOffset: job?.flashOffset || '0x0',
          steps: [
            { name: 'Sketch sent to GitHub Actions queue', status: 'completed', conclusion: 'success' },
            { name: 'Waiting for free Ubuntu compile runner', status: 'in_progress', conclusion: null },
          ],
          compilerLogs: [],
          message: 'Waiting for free GitHub Actions runner to pick up the sketch...',
        });
        return;
      }

      const runIdStr = String(matched.id);
      if (job) job.runId = runIdStr;

      if (matched.status !== 'completed') {
        const { steps } = await fetchRunStepsAndLogs(env, runIdStr, false);
        const activeStep = steps.find((s) => s.status === 'in_progress');
        res.json({
          jobId,
          status: matched.status === 'in_progress' ? 'in_progress' : 'queued',
          conclusion: null,
          runId: runIdStr,
          htmlUrl: matched.html_url || null,
          artifactReady: false,
          flashOffset: job?.flashOffset || '0x0',
          steps,
          compilerLogs: [],
          message: activeStep
            ? `Running: ${activeStep.name}...`
            : matched.status === 'in_progress'
              ? 'Compiling real ESP32 C++ with arduino-cli on GitHub Actions...'
              : 'Queued on GitHub Actions runner...',
        });
        return;
      }

      const needLogs = !job?.compilerLogs || job.compilerLogs.length === 0;
      const { steps, compilerLogs: fetchedLogs } = await fetchRunStepsAndLogs(env, runIdStr, needLogs);
      const compilerLogs = fetchedLogs.length > 0 ? fetchedLogs : job?.compilerLogs || [];
      if (job && fetchedLogs.length > 0) {
        job.compilerLogs = fetchedLogs;
      }

      if (matched.conclusion !== 'success') {
        const firstErrorLine = compilerLogs.find((l) => /\berror:|fatal error:/i.test(l));
        res.json({
          jobId,
          status: 'completed',
          conclusion: matched.conclusion || 'failure',
          runId: runIdStr,
          htmlUrl: matched.html_url || null,
          artifactReady: false,
          flashOffset: job?.flashOffset || '0x0',
          steps,
          compilerLogs,
          message: firstErrorLine
            ? firstErrorLine
            : `Compile finished with "${matched.conclusion || 'failure'}". Check the live output below or open the build log link.`,
        });
        return;
      }

      const artifactsUrl = `https://api.github.com/repos/${env.repo}/actions/runs/${runIdStr}/artifacts`;
      const artRes = await fetch(artifactsUrl, {
        signal: AbortSignal.timeout(10000),
        headers: ghHeaders(env.token),
      });
      const artJson = artRes.ok
        ? ((await artRes.json()) as { artifacts?: Array<{ name: string; expired?: boolean }> })
        : { artifacts: [] };
      const targetArtifact = (artJson.artifacts || []).find(
        (a) => a.name === `esp32-bin-${jobId}` && !a.expired
      );

      res.json({
        jobId,
        status: 'completed',
        conclusion: 'success',
        runId: runIdStr,
        htmlUrl: matched.html_url || null,
        artifactReady: Boolean(targetArtifact),
        flashOffset: job?.flashOffset || '0x0',
        steps,
        compilerLogs,
        message: targetArtifact
          ? 'Build complete! Ready to flash or download.'
          : 'Build succeeded, waiting briefly for artifact to finalize...',
      });
    } catch (err) {
      console.error('Cloud compile status error:', err);
      res.status(502).json({ error: 'Could not check GitHub Actions build status.' });
    }
  });

  app.get('/api/cloud-compile/download/:jobId', publicApiLimiter, async (req, res) => {
    const env = getCloudCompileEnv();
    if (!env.configured) {
      res.status(503).json({ error: 'Cloud compiler is not configured.' });
      return;
    }

    const jobId = cleanTextParam(req.params.jobId, 64);
    if (!/^[0-9a-fA-F-]{8,64}$/.test(jobId)) {
      res.status(400).json({ error: 'Invalid compile job ID.' });
      return;
    }

    try {
      let runId = cloudCompileJobs.get(jobId)?.runId;
      if (!runId) {
        const runsUrl = `https://api.github.com/repos/${env.repo}/actions/workflows/${encodeURIComponent(
          env.workflow
        )}/runs?event=workflow_dispatch&per_page=25`;
        const runsRes = await fetch(runsUrl, {
          signal: AbortSignal.timeout(10000),
          headers: ghHeaders(env.token),
        });
        if (runsRes.ok) {
          const runsData = (await runsRes.json()) as {
            workflow_runs?: Array<{ id: number; name?: string; display_title?: string }>;
          };
          const matched = (runsData.workflow_runs || []).find(
            (r) =>
              (r.name && r.name.includes(jobId)) ||
              (r.display_title && r.display_title.includes(jobId))
          );
          if (matched) runId = String(matched.id);
        }
      }

      if (!runId || !/^\d{1,20}$/.test(runId)) {
        res.status(404).json({ error: 'Could not find that finished build run.' });
        return;
      }

      const artifactsUrl = `https://api.github.com/repos/${env.repo}/actions/runs/${runId}/artifacts`;
      const artRes = await fetch(artifactsUrl, {
        signal: AbortSignal.timeout(10000),
        headers: ghHeaders(env.token),
      });
      if (!artRes.ok) {
        res.status(502).json({ error: 'Could not list compiled artifacts.' });
        return;
      }

      const artData = (await artRes.json()) as {
        artifacts?: Array<{ name: string; archive_download_url?: string; expired?: boolean }>;
      };
      const target = (artData.artifacts || []).find(
        (a) => a.name === `esp32-bin-${jobId}` && !a.expired && a.archive_download_url
      );
      if (!target?.archive_download_url || !isAllowedArtifactUrl(target.archive_download_url)) {
        res.status(404).json({ error: 'Compiled .bin artifact is not available or expired.' });
        return;
      }

      const redirectRes = await fetch(target.archive_download_url, {
        redirect: 'manual',
        signal: AbortSignal.timeout(12000),
        headers: ghHeaders(env.token),
      });

      let zipRes: Response;
      if (redirectRes.status >= 300 && redirectRes.status < 400) {
        const location = redirectRes.headers.get('location') || '';
        if (!isAllowedArtifactUrl(location)) {
          res.status(502).json({ error: 'Rejected unexpected artifact redirect host.' });
          return;
        }
        zipRes = await fetch(location, { signal: AbortSignal.timeout(25000) });
      } else {
        zipRes = redirectRes;
      }

      if (!zipRes.ok) {
        res.status(502).json({ error: `Could not download artifact archive (HTTP ${zipRes.status}).` });
        return;
      }

      const contentLen = Number(zipRes.headers.get('content-length') || '0');
      if (contentLen > 20 * 1024 * 1024) {
        res.status(502).json({ error: 'Artifact archive exceeds 20 MB safety limit.' });
        return;
      }

      const zipBuf = Buffer.from(await zipRes.arrayBuffer());
      if (zipBuf.length > 20 * 1024 * 1024) {
        res.status(502).json({ error: 'Artifact archive exceeds 20 MB safety limit.' });
        return;
      }

      const extracted = extractBinFromZip(zipBuf);
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${extracted.name}"`);
      res.setHeader('X-Filename', extracted.name);
      res.setHeader('X-Flash-Offset', extracted.offset);
      res.send(extracted.bytes);
    } catch (err) {
      console.error('Cloud compile download error:', err);
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to extract compiled .bin firmware.',
      });
    }
  });

  const STANDALONE_HTML_OVERRIDES: Record<
    string,
    {
      manifest: string;
      appleIcon: string;
      icon: string;
      socialImage: string;
      title: string;
      description: string;
      appTitle: string;
    }
  > = {
    '/st-joseph-esp': {
      manifest: '/manifest-st-joseph-esp.json',
      appleIcon: '/st-joseph-esp-apple.png',
      icon: '/st-joseph-esp-192.png',
      socialImage: 'https://aaron-joseph-electronics.onrender.com/st-joseph-esp-512.png',
      title: 'St. Joseph ESP — Aaron Joseph Electronics',
      description:
        'St. Joseph ESP by Aaron Joseph Electronics: dual NodeMCU-32S bench supply console, 1.8-inch ST7735 TFT simulator, and wiring guide.',
      appTitle: 'St. Joseph ESP',
    },
    '/st-joseph-led': {
      manifest: '/manifest-st-joseph-led.json',
      appleIcon: '/st-joseph-led-apple.png',
      icon: '/st-joseph-led-192.png',
      socialImage: 'https://aaron-joseph-electronics.onrender.com/st-joseph-led-512.png',
      title: 'St. Joseph LED — Aaron Joseph Electronics',
      description:
        'St. Joseph LED by Aaron Joseph Electronics: ESP32 LED strip controller with wiring tests, 5V power checks, OTA upload, BLE control, and pattern maker.',
      appTitle: 'St. Joseph LED',
    },
    '/st-joseph-code': {
      manifest: '/manifest-st-joseph-code.json',
      appleIcon: '/st-joseph-code-apple.png',
      icon: '/st-joseph-code-192.png',
      socialImage: 'https://aaron-joseph-electronics.onrender.com/st-joseph-code-512.png',
      title: 'St. Joseph Code — Sketch, Compile & Upload via USB OTG (No Ads, No Limits)',
      description:
        'One of the only free web apps where you can write sketches, compile real ESP32 C++ (.bin) firmware, and upload through USB OTG — with no ads and no limits.',
      appTitle: 'St. Joseph Code',
    },
    '/st-joseph-cnc': {
      manifest: '/manifest-st-joseph-cnc.json',
      appleIcon: '/st-joseph-cnc-apple.png',
      icon: '/st-joseph-cnc-192.png',
      socialImage: 'https://aaron-joseph-electronics.onrender.com/st-joseph-cnc-512.png',
      title: 'St. Joseph CNC — Simple GRBL Controller for Phone & Desktop',
      description:
        'Simple phone and desktop GRBL 1.1 CNC controller with Android WebUSB OTG, desktop Web Serial, live simulator, G-code maker, calibration tools, and optional 3D pen accessory support.',
      appTitle: 'St. Joseph CNC',
    },
    '/st-joseph-2d': {
      manifest: '/manifest-st-joseph-2d.json',
      appleIcon: '/st-joseph-2d-apple.png',
      icon: '/st-joseph-2d-192.png',
      socialImage: 'https://aaron-joseph-electronics.onrender.com/st-joseph-2d-512.png',
      title: 'St. Joseph 2D — Circuit-Style 2D CAD & CNC Sync',
      description:
        'Free offline-ready 2D CAD sketcher by Aaron Joseph Electronics: draw lines, angles, curves, boxes, circles, and text with real mouse/touch pointer controls and sync directly to St. Joseph CNC.',
      appTitle: 'St. Joseph 2D',
    },
  };

  function applyStandaloneManifestHtml(
    html: string,
    override: {
      manifest: string;
      appleIcon: string;
      icon: string;
      socialImage: string;
      title: string;
      description: string;
      appTitle: string;
    },
    routePath: string
  ): string {
    const fullUrl = `https://aaron-joseph-electronics.onrender.com${routePath}`;
    let out = html
      .replace(/<title>[\s\S]*?<\/title>/i, `<title>${override.title}</title>`)
      .replace(
        /(<meta\s+name="description"\s+content=")[^"]*(")/i,
        `$1${override.description}$2`
      )
      .replace(
        /(<link\s+rel="canonical"\s+href=")[^"]*(")/i,
        `$1${fullUrl}$2`
      )
      .replace(
        /(<meta\s+property="og:url"\s+content=")[^"]*(")/i,
        `$1${fullUrl}$2`
      )
      .replace(
        /(<meta\s+property="og:title"\s+content=")[^"]*(")/i,
        `$1${override.title}$2`
      )
      .replace(
        /(<meta\s+property="og:description"\s+content=")[^"]*(")/i,
        `$1${override.description}$2`
      )
      .replace(
        /(<meta\s+property="og:image"\s+content=")[^"]*(")/i,
        `$1${override.socialImage}$2`
      )
      .replace(
        /(<meta\s+name="twitter:title"\s+content=")[^"]*(")/i,
        `$1${override.title}$2`
      )
      .replace(
        /(<meta\s+name="twitter:description"\s+content=")[^"]*(")/i,
        `$1${override.description}$2`
      )
      .replace(
        /(<meta\s+name="twitter:image"\s+content=")[^"]*(")/i,
        `$1${override.socialImage}$2`
      )
      .replace(
        /(<meta\s+name="apple-mobile-web-app-title"\s+content=")[^"]*(")/i,
        `$1${override.appTitle}$2`
      )
      .replace(
        /(<link\s+rel="apple-touch-icon"\s+href=")[^"]*(")/i,
        `$1${override.appleIcon}$2`
      )
      .replace(
        /<link\s+rel="icon"\s+type="image\/svg\+xml"[^>]*>\s*/i,
        ''
      )
      .replace(
        /(<link\s+rel="icon"\s+type="image\/png"[^>]*href=")[^"]*(")/i,
        `$1${override.icon}$2`
      );

    if (/<link\s+rel="manifest"[^>]*>/i.test(out)) {
      out = out.replace(
        /(<link\s+rel="manifest"[^>]*href=")[^"]*(")/i,
        `$1${override.manifest}$2`
      );
    } else {
      out = out.replace(
        '</head>',
        `    <link rel="manifest" href="${override.manifest}" />\n  </head>`
      );
    }
    return out;
  }

  app.get(['/manifest-st-joseph-esp.json', '/manifest-st-joseph-led.json', '/manifest-st-joseph-code.json', '/manifest-st-joseph-cnc.json', '/manifest-st-joseph-2d.json'], (req, res) => {
    const fileName = req.path.slice(1);
    const filePath = isProduction
      ? path.resolve(__dirname, 'dist', fileName)
      : path.resolve(__dirname, 'public', fileName);
    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    res.sendFile(filePath);
  });

  app.get('/manifest.webmanifest', (_req, res) => {
    const distManifest = path.resolve(__dirname, 'dist', 'manifest.webmanifest');
    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    if (fs.existsSync(distManifest)) {
      res.sendFile(distManifest);
      return;
    }
    res.json({
      id: '/',
      name: 'Aaron Joseph Electronics',
      short_name: 'Aaron Joseph Electronics',
      description:
        'Aaron Joseph Electronics — USB, BLE & Wi-Fi Serial Hubs, electronics calculators, part finders, live Weather Station & News, example codes, and standalone apps St. Joseph ESP, St. Joseph LED & St. Joseph Code.',
      theme_color: '#FFFFFF',
      background_color: '#FFFFFF',
      display: 'standalone',
      start_url: '/',
      scope: '/',
      icons: [
        { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    });
  });

  app.get('/robots.txt', (_req, res) => {
    const filePath = isProduction
      ? path.resolve(__dirname, 'dist', 'robots.txt')
      : path.resolve(__dirname, 'public', 'robots.txt');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.sendFile(filePath);
  });

  app.get('/sitemap.xml', (_req, res) => {
    const filePath = isProduction
      ? path.resolve(__dirname, 'dist', 'sitemap.xml')
      : path.resolve(__dirname, 'public', 'sitemap.xml');
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.sendFile(filePath);
  });

  if (!isProduction) {
    app.get('/sw.js', (_req, res) => {
      // Prevent SPA fallback from returning index.html with text/html MIME type for /sw.js in dev.
      res.status(404).setHeader('Content-Type', 'text/plain; charset=utf-8').end('Service worker is built in production.');
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });

    app.get(['/st-joseph-esp', '/st-joseph-esp/', '/st-joseph-led', '/st-joseph-led/', '/st-joseph-code', '/st-joseph-code/', '/st-joseph-cnc', '/st-joseph-cnc/', '/st-joseph-2d', '/st-joseph-2d/'], async (req, res, next) => {
      try {
        const cleanPath = req.path.replace(/\/+$/, '');
        const override = STANDALONE_HTML_OVERRIDES[cleanPath];
        if (!override) return next();
        const rawHtml = await fs.promises.readFile(path.resolve(__dirname, 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(applyStandaloneManifestHtml(transformed, override, cleanPath));
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const distIndexPath = path.join(distPath, 'index.html');
    app.use(express.static(distPath));

    app.get(['/st-joseph-esp', '/st-joseph-esp/', '/st-joseph-led', '/st-joseph-led/', '/st-joseph-code', '/st-joseph-code/', '/st-joseph-cnc', '/st-joseph-cnc/', '/st-joseph-2d', '/st-joseph-2d/'], (req, res) => {
      const cleanPath = req.path.replace(/\/+$/, '');
      const override = STANDALONE_HTML_OVERRIDES[cleanPath];
      if (!override) {
        res.sendFile(distIndexPath);
        return;
      }
      try {
        const rawHtml = fs.readFileSync(distIndexPath, 'utf-8');
        res.status(200).set({ 'Content-Type': 'text/html' }).send(applyStandaloneManifestHtml(rawHtml, override, cleanPath));
      } catch {
        res.sendFile(distIndexPath);
      }
    });

    app.get('*', (_req, res) => {
      res.sendFile(distIndexPath);
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
