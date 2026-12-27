const ENDPOINTS = [
  {
    id: 'doj',
    method: 'GET',
    path: '/v1/doj/press-releases',
    label: 'DOJ Enforcement',
    example: '/v1/doj/press-releases?q=fraud&limit=3',
    desc: 'US Department of Justice indictments, guilty pleas, antitrust, FCPA & fraud enforcement releases.',
  },
  {
    id: 'cfpb',
    method: 'GET',
    path: '/v1/cfpb/complaints',
    label: 'CFPB Complaints',
    example: '/v1/cfpb/complaints?q=fraud&state=FL&limit=3',
    desc: 'Consumer Financial Protection Bureau complaints by company, product, state, and timeliness.',
  },
  {
    id: 'cpsc',
    method: 'GET',
    path: '/v1/cpsc/recalls',
    label: 'CPSC Recalls',
    example: '/v1/cpsc/recalls?q=battery&limit=3',
    desc: 'Consumer Product Safety Commission product liability recalls, hazards, injuries & remedies.',
  },
  {
    id: 'fedreg',
    method: 'GET',
    path: '/v1/federal-register/rules',
    label: 'Federal Register Rules',
    example: '/v1/federal-register/rules?type=RULE&limit=3',
    desc: 'Final rules, proposed rules, CFR citations, docket IDs & effective dates from the Federal Register.',
  },
  {
    id: 'fda',
    method: 'GET',
    path: '/v1/fda/enforcement',
    label: 'openFDA Enforcement',
    example: '/v1/fda/enforcement?category=device&classification=Class+I&limit=3',
    desc: 'FDA Class I/II/III regulatory enforcement reports across drugs, medical devices, and food.',
  },
];

