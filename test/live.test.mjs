import assert from 'node:assert/strict';

const BASE_URL = (process.env.BASE_URL || 'https://us-legal-intel-api.usb2bintel.workers.dev').replace(/\/$/, '');

async function run() {
  console.log(`Testing ${BASE_URL}`);

  // 1. Health
  const healthRes = await fetch(`${BASE_URL}/health`);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.ok, true);
  assert.equal(health.version, '1.0.0');
  assert.equal(health.endpoints.length, 5);
  console.log('PASS: Health (v1.0.0, 5 endpoints)');

  // 2. Docs page
  const docsRes = await fetch(`${BASE_URL}/docs`);
  assert.equal(docsRes.status, 200);
  const docsHtml = await docsRes.text();
  assert.ok(docsHtml.includes('Try It Live Explorer'), 'Missing Try It Live Explorer');
  assert.ok(docsHtml.includes('Connect via MCP'), 'Missing MCP copy section');
  console.log('PASS: /docs Try It Live explorer + MCP copy snippets');

  // 3. OpenAPI 3.1
  const oaRes = await fetch(`${BASE_URL}/openapi.json`);
  assert.equal(oaRes.status, 200);
  const oa = await oaRes.json();
  assert.equal(oa.openapi, '3.1.0');
  assert.equal(oa.info.version, '1.0.0');
  assert.ok(Object.keys(oa.paths).length >= 6);
  console.log('PASS: OpenAPI 3.1.0');

  // 4. MCP Server Card
  const cardRes = await fetch(`${BASE_URL}/.well-known/mcp/server-card.json`);
  assert.equal(cardRes.status, 200);
  const card = await cardRes.json();
  assert.equal(card.tools.length, 5);
  console.log('PASS: /.well-known/mcp/server-card.json (5 tools)');

  // 5. MCP initialize + tools/list
  const initRes = await fetch(`${BASE_URL}/mcp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }),
  });
  assert.equal(initRes.status, 200);
  const initJson = await initRes.json();
  assert.equal(initJson.result.serverInfo.name, 'us-legal-intel-api');
  console.log('PASS: MCP initialize');

  const listRes = await fetch(`${BASE_URL}/mcp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }),
  });
  assert.equal(listRes.status, 200);
  const listJson = await listRes.json();
  assert.equal(listJson.result.tools.length, 5);
  console.log('PASS: MCP tools/list (5 tools:', listJson.result.tools.map((t) => t.name).join(', '), ')');

  // 6. Endpoint 1: DOJ Press Releases (+ Edge Cache HIT verification!)
  const cacheBust = Date.now();
  const dojUrl = `${BASE_URL}/v1/doj/press-releases?q=fraud&limit=3&_cb=${cacheBust}`;
  const dojRes1 = await fetch(dojUrl);
  assert.equal(dojRes1.status, 200);
  const doj1 = await dojRes1.json();
  assert.equal(doj1.ok, true);
  assert.equal(doj1.source, 'us-doj-press-releases');
  assert.ok(doj1.count >= 1, 'Expected DOJ results');
  console.log(`PASS: DOJ Press Releases (${doj1.count}) | X-Cache: ${dojRes1.headers.get('X-Cache')} | sample: ${doj1.data[0].title.slice(0, 70)}`);

  // Second identical request should HIT Cloudflare edge cache
  const dojRes2 = await fetch(dojUrl);
  assert.equal(dojRes2.status, 200);
  const cacheHeader2 = dojRes2.headers.get('X-Cache');
  assert.equal(cacheHeader2, 'HIT', `Expected X-Cache: HIT on 2nd request, got ${cacheHeader2}`);
  console.log(`PASS: Cloudflare Edge Cache HIT verified (X-Cache: ${cacheHeader2})`);

  // 7. Endpoint 2: CFPB Complaints
  const cfpbRes = await fetch(`${BASE_URL}/v1/cfpb/complaints?q=fraud&state=FL&limit=3`);
  assert.equal(cfpbRes.status, 200);
  const cfpb = await cfpbRes.json();
  assert.equal(cfpb.ok, true);
  assert.equal(cfpb.source, 'cfpb-consumer-complaints');
  assert.ok(cfpb.count >= 1, 'Expected CFPB complaints');
  console.log(`PASS: CFPB Complaints (${cfpb.count}) | sample: ${cfpb.data[0].company} (${cfpb.data[0].product})`);

  // 8. Endpoint 3: CPSC Recalls
  const cpscRes = await fetch(`${BASE_URL}/v1/cpsc/recalls?q=battery&limit=3`);
  assert.equal(cpscRes.status, 200);
  const cpsc = await cpscRes.json();
  assert.equal(cpsc.ok, true);
  assert.equal(cpsc.source, 'cpsc-saferproducts-recalls');
  assert.ok(cpsc.count >= 1, 'Expected CPSC recalls');
  console.log(`PASS: CPSC Recalls (${cpsc.count}) | sample: ${cpsc.data[0].title.slice(0, 70)}`);

  // 9. Endpoint 4: Federal Register Rules
  const frRes = await fetch(`${BASE_URL}/v1/federal-register/rules?type=RULE&limit=3`);
  assert.equal(frRes.status, 200);
  const fr = await frRes.json();
  assert.equal(fr.ok, true);
  assert.equal(fr.source, 'federal-register-rules');
  assert.ok(fr.count >= 1, 'Expected Federal Register rules');
  console.log(`PASS: Federal Register Rules (${fr.count}) | sample: ${fr.data[0].title.slice(0, 70)}`);

  // 10. Endpoint 5: openFDA Enforcement
  const fdaRes = await fetch(`${BASE_URL}/v1/fda/enforcement?category=device&limit=3`);
  assert.equal(fdaRes.status, 200);
  const fda = await fdaRes.json();
  assert.equal(fda.ok, true);
  assert.equal(fda.source, 'openfda-device-enforcement');
  assert.ok(fda.count >= 1, 'Expected openFDA enforcement records');
  console.log(`PASS: openFDA Enforcement (${fda.count}) | sample: ${fda.data[0].recallingFirm} (${fda.data[0].classification})`);

  // 11. MCP tools/call live test
  const mcpCallRes = await fetch(`${BASE_URL}/mcp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: 'search_doj_enforcement', arguments: { q: 'antitrust', limit: 2 } },
    }),
  });
  assert.equal(mcpCallRes.status, 200);
  const mcpCall = await mcpCallRes.json();
  const parsed = JSON.parse(mcpCall.result.content[0].text);
  assert.equal(parsed.source, 'us-doj-press-releases');
  assert.ok(parsed.data.length >= 1);
  console.log(`PASS: MCP tools/call search_doj_enforcement -> ${parsed.data.length} records`);

  // 12. Validation error test
  const badRes = await fetch(`${BASE_URL}/v1/fda/enforcement?category=invalid`);
  assert.equal(badRes.status, 400);
  console.log('PASS: Invalid category rejected with 400');

  console.log('\nAll 13 live checks passed.');
}

run().catch((err) => {
  console.error('FAIL:', err);
  process.exit(1);
});
