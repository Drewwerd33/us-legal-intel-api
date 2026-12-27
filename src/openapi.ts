export function buildOpenApiSpec(origin: string) {
  return {
    openapi: '3.1.0',
    info: {
      title: 'US Legal, Regulatory & Enforcement Intel API',
      version: '1.0.0',
      description:
        'Live, zero-key REST & Streamable HTTP MCP API for US legal, compliance, regulatory, and enforcement intelligence: DOJ press releases, CFPB consumer complaints, CPSC product liability recalls, Federal Register rules, and openFDA enforcement actions.',
      license: { name: 'MIT', url: 'https://opensource.org/licenses/MIT' },
    },
    servers: [{ url: origin, description: 'Cloudflare Workers Edge' }],
    paths: {
      '/health': {
        get: {
          operationId: 'getHealth',
          summary: 'Service health check',
          tags: ['Meta'],
          responses: { '200': { description: 'Service status' } },
        },
      },
      '/v1/doj/press-releases': {
        get: {
          operationId: 'searchDojEnforcement',
          summary: 'Search US DOJ press releases & federal enforcement actions',
          tags: ['Enforcement'],
          parameters: [
            { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Keyword in title (e.g., fraud, antitrust)' },
            { name: 'component', in: 'query', schema: { type: 'string' }, description: 'DOJ division or USAO office filter' },
            { name: 'topic', in: 'query', schema: { type: 'string' }, description: 'Topic filter' },
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 10 } },
          ],
          responses: { '200': { description: 'Normalized DOJ enforcement press releases' } },
        },
      },
      '/v1/cfpb/complaints': {
        get: {
          operationId: 'searchCfpbComplaints',
          summary: 'Search CFPB consumer financial complaints',
          tags: ['Financial Compliance'],
          parameters: [
            { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Full-text search term' },
            { name: 'company', in: 'query', schema: { type: 'string' }, description: 'Company name' },
            { name: 'product', in: 'query', schema: { type: 'string' }, description: 'Financial product' },
            { name: 'state', in: 'query', schema: { type: 'string' }, description: '2-letter US state' },
            { name: 'startDate', in: 'query', schema: { type: 'string', format: 'date' } },
            { name: 'endDate', in: 'query', schema: { type: 'string', format: 'date' } },
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 10 } },
          ],
          responses: { '200': { description: 'Normalized CFPB consumer complaints' } },
        },
      },
      '/v1/cpsc/recalls': {
        get: {
          operationId: 'searchCpscRecalls',
          summary: 'Search CPSC SaferProducts consumer safety & product liability recalls',
          tags: ['Product Liability'],
          parameters: [
            { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Keyword in recall title' },
            { name: 'product', in: 'query', schema: { type: 'string' }, description: 'Product name' },
            { name: 'startDate', in: 'query', schema: { type: 'string', format: 'date' } },
            { name: 'endDate', in: 'query', schema: { type: 'string', format: 'date' } },
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 10 } },
          ],
          responses: { '200': { description: 'Normalized CPSC recalls' } },
        },
      },
      '/v1/federal-register/rules': {
        get: {
          operationId: 'searchFederalRegisterRules',
          summary: 'Search Federal Register final rules, proposed rules & agency notices',
          tags: ['Regulatory'],
          parameters: [
            { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Search query' },
            { name: 'type', in: 'query', schema: { type: 'string', enum: ['RULE', 'PRORULE', 'NOTICE', 'PRESDOCU'], default: 'RULE' } },
            { name: 'agency', in: 'query', schema: { type: 'string' }, description: 'Agency slug' },
            { name: 'significant', in: 'query', schema: { type: 'boolean' } },
            { name: 'startDate', in: 'query', schema: { type: 'string', format: 'date' } },
            { name: 'endDate', in: 'query', schema: { type: 'string', format: 'date' } },
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 10 } },
          ],
          responses: { '200': { description: 'Normalized Federal Register rules' } },
        },
      },
      '/v1/fda/enforcement': {
        get: {
          operationId: 'searchFdaEnforcement',
          summary: 'Search openFDA drug, device & food regulatory enforcement actions',
          tags: ['Regulatory'],
          parameters: [
            { name: 'category', in: 'query', schema: { type: 'string', enum: ['drug', 'device', 'food'], default: 'drug' } },
            { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Firm, product, or reason keyword' },
            { name: 'classification', in: 'query', schema: { type: 'string', enum: ['Class I', 'Class II', 'Class III'] } },
            { name: 'state', in: 'query', schema: { type: 'string' } },
            { name: 'status', in: 'query', schema: { type: 'string' } },
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 10 } },
          ],
          responses: { '200': { description: 'Normalized FDA enforcement actions' } },
        },
      },
    },
  };
}
