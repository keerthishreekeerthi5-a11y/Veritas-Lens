import { GoogleGenAI, ThinkingLevel } from '@google/genai';

export type CredibilityTier =
  | 'Primary / Official'
  | 'Fact-Check / Research'
  | 'Established News'
  | 'General Web';

export interface RetrievedEvidenceItem {
  title: string;
  uri: string;
  domain: string;
  publisher: string;
  publishedAt?: string;
  snippet?: string;
  credibilityTier: CredibilityTier;
  credibilityScore: number;
  retrievalChannel: 'Google Search Grounding' | 'Live News & Fact-Check RSS' | 'DuckDuckGo Reference';
}

export interface RetrievalMetadata {
  mode: 'LIVE_SEARCH_AND_FACTCHECK_FEEDS' | 'LIVE_CREDIBLE_NEWS_FEEDS' | 'NO_EXTERNAL_MATCHES';
  retrievedAt: string;
  channelsUsed: string[];
  credibleSourceCount: number;
  queriesExecuted: string[];
}

export interface EvidenceRetrievalResult {
  evidenceItems: RetrievedEvidenceItem[];
  groundedResearchNotes: string;
  executedQueries: string[];
  retrievalMeta: RetrievalMetadata;
}

export function safeDomain(uri: string): string {
  try {
    return new URL(uri).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return 'web-source';
  }
}

