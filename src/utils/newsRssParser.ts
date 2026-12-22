import { NewsArticle, NewsCategory } from './newsFormatting';

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  rsquo: "'",
  lsquo: "'",
  rdquo: '"',
  ldquo: '"',
  mdash: '-',
  ndash: '-',
  hellip: '...',
};

export function decodeHtmlEntities(input: string): string {
  return input.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (_match, entity: string) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      const code = Number.parseInt(entity.slice(2), 16);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : '';
    }
    if (entity.startsWith('#')) {
      const code = Number.parseInt(entity.slice(1), 10);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : '';
    }
    return NAMED_ENTITIES[entity.toLowerCase()] ?? '';
  });
}

export function stripCdata(input: string): string {
  return input.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
}

export function stripHtmlTags(html: string): string {
  const firstPass = decodeHtmlEntities(stripCdata(html));
  const stripped = firstPass.replace(/<[^>]+>/g, ' ');
  return decodeHtmlEntities(stripped)
    .replace(/\s+/g, ' ')
    .trim();
}

export function safeHttpUrl(rawUrl: string): string {
  const trimmed = decodeHtmlEntities(stripCdata(rawUrl)).trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function extractTagValue(block: string, tagName: string): string {
  const regex = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(regex);
  return match ? match[1].trim() : '';
}

function extractAtomLink(block: string): string {
  const attrMatch = block.match(/<link[^>]+href=["']([^"']+)["'][^>]*\/?>/i);
  if (attrMatch?.[1]) return attrMatch[1];
  return extractTagValue(block, 'link');
}

function formatPublishedDate(rawDate: string): string {
  const cleaned = stripHtmlTags(rawDate);
  if (!cleaned) return 'Recent';
  const parsed = new Date(cleaned);
  if (Number.isNaN(parsed.getTime())) return cleaned;
  return parsed.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function splitTitleAndSource(rawTitle: string, explicitSource: string): { title: string; source: string } {
  const cleanTitle = stripHtmlTags(rawTitle);
  const cleanSource = stripHtmlTags(explicitSource);

  if (cleanSource && cleanTitle.endsWith(` - ${cleanSource}`)) {
    return {
      title: cleanTitle.slice(0, cleanTitle.length - cleanSource.length - 3).trim(),
      source: cleanSource,
    };
  }

  if (!cleanSource) {
    const lastDash = cleanTitle.lastIndexOf(' - ');
    if (lastDash > 18 && lastDash < cleanTitle.length - 4) {
      return {
        title: cleanTitle.slice(0, lastDash).trim(),
        source: cleanTitle.slice(lastDash + 3).trim(),
      };
    }
  }

  return {
    title: cleanTitle,
    source: cleanSource || 'News Wire',
  };
}

export function parseRssXml(
  xml: string,
  category: NewsCategory,
  fallbackSource: string = 'News Feed',
  limit: number = 12
): NewsArticle[] {
  if (!xml || typeof xml !== 'string') return [];

  const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];
  const entryMatches = itemMatches.length > 0 ? [] : (xml.match(/<entry\b[\s\S]*?<\/entry>/gi) ?? []);
  const blocks = itemMatches.length > 0 ? itemMatches : entryMatches;

  const articles: NewsArticle[] = [];
  const seenTitles = new Set<string>();

  for (let i = 0; i < blocks.length && articles.length < limit; i += 1) {
    const block = blocks[i];
    const rawTitle = extractTagValue(block, 'title');
    const rawSource = extractTagValue(block, 'source');
    const { title, source } = splitTitleAndSource(rawTitle, rawSource || fallbackSource);
    if (!title) continue;

    const dedupeKey = title.toLowerCase();
    if (seenTitles.has(dedupeKey)) continue;
    seenTitles.add(dedupeKey);

    const rawLink = extractAtomLink(block);
    const url = safeHttpUrl(rawLink);
    if (!url) continue;

    const rawPubDate =
      extractTagValue(block, 'pubDate') ||
      extractTagValue(block, 'published') ||
      extractTagValue(block, 'updated');
    const publishedAt = formatPublishedDate(rawPubDate);

    const rawDesc = extractTagValue(block, 'description') || extractTagValue(block, 'summary');
    let summary = stripHtmlTags(rawDesc);
    const isGoogleNewsBundle = rawDesc.includes('news.google.com/rss/articles') || rawDesc.includes('&lt;ol&gt;');
    if (isGoogleNewsBundle) {
      // Google News RSS <description> is a duplicate link + publisher cluster, not a clean article abstract
      summary = '';
    } else if (summary.toLowerCase().startsWith(title.toLowerCase())) {
      summary = summary.slice(title.length).trim();
      if (source && summary.toLowerCase() === source.toLowerCase()) {
        summary = '';
      }
    }

    articles.push({
      id: `${category}-${i}-${title.slice(0, 24).replace(/[^a-z0-9]/gi, '')}`,
      title,
      source: source || fallbackSource,
      publishedAt,
      url,
      summary,
      category,
    });
  }

  return articles;
}
