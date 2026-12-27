import { ApiError, Env, FederalRegisterRuleRecord, HandlerResult } from '../types';
import { clampLimit, fetchWithRetry } from '../utils/http';

export interface FederalRegisterRulesParams {
  q?: string;
  type?: string;
  agency?: string;
  significant?: boolean | string;
  startDate?: string;
  endDate?: string;
  limit?: number | string;
}

const VALID_TYPES = new Set(['RULE', 'PRORULE', 'NOTICE', 'PRESDOCU']);

interface FedRegDoc {
  document_number?: string;
  title?: string;
  type?: string;
  publication_date?: string;
  effective_on?: string | null;
  comments_close_on?: string | null;
  agencies?: Array<{ name?: string; raw_name?: string }>;
  abstract?: string | null;
  citation?: string | null;
  docket_ids?: string[];
  cfr_references?: Array<{ title?: number; part?: number }>;
  significant?: boolean | null;
  html_url?: string;
  pdf_url?: string | null;
}

interface FedRegResponse {
  results?: FedRegDoc[];
}

export async function handleFederalRegisterRules(
  params: FederalRegisterRulesParams,
  env: Env,
): Promise<HandlerResult<FederalRegisterRuleRecord>> {
  const limit = clampLimit(params.limit, 10, 50);
  const typeRaw = (params.type ?? 'RULE').trim().toUpperCase();
  if (typeRaw && !VALID_TYPES.has(typeRaw)) {
    throw new ApiError(`Invalid type "${params.type}". Expected one of: RULE, PRORULE, NOTICE, PRESDOCU`, 400);
  }

  const sp = new URLSearchParams({
    per_page: String(limit),
    order: 'newest',
  });
  if (typeRaw) sp.append('conditions[type][]', typeRaw);
  if (params.q?.trim()) sp.set('conditions[term]', params.q.trim());
  if (params.agency?.trim()) sp.append('conditions[agencies][]', params.agency.trim().toLowerCase());
  if (params.startDate?.trim()) sp.set('conditions[publication_date][gte]', params.startDate.trim());
  if (params.endDate?.trim()) sp.set('conditions[publication_date][lte]', params.endDate.trim());
  if (params.significant !== undefined && params.significant !== '') {
    const sig = String(params.significant).toLowerCase();
    if (sig === 'true' || sig === '1') sp.set('conditions[significant]', '1');
    else if (sig === 'false' || sig === '0') sp.set('conditions[significant]', '0');
  }

  const url = `https://www.federalregister.gov/api/v1/documents.json?${sp.toString()}`;
  const res = await fetchWithRetry(url, {}, { userAgent: env.USER_AGENT, accept: 'application/json', timeoutMs: 15_000, retries: 1 });
  const json = (await res.json()) as FedRegResponse;
  const docs = Array.isArray(json.results) ? json.results : [];

  const records: FederalRegisterRuleRecord[] = docs.map((d) => ({
    documentNumber: (d.document_number ?? '').trim(),
    title: (d.title ?? '').trim(),
    type: (d.type ?? '').trim(),
    publicationDate: (d.publication_date ?? '').trim(),
    effectiveOn: d.effective_on?.trim() || null,
    commentsCloseOn: d.comments_close_on?.trim() || null,
    agencies: (d.agencies ?? []).map((a) => (a.name ?? a.raw_name ?? '').trim()).filter(Boolean),
    abstract: d.abstract?.trim() || null,
    citation: d.citation?.trim() || null,
    docketIds: Array.isArray(d.docket_ids) ? d.docket_ids.filter(Boolean) : [],
    cfrReferences: (d.cfr_references ?? [])
      .map((c) => (c.title && c.part ? `${c.title} CFR ${c.part}` : ''))
      .filter(Boolean),
    significant: typeof d.significant === 'boolean' ? d.significant : null,
    htmlUrl: (d.html_url ?? '').trim(),
    pdfUrl: d.pdf_url?.trim() || null,
  }));

  return { source: 'federal-register-rules', data: records };
}