export function isSafeHttpUrl(uri: string): boolean {
  try {
    const parsed = new URL(uri);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const OFFICIAL_DOMAINS = [
  'pib.gov.in',
  'factcheck.pib.gov.in',
  'isro.gov.in',
  'rbi.org.in',
  'imd.gov.in',
  'india.gov.in',
  'mygov.in',
  'eci.gov.in',
  'nasa.gov',
  'earthobservatory.nasa.gov',
  'noaa.gov',
  'who.int',
  'un.org',
];

const FACTCHECK_DOMAINS = [
  'altnews.in',
  'factly.in',
  'boomlive.in',
  'vishvasnews.com',
  'newschecker.in',
  'factcheck.afp.com',
  'snopes.com',
  'politifact.com',
  'fullfact.org',
  'factcheck.org',
  'leadstories.com',
  'checkyourfact.com',
  'd-intentdata.com',
];

const ESTABLISHED_NEWS_DOMAINS = [
  'reuters.com',
  'apnews.com',
  'bbc.com',
  'bbc.co.uk',
  'thehindu.com',
  'indianexpress.com',
  'ptinews.com',
  'livemint.com',
  'ndtv.com',
  'hindustantimes.com',
  'timesofindia.indiatimes.com',
  'thequint.com',
  'indiatoday.in',
  'deccanherald.com',
  'scroll.in',
  'thewire.in',
  'aljazeera.com',
  'theguardian.com',
  'nytimes.com',
  'washingtonpost.com',
];

export function classifySourceCredibility(
  uri: string,
  publisherHint?: string
): { tier: CredibilityTier; score: number; domain: string; publisher: string } {
  const domain = safeDomain(uri);
  const hintLower = (publisherHint ?? '').toLowerCase();
  const uriLower = uri.toLowerCase();

  // Official / Government portals (including PIB India & .gov.in / .nic.in)
  if (
    OFFICIAL_DOMAINS.some((d) => domain === d || domain.endsWith(`.${d}`)) ||
    domain.endsWith('.gov.in') ||
    domain.endsWith('.nic.in') ||
    domain.endsWith('.gov') ||
    hintLower.includes('press information bureau') ||
    hintLower.includes('pib fact check') ||
    hintLower === 'pib' ||
    hintLower.includes('government of india')
  ) {
    return {
      tier: 'Primary / Official',
      score: domain.includes('pib.gov.in') || hintLower.includes('pib') ? 98 : 96,
      domain,
      publisher: publisherHint || domain,
    };
  }

  // Independent IFCN-certified & dedicated Fact-Checkers (Alt News, Factly, BOOM, AFP, etc.)
  if (
    FACTCHECK_DOMAINS.some((d) => domain === d || domain.endsWith(`.${d}`)) ||
    uriLower.includes('/fact-check') ||
    uriLower.includes('/factcheck') ||
    uriLower.includes('/webqoof') ||
    hintLower.includes('alt news') ||
    hintLower.includes('factly') ||
    hintLower.includes('boom') ||
    hintLower.includes('fact check')
  ) {
    return {
      tier: 'Fact-Check / Research',
      score: 94,
      domain,
      publisher: publisherHint || domain,
    };
  }

  // Established International Wires & National Newsrooms
  if (
    ESTABLISHED_NEWS_DOMAINS.some((d) => domain === d || domain.endsWith(`.${d}`)) ||
    hintLower.includes('reuters') ||
    hintLower.includes('associated press') ||
    hintLower.includes('ap news') ||
    hintLower.includes('bbc') ||
    hintLower.includes('the hindu') ||
    hintLower.includes('indian express')
  ) {
    return {
      tier: 'Established News',
      score:
        domain.includes('reuters') || domain.includes('apnews') || domain.includes('bbc') ? 91 : 87,
      domain,
      publisher: publisherHint || domain,
    };
  }

  if (domain.includes('wikipedia.org')) {
    return {
      tier: 'Fact-Check / Research',
      score: 76,
      domain,
      publisher: publisherHint || 'Wikipedia',
    };
  }

  return {
    tier: 'General Web',
    score: 62,
    domain,
    publisher: publisherHint || domain,
  };
}

function decodeHtmlEntities(input: string): string {
  const unescaped = input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ');
  return unescaped
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeQueryString(raw: string): string {
  return raw
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, 180);
}

/**
 * Fetches live articles from Google News India RSS using strictly hardcoded host.
 * Captures real-time articles from PIB, Alt News, Factly, BOOM, Reuters, AP News, BBC, etc.
 */
async function fetchGoogleNewsRss(
  query: string,
  maxItems = 4
): Promise<RetrievedEvidenceItem[]> {
  const cleanQuery = sanitizeQueryString(query);
  if (!cleanQuery) return [];

  try {
    const params = new URLSearchParams({
      q: cleanQuery,
      hl: 'en-IN',
      gl: 'IN',
      ceid: 'IN:en',
    });

    const resp = await fetch(`https://news.google.com/rss/search?${params.toString()}`, {
      headers: {
        'User-Agent': 'VeritasLens-FactCheck/1.0',
        Accept: 'application/rss+xml, application/xml, text/xml',
      },
      signal: AbortSignal.timeout(5500),
    });

    if (!resp.ok) return [];
    const xml = await resp.text();
    const itemMatches = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, maxItems + 2);

    const results: RetrievedEvidenceItem[] = [];
    for (const match of itemMatches) {
      if (results.length >= maxItems) break;
      const block = match[1];
      const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/);
      const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/);
      const pubDateMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
      const descMatch = block.match(/<description>([\s\S]*?)<\/description>/);
      const sourceMatch = block.match(/<source[^>]*url="([^"]+)"[^>]*>([\s\S]*?)<\/source>/);

      const rawTitle = titleMatch ? decodeHtmlEntities(titleMatch[1]) : '';
      const articleLink = linkMatch ? decodeHtmlEntities(linkMatch[1]) : '';
      const publisherUrl = sourceMatch ? decodeHtmlEntities(sourceMatch[1]) : '';
      const publisherName = sourceMatch ? decodeHtmlEntities(sourceMatch[2]) : '';
      const pubDate = pubDateMatch ? decodeHtmlEntities(pubDateMatch[1]) : undefined;
      const snippet = descMatch ? decodeHtmlEntities(descMatch[1]).slice(0, 240) : undefined;

      const resolvedUri = isSafeHttpUrl(articleLink)
        ? articleLink
        : isSafeHttpUrl(publisherUrl)
        ? publisherUrl
        : '';

      if (!rawTitle || !resolvedUri) continue;
      if (/^untitled\b/i.test(rawTitle) || publisherUrl.includes('s3waas.gov.in')) continue;

      // Classify credibility using publisher homepage URL when articleLink is news.google.com redirect
      const credibilityUri = isSafeHttpUrl(publisherUrl) ? publisherUrl : resolvedUri;
      const cred = classifySourceCredibility(credibilityUri, publisherName);

      results.push({
        title: rawTitle,
        uri: resolvedUri,
        domain: cred.domain,
        publisher: cred.publisher,
        publishedAt: pubDate,
        snippet,
        credibilityTier: cred.tier,
        credibilityScore: cred.score,
        retrievalChannel: 'Live News & Fact-Check RSS',
      });
    }

    return results;
  } catch {
    return [];
  }
}

