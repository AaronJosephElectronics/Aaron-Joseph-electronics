export type NewsCategory = 'local' | 'national' | 'international';

export interface NewsArticle {
  id: string;
  title: string;
  source: string;
  publishedAt: string;
  url: string;
  summary: string;
  category: NewsCategory;
}

export interface CountryEdition {
  code: string;
  label: string;
  hl: string;
  gl: string;
  ceid: string;
  defaultCity: string;
}

export const COUNTRY_EDITIONS: CountryEdition[] = [
  { code: 'IN', label: 'India', hl: 'en-IN', gl: 'IN', ceid: 'IN:en', defaultCity: 'Mundur' },
  { code: 'US', label: 'United States', hl: 'en-US', gl: 'US', ceid: 'US:en', defaultCity: 'New York' },
  { code: 'GB', label: 'United Kingdom', hl: 'en-GB', gl: 'GB', ceid: 'GB:en', defaultCity: 'London' },
  { code: 'CA', label: 'Canada', hl: 'en-CA', gl: 'CA', ceid: 'CA:en', defaultCity: 'Toronto' },
  { code: 'AU', label: 'Australia', hl: 'en-AU', gl: 'AU', ceid: 'AU:en', defaultCity: 'Sydney' },
  { code: 'SG', label: 'Singapore', hl: 'en-SG', gl: 'SG', ceid: 'SG:en', defaultCity: 'Singapore' },
  { code: 'DE', label: 'Germany', hl: 'en-DE', gl: 'DE', ceid: 'DE:en', defaultCity: 'Munich' },
  { code: 'AE', label: 'UAE', hl: 'en-AE', gl: 'AE', ceid: 'AE:en', defaultCity: 'Dubai' },
];

export const ESP_NEWS_MAX_PAYLOAD_CHARS = 600;
export const ESP_NEWS_MAX_LINES = 64;
export const ESP_NEWS_LINE_WIDTH = 25;

export function getCountryEdition(code?: string): CountryEdition {
  const upper = (code || '').trim().toUpperCase();
  return COUNTRY_EDITIONS.find((c) => c.code === upper) ?? COUNTRY_EDITIONS[0];
}

export function sanitizeForEspNews(text: string): string {
  const normalized = text
    .normalize('NFKD')
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\|/g, ' - ')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Mirror firmware receiveNews() cleanup: strip trailing "read full article" and leading "1. "
  const lower = normalized.toLowerCase();
  const linkIdx = lower.indexOf('read full article');
  let cleaned = linkIdx >= 0 ? normalized.slice(0, linkIdx).replace(/[\s\-|]+$/, '').trim() : normalized;
  cleaned = cleaned.replace(/^\d+\.\s*/, '').trim();
  return cleaned;
}

export interface EspNewsPacketResult {
  command: string;
  payload: string;
  includedCount: number;
  payloadChars: number;
  truncated: boolean;
}

export function buildEspNewsCommand(
  headlines: string[],
  maxPayloadChars: number = ESP_NEWS_MAX_PAYLOAD_CHARS
): EspNewsPacketResult {
  const safeMax = Math.max(20, Math.min(ESP_NEWS_MAX_PAYLOAD_CHARS, Math.floor(maxPayloadChars)));
  const cleanedItems = headlines.map(sanitizeForEspNews).filter((item) => item.length > 0);

  const chosen: string[] = [];
  let currentLength = 0;
  let truncated = false;

  for (const item of cleanedItems) {
    const separator = chosen.length > 0 ? 1 : 0; // '|'
    if (currentLength + separator + item.length <= safeMax) {
      chosen.push(item);
      currentLength += separator + item.length;
    } else if (chosen.length === 0) {
      const sliced = item.slice(0, safeMax).trim();
      if (sliced) {
        chosen.push(sliced);
        currentLength = sliced.length;
      }
      truncated = true;
      break;
    } else {
      truncated = true;
      break;
    }
  }

  const payload = chosen.join('|');
  return {
    command: payload ? `NEWS:${payload}` : '',
    payload,
    includedCount: chosen.length,
    payloadChars: payload.length,
    truncated,
  };
}

/**
 * Mirrors receiveNews() in St. Joseph ESP V14 firmware:
 * - Splits on '|'
 * - Numbers items "1. ", "2. " with a blank separator line between points
 * - Wraps at 25 columns on word boundaries and converts ASCII letters to uppercase
 * - Caps at 64 rows total
 */
export function simulateEspNewsLines(payload: string): string[] {
  const raw = payload.startsWith('NEWS:') ? payload.slice(5) : payload;
  const parts = raw.split('|');
  const lines: string[] = [];
  let itemNum = 0;

  for (const part of parts) {
    if (lines.length >= ESP_NEWS_MAX_LINES) break;
    const cleaned = sanitizeForEspNews(part);
    if (!cleaned) continue;

    if (itemNum > 0 && lines.length < ESP_NEWS_MAX_LINES) {
      lines.push('');
    }
    itemNum += 1;
    const numbered = `${itemNum}. ${cleaned}`;

    let pos = 0;
    while (pos < numbered.length && lines.length < ESP_NEWS_MAX_LINES) {
      while (pos < numbered.length && numbered[pos] === ' ') {
        pos += 1;
      }
      if (pos >= numbered.length) break;

      let stop = Math.min(pos + ESP_NEWS_LINE_WIDTH, numbered.length);
      if (stop < numbered.length && numbered[stop] !== ' ') {
        const lastSpace = numbered.lastIndexOf(' ', stop);
        if (lastSpace > pos) {
          stop = lastSpace;
        }
      }

      const row = numbered.slice(pos, stop).toUpperCase();
      lines.push(row);
      pos = stop;
    }
  }

  if (lines.length === 0) {
    return ['WAITING FOR NEWS', 'SELECT HEADLINES ON PAGE', 'SEND NEWS:YOUR HEADLINE'];
  }

  return lines.slice(0, ESP_NEWS_MAX_LINES);
}
