/**
 * Free, zero-API-key, CORS-friendly multi-source Internet Knowledge Engine.
 *
 * Uses strictly public no-key browser-accessible endpoints:
 *  1. Open-Meteo Geocoding + Forecast API (live weather for any city)
 *  2. Free Dictionary API (word definitions, pronunciation & examples)
 *  3. Wikipedia REST Summary & Action API (`origin=*`, EN + UR)
 *  4. DuckDuckGo Instant Answer API (secondary short-timeout fallback)
 *
 * All URLs are strictly validated to `https:`, all HTML is stripped as plain
 * text (zero raw HTML injection), and offline/failure states are always reported
 * honestly — never fabricates sources or pretends a search succeeded.
 */

import type { IntentType, LanguageMode, SearchStatus, WebSource } from '../types/chat';

export interface WebSearchResult {
  ok: boolean;
  status: SearchStatus;
  query: string;
  sources: WebSource[];
  directAnswer?: string;
  retrievedAt?: string;
  error?: string;
}

const FRESHNESS_OR_LOOKUP_PATTERNS: RegExp[] = [
  /\b(search\s+(the\s+)?(web|internet|online|google)|look\s*up|find\s+(out|info|information)\s+(online|about)|browse\s+online|web\s+search|online\s+search|google\s+it|check\s+online)\b/i,
  /\b(latest|current|currently|today|todays|today's|yesterday|tomorrow|right\s+now|this\s+week|this\s+month|this\s+year|recent|recently|breaking|news|live\s+score|headline|headlines|stock\s+price|share\s+price|crypto\s+price|bitcoin\s+price|exchange\s+rate|weather|forecast|temperature\s+in|population\s+of|president\s+of|prime\s+minister\s+of|ceo\s+of|winner\s+of|champion|standings|release\s+date|election|2024|2025|2026|2027)\b/i,
  /\b(who\s+is|who\s+was|who\s+invented|who\s+discovered|when\s+was|when\s+did|where\s+is|capital\s+of|history\s+of|founded\s+in|born\s+in|biography\s+of|tell\s+me\s+about\s+[a-z][a-z\s]{2,}|meaning\s+of|define\s+)\b/i,
  /\b(aaj\s+ka|aaj\s+ki|aaj\s+k|taaza|taza|khabar|khabrein|khabrain|mausam|qeemat|kimat|online\s+(check|search|batao|bataen)|google\s+kar|internet\s+par|search\s+kar|kon\s+hai|kaun\s+hai|kahan\s+hai|kab\s+hua|darul\s*hukumat|rajdhani)\b/i,
  /(تازہ|آج\s*کا|آج\s*کی|خبریں|خبر|موسم|قیمت|آن\s*لائن|تلاش\s*کریں|سرچ\s*کریں|کون\s*ہے|کہاں\s*ہے|کب\s*ہوا|دارالحکومت|وزیراعظم|صدر|آبادی)/u,
];

const NO_SEARCH_PATTERNS: RegExp[] = [
  /^(hi|hello|hey|salam|assalam|aoa|asalam|good\s+(morning|afternoon|evening|night)|thanks|thank\s+you|shukriya|bye|goodbye|ok|okay|nice|cool|great|wow)[\s!.?]*$/i,
  /^(ہیلو|سلام|السلام\s*علیکم|شکریہ|الوداع|ٹھیک\s*ہے)[\s!.؟?]*$/u,
  /\b(write\s+(a|me\s+a)\s+(poem|story|essay|email|letter|song|joke|script|code|function|class|program)|debug\s+this|fix\s+this\s+code|refactor|syntax\s+for|in\s+javascript|in\s+python|in\s+typescript|in\s+react|in\s+html|in\s+css|for\s+loop|regex\s+for|algorithm\s+to|sql\s+query)\b/i,
  /\b(who\s+(made|created|built|developed)\s+(you|asher)|tumhein\s+kisne\s+banaya|aapko\s+kisne\s+banaya)\b/i,
];

/**
 * Determine whether a user message genuinely warrants a live public web lookup.
 */
export function needsWebSearch(text: string, intent?: IntentType): boolean {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length < 4) return false;

  if (
    intent === 'greeting' ||
    intent === 'creator' ||
    intent === 'math' ||
    intent === 'programming' ||
    intent === 'creative' ||
    intent === 'image_query' ||
    intent === 'chitchat'
  ) {
    return false;
  }

  for (const skip of NO_SEARCH_PATTERNS) {
    if (skip.test(trimmed)) return false;
  }

  if (intent === 'web_research' || intent === 'factual_lookup') {
    return true;
  }

  return FRESHNESS_OR_LOOKUP_PATTERNS.some((re) => re.test(trimmed));
}

