import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { RetrievedDoc } from './verification';

const CACHE_DIR = path.join(process.cwd(), '.cache', 'revrag-abm');

function isReadOnlyFs(): boolean {
  return Boolean(process.env.VERCEL);
}

function cachePath(bucket: string, keyObj: unknown): string {
  const hash = crypto
    .createHash('sha256')
    .update(JSON.stringify(keyObj))
    .digest('hex')
    .slice(0, 20);
  return path.join(CACHE_DIR, bucket, `${hash}.json`);
}

export async function withDiskCache<T>(
  bucket: string,
  keyObj: unknown,
  fn: () => Promise<T>
): Promise<{ data: T; cached: boolean }> {
  const file = cachePath(bucket, keyObj);
  try {
    if (fs.existsSync(file)) {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as T;
      return { data: parsed, cached: true };
    }
  } catch {
    // ignore corrupt cache read
  }

  if (process.env.OFFLINE_CACHE === '1') {
    throw new Error(`Offline cache miss for ${bucket}`);
  }

  const data = await fn();
  if (!isReadOnlyFs()) {
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify(data), 'utf8');
    } catch {
      // ignore non-fatal cache write failure
    }
  }
  return { data, cached: false };
}

export interface UsageTracker {
  searchCalls: number;
  pagesFetched: number;
  llmCalls: number;
  tokensIn: number;
  tokensOut: number;
  cacheHits: number;
}

export function createUsageTracker(): UsageTracker {
  return {
    searchCalls: 0,
    pagesFetched: 0,
    llmCalls: 0,
    tokensIn: 0,
    tokensOut: 0,
    cacheHits: 0,
  };
}

// Conservative public API cost estimate: Gemini Flash ~$0.15/1M in, $0.60/1M out; Exa ~$0.005/search
export function estimateRunCostUsd(u: UsageTracker): number {
  const llmUsd = (u.tokensIn * 0.15 + u.tokensOut * 0.6) / 1_000_000;
  const searchUsd = u.searchCalls * 0.005;
  return Number((llmUsd + searchUsd).toFixed(4));
}

export async function exaLiveSearch(
  query: string,
  opts: { numResults?: number; maxChars?: number; includeDomains?: string[] } = {},
  usage?: UsageTracker
): Promise<RetrievedDoc[]> {
  const apiKey = process.env.EXA_API_KEY;
  if (!apiKey && process.env.OFFLINE_CACHE !== '1') {
    throw new Error('EXA_API_KEY is not configured');
  }

  const body = {
    query,
    numResults: opts.numResults ?? 6,
    type: 'auto',
    ...(opts.includeDomains?.length ? { includeDomains: opts.includeDomains } : {}),
    contents: {
      text: { maxCharacters: opts.maxChars ?? 3600 },
    },
  };

  const { data, cached } = await withDiskCache<RetrievedDoc[]>('exa', body, async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);
    try {
      const res = await fetch('https://api.exa.ai/search', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': apiKey || '',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      const json = (await res.json()) as {
        results?: Array<{
          url?: string;
          title?: string;
          text?: string;
          publishedDate?: string | null;
        }>;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(`Exa search failed (${res.status}): ${JSON.stringify(json).slice(0, 200)}`);
      }
      return (json.results || [])
        .filter((r) => r.url && r.text)
        .map((r) => ({
          url: String(r.url),
          title: String(r.title || r.url),
          text: String(r.text || '').slice(0, 4500),
          publishedDate: r.publishedDate || null,
        }));
    } finally {
      clearTimeout(timer);
    }
  });

  if (usage) {
    usage.searchCalls += 1;
    if (cached) usage.cacheHits += 1;
  }
  return data;
}

function isSafePublicUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    const h = u.hostname.toLowerCase();
    if (
      h === 'localhost' ||
      h.endsWith('.local') ||
      h.endsWith('.internal') ||
      /^127\.|^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\.|^169\.254\.|^0\./.test(h) ||
      h === '::1'
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function safeFetchPublicPage(
  url: string,
  usage?: UsageTracker
): Promise<RetrievedDoc | null> {
  if (!isSafePublicUrl(url)) return null;
  try {
    const { data, cached } = await withDiskCache<RetrievedDoc | null>('page', { url }, async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const res = await fetch(url, {
          headers: { 'user-agent': 'RevRagABMResearchBot/1.0 (public-info)' },
          signal: controller.signal,
        });
        if (!res.ok) return null;
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('text/html') && !ct.includes('text/plain')) return null;
        const html = (await res.text()).slice(0, 220_000);
        const title =
          /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1]?.replace(/\s+/g, ' ').trim() || url;
        const text = html
          .replace(/<script[\s\S]*?<\/script>/gi, ' ')
          .replace(/<style[\s\S]*?<\/style>/gi, ' ')
          .replace(/<[^>]+>/g, ' ')
          .replace(/&nbsp;/g, ' ')
          .replace(/&amp;/g, '&')
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'")
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 9000);
        if (text.length < 100) return null;
        return { url: res.url || url, title, text, publishedDate: null };
      } finally {
        clearTimeout(timer);
      }
    });
    if (usage) {
      usage.pagesFetched += 1;
      if (cached) usage.cacheHits += 1;
    }
    return data;
  } catch {
    return null;
  }
}

export function extractJsonFromText(raw: string): unknown {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.search(/[\[{]/);
    const end = Math.max(cleaned.lastIndexOf('}'), cleaned.lastIndexOf(']'));
    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('Could not parse JSON from model output');
  }
}

export async function geminiJson<T>(
  opts: { system: string; prompt: string; label: string; temperature?: number },
  usage?: UsageTracker
): Promise<T> {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-3.6-flash';
  if (!apiKey && process.env.OFFLINE_CACHE !== '1') {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const cacheKey = { model, label: opts.label, system: opts.system, prompt: opts.prompt };
  const { data, cached } = await withDiskCache<{ parsed: T; tokensIn: number; tokensOut: number }>(
    'gemini',
    cacheKey,
    async () => {
      let lastError = '';
      for (let attempt = 0; attempt < 2; attempt++) {
        const promptText =
          attempt === 0
            ? opts.prompt
            : `${opts.prompt}\n\nPrevious JSON output failed to parse (${lastError}). Return strictly valid JSON only.`;

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 32000);
        try {
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
            {
              method: 'POST',
              headers: {
                'content-type': 'application/json',
                'x-goog-api-key': apiKey || '',
              },
              body: JSON.stringify({
                systemInstruction: {
                  parts: [{ text: `${opts.system}\nReturn strictly valid JSON only. No markdown fences or prose.` }],
                },
                contents: [{ role: 'user', parts: [{ text: promptText }] }],
                generationConfig: {
                  temperature: opts.temperature ?? 0.2,
                  responseMimeType: 'application/json',
                  thinkingConfig: { thinkingBudget: 0 },
                },
              }),
              signal: controller.signal,
            }
          );

          const json = (await res.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
            usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
          };
          if (!res.ok) {
            throw new Error(`Gemini ${res.status}: ${JSON.stringify(json).slice(0, 220)}`);
          }
          const text =
            json.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
          const parsed = extractJsonFromText(text) as T;
          return {
            parsed,
            tokensIn: json.usageMetadata?.promptTokenCount || 0,
            tokensOut: json.usageMetadata?.candidatesTokenCount || 0,
          };
        } catch (err) {
          lastError = err instanceof Error ? err.message : String(err);
          if (attempt === 1) throw err;
        } finally {
          clearTimeout(timer);
        }
      }
      throw new Error(`Gemini failed: ${lastError}`);
    }
  );

  if (usage) {
    usage.llmCalls += 1;
    usage.tokensIn += data.tokensIn;
    usage.tokensOut += data.tokensOut;
    if (cached) usage.cacheHits += 1;
  }
  return data.parsed;
}
