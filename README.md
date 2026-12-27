# US Legal, Regulatory & Enforcement Intel API (REST + MCP)

Live, zero-API-key Cloudflare Workers REST API and Streamable HTTP MCP server providing normalized US legal, compliance, regulatory, and enforcement intelligence.

- **Live Base URL:** `https://us-legal-intel-api.usb2bintel.workers.dev`
- **Interactive Docs & Try It Live:** `https://us-legal-intel-api.usb2bintel.workers.dev/docs`
- **Streamable HTTP MCP Endpoint:** `https://us-legal-intel-api.usb2bintel.workers.dev/mcp`
- **OpenAPI 3.1 Spec:** `https://us-legal-intel-api.usb2bintel.workers.dev/openapi.json`
- **MCP Server Card:** `https://us-legal-intel-api.usb2bintel.workers.dev/.well-known/mcp/server-card.json`

## 5 Live Endpoints & Matching MCP Tools

| REST Endpoint | MCP Tool | Upstream Source |
|---|---|---|
| `GET /v1/doj/press-releases` | `search_doj_enforcement` | US Department of Justice Press Releases API |
| `GET /v1/cfpb/complaints` | `search_cfpb_complaints` | CFPB Consumer Complaints API |
| `GET /v1/cpsc/recalls` | `search_cpsc_recalls` | CPSC SaferProducts.gov Recalls API |
| `GET /v1/federal-register/rules` | `search_federal_register_rules` | US Federal Register API |
| `GET /v1/fda/enforcement` | `search_fda_enforcement` | openFDA Drug/Device/Food Enforcement API |

## Features
- **300s Cloudflare Edge Caching** (`X-Cache: HIT|MISS`)
- **Streamable HTTP MCP** (`initialize`, `tools/list`, `tools/call`)
- **Zero external npm runtime dependencies** — pure TypeScript on Cloudflare Workers
- **Production Auth Scaffold** — `RAPIDAPI_PROXY_SECRET` and `API_KEYS` ready via `wrangler secret put` (`AUTH_ENABLED="false"` by default)

## Quick MCP Setup

### Cursor
```json
{
  "mcpServers": {
    "us-legal-intel": {
      "url": "https://us-legal-intel-api.usb2bintel.workers.dev/mcp"
    }
  }
}
```

### Claude Desktop
```json
{
  "mcpServers": {
    "us-legal-intel": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://us-legal-intel-api.usb2bintel.workers.dev/mcp"]
    }
  }
}
```

## Local Development & Verification
```bash
npm install
npm run typecheck
npm run deploy
BASE_URL=https://us-legal-intel-api.usb2bintel.workers.dev npm test
```

---

## US Intel API Suite (6 Live Workers · 34 REST Endpoints & MCP Tools)

Explore the full zero-API-key portfolio at the **[US Public Data Intel Hub](https://intel-hub.usb2bintel.workers.dev)** (live status: [`/status`](https://intel-hub.usb2bintel.workers.dev/status)):

| API | Domain | Live Docs | MCP Tools | GitHub |
|---|---|---|---|---|
| **US B2B Intel** | SEC 8-K/Form D/Form 4, USASpending, SAM.gov, FDA, ClinicalTrials | [Docs](https://us-b2b-intel-api.usb2bintel.workers.dev/docs) | 9 | [Repo](https://github.com/Drewwerd33/us-b2b-intel-api) |
| **US Legal Intel** | DOJ Press Releases, CFPB, CPSC Recalls, Federal Register, openFDA | [Docs](https://us-legal-intel-api.usb2bintel.workers.dev/docs) | 5 | [Repo](https://github.com/Drewwerd33/us-legal-intel-api) |
| **US Macro Intel** | US Treasury Debt & Rates, FDIC Banks/Failures, SEC XBRL, World Bank | [Docs](https://us-macro-intel-api.usb2bintel.workers.dev/docs) | 5 | [Repo](https://github.com/Drewwerd33/us-macro-intel-api) |
| **US Science & Health Intel** | PubMed, OpenAlex/Crossref, ClinicalTrials v2, CMS NPI, bioRxiv/medRxiv | [Docs](https://us-science-health-intel-api.usb2bintel.workers.dev/docs) | 5 | [Repo](https://github.com/Drewwerd33/us-science-health-intel-api) |
| **US Dev & OSS Intel** | NIST NVD CVEs, npm, PyPI, Crates.io, Docker Hub | [Docs](https://us-dev-oss-intel-api.usb2bintel.workers.dev/docs) | 5 | [Repo](https://github.com/Drewwerd33/us-dev-oss-intel-api) |
| **US Geo & Climate Intel** | NOAA/NWS Alerts, USGS Earthquakes, OpenFEMA, Weather, Census Geocode | [Docs](https://us-geo-climate-intel-api.usb2bintel.workers.dev/docs) | 5 | [Repo](https://github.com/Drewwerd33/us-geo-climate-intel-api) |
