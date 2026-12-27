import { ApiError, ApiErrorResponse, ApiSuccessResponse, Env, HandlerResult } from './types';
import { checkAuth } from './middleware/auth';
import { handleDojPressReleases } from './handlers/dojPressReleases';
import { handleCfpbComplaints } from './handlers/cfpbComplaints';
import { handleCpscRecalls } from './handlers/cpscRecalls';
import { handleFederalRegisterRules } from './handlers/federalRegisterRules';
import { handleFdaEnforcement } from './handlers/fdaEnforcement';
import { buildOpenApiSpec } from './openapi';
import { buildServerCard, handleMcpRequest } from './mcp';
import { renderLandingHtml } from './landing';

const SERVICE_VERSION = '1.0.0';
const EDGE_CACHE_TTL_SECONDS = 300;

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-API-Key, X-RapidAPI-Key, X-RapidAPI-Proxy-Secret, MCP-Protocol-Version',
  'Access-Control-Expose-Headers': 'X-Cache, X-Latency-Ms, MCP-Protocol-Version',
};

function jsonResponse(payload: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

function errorJson(message: string, status: number): Response {
  const body: ApiErrorResponse = { ok: false, error: message, status };
  return jsonResponse(body, status);
}

function getParam(url: URL, key: string): string | undefined {
  const v = url.searchParams.get(key);
  return v !== null && v.trim() !== '' ? v.trim() : undefined;
}

async function runDataEndpoint<T>(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  handler: () => Promise<HandlerResult<T>>,
): Promise<Response> {
  const auth = checkAuth(request, env);
  if (!auth.authorized) {
    return errorJson(auth.reason ?? 'Unauthorized', 401);
  }

  const cache = caches.default;
  const cacheKey = new Request(request.url, { method: 'GET' });
  const cached = await cache.match(cacheKey);
  if (cached) {
    const hitHeaders = new Headers(cached.headers);
    hitHeaders.set('X-Cache', 'HIT');
    return new Response(cached.body, { status: cached.status, headers: hitHeaders });
  }

  const started = Date.now();
  try {
    const result = await handler();
    const latencyMs = Date.now() - started;
    const body: ApiSuccessResponse<T> = {
      ok: true,
      source: result.source,
      count: result.data.length,
      latencyMs,
      data: result.data,
    };
    const resp = jsonResponse(body, 200, {
      'Cache-Control': `public, max-age=${EDGE_CACHE_TTL_SECONDS}, s-maxage=${EDGE_CACHE_TTL_SECONDS}`,
      'X-Cache': 'MISS',
      'X-Latency-Ms': String(latencyMs),
    });
    ctx.waitUntil(cache.put(cacheKey, resp.clone()));
    return resp;
  } catch (err) {
    if (err instanceof ApiError) {
      return errorJson(err.message, err.status);
    }
    return errorJson(err instanceof Error ? err.message : 'Internal server error', 500);
  }
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const { pathname, origin } = url;

    if (pathname === '/' || pathname === '/docs') {
      return new Response(renderLandingHtml(origin), {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8', ...CORS_HEADERS },
      });
    }

    if (pathname === '/health') {
      return jsonResponse({
        ok: true,
        service: 'us-legal-intel-api',
        version: SERVICE_VERSION,
        endpoints: [
          '/v1/doj/press-releases',
          '/v1/cfpb/complaints',
          '/v1/cpsc/recalls',
          '/v1/federal-register/rules',
          '/v1/fda/enforcement',
        ],
        mcp: '/mcp',
        timestamp: new Date().toISOString(),
      });
    }

    if (pathname === '/openapi.json') {
      return jsonResponse(buildOpenApiSpec(origin), 200, { 'Cache-Control': 'public, max-age=300' });
    }

    if (pathname === '/.well-known/mcp/server-card.json') {
      return jsonResponse(buildServerCard(origin), 200, { 'Cache-Control': 'public, max-age=300' });
    }

    if (pathname === '/mcp') {
      const auth = checkAuth(request, env);
      if (!auth.authorized) {
        return errorJson(auth.reason ?? 'Unauthorized', 401);
      }
      return handleMcpRequest(request, env, CORS_HEADERS);
    }

    if (request.method !== 'GET') {
      return errorJson('Method not allowed', 405);
    }

    switch (pathname) {
      case '/v1/doj/press-releases':
        return runDataEndpoint(request, env, ctx, () =>
          handleDojPressReleases(
            {
              q: getParam(url, 'q'),
              component: getParam(url, 'component'),
              topic: getParam(url, 'topic'),
              limit: getParam(url, 'limit'),
            },
            env,
          ),
        );

      case '/v1/cfpb/complaints':
        return runDataEndpoint(request, env, ctx, () =>
          handleCfpbComplaints(
            {
              q: getParam(url, 'q'),
              company: getParam(url, 'company'),
              product: getParam(url, 'product'),
              state: getParam(url, 'state'),
              startDate: getParam(url, 'startDate'),
              endDate: getParam(url, 'endDate'),
              limit: getParam(url, 'limit'),
            },
            env,
          ),
        );

      case '/v1/cpsc/recalls':
        return runDataEndpoint(request, env, ctx, () =>
          handleCpscRecalls(
            {
              q: getParam(url, 'q'),
              product: getParam(url, 'product'),
              startDate: getParam(url, 'startDate'),
              endDate: getParam(url, 'endDate'),
              limit: getParam(url, 'limit'),
            },
            env,
          ),
        );

      case '/v1/federal-register/rules':
        return runDataEndpoint(request, env, ctx, () =>
          handleFederalRegisterRules(
            {
              q: getParam(url, 'q'),
              type: getParam(url, 'type'),
              agency: getParam(url, 'agency'),
              significant: getParam(url, 'significant'),
              startDate: getParam(url, 'startDate'),
              endDate: getParam(url, 'endDate'),
              limit: getParam(url, 'limit'),
            },
            env,
          ),
        );

      case '/v1/fda/enforcement':
        return runDataEndpoint(request, env, ctx, () =>
          handleFdaEnforcement(
            {
              category: getParam(url, 'category'),
              q: getParam(url, 'q'),
              classification: getParam(url, 'classification'),
              state: getParam(url, 'state'),
              status: getParam(url, 'status'),
              limit: getParam(url, 'limit'),
            },
            env,
          ),
        );

      default:
        return errorJson(`Route not found: ${pathname}`, 404);
    }
  },
};
