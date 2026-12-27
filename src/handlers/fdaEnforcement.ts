import { ApiError, Env, FdaEnforcementCategory, FdaEnforcementRecord, HandlerResult } from '../types';
import { clampLimit, fetchWithRetry } from '../utils/http';

export interface FdaEnforcementParams {
  category?: string;
  q?: string;
  classification?: string;
  state?: string;
  status?: string;
  limit?: number | string;
}

const VALID_CATEGORIES = new Set<FdaEnforcementCategory>(['drug', 'device', 'food']);

interface OpenFdaItem {
  recall_number?: string;
  event_id?: string;
  classification?: string;
  status?: string;
  recalling_firm?: string;
  city?: string;
  state?: string;
  country?: string;
  product_description?: string;
  reason_for_recall?: string;
  voluntary_mandated?: string;
  distribution_pattern?: string;
  recall_initiation_date?: string;
  report_date?: string;
  code_info?: string;
}

interface OpenFdaResponse {
  results?: OpenFdaItem[];
}

function fmtYmd(raw: string | undefined): string | null {
  if (!raw) return null;
  const s = raw.trim();
  if (/^\d{8}$/.test(s)) return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
  return s || null;
}

export async function handleFdaEnforcement(
  params: FdaEnforcementParams,
  env: Env,
): Promise<HandlerResult<FdaEnforcementRecord>> {
  const catRaw = (params.category ?? 'drug').trim().toLowerCase() as FdaEnforcementCategory;
  if (!VALID_CATEGORIES.has(catRaw)) {
    throw new ApiError(`Invalid category "${params.category}". Expected one of: drug, device, food`, 400);
  }
  const limit = clampLimit(params.limit, 10, 50);

  const clauses: string[] = [];
  if (params.q?.trim()) {
    const safeQ = params.q.trim().replace(/"/g, '');
    clauses.push(`(recalling_firm:"${safeQ}" OR product_description:"${safeQ}" OR reason_for_recall:"${safeQ}")`);
  }
  if (params.classification?.trim()) {
    clauses.push(`classification:"${params.classification.trim().replace(/"/g, '')}"`);
  }
  if (params.state?.trim()) {
    clauses.push(`state:"${params.state.trim().toUpperCase().replace(/"/g, '')}"`);
  }
  if (params.status?.trim()) {
    clauses.push(`status:"${params.status.trim().replace(/"/g, '')}"`);
  }

  const sp = new URLSearchParams({ limit: String(limit), sort: 'report_date:desc' });
  if (clauses.length > 0) sp.set('search', clauses.join(' AND '));

  const url = `https://api.fda.gov/${catRaw}/enforcement.json?${sp.toString()}`;
  try {
    const res = await fetchWithRetry(url, {}, { userAgent: env.USER_AGENT, accept: 'application/json', timeoutMs: 15_000, retries: 1 });
    const json = (await res.json()) as OpenFdaResponse;
    const items = Array.isArray(json.results) ? json.results : [];

    const records: FdaEnforcementRecord[] = items.map((r) => ({
      recallNumber: (r.recall_number ?? '').trim(),
      eventId: (r.event_id ?? '').trim(),
      category: catRaw,
      classification: r.classification?.trim() || null,
      status: r.status?.trim() || null,
      recallingFirm: (r.recalling_firm ?? '').trim(),
      city: r.city?.trim() || null,
      state: r.state?.trim() || null,
      country: r.country?.trim() || null,
      productDescription: (r.product_description ?? '').trim().slice(0, 500),
      reasonForRecall: (r.reason_for_recall ?? '').trim().slice(0, 500),
      voluntaryMandated: r.voluntary_mandated?.trim() || null,
      distributionPattern: r.distribution_pattern?.trim()?.slice(0, 300) || null,
      recallInitiationDate: fmtYmd(r.recall_initiation_date),
      reportDate: fmtYmd(r.report_date),
      codeInfo: r.code_info?.trim()?.slice(0, 200) || null,
    }));

    return { source: `openfda-${catRaw}-enforcement`, data: records };
  } catch (err) {
    // openFDA returns HTTP 404 when search matches 0 documents
    if (err instanceof ApiError && err.status === 404) {
      return { source: `openfda-${catRaw}-enforcement`, data: [] };
    }
    throw err;
  }
}
