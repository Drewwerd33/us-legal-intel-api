import { CfpbComplaintRecord, Env, HandlerResult } from '../types';
import { clampLimit, fetchWithRetry } from '../utils/http';

export interface CfpbComplaintsParams {
  q?: string;
  company?: string;
  product?: string;
  state?: string;
  startDate?: string;
  endDate?: string;
  limit?: number | string;
}

interface CfpbSource {
  complaint_id?: string;
  date_received?: string;
  date_sent_to_company?: string;
  company?: string;
  product?: string;
  sub_product?: string;
  issue?: string;
  sub_issue?: string;
  state?: string;
  zip_code?: string;
  submitted_via?: string;
  company_response?: string;
  company_public_response?: string | null;
  timely?: string;
  consumer_disputed?: string;
  has_narrative?: boolean;
  complaint_what_happened?: string;
}

interface CfpbResponse {
  hits?: {
    hits?: Array<{ _source?: CfpbSource }>;
  };
}

function yesNoToBool(v: string | undefined): boolean | null {
  if (!v) return null;
  const low = v.trim().toLowerCase();
  if (low === 'yes') return true;
  if (low === 'no') return false;
  return null;
}

export async function handleCfpbComplaints(
  params: CfpbComplaintsParams,
  env: Env,
): Promise<HandlerResult<CfpbComplaintRecord>> {
  const limit = clampLimit(params.limit, 10, 50);
  const sp = new URLSearchParams({
    size: String(limit),
    sort: 'created_date_desc',
    no_aggs: 'true',
  });

  if (params.q?.trim()) sp.set('search_term', params.q.trim());
  if (params.company?.trim()) sp.set('company', params.company.trim());
  if (params.product?.trim()) sp.set('product', params.product.trim());
  if (params.state?.trim()) sp.set('state', params.state.trim().toUpperCase());
  if (params.startDate?.trim()) sp.set('date_received_min', params.startDate.trim());
  if (params.endDate?.trim()) sp.set('date_received_max', params.endDate.trim());

  const url = `https://www.consumerfinance.gov/data-research/consumer-complaints/search/api/v1/?${sp.toString()}`;
  const res = await fetchWithRetry(url, {}, { userAgent: env.USER_AGENT, accept: 'application/json', timeoutMs: 18_000, retries: 1 });
  const json = (await res.json()) as CfpbResponse;
  const hits = Array.isArray(json.hits?.hits) ? json.hits!.hits! : [];

  const records: CfpbComplaintRecord[] = hits
    .map((h) => h._source)
    .filter((s): s is CfpbSource => Boolean(s && s.complaint_id))
    .map((s) => {
      const narrative = (s.complaint_what_happened ?? '').trim();
      return {
        complaintId: String(s.complaint_id),
        dateReceived: s.date_received ? s.date_received.slice(0, 10) : null,
        dateSentToCompany: s.date_sent_to_company ? s.date_sent_to_company.slice(0, 10) : null,
        company: (s.company ?? '').trim(),
        product: s.product?.trim() || null,
        subProduct: s.sub_product?.trim() || null,
        issue: s.issue?.trim() || null,
        subIssue: s.sub_issue?.trim() || null,
        state: s.state?.trim() || null,
        zipCode: s.zip_code?.trim() || null,
        submittedVia: s.submitted_via?.trim() || null,
        companyResponse: s.company_response?.trim() || null,
        companyPublicResponse: s.company_public_response?.trim() || null,
        timely: yesNoToBool(s.timely),
        consumerDisputed: yesNoToBool(s.consumer_disputed),
        hasNarrative: Boolean(s.has_narrative || narrative.length > 0),
        narrativeExcerpt: narrative ? narrative.slice(0, 400) : null,
      };
    });

  return { source: 'cfpb-consumer-complaints', data: records };
}
