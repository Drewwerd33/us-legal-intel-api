export interface Env {
  USER_AGENT: string;
  AUTH_ENABLED: string;
  RATE_LIMIT_RPM: string;
  /** Optional secret set via `wrangler secret put RAPIDAPI_PROXY_SECRET` */
  RAPIDAPI_PROXY_SECRET?: string;
  /** Optional comma-separated list of API keys set via `wrangler secret put API_KEYS` */
  API_KEYS?: string;
}

export interface ApiSuccessResponse<T> {
  ok: true;
  source: string;
  count: number;
  latencyMs: number;
  data: T[];
}

export interface ApiErrorResponse {
  ok: false;
  error: string;
  status: number;
}

export class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export interface HandlerResult<T> {
  source: string;
  data: T[];
}

export interface DojPressReleaseRecord {
  uuid: string;
  title: string;
  date: string | null;
  number: string | null;
  components: string[];
  topics: string[];
  teaser: string;
  url: string;
}

export interface CfpbComplaintRecord {
  complaintId: string;
  dateReceived: string | null;
  dateSentToCompany: string | null;
  company: string;
  product: string | null;
  subProduct: string | null;
  issue: string | null;
  subIssue: string | null;
  state: string | null;
  zipCode: string | null;
  submittedVia: string | null;
  companyResponse: string | null;
  companyPublicResponse: string | null;
  timely: boolean | null;
  consumerDisputed: boolean | null;
  hasNarrative: boolean;
  narrativeExcerpt: string | null;
}

export interface CpscRecallRecord {
  recallId: number;
  recallNumber: string;
  recallDate: string | null;
  title: string;
  description: string;
  products: Array<{ name: string; units: string | null }>;
  hazards: string[];
  remedies: string[];
  manufacturers: string[];
  retailers: string[];
  injuries: string[];
  url: string;
}

export interface FederalRegisterRuleRecord {
  documentNumber: string;
  title: string;
  type: string;
  publicationDate: string;
  effectiveOn: string | null;
  commentsCloseOn: string | null;
  agencies: string[];
  abstract: string | null;
  citation: string | null;
  docketIds: string[];
  cfrReferences: string[];
  significant: boolean | null;
  htmlUrl: string;
  pdfUrl: string | null;
}

export type FdaEnforcementCategory = 'drug' | 'device' | 'food';

export interface FdaEnforcementRecord {
  recallNumber: string;
  eventId: string;
  category: FdaEnforcementCategory;
  classification: string | null;
  status: string | null;
  recallingFirm: string;
  city: string | null;
  state: string | null;
  country: string | null;
  productDescription: string;
  reasonForRecall: string;
  voluntaryMandated: string | null;
  distributionPattern: string | null;
  recallInitiationDate: string | null;
  reportDate: string | null;
  codeInfo: string | null;
}
