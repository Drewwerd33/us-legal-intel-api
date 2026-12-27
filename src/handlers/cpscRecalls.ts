import { CpscRecallRecord, Env, HandlerResult } from '../types';
import { clampLimit, fetchWithRetry } from '../utils/http';

export interface CpscRecallsParams {
  q?: string;
  product?: string;
  startDate?: string;
  endDate?: string;
  limit?: number | string;
}

interface CpscRawRecall {
  RecallID?: number;
  RecallNumber?: string;
  RecallDate?: string;
  Title?: string;
  Description?: string;
  URL?: string;
  Products?: Array<{ Name?: string; NumberOfUnits?: string }>;
  Hazards?: Array<{ Name?: string }>;
  Remedies?: Array<{ Name?: string }>;
  Manufacturers?: Array<{ Name?: string }>;
  Retailers?: Array<{ Name?: string }>;
  Injuries?: Array<{ Name?: string }>;
}

export async function handleCpscRecalls(
  params: CpscRecallsParams,
  env: Env,
): Promise<HandlerResult<CpscRecallRecord>> {
  const limit = clampLimit(params.limit, 10, 50);
  const sp = new URLSearchParams({ format: 'json' });

  const q = (params.q ?? '').trim();
  const product = (params.product ?? '').trim();
  let startDate = (params.startDate ?? '').trim();
  const endDate = (params.endDate ?? '').trim();

  // Default to last 365 days if no date & no keyword to avoid huge multi-megabyte payloads
  if (!startDate && !endDate) {
    const past = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
    startDate = past.toISOString().slice(0, 10);
  }

  if (q) sp.set('RecallTitle', q);
  if (product) sp.set('ProductName', product);
  if (startDate) sp.set('RecallDateStart', startDate);
  if (endDate) sp.set('RecallDateEnd', endDate);

  const url = `https://www.saferproducts.gov/RestWebServices/Recall?${sp.toString()}`;
  const res = await fetchWithRetry(url, {}, { userAgent: env.USER_AGENT, accept: 'application/json', timeoutMs: 18_000, retries: 1 });
  const raw = (await res.json()) as CpscRawRecall[];
  const list = Array.isArray(raw) ? raw : [];

  const records: CpscRecallRecord[] = list.slice(0, limit).map((r) => ({
    recallId: Number(r.RecallID ?? 0),
    recallNumber: (r.RecallNumber ?? '').trim(),
    recallDate: r.RecallDate ? r.RecallDate.slice(0, 10) : null,
    title: (r.Title ?? '').trim(),
    description: (r.Description ?? '').trim().slice(0, 600),
    products: (r.Products ?? [])
      .map((p) => ({ name: (p.Name ?? '').trim(), units: p.NumberOfUnits?.trim() || null }))
      .filter((p) => p.name),
    hazards: (r.Hazards ?? []).map((h) => (h.Name ?? '').trim()).filter(Boolean),
    remedies: (r.Remedies ?? []).map((m) => (m.Name ?? '').trim()).filter(Boolean),
    manufacturers: (r.Manufacturers ?? []).map((m) => (m.Name ?? '').trim()).filter(Boolean),
    retailers: (r.Retailers ?? []).map((m) => (m.Name ?? '').trim()).filter(Boolean),
    injuries: (r.Injuries ?? []).map((i) => (i.Name ?? '').trim()).filter(Boolean),
    url: (r.URL ?? '').trim(),
  }));

  return { source: 'cpsc-saferproducts-recalls', data: records };
}