/**
 * Queries DuckDuckGo Instant Answer API (strictly hardcoded host) for neutral reference context
 * on entities, landmarks, government agencies, or historical events.
 */
async function fetchDuckDuckGoReference(query: string): Promise<RetrievedEvidenceItem[]> {
  const cleanQuery = sanitizeQueryString(query);
  if (!cleanQuery) return [];

  try {
    const params = new URLSearchParams({
      q: cleanQuery,
      format: 'json',
      no_html: '1',
      skip_disambig: '1',
    });

    const resp = await fetch(`https://api.duckduckgo.com/?${params.toString()}`, {
      headers: {
        'User-Agent': 'VeritasLens-FactCheck/1.0',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(4500),
    });

    if (!resp.ok) return [];
    const data = (await resp.json()) as {
      Heading?: string;
      AbstractText?: string;
      AbstractURL?: string;
      AbstractSource?: string;
      RelatedTopics?: Array<{ Text?: string; FirstURL?: string }>;
    };

    const items: RetrievedEvidenceItem[] = [];
    if (data.AbstractText && data.AbstractURL && isSafeHttpUrl(data.AbstractURL)) {
      const cred = classifySourceCredibility(data.AbstractURL, data.AbstractSource);
      items.push({
        title: data.Heading || data.AbstractSource || cleanQuery,
        uri: data.AbstractURL,
        domain: cred.domain,
        publisher: cred.publisher,
        snippet: data.AbstractText.slice(0, 260),
        credibilityTier: cred.tier,
        credibilityScore: cred.score,
        retrievalChannel: 'DuckDuckGo Reference',
      });
    }

    for (const topic of (data.RelatedTopics ?? []).slice(0, 2)) {
      if (topic.Text && topic.FirstURL && isSafeHttpUrl(topic.FirstURL)) {
        const cred = classifySourceCredibility(topic.FirstURL, 'DuckDuckGo Reference');
        items.push({
          title: topic.Text.split(' - ')[0].slice(0, 110),
          uri: topic.FirstURL,
          domain: cred.domain,
          publisher: cred.publisher,
          snippet: topic.Text.slice(0, 220),
          credibilityTier: cred.tier,
          credibilityScore: cred.score,
          retrievalChannel: 'DuckDuckGo Reference',
        });
      }
    }

    return items;
  } catch {
    return [];
  }
}

/**
 * Standalone multi-source real-time search helper (used by both /api/search/evidence and the main pipeline).
 */
export async function retrieveTargetedNewsAndFactChecks(
  queries: string[]
): Promise<{ items: RetrievedEvidenceItem[]; queriesExecuted: string[]; channelsUsed: string[] }> {
  const uniqueSeeds = Array.from(
    new Set(queries.map((q) => sanitizeQueryString(q)).filter((q) => q.length >= 3))
  ).slice(0, 3);

  if (uniqueSeeds.length === 0) {
    return { items: [], queriesExecuted: [], channelsUsed: [] };
  }

  const primarySeed = uniqueSeeds[0];
  const secondarySeed = uniqueSeeds[1] ?? primarySeed;

  const indianFactCheckQuery = `(${primarySeed}) (site:pib.gov.in OR site:altnews.in OR site:factly.in OR site:boomlive.in OR site:gov.in)`;
  const globalWireQuery = `(${secondarySeed}) (site:reuters.com OR site:apnews.com OR site:bbc.com OR site:thehindu.com OR site:indianexpress.com)`;
  const broadFactCheckQuery = `${primarySeed} fact check OR PIB OR official`;

  const queriesExecuted = [
    indianFactCheckQuery,
    globalWireQuery,
    broadFactCheckQuery,
  ];

  const [indianFcItems, wireItems, broadItems, ddgItems] = await Promise.all([
    fetchGoogleNewsRss(indianFactCheckQuery, 4),
    fetchGoogleNewsRss(globalWireQuery, 4),
    fetchGoogleNewsRss(broadFactCheckQuery, 4),
    fetchDuckDuckGoReference(primarySeed),
  ]);

  const channelsUsed: string[] = [];
  if (indianFcItems.length > 0 || wireItems.length > 0 || broadItems.length > 0) {
    channelsUsed.push('Live News & Fact-Check RSS (PIB, Alt News, Factly, Reuters, AP, BBC)');
  }
  if (ddgItems.length > 0) {
    channelsUsed.push('DuckDuckGo Reference API');
  }

  const combined = [...indianFcItems, ...wireItems, ...broadItems, ...ddgItems];
  return {
    items: deduplicateAndRankEvidence(combined, 10),
    queriesExecuted,
    channelsUsed,
  };
}

export function deduplicateAndRankEvidence(
  items: RetrievedEvidenceItem[],
  maxCount = 10
): RetrievedEvidenceItem[] {
  const byKey = new Map<string, RetrievedEvidenceItem>();
  for (const item of items) {
    if (!isSafeHttpUrl(item.uri)) continue;
    const normTitle = item.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 70);
    const key = normTitle || item.uri;
    const existing = byKey.get(key);
    if (!existing || item.credibilityScore > existing.credibilityScore) {
      byKey.set(key, item);
    }
  }

  return Array.from(byKey.values())
    .sort((a, b) => {
      if (b.credibilityScore !== a.credibilityScore) {
        return b.credibilityScore - a.credibilityScore;
      }
      // Prefer Gemini Google Search Grounding direct article URLs on tie
      const aBoost = a.retrievalChannel === 'Google Search Grounding' ? 1 : 0;
      const bBoost = b.retrievalChannel === 'Google Search Grounding' ? 1 : 0;
      return bBoost - aBoost;
    })
    .slice(0, maxCount);
}