/** Strictly allow only https: URLs from web results. */
export function sanitizeHttpsUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/** Strip HTML tags & decode common entities safely without DOM/innerHTML. */
export function stripHtmlPlainText(input: string): string {
  return input
    .replace(/<[^>]+>/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Safely parse JSON from fetch responses without crashing on HTML/empty bodies. */
async function safeJson<T>(res: Response): Promise<T | null> {
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/* Lightweight in-memory TTL cache to eliminate duplicate network requests */
const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000;
const SEARCH_CACHE_MAX_ENTRIES = 30;
const searchCache = new Map<string, { expiresAt: number; result: WebSearchResult }>();

function getCachedSearch(key: string): WebSearchResult | null {
  const hit = searchCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    searchCache.delete(key);
    return null;
  }
  return hit.result;
}

function setCachedSearch(key: string, result: WebSearchResult): void {
  if (!result.ok || result.status !== 'searched') return;
  if (searchCache.size >= SEARCH_CACHE_MAX_ENTRIES) {
    const oldestKey = searchCache.keys().next().value;
    if (oldestKey !== undefined) searchCache.delete(oldestKey);
  }
  searchCache.set(key, { expiresAt: Date.now() + SEARCH_CACHE_TTL_MS, result });
}

export function clearSearchCache(): void {
  searchCache.clear();
}

/** Trim conversational boilerplate so free public APIs return sharper matches. */
export function cleanSearchQuery(raw: string): string {
  return raw
    .replace(
      /^(please\s+)?(can\s+you\s+|could\s+you\s+|yaar\s+)?(search\s+(the\s+)?(web|internet|online|google)\s+for|look\s+up|find\s+(out|info|information)\s+(online\s+)?about|tell\s+me\s+(about|the\s+latest\s+on)|what\s+happened\s+in\s+(the\s+)?|what\s+is\s+(the\s+difference\s+between\s+|the\s+)?|what\s+are\s+(the\s+)?|who\s+(is|was)\s+(the\s+)?|when\s+(was|did)\s+|where\s+is\s+(the\s+)?|why\s+(is|does|do)\s+|how\s+(does|do|is)\s+|latest\s+news\s+(on|about)\s+|explain\s+(the\s+difference\s+between\s+|how\s+)?|compare\s+|meaning\s+of\s+|define\s+)/i,
      ''
    )
    .replace(
      /\b(in\s+simple\s+words|in\s+easy\s+words|in\s+plain\s+english|for\s+beginners|in\s+detail|step\s+by\s+step|simply|easily|please|online|on\s+google|right\s+now|today|search\s+kar\s*do|batao|bataen|bata\s*do|kya\s+hota\s+hai|kya\s+hai|samjhao|ki\s+definition|ka\s+matlab)\b/gi,
      ''
    )
    .replace(/[?!؟۔.,]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
}

/** Detect side-by-side comparison pairs like "HTML and CSS" or "RAM and ROM". */
export function extractComparisonPair(raw: string): [string, string] | null {
  const cleaned = cleanSearchQuery(raw);
  const diffMatch = raw.match(
    /(?:difference\s+between|compare|distinguish\s+between)\s+([a-zA-Z0-9+#.\s-]{2,32}?)\s+(?:and|vs\.?|versus|&)\s+([a-zA-Z0-9+#.\s-]{2,32})/i
  );
  if (diffMatch?.[1] && diffMatch?.[2]) {
    const a = diffMatch[1].replace(/[?!.,]+$/g, '').trim();
    const b = diffMatch[2].replace(/\b(in\s+simple\s+words|simply|please|today|online)\b/gi, '').replace(/[?!.,]+$/g, '').trim();
    if (a && b && a.toLowerCase() !== b.toLowerCase()) return [a, b];
  }

  const pairMatch = cleaned.match(/^([a-zA-Z0-9+#-]{2,24})\s+(?:and|vs\.?|versus|&)\s+([a-zA-Z0-9+#-]{2,24})$/i);
  if (pairMatch?.[1] && pairMatch?.[2]) {
    const a = pairMatch[1].trim();
    const b = pairMatch[2].trim();
    if (a && b && a.toLowerCase() !== b.toLowerCase()) return [a, b];
  }

  return null;
}

function isLatestNewsQuery(raw: string): boolean {
  return /\b(latest\s+(world\s+)?news|world\s+news|breaking\s+news|today'?s?\s+news|recent\s+news|current\s+events|what\s+happened\s+in\s+(the\s+)?(latest\s+)?world\s+news|aaj\s+ki\s+khabar|taaza\s+khabar)\b|(تازہ\s*خبریں|آج\s*کی\s*خبر|دنیا\s*کی\s*خبریں)/iu.test(
    raw
  );
}

function isUrduScriptQuery(text: string): boolean {
  const urduMatches = text.match(/[\u0600-\u06FF]/g);
  return Boolean(urduMatches && urduMatches.length >= 2);
}

/* -------------------------------------------------------------------------- */
/* Free Public Source 1: Open-Meteo Live Weather (Zero API Key, Full CORS)    */
/* -------------------------------------------------------------------------- */

const WEATHER_CODE_LABELS: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Slight snow',
  73: 'Moderate snow',
  75: 'Heavy snow',
  80: 'Light rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  95: 'Thunderstorm',
};

function extractWeatherCity(text: string): string | null {
  const en = text.match(
    /(?:weather|temperature|forecast|climate|temp)\s+(?:in|of|for|at)\s+([a-zA-Z\s-]{2,40})/i
  );
  if (en && en[1]) {
    return en[1].replace(/\b(today|now|right now|tomorrow|please|forecast)\b/gi, '').replace(/[?!.,]+$/g, '').trim();
  }
  const roman = text.match(/([a-zA-Z\s-]{2,35})\s+(?:ka|ki)\s+(?:mausam|weather|temperature)/i);
  if (roman && roman[1]) {
    return roman[1].replace(/\b(aaj|abhi|kal)\b/gi, '').trim();
  }
  return null;
}

async function fetchOpenMeteoWeather(
  city: string,
  signal: AbortSignal
): Promise<WebSearchResult | null> {
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const geoRes = await fetch(geoUrl, { signal });
  if (!geoRes.ok) return null;
  const geoData = await safeJson<{
    results?: Array<{ name: string; country?: string; latitude: number; longitude: number }>;
  }>(geoRes);
  const place = geoData?.results?.[0];
  if (!place) return null;

  const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&timezone=auto`;
  const wxRes = await fetch(wxUrl, { signal });
  if (!wxRes.ok) return null;
  const wxData = await safeJson<{
    current?: {
      temperature_2m?: number;
      relative_humidity_2m?: number;
      wind_speed_10m?: number;
      weather_code?: number;
    };
  }>(wxRes);
  const cur = wxData?.current;
  if (!cur || typeof cur.temperature_2m !== 'number') return null;

  const desc = WEATHER_CODE_LABELS[cur.weather_code ?? -1] ?? 'Current conditions';
  const loc = place.country ? `${place.name}, ${place.country}` : place.name;
  const answer = [
    `**Live Weather in ${loc}**`,
    `- **Temperature:** ${cur.temperature_2m}°C`,
    `- **Condition:** ${desc}`,
    typeof cur.relative_humidity_2m === 'number'
      ? `- **Humidity:** ${cur.relative_humidity_2m}%`
      : '',
    typeof cur.wind_speed_10m === 'number'
      ? `- **Wind:** ${cur.wind_speed_10m} km/h`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  return {
    ok: true,
    status: 'searched',
    query: `weather in ${city}`,
    directAnswer: answer,
    sources: [
      {
        title: `Open-Meteo Weather: ${loc}`,
        snippet: `${cur.temperature_2m}°C, ${desc}, wind ${cur.wind_speed_10m ?? '—'} km/h`,
        url: 'https://open-meteo.com/',
        source: 'Open-Meteo',
      },
    ],
    retrievedAt: new Date().toISOString().slice(0, 10),
  };
}

/* -------------------------------------------------------------------------- */
/* Free Public Source 2: Dictionary API (Zero API Key, Full CORS)             */
/* -------------------------------------------------------------------------- */

function extractDictionaryWord(text: string): string | null {
  const m = text.match(
    /^(?:what\s+is\s+the\s+meaning\s+of|meaning\s+of|define|what\s+does)\s+["']?([a-zA-Z-]{2,30})["']?(?:\s+mean)?[?!.\s]*$/i
  );
  return m && m[1] ? m[1].toLowerCase() : null;
}

async function fetchDictionaryMeaning(
  word: string,
  signal: AbortSignal
): Promise<WebSearchResult | null> {
  const res = await fetch(
    `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,
    { signal }
  );
  if (!res.ok) return null;
  const data = await safeJson<
    Array<{
      word?: string;
      phonetic?: string;
      meanings?: Array<{
        partOfSpeech?: string;
        definitions?: Array<{ definition?: string; example?: string }>;
      }>;
    }>
  >(res);
  const entry = data?.[0];
  const meaning = entry?.meanings?.[0];
  const def = meaning?.definitions?.[0];
  if (!entry?.word || !def?.definition) return null;

  const lines = [
    `**${entry.word}**${entry.phonetic ? ` (${entry.phonetic})` : ''}${meaning?.partOfSpeech ? ` — *${meaning.partOfSpeech}*` : ''}`,
    '',
    def.definition,
  ];
  if (def.example) {
    lines.push('', `*Example:* "${def.example}"`);
  }

  return {
    ok: true,
    status: 'searched',
    query: `define ${word}`,
    directAnswer: lines.join('\n'),
    sources: [
      {
        title: `Dictionary: ${entry.word}`,
        snippet: def.definition.slice(0, 240),
        url: `https://en.wiktionary.org/wiki/${encodeURIComponent(entry.word)}`,
        source: 'Free Dictionary API',
      },
    ],
    retrievedAt: new Date().toISOString().slice(0, 10),
  };
}

/* -------------------------------------------------------------------------- */
/* Free Public Source 3: Wikipedia REST Summary + Action Search API           */
/* -------------------------------------------------------------------------- */

interface WikiSearchHit {
  title?: string;
  pageid?: number;
  snippet?: string;
}

interface WikiSearchResponse {
  query?: {
    search?: WikiSearchHit[];
  };
}

async function fetchWikipediaSummary(
  lang: 'en' | 'ur',
  title: string,
  signal: AbortSignal
): Promise<{ extract: string; url: string; title: string } | null> {
  const host = lang === 'ur' ? 'ur.wikipedia.org' : 'en.wikipedia.org';
  const url = `https://${host}/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`;
  const res = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  if (!res.ok) return null;
  const data = await safeJson<{
    title?: string;
    extract?: string;
    type?: string;
    content_urls?: { desktop?: { page?: string } };
  }>(res);
  if (!data || data.type === 'disambiguation' || !data.extract) return null;
  const safeUrl = sanitizeHttpsUrl(
    data.content_urls?.desktop?.page ||
      `https://${host}/wiki/${encodeURIComponent((data.title || title).replace(/ /g, '_'))}`
  );
  if (!safeUrl) return null;
  return {
    title: data.title || title,
    extract: data.extract.trim(),
    url: safeUrl,
  };
}

async function fetchWikipedia(
  lang: 'en' | 'ur',
  query: string,
  signal: AbortSignal
): Promise<{ sources: WebSource[]; directAnswer?: string }> {
  const host = lang === 'ur' ? 'ur.wikipedia.org' : 'en.wikipedia.org';
  const params = new URLSearchParams({
    action: 'query',
    list: 'search',
    srsearch: query,
    srlimit: '3',
    srprop: 'snippet',
    utf8: '1',
    format: 'json',
    origin: '*',
  });

  const url = `https://${host}/w/api.php?${params.toString()}`;
  const res = await fetch(url, {
    method: 'GET',
    signal,
    headers: { Accept: 'application/json' },
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const data = await safeJson<WikiSearchResponse>(res);
  const hits = Array.isArray(data?.query?.search) ? data.query.search : [];
  const results: WebSource[] = [];

  for (const hit of hits) {
    const title = typeof hit.title === 'string' ? hit.title.trim() : '';
    if (!title) continue;
    const rawUrl = `https://${host}/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;
    const safeUrl = sanitizeHttpsUrl(rawUrl);
    if (!safeUrl) continue;

    const snippet = stripHtmlPlainText(typeof hit.snippet === 'string' ? hit.snippet : '');
    if (!snippet) continue;

    results.push({
      title,
      snippet: snippet.slice(0, 320),
      url: safeUrl,
      source: lang === 'ur' ? 'Wikipedia (UR)' : 'Wikipedia',
    });
  }

  let directAnswer: string | undefined;
  if (results[0]) {
    const summary = await fetchWikipediaSummary(lang, results[0].title, signal).catch(() => null);
    if (summary?.extract) {
      directAnswer = `**${summary.title}**\n\n${summary.extract}`;
      results[0] = {
        ...results[0],
        snippet: summary.extract.slice(0, 320),
        url: summary.url,
      };
    } else {
      directAnswer = `**${results[0].title}**\n\n${results[0].snippet}…`;
    }
  }

  return { sources: results, directAnswer };
}

/* -------------------------------------------------------------------------- */
/* Free Public Source 4: DuckDuckGo Instant Answer API (Fallback)             */
/* -------------------------------------------------------------------------- */

async function fetchDuckDuckGoInstant(
  query: string,
  signal: AbortSignal
): Promise<WebSearchResult | null> {
  const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
  const res = await fetch(url, { signal });
  if (!res.ok) return null;
  const data = await safeJson<{
    Heading?: string;
    AbstractText?: string;
    AbstractURL?: string;
    AbstractSource?: string;
    Answer?: string;
  }>(res);
  const answerText = (data?.Answer || data?.AbstractText || '').trim();
  if (!answerText) return null;
  const safeUrl = sanitizeHttpsUrl(data?.AbstractURL);
  const heading = data?.Heading?.trim();

  return {
    ok: true,
    status: 'searched',
    query,
    directAnswer: heading ? `**${heading}**\n\n${answerText}` : answerText,
    sources: safeUrl
      ? [
          {
            title: heading || data?.AbstractSource || 'DuckDuckGo Instant Answer',
            snippet: answerText.slice(0, 260),
            url: safeUrl,
            source: data?.AbstractSource || 'DuckDuckGo',
          },
        ]
      : [],
    retrievedAt: new Date().toISOString().slice(0, 10),
  };
}

/* -------------------------------------------------------------------------- */
/* Free Public Source 5: Wikinews Recent Published Stories (Zero API Key)     */
/* -------------------------------------------------------------------------- */

const TECH_ACRONYM_HINTS: Record<string, string> = {
  ram: 'Random-access memory',
  rom: 'Read-only memory',
  cpu: 'Central processing unit',
  gpu: 'Graphics processing unit',
  html: 'HTML',
  css: 'CSS',
  ai: 'Artificial intelligence',
  llm: 'Large language model',
};

function resolveSmartTopicTitle(term: string): string {
  const hint = TECH_ACRONYM_HINTS[term.trim().toLowerCase()];
  return hint || term.trim();
}

async function fetchWikinewsHeadlines(signal: AbortSignal): Promise<WebSearchResult | null> {
  const params = new URLSearchParams({
    action: 'query',
    list: 'recentchanges',
    rcnamespace: '0',
    rctype: 'new',
    rclimit: '6',
    rcprop: 'title|timestamp',
    format: 'json',
    origin: '*',
  });
  const res = await fetch(`https://en.wikinews.org/w/api.php?${params.toString()}`, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) return null;
  const data = await safeJson<{
    query?: { recentchanges?: Array<{ title?: string; timestamp?: string }> };
  }>(res);
  const items = (data?.query?.recentchanges ?? [])
    .filter((i) => typeof i.title === 'string' && !i.title.includes(':'))
    .slice(0, 5);

  if (items.length === 0) return null;

  const sources: WebSource[] = [];
  const lines: string[] = [
    '**Recent Published Reports from Wikinews** *(free public community news)*',
    '',
  ];

  for (const item of items) {
    const title = item.title?.trim();
    if (!title) continue;
    const date = item.timestamp ? item.timestamp.slice(0, 10) : '';
    const url = sanitizeHttpsUrl(
      `https://en.wikinews.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`
    );
    if (!url) continue;
    sources.push({
      title,
      snippet: date ? `Published ${date} on Wikinews.` : 'Published on Wikinews.',
      url,
      source: 'Wikinews',
    });
    lines.push(`- **${title}**${date ? ` *(${date})*` : ''}`);
  }

  if (sources.length === 0) return null;

  lines.push(
    '',
    '*Note: Asher AI Bot uses free zero-API-key public sources (no paid breaking-news wire). For minute-by-minute live news, open the linked Wikinews reports or a major news site.*'
  );

  return {
    ok: true,
    status: 'searched',
    query: 'latest world news',
    directAnswer: lines.join('\n'),
    sources,
    retrievedAt: new Date().toISOString().slice(0, 10),
  };
}

/* -------------------------------------------------------------------------- */
/* Public Unified Search API                                                  */
/* -------------------------------------------------------------------------- */

export async function searchPublicWeb(
  rawQuery: string,
  options: {
    isOnline: boolean;
    externalSignal?: AbortSignal;
    timeoutMs?: number;
  }
): Promise<WebSearchResult> {
  const cleaned = cleanSearchQuery(rawQuery) || rawQuery.trim().slice(0, 120);

  if (!options.isOnline) {
    return {
      ok: false,
      status: 'offline',
      query: cleaned,
      sources: [],
      error: 'You appear to be offline. Live online search is unavailable right now.',
    };
  }

  if (!cleaned) {
    return {
      ok: false,
      status: 'failed',
      query: '',
      sources: [],
      error: 'Empty search query.',
    };
  }

  const cacheKey = rawQuery.trim().toLowerCase().replace(/\s+/g, ' ');
  const cached = getCachedSearch(cacheKey);
  if (cached) return cached;

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 6500;
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (options.externalSignal) {
    if (options.externalSignal.aborted) {
      globalThis.clearTimeout(timer);
      return {
        ok: false,
        status: 'failed',
        query: cleaned,
        sources: [],
        error: 'Search cancelled.',
      };
    }
    options.externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    // 0. Latest world news (honest Wikinews public API — zero API key)
    if (isLatestNewsQuery(rawQuery)) {
      const news = await fetchWikinewsHeadlines(controller.signal).catch(() => null);
      if (news?.ok) {
        setCachedSearch(cacheKey, news);
        return news;
      }
      return {
        ok: false,
        status: 'failed',
        query: cleaned,
        sources: [],
        directAnswer:
          'I cannot access a real-time breaking-news wire because Asher AI Bot uses free, zero-API-key public sources only. I tried checking **Wikinews**, but could not reach recent headlines right now. Please check a live news website directly for up-to-the-minute world news.',
        error: 'Real-time breaking news feed unavailable from free public sources right now.',
      };
    }

    // 1. Live Weather (Open-Meteo, zero API key)
    const weatherCity = extractWeatherCity(rawQuery);
    if (weatherCity) {
      const wx = await fetchOpenMeteoWeather(weatherCity, controller.signal).catch(() => null);
      if (wx?.ok) {
        setCachedSearch(cacheKey, wx);
        return wx;
      }
    }

    // 2. Dictionary word definition (Free Dictionary API, zero API key)
    const dictWord = extractDictionaryWord(rawQuery);
    if (dictWord) {
      const def = await fetchDictionaryMeaning(dictWord, controller.signal).catch(() => null);
      if (def?.ok) {
        setCachedSearch(cacheKey, def);
        return def;
      }
    }

    // 3. Parallel side-by-side comparison lookup (e.g., "HTML and CSS", "RAM and ROM")
    const pair = extractComparisonPair(rawQuery);
    if (pair) {
      const [firstRaw, secondRaw] = pair;
      const firstQuery = resolveSmartTopicTitle(firstRaw);
      const secondQuery = resolveSmartTopicTitle(secondRaw);
      const emptyWiki: { sources: WebSource[]; directAnswer?: string } = { sources: [] };
      const [firstRes, secondRes] = await Promise.all([
        fetchWikipedia('en', firstQuery, controller.signal).catch(() => emptyWiki),
        fetchWikipedia('en', secondQuery, controller.signal).catch(() => emptyWiki),
      ]);

      const parts: string[] = [];
      const pairSources: WebSource[] = [];
      const seenPair = new Set<string>();

      for (const side of [firstRes, secondRes]) {
        if (side.directAnswer) parts.push(side.directAnswer);
        const top = side.sources[0];
        if (top && !seenPair.has(top.url)) {
          seenPair.add(top.url);
          pairSources.push(top);
        }
      }

      if (parts.length === 2) {
        const result: WebSearchResult = {
          ok: true,
          status: 'searched',
          query: `${firstRaw} and ${secondRaw}`,
          directAnswer: parts.join('\n\n---\n\n'),
          sources: pairSources,
          retrievedAt: new Date().toISOString().slice(0, 10),
        };
        setCachedSearch(cacheKey, result);
        return result;
      }
    }

    // 4. Wikipedia (EN / UR REST summary + search API, zero API key)
    const preferUrdu = isUrduScriptQuery(cleaned);
    let wiki: { sources: WebSource[]; directAnswer?: string } = { sources: [] };

    if (preferUrdu) {
      wiki = await fetchWikipedia('ur', cleaned, controller.signal).catch(() => ({ sources: [] }));
      if (wiki.sources.length === 0) {
        wiki = await fetchWikipedia('en', cleaned, controller.signal).catch(() => ({ sources: [] }));
      }
    } else {
      wiki = await fetchWikipedia('en', resolveSmartTopicTitle(cleaned), controller.signal).catch(
        () => ({ sources: [] })
      );
    }

    const seen = new Set<string>();
    const unique = wiki.sources
      .filter((s) => {
        if (seen.has(s.url)) return false;
        seen.add(s.url);
        return true;
      })
      .slice(0, 3);

    if (unique.length > 0) {
      const result: WebSearchResult = {
        ok: true,
        status: 'searched',
        query: cleaned,
        sources: unique,
        directAnswer: wiki.directAnswer,
        retrievedAt: new Date().toISOString().slice(0, 10),
      };
      setCachedSearch(cacheKey, result);
      return result;
    }

    // 5. Secondary fallback: DuckDuckGo Instant Answer API
    const ddg = await fetchDuckDuckGoInstant(cleaned, controller.signal).catch(() => null);
    if (ddg?.ok) {
      setCachedSearch(cacheKey, ddg);
      return ddg;
    }

    return {
      ok: false,
      status: 'failed',
      query: cleaned,
      sources: [],
      error: 'No direct match found in free public online sources.',
    };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    const cancelled = Boolean(options.externalSignal?.aborted);
    return {
      ok: false,
      status: 'failed',
      query: cleaned,
      sources: [],
      error: cancelled
        ? 'Search stopped.'
        : isAbort
          ? 'Online lookup timed out.'
          : 'Could not reach free public web sources right now.',
    };
  } finally {
    globalThis.clearTimeout(timer);
    if (options.externalSignal) {
      options.externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

/**
 * Instant, honest built-in answers for greetings and live date/time questions —
 * works cleanly online & offline on any phone, even without downloading a model.
 */
export function tryBuildInstantUtilityReply(
  rawText: string,
  language: LanguageMode
): string | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  // Date / Time queries
  if (
    /\b(what\s+time\s+is\s+it|current\s+time|time\s+now|what\s+is\s+today'?s?\s+date|today'?s?\s+date|what\s+day\s+is\s+(it|today)|aaj\s+ki\s+tareekh|waqt\s+kya\s+hua)\b|(آج\s*کی\s*تاریخ|ابھی\s*کیا\s*وقت|وقت\s*بتائیں)/iu.test(
      trimmed
    )
  ) {
    const now = new Date();
    const dateStr = now.toLocaleDateString(undefined, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    const timeStr = now.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    });
    if (language === 'ur') return `ابھی وقت **${timeStr}** ہے اور آج کی تاریخ **${dateStr}** ہے۔`;
    if (language === 'roman-ur') return `Abhi waqt **${timeStr}** hai aur aaj ki tareekh **${dateStr}** hai.`;
    return `Right now it is **${timeStr}** on **${dateStr}** (from your device clock).`;
  }

  // Friendly greeting replies
  if (
    /^(?:(?:hi|hello|hey|yo|salam|salaam|assalam[\s-]*o[\s-]*alaikum|asalam[\s-]*o[\s-]*alaikum|assalamualaikum|aoa|good\s+(?:morning|afternoon|evening|night))[\s,!.]*)?(?:how\s+are\s+you|how\s+r\s+u|what'?s\s+up|kya\s+haal\s+hai|kaise\s+ho|kesay\s+ho|kese\s+ho|ap\s+kaise\s+hain|aap\s+kaise\s+hain|theek\s+ho)?[\s!.,?؟۔]*$/i.test(
      trimmed
    ) &&
    /[a-zA-Z]/.test(trimmed)
  ) {
    if (/thanks|thank|shukriya/i.test(trimmed)) {
      return language === 'roman-ur'
        ? 'Koi baat nahi! Kuch aur poochna ho to zaroor bataein.'
        : 'You are welcome! Let me know if you need anything else.';
    }
    if (/salam|alaikum|aoa|kaise|haal/i.test(trimmed)) {
      return 'Walaikum Assalam! Main theek hoon — bataein main aapki kya madad kar sakta hoon?';
    }
    return 'Hello! I am Asher AI Bot. Ask me any question — online I can look up live free web data (weather, definitions, facts & more), and offline I run directly with your downloaded modes!';
  }

  if (
    /^(?:(?:ہیلو|سلام|السلام\s*علیکم|وعلیکم\s*السلام)[\s،,!.]*)?(?:آپ\s*کیسے\s*ہیں|کیسے\s*ہو|کیا\s*حال\s*ہے)?[\s!.,?؟۔]*$/u.test(
      trimmed
    ) &&
    /[\u0600-\u06FF]/.test(trimmed)
  ) {
    return 'وعلیکم السلام! میں ٹھیک ہوں — بتائیں میں آپ کی کیا مدد کر سکتا ہوں؟';
  }

  if (/^(thanks|thank\s+you|shukriya|شکریہ)[\s!.,؟?]*$/iu.test(trimmed)) {
    if (/[\u0600-\u06FF]/.test(trimmed)) return 'خوش آمدید! اگر مزید کوئی سوال ہو تو ضرور پوچھیں۔';
    if (/shukriya/i.test(trimmed)) return 'Koi baat nahi! Aur koi sawal ho to zaroor poochein.';
    return 'You’re welcome! Feel free to ask anything else.';
  }

  if (/^(bye|goodbye|allah\s+hafiz|khuda\s+hafiz|الوداع|اللہ\s*حافظ)[\s!.,؟?]*$/iu.test(trimmed)) {
    if (/[\u0600-\u06FF]/.test(trimmed)) return 'اللہ حافظ! اپنا خیال رکھیے گا۔';
    if (/allah|khuda/i.test(trimmed)) return 'Allah Hafiz! Apna khayal rakhiyega.';
    return 'Goodbye! Come back anytime you need help.';
  }

  // Capability question: Roman Urdu / Urdu written in English letters / multilingual support
  if (
    /\b(understand|speak|read|know|support)\b.*\b(roman\s+urdu|urdu\s+(written\s+)?in\s+english|hinglish|mixed[\s-]language|multiple\s+languages)\b/i.test(
      trimmed
    ) ||
    /\b(roman\s+urdu|urdu\s+in\s+english\s+letters?)\b.*\b(samajh|understand|support|aati)\b/i.test(
      trimmed
    )
  ) {
    if (language === 'ur') {
      return 'جی ہاں! میں **Roman Urdu** (انگریزی حروف میں لکھی اردو)، **اردو رسم الخط**، **English** اور مکس زبان کے جملے آسانی سے سمجھ سکتا ہوں۔ آپ کسی بھی انداز میں سوال پوچھ سکتے ہیں۔';
    }
    if (language === 'roman-ur') {
      return 'Jee bilkul! Main **Roman Urdu** (English letters mein likhi Urdu), **Urdu script**, **English**, aur mixed-language sentences samajh sakta hoon. Aap jis tarah chahein sawal pooch sakte hain!';
    }
    return 'Yes! I can understand **Roman Urdu** (Urdu written in English letters), **Urdu script (اردو)**, **English**, and mixed-language messages (like *"Yaar mujhe explain karo how AI works."*), plus other common languages in **Settings → AI & Voice**.\n\n*Tip:* Free Internet Mode handles factual topics, definitions, weather, math, and common coaching directly; downloading a local WebLLM mode (**Models**) unlocks full offline multilingual conversation.';
  }

  // Roman Urdu / mixed-language English learning starter (avoids useless Wikipedia lookup)
  if (
    /\b(english\s+seekhni|english\s+seekhna|english\s+sikhni|english\s+sikhna|learn\s+english)\b/i.test(
      trimmed
    ) &&
    trimmed.length <= 120
  ) {
    return [
      'Zaroor! Main aapki **English seekhne** mein madad kar sakta hoon. Yeh ek simple daily plan hai:',
      '',
      '1. **Roz 5 naye lafz (Vocabulary):** Har roz 5 aasan words likhein aur un se 1–1 chhota sentence banayein.',
      '2. **Daily Listening (10 min):** Aasan English videos/podcasts subtitles ke saath dekhein.',
      '3. **Speaking Practice:** Roz apna din 3–4 simple English sentences mein bolein (*"Today I woke up at..."*).',
      '4. **Grammar Basics:** Pehle *Present, Past, Future* simple tenses clear karein — phir lambi sentences banayein.',
      '',
      'Chalein abhi shuru karein! Koi ek Urdu ya Roman Urdu sentence likhein aur main usay English mein bataoon (ya **Models** se local AI download karein full interactive practice ke liye).',
    ].join('\n');
  }

  // Genuinely ambiguous standalone prompts — politely ask for clarification
  if (
    /^(?:help|help\s+me|do\s+it|fix\s+it|fix|explain|tell\s+me|kuch\s+batao|madad|samjhao|\?+)$/i.test(
      trimmed
    )
  ) {
    if (language === 'roman-ur') {
      return 'Bilkul, main madad karne ke liye tayyar hoon — lekin thoda wazeh karein: aap kis topic, sawal, ya kaam ke baare mein poochhna chahte hain?';
    }
    return 'I’d be happy to help! Could you share a bit more detail about what topic, question, or task you want help with?';
  }

  return null;
}

/**
 * Format retrieved public web snippets as a compact, grounded context block for
 * small on-device WebLLM models, clearly separating retrieved info from memory.
 */
export function buildWebContextBlock(result: WebSearchResult): string {
  if (result.status === 'searched' && result.sources.length > 0) {
    const lines = result.sources.map(
      (s, i) => `[${i + 1}] ${s.title} (${s.source}): ${s.snippet}`
    );
    return [
      `LIVE PUBLIC WEB RESULTS (retrieved ${result.retrievedAt ?? 'today'} for "${result.query}"):`,
      ...lines,
      'Grounding rules: Base factual claims on these retrieved snippets when relevant. Clearly distinguish retrieved facts from your own general knowledge. Never invent URLs, dates, prices, or live breaking news not shown above.',
    ].join('\n');
  }

  if (result.status === 'offline') {
    return 'LIVE WEB SEARCH STATUS: OFFLINE. Do NOT pretend you searched the internet. Clearly say current live online information is unavailable while offline, then give only honest general background if applicable.';
  }

  if (result.status === 'failed') {
    return 'LIVE WEB SEARCH STATUS: UNAVAILABLE / NO MATCH. Do NOT pretend you searched the web successfully. Be honest that you could not verify live/current information online, and state uncertainty clearly.';
  }

  return '';
}
