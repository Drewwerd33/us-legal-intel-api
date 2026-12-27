import { DojPressReleaseRecord, Env, HandlerResult } from '../types';
import { clampLimit, fetchWithRetry, stripHtml } from '../utils/http';

export interface DojPressReleasesParams {
  q?: string;
  component?: string;
  topic?: string;
  limit?: number | string;
}

interface DojApiItem {
  uuid?: string;
  title?: string;
  date?: string | number;
  number?: string;
  component?: Array<{ name?: string }>;
  topic?: Array<{ name?: string }>;
  teaser?: string;
  url?: string;
}

interface DojApiResponse {
  results?: DojApiItem[];
}

function unixToIsoDate(val: string | number | undefined): string | null {
  if (val === undefined || val === null || val === '') return null;
  const sec = Number(val);
  if (!Number.isFinite(sec) || sec <= 0) return null;
  return new Date(sec * 1000).toISOString().slice(0, 10);
}

export async function handleDojPressReleases(
  params: DojPressReleasesParams,
  env: Env,
): Promise<HandlerResult<DojPressReleaseRecord>> {
  const limit = clampLimit(params.limit, 10, 50);
  const q = (params.q ?? '').trim();
  const componentFilter = (params.component ?? '').trim().toLowerCase();
  const topicFilter = (params.topic ?? '').trim().toLowerCase();

  // Fetch extra if post-filtering by component or topic
  const fetchSize = componentFilter || topicFilter ? Math.min(50, Math.max(limit * 3, 30)) : limit;
  const sp = new URLSearchParams({
    pagesize: String(fetchSize),
    page: '0',
    sort: 'date',
    direction: 'DESC',
  });
  if (q) {
    sp.set('parameters[title]', q);
  }

  const url = `https://www.justice.gov/api/v1/press_releases.json?${sp.toString()}`;
  const res = await fetchWithRetry(url, {}, { userAgent: env.USER_AGENT, accept: 'application/json', timeoutMs: 15_000, retries: 1 });
  const json = (await res.json()) as DojApiResponse;
  const items = Array.isArray(json.results) ? json.results : [];

  const records: DojPressReleaseRecord[] = [];
  for (const item of items) {
    const components = Array.isArray(item.component)
      ? item.component.map((c) => (c.name ?? '').trim()).filter(Boolean)
      : [];
    const topics = Array.isArray(item.topic)
      ? item.topic.map((t) => (t.name ?? '').trim()).filter(Boolean)
      : [];

    if (componentFilter && !components.some((c) => c.toLowerCase().includes(componentFilter))) continue;
    if (topicFilter && !topics.some((t) => t.toLowerCase().includes(topicFilter))) continue;

    records.push({
      uuid: (item.uuid ?? '').trim(),
      title: stripHtml(item.title),
      date: unixToIsoDate(item.date),
      number: item.number?.trim() || null,
      components,
      topics,
      teaser: stripHtml(item.teaser).slice(0, 400),
      url: (item.url ?? '').trim(),
    });
    if (records.length >= limit) break;
  }

  return { source: 'us-doj-press-releases', data: records };
}