/**
 * Full Real-Time External Evidence Retrieval Engine:
 * Combines Gemini Live Google Search Grounding + Live Targeted Indian & Global News/Fact-Check RSS
 * + DuckDuckGo Reference Lookup in parallel so verdicts are ALWAYS backed by live external web records.
 */
export async function retrieveRealTimeEvidence(params: {
  ai: GoogleGenAI;
  modelName: string;
  fallbackModelName?: string;
  caption: string;
  extractedClaims: Array<{ id: string; statement: string; searchQuery: string }>;
  factCheckQueries: string[];
  officialSourceQueries: string[];
  visualCluesSummary: string;
  sourceUrl?: string;
  retryFn: <T>(fn: () => Promise<T>, maxAttempts?: number) => Promise<T>;
}): Promise<EvidenceRetrievalResult> {
  const {
    ai,
    modelName,
    fallbackModelName,
    caption,
    extractedClaims,
    factCheckQueries,
    officialSourceQueries,
    visualCluesSummary,
    sourceUrl,
    retryFn,
  } = params;

  const currentDateIso = new Date().toISOString().split('T')[0];

  const candidateQueries = [
    ...factCheckQueries,
    ...officialSourceQueries,
    ...extractedClaims.map((c) => c.searchQuery),
  ].filter(Boolean);

  const searchPrompt = [
    `Today's date is ${currentDateIso}.`,
    'You are Stage 2 (Real-Time External Evidence Retrieval) of a fact-checking pipeline.',
    'CRITICAL RULE: Do NOT rely on training memory alone. You MUST use the Google Search tool to search the live internet for external evidence covering every extracted claim below.',
    'Prioritize authoritative sources, especially for Indian and global claims:',
    '- Official Indian sources: Press Information Bureau (PIB India / pib.gov.in), PIB Fact Check (factcheck.pib.gov.in), Indian government ministries (.gov.in / .nic.in), ISRO, RBI, IMD',
    '- Certified Indian & global fact-checkers: Factly (factly.in), Alt News (altnews.in), BOOM Live (boomlive.in), Vishvas News, AFP Fact Check',
    '- Established global & national wire services: Reuters, AP News, BBC, The Hindu, Indian Express, PTI',
    '',
    `CAPTION UNDER REVIEW: "${caption.trim()}"`,
    sourceUrl ? `SUBMITTED SOURCE LINK: ${sourceUrl}` : '',
    `EXTRACTED ATOMIC CLAIMS:\n${extractedClaims.map((c) => `- [${c.id}] ${c.statement} (suggested query: ${c.searchQuery})`).join('\n')}`,
    `VISUAL & OCR CLUES ALREADY OBSERVED:\n${visualCluesSummary}`,
    '',
    'For each atomic claim, search live web records and summarize:',
    '1. What credible official announcements, news reports, or fact-checks say (with dates and publication names).',
    '2. Whether this image or claim matches a previously debunked viral hoax, recycled old event, or verified real news event.',
    '3. Explicitly flag if no credible external record exists for a claim.',
  ]
    .filter(Boolean)
    .join('\n');

  const channelsUsed: string[] = [];
  let groundedItems: RetrievedEvidenceItem[] = [];
  let groundedQueries: string[] = [];
  let groundedResearchNotes = '';

  const runGroundedSearchWithModel = (targetModel: string) =>
    ai.models.generateContent({
      model: targetModel,
      contents: searchPrompt,
      config: {
        tools: [{ googleSearch: {} }],
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

  const geminiSearchPromise = (async () => {
    try {
      let groundedResp;
      try {
        groundedResp = await retryFn(() => runGroundedSearchWithModel(modelName), 2);
      } catch (primaryErr) {
        if (fallbackModelName && fallbackModelName !== modelName) {
          groundedResp = await retryFn(() => runGroundedSearchWithModel(fallbackModelName), 2);
        } else {
          throw primaryErr;
        }
      }

      const groundingMeta = groundedResp.candidates?.[0]?.groundingMetadata;
      const rawChunks = groundingMeta?.groundingChunks ?? [];
      groundedQueries = groundingMeta?.webSearchQueries ?? [];

      const seen = new Set<string>();
      for (const chunk of rawChunks) {
        const uri = chunk.web?.uri;
        const title = chunk.web?.title;
        if (uri && isSafeHttpUrl(uri) && !seen.has(uri)) {
          seen.add(uri);
          const cred = classifySourceCredibility(uri, title);
          groundedItems.push({
            title: title || cred.publisher,
            uri,
            domain: cred.domain,
            publisher: cred.publisher,
            credibilityTier: cred.tier,
            credibilityScore: cred.score,
            retrievalChannel: 'Google Search Grounding',
          });
        }
      }

      groundedResearchNotes = groundedResp.text ?? '';
      if (groundedItems.length > 0 || groundedQueries.length > 0) {
        channelsUsed.push('Google Search Grounding');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (
        msg.includes('429') ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('503') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('high demand') ||
        msg.includes('overloaded') ||
        msg.includes('404') ||
        msg.includes('NOT_FOUND')
      ) {
        // Fallback smoothly to live RSS & DuckDuckGo feeds running in parallel
        groundedResearchNotes = '';
      } else {
        throw err;
      }
    }
  })();

  const feedSearchPromise = retrieveTargetedNewsAndFactChecks(
    candidateQueries.length > 0 ? candidateQueries : [caption.slice(0, 100)]
  );

  const [, feedResult] = await Promise.all([geminiSearchPromise, feedSearchPromise]);

  for (const ch of feedResult.channelsUsed) {
    if (!channelsUsed.includes(ch)) {
      channelsUsed.push(ch);
    }
  }

  const mergedEvidence = deduplicateAndRankEvidence(
    [...groundedItems, ...feedResult.items],
    10
  );

  const allQueries = Array.from(
    new Set([...groundedQueries, ...feedResult.queriesExecuted])
  ).slice(0, 8);

  const credibleSourceCount = mergedEvidence.filter(
    (e) => e.credibilityTier !== 'General Web'
  ).length;

  let mode: RetrievalMetadata['mode'] = 'NO_EXTERNAL_MATCHES';
  if (groundedItems.length > 0) {
    mode = 'LIVE_SEARCH_AND_FACTCHECK_FEEDS';
  } else if (mergedEvidence.length > 0) {
    mode = 'LIVE_CREDIBLE_NEWS_FEEDS';
  }

  return {
    evidenceItems: mergedEvidence,
    groundedResearchNotes,
    executedQueries: allQueries,
    retrievalMeta: {
      mode,
      retrievedAt: new Date().toISOString(),
      channelsUsed,
      credibleSourceCount,
      queriesExecuted: allQueries,
    },
  };
}
