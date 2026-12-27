import { ApiError, Env } from './types';
import { DojPressReleasesParams, handleDojPressReleases } from './handlers/dojPressReleases';
import { CfpbComplaintsParams, handleCfpbComplaints } from './handlers/cfpbComplaints';
import { CpscRecallsParams, handleCpscRecalls } from './handlers/cpscRecalls';
import { FederalRegisterRulesParams, handleFederalRegisterRules } from './handlers/federalRegisterRules';
import { FdaEnforcementParams, handleFdaEnforcement } from './handlers/fdaEnforcement';

export const MCP_PROTOCOL_VERSION = '2025-03-26';
export const MCP_SERVER_NAME = 'us-legal-intel-api';
export const MCP_SERVER_VERSION = '1.0.0';

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

const MCP_TOOLS = [
  {
    name: 'search_doj_enforcement',
    description:
      'Search US Department of Justice (DOJ) press releases and federal enforcement actions (indictments, guilty pleas, antitrust, FCPA, fraud settlements) with component and topic filters.',
    inputSchema: {
      type: 'object',
      properties: {
        q: { type: 'string', description: 'Keyword search on press release title (e.g., fraud, antitrust, FCPA, healthcare)' },
        component: { type: 'string', description: 'Filter by DOJ component or USAO office (e.g., Antitrust, Criminal, Southern District of New York)' },
        topic: { type: 'string', description: 'Filter by topic (e.g., Financial Fraud, Antitrust, Cybercrime)' },
        limit: { type: 'integer', minimum: 1, maximum: 50, default: 10, description: 'Max records (1-50)' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'search_cfpb_complaints',
    description:
      'Search US Consumer Financial Protection Bureau (CFPB) consumer financial complaints by keyword, company, product, state, and date range for compliance, risk, and class-action intelligence.',
    inputSchema: {
      type: 'object',
      properties: {
        q: { type: 'string', description: 'Full-text search term (e.g., fraud, unauthorized, overdraft)' },
        company: { type: 'string', description: 'Company name filter (e.g., JPMORGAN CHASE & CO., EQUIFAX, INC.)' },
        product: { type: 'string', description: 'Product filter (e.g., Credit card, Mortgage, Debt collection)' },
        state: { type: 'string', description: 'Two-letter US state code (e.g., FL, NY, CA)' },
        startDate: { type: 'string', description: 'Minimum date received YYYY-MM-DD' },
        endDate: { type: 'string', description: 'Maximum date received YYYY-MM-DD' },
        limit: { type: 'integer', minimum: 1, maximum: 50, default: 10, description: 'Max records (1-50)' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'search_cpsc_recalls',
    description:
      'Search US Consumer Product Safety Commission (CPSC) SaferProducts.gov recalls by keyword, product name, and date range for product liability, hazard, and injury intelligence.',
    inputSchema: {
      type: 'object',
      properties: {
        q: { type: 'string', description: 'Keyword in recall title (e.g., battery, lithium, fire, crib)' },
        product: { type: 'string', description: 'Product name filter' },
        startDate: { type: 'string', description: 'Start recall date YYYY-MM-DD (default: 1 year ago)' },
        endDate: { type: 'string', description: 'End recall date YYYY-MM-DD' },
        limit: { type: 'integer', minimum: 1, maximum: 50, default: 10, description: 'Max records (1-50)' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'search_federal_register_rules',
    description:
      'Search US Federal Register final rules, proposed rules, agency enforcement notices, and presidential documents by keyword, document type, agency slug, and significance.',
    inputSchema: {
      type: 'object',
      properties: {
        q: { type: 'string', description: 'Full-text query (e.g., cybersecurity, antitrust, environmental)' },
        type: { type: 'string', enum: ['RULE', 'PRORULE', 'NOTICE', 'PRESDOCU'], default: 'RULE', description: 'Document type' },
        agency: { type: 'string', description: 'Federal Register agency slug (e.g., securities-and-exchange-commission, federal-trade-commission)' },
        significant: { type: 'boolean', description: 'Filter to economically significant rules (true/false)' },
        startDate: { type: 'string', description: 'Publication start date YYYY-MM-DD' },
        endDate: { type: 'string', description: 'Publication end date YYYY-MM-DD' },
        limit: { type: 'integer', minimum: 1, maximum: 50, default: 10, description: 'Max records (1-50)' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'search_fda_enforcement',
    description:
      'Search openFDA regulatory enforcement reports (drug, device, and food recalls) with Class I/II/III severity, recalling firm, reason for recall, voluntary/mandated status, and state.',
    inputSchema: {
      type: 'object',
      properties: {
        category: { type: 'string', enum: ['drug', 'device', 'food'], default: 'drug', description: 'FDA enforcement category' },
        q: { type: 'string', description: 'Search firm, product description, or reason for recall' },
        classification: { type: 'string', enum: ['Class I', 'Class II', 'Class III'], description: 'FDA recall severity class' },
        state: { type: 'string', description: 'Two-letter US state code (e.g., CA, NJ, FL)' },
        status: { type: 'string', description: 'Recall status (Ongoing, Completed, Terminated)' },
        limit: { type: 'integer', minimum: 1, maximum: 50, default: 10, description: 'Max records (1-50)' },
      },
      additionalProperties: false,
    },
  },
];

function asStr(v: unknown): string | undefined {
  return typeof v === 'string' && v.trim() ? v.trim() : undefined;
}

function asStrOrNum(v: unknown): string | number | undefined {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim()) return v.trim();
  return undefined;
}

function asStrOrBool(v: unknown): string | boolean | undefined {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'string' && v.trim()) return v.trim();
  return undefined;
}

async function dispatchTool(name: string, args: Record<string, unknown>, env: Env): Promise<unknown> {
  switch (name) {
    case 'search_doj_enforcement': {
      const p: DojPressReleasesParams = {
        q: asStr(args.q),
        component: asStr(args.component),
        topic: asStr(args.topic),
        limit: asStrOrNum(args.limit),
      };
      return handleDojPressReleases(p, env);
    }
    case 'search_cfpb_complaints': {
      const p: CfpbComplaintsParams = {
        q: asStr(args.q),
        company: asStr(args.company),
        product: asStr(args.product),
        state: asStr(args.state),
        startDate: asStr(args.startDate),
        endDate: asStr(args.endDate),
        limit: asStrOrNum(args.limit),
      };
      return handleCfpbComplaints(p, env);
    }
    case 'search_cpsc_recalls': {
      const p: CpscRecallsParams = {
        q: asStr(args.q),
        product: asStr(args.product),
        startDate: asStr(args.startDate),
        endDate: asStr(args.endDate),
        limit: asStrOrNum(args.limit),
      };
      return handleCpscRecalls(p, env);
    }
    case 'search_federal_register_rules': {
      const p: FederalRegisterRulesParams = {
        q: asStr(args.q),
        type: asStr(args.type),
        agency: asStr(args.agency),
        significant: asStrOrBool(args.significant),
        startDate: asStr(args.startDate),
        endDate: asStr(args.endDate),
        limit: asStrOrNum(args.limit),
      };
      return handleFederalRegisterRules(p, env);
    }
    case 'search_fda_enforcement': {
      const p: FdaEnforcementParams = {
        category: asStr(args.category),
        q: asStr(args.q),
        classification: asStr(args.classification),
        state: asStr(args.state),
        status: asStr(args.status),
        limit: asStrOrNum(args.limit),
      };
      return handleFdaEnforcement(p, env);
    }
    default:
      throw new ApiError(`Unknown MCP tool: ${name}`, 404);
  }
}

export function buildServerCard(origin: string) {
  return {
    serverInfo: {
      name: MCP_SERVER_NAME,
      version: MCP_SERVER_VERSION,
      title: 'US Legal, Regulatory & Enforcement Intelligence MCP Server',
      description:
        'Live US DOJ enforcement press releases, CFPB consumer complaints, CPSC product liability recalls, Federal Register rules, and openFDA enforcement actions.',
      websiteUrl: `${origin}/docs`,
    },
    protocolVersion: MCP_PROTOCOL_VERSION,
    transport: {
      type: 'streamable-http',
      endpoint: `${origin}/mcp`,
    },
    capabilities: {
      tools: { listChanged: false },
    },
    tools: MCP_TOOLS.map((t) => ({ name: t.name, description: t.description })),
  };
}

export async function handleMcpRequest(request: Request, env: Env, corsHeaders: Record<string, string>): Promise<Response> {
  const origin = new URL(request.url).origin;

  if (request.method === 'GET') {
    return new Response(
      JSON.stringify(
        {
          name: MCP_SERVER_NAME,
          version: MCP_SERVER_VERSION,
          protocolVersion: MCP_PROTOCOL_VERSION,
          transport: 'streamable-http',
          endpoint: `${origin}/mcp`,
          tools: MCP_TOOLS.map((t) => t.name),
          hint: 'Send JSON-RPC 2.0 POST requests (initialize, tools/list, tools/call) to this endpoint.',
        },
        null,
        2,
      ),
      { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders } },
    );
  }

  let body: JsonRpcRequest;
  try {
    body = (await request.json()) as JsonRpcRequest;
  } catch {
    return new Response(
      JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error: invalid JSON' } }),
      { status: 400, headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders } },
    );
  }

  // A JSON body of `null`, an array, or a primitive parses fine but is not a JSON-RPC request object.
  // Reject it with -32600 instead of dereferencing it (which threw and surfaced as a Cloudflare 1101 / HTTP 500).
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return new Response(
      JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request: body must be a single JSON-RPC request object' } }),
      { status: 400, headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders } },
    );
  }

  const id = body.id ?? null;
  const method = body.method ?? '';

  const reply = (payload: unknown, status = 200) =>
    new Response(JSON.stringify(payload), {
      status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'MCP-Protocol-Version': MCP_PROTOCOL_VERSION,
        ...corsHeaders,
      },
    });

  if (method === 'notifications/initialized') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (method === 'ping') {
    return reply({ jsonrpc: '2.0', id, result: {} });
  }

  if (method === 'initialize') {
    return reply({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: MCP_PROTOCOL_VERSION,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: MCP_SERVER_NAME, version: MCP_SERVER_VERSION },
      },
    });
  }

  if (method === 'tools/list') {
    return reply({ jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } });
  }

  if (method === 'tools/call') {
    const params = body.params ?? {};
    const toolName = typeof params.name === 'string' ? params.name : '';
    const toolArgs = (params.arguments && typeof params.arguments === 'object' ? params.arguments : {}) as Record<string, unknown>;
    if (!toolName) {
      return reply({ jsonrpc: '2.0', id, error: { code: -32602, message: 'Missing params.name' } }, 400);
    }
    try {
      const result = await dispatchTool(toolName, toolArgs, env);
      return reply({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(result) }],
          isError: false,
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return reply({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify({ error: msg }) }],
          isError: true,
        },
      });
    }
  }

  return reply({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } }, 404);
}