export function renderLandingHtml(origin: string): string {
  const mcpUrl = `${origin}/mcp`;
  const claudeCfg = JSON.stringify({ mcpServers: { 'us-legal-intel': { command: 'npx', args: ['-y', 'mcp-remote', mcpUrl] } } }, null, 2);
  const cursorCfg = JSON.stringify({ mcpServers: { 'us-legal-intel': { url: mcpUrl } } }, null, 2);
  const curlMcp = `curl -s -X POST ${mcpUrl} -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'`;

  const cardsHtml = ENDPOINTS.map(
    (ep) => `
    <div class="card">
      <div class="card-head">
        <span class="badge">${ep.method}</span>
        <code>${ep.path}</code>
        <button class="try-btn" data-url="${ep.example}">Try Live</button>
      </div>
      <p>${ep.desc}</p>
      <div class="example">Example: <code>${ep.example}</code></div>
    </div>`,
  ).join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>US Legal & Regulatory Intel API — REST & MCP</title>
  <style>
    :root { --bg:#0b1020; --card:#131a2e; --border:#243052; --text:#e6ecff; --muted:#94a3c8; --accent:#60a5fa; --green:#34d399; }
    * { box-sizing:border-box; }
    body { margin:0; font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif; background:var(--bg); color:var(--text); line-height:1.5; }
    .wrap { max-width:1020px; margin:0 auto; padding:32px 20px 64px; }
    h1 { margin:0 0 8px; font-size:2rem; }
    .sub { color:var(--muted); margin:0 0 20px; }
    .pills { display:flex; flex-wrap:wrap; gap:10px; margin-bottom:28px; }
    .pill { background:#182342; border:1px solid var(--border); padding:6px 12px; border-radius:999px; font-size:0.85rem; color:var(--text); text-decoration:none; }
    .pill:hover { border-color:var(--accent); }
    .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(300px,1fr)); gap:16px; margin-bottom:28px; }
    .card { background:var(--card); border:1px solid var(--border); border-radius:12px; padding:16px; }
    .card-head { display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px; }
    .badge { background:#1e3a5f; color:var(--accent); font-weight:700; font-size:0.75rem; padding:2px 8px; border-radius:6px; }
    .card p { margin:0 0 8px; color:var(--muted); font-size:0.92rem; }
    .example { font-size:0.82rem; color:var(--muted); word-break:break-all; }
    button { background:var(--accent); color:#071124; border:none; border-radius:8px; padding:6px 12px; font-weight:600; cursor:pointer; font-size:0.85rem; }
    button:hover { opacity:0.9; }
    .try-btn { margin-left:auto; }
    .panel { background:var(--card); border:1px solid var(--border); border-radius:12px; padding:18px; margin-bottom:24px; }
    .row { display:flex; gap:10px; margin-bottom:12px; }
    input { flex:1; background:#0b1226; color:var(--text); border:1px solid var(--border); border-radius:8px; padding:10px 12px; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:0.9rem; }
    pre { background:#080d1c; border:1px solid var(--border); border-radius:10px; padding:14px; overflow:auto; max-height:380px; font-size:0.84rem; color:#cfe0ff; }
    .tabs { display:flex; gap:8px; margin-bottom:10px; flex-wrap:wrap; }
    .tab { background:#182342; color:var(--text); border:1px solid var(--border); }
    .tab.active { background:var(--accent); color:#071124; border-color:var(--accent); }
    .meta { font-size:0.85rem; color:var(--green); margin-bottom:8px; min-height:20px; }
    footer { margin-top:32px; color:var(--muted); font-size:0.85rem; border-top:1px solid var(--border); padding-top:16px; }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>US Legal, Regulatory &amp; Enforcement Intel API</h1>
    <p class="sub">5 live zero-key REST endpoints + 5 Streamable HTTP MCP tools on Cloudflare Edge (300s edge caching).</p>
    <div class="pills">
      <a class="pill" href="/openapi.json">OpenAPI 3.1 JSON</a>
      <a class="pill" href="/mcp">MCP Endpoint (/mcp)</a>
      <a class="pill" href="/.well-known/mcp/server-card.json">MCP Server Card</a>
      <a class="pill" href="/health">Health Check</a>
    </div>

    <div class="grid">${cardsHtml}</div>

    <div class="panel">
      <h2 style="margin-top:0">Try It Live Explorer</h2>
      <div class="row">
        <input id="reqPath" value="/v1/doj/press-releases?q=fraud&limit=3" />
        <button id="runBtn">Run Request</button>
      </div>
      <div class="meta" id="statusLine">Click any "Try Live" button or Run Request to query live federal APIs.</div>
      <pre id="output">{}</pre>
    </div>

    <div class="panel">
      <h2 style="margin-top:0">Connect via MCP (Streamable HTTP)</h2>
      <div class="tabs">
        <button class="tab active" data-tab="cursor">Cursor</button>
        <button class="tab" data-tab="claude">Claude Desktop</button>
        <button class="tab" data-tab="http">HTTP / curl</button>
        <button id="copyMcpBtn" style="margin-left:auto">Copy Snippet</button>
      </div>
      <pre id="mcpSnippet"></pre>
    </div>

    <footer>Data sources: US DOJ, CFPB, CPSC SaferProducts, Federal Register, and openFDA. Not affiliated with any US government agency. v1.0.0</footer>
  </div>

  <script>
    const SNIPPETS = {
      cursor: ${JSON.stringify(cursorCfg)},
      claude: ${JSON.stringify(claudeCfg)},
      http: ${JSON.stringify(curlMcp)},
    };
    let activeTab = 'cursor';
    const mcpPre = document.getElementById('mcpSnippet');
    const renderTab = () => { mcpPre.textContent = SNIPPETS[activeTab]; };
    renderTab();

    document.querySelectorAll('.tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeTab = btn.dataset.tab;
        renderTab();
      });
    });

    document.getElementById('copyMcpBtn').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(SNIPPETS[activeTab]);
        document.getElementById('copyMcpBtn').textContent = 'Copied!';
        setTimeout(() => (document.getElementById('copyMcpBtn').textContent = 'Copy Snippet'), 1500);
      } catch {}
    });

    const input = document.getElementById('reqPath');
    const out = document.getElementById('output');
    const statusLine = document.getElementById('statusLine');

    async function runQuery(path) {
      input.value = path;
      statusLine.textContent = 'Fetching ' + path + ' ...';
      const t0 = performance.now();
      try {
        const res = await fetch(path);
        const ms = Math.round(performance.now() - t0);
        const cache = res.headers.get('X-Cache') || 'N/A';
        const data = await res.json();
        statusLine.textContent = 'HTTP ' + res.status + ' • ' + ms + ' ms • X-Cache: ' + cache + ' • count: ' + (data.count ?? 'n/a');
        out.textContent = JSON.stringify(data, null, 2);
      } catch (err) {
        statusLine.textContent = 'Request failed: ' + err;
      }
    }

    document.getElementById('runBtn').addEventListener('click', () => runQuery(input.value));
    document.querySelectorAll('.try-btn').forEach((b) => b.addEventListener('click', () => runQuery(b.dataset.url)));
  </script>
</body>
</html>`;
}
