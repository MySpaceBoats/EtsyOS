# External Integrations

**Analysis Date:** 2026-07-21

## APIs & External Services

**Etsy API v3:**
- Integration point: `MCP/etsy` (vendored etsy-mcp-2026-complete server)
- What it's used for: shop management, listing CRUD, inventory, receipts, payments, reviews, shipping
- SDK/Client: vendored `etsy-mcp-2026-complete` (50+ tools covering full API v3 surface)
- Auth: OAuth2 PKCE (S256), 1-hour access token expiry + rotating refresh tokens
- Environment variables: `ETSY_CLIENT_ID`, `ETSY_SHOP_ID`
- Token caching: `.etsy-tokens.json` (local file, gitignored) — **⚠️ not persisted on CI runners yet**
- Known limitation: refresh token persistence for GitHub Actions not yet solved (blocks automated routines)
- Tools included: `etsy_listing_create`, `etsy_listing_delete`, `etsy_listing_read`, `etsy_inventory_update`, `etsy_receipt_update`, and 45+ others

**Printify API:**
- Integration point: `MCP/printify` (npm package `@tsavo/printify-mcp@^0.1.1`)
- What it's used for: product CRUD, blueprint/variant browsing, image upload, print-on-demand order management
- SDK/Client: @tsavo/printify-mcp npm package (ISC license)
- Auth: Bearer token (personal access token, no expiry, no OAuth)
- Environment variables: `PRINTIFY_API_KEY`, `PRINTIFY_SHOP_ID` (optional, auto-selects first shop if unset)
- Tools included: shop management, product CRUD, image upload, catalog browsing, optional AI generation (Replicate)
- Full CRUD support (create/update/delete/publish) — **⚠️ no read-only mode, convention-based restriction until Phase 4 Quality-Agent gate**

**Higgsfield AI (Image/Video Generation):**
- Integration point: `MCP/higgsfield` (remote MCP, not local server)
- What it's used for: AI image and video generation (30+ models: Soul, Cinema Studio, Flux, Kling)
- Endpoint: `https://mcp.higgsfield.ai/mcp` (remote HTTP MCP server)
- Auth: browser login via Higgsfield account (not API key/env var)
- Environment variable: `HIGGSFIELD_API_KEY` (defined, not yet used)
- Status: Phase 3 only; remote MCP identified but not integrated into CI routines
- Known limitation: headless/service-account authentication for GitHub Actions runners not yet implemented

## Data Storage

**Databases:**
- None (no SQL/NoSQL databases)

**File Storage:**
- Cloudflare R2 (S3-compatible) — primary storage for assets
  - Connection: AWS SDK v3 compatible (S3 client via R2 endpoint)
  - Environment variables: `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`
  - Used by: `MCP/storage` (skeleton), `Asset-Manager-Agent` (skeleton), `Mockup-Generation` routine
  - Asset types: generated images, mockups, product visuals, backups

**Knowledge Storage:**
- Obsidian Markdown vault (directory-based, version-controlled in Git)
  - Location: Root of repository (`/00-Dashboard` through `/24-Archive` + `Products/`, `Knowledge/`, `Reports/`, etc.)
  - Purpose: persistent knowledge, decision logs, routine outputs, agent memory, reports
  - Access: read/write via local file system and Git commits
  - No direct API integration; accessed via file system operations

**Caching:**
- Local file caching only:
  - `.etsy-tokens.json` - Etsy refresh token cache (temporary, not persisted on CI)
  - MCP/printify cache - depends on upstream @tsavo/printify-mcp (not specified)

## Authentication & Identity

**Auth Provider:**
- Custom (multi-provider):
  - **Etsy**: OAuth2 PKCE (S256) — user initiates via `npm run authorize`, caches tokens locally
  - **Printify**: personal access token (Bearer, stateless)
  - **Higgsfield**: browser login (not CI-compatible yet)

**Implementation:**
- `MCP/etsy/scripts/authorize.ts` - interactive OAuth2 PKCE flow (one-time per Etsy account)
- `MCP/etsy/src/run.ts` - token refresh logic (60s expiry skew), passes fresh token to vendored server via env var
- No centralized auth service; each MCP/agent pair manages its own credentials

## Monitoring & Observability

**Error Tracking:**
- GitHub Actions logs (workflow runs `.github/workflows/*.yml`)
- Vault-based logging: `Logs/` directory (manually curated routine output logs, not automatic)
- No external error tracking service (Sentry, DataDog, etc.)

**Logs:**
- GitHub Actions: built-in run logs (captured in `.github/workflows/`)
- Application logs: routine logs written to `Logs/` subdirectory (by convention, not enforced)
- Vault logs: `17-Decisions/` for irreversible actions (publications, deletions, payments)

**Alerts/Notifications:**
- `MCP/notifications` (skeleton) — intended for system alerts, not yet implemented

## CI/CD & Deployment

**Hosting:**
- GitHub Actions (ephemeral, no persistent compute)
- No long-running servers; all execution via cron workflows

**CI Pipeline:**
- GitHub Actions workflows (`.github/workflows/`)
  - Health check: `health.yml` (every 30 min)
  - Hourly: `hourly.yml` (Market-Scan, Printify-Sync)
  - Daily: `daily.yml` (all main routines), `analytics.yml`, `backup.yml`, `publish.yml`
  - Weekly: `weekly.yml` (Learning, Optimization, Weekly-Review)
  - Manual: all workflows support `workflow_dispatch` (manual trigger)
  - Linting: `lint.yml` (on push)
  - Security: `security.yml` (scheduled + push)
  - Tests: `tests.yml` (on push)

**Runner Environment:**
- `ubuntu-latest` — standard GitHub Actions runner

## Environment Configuration

**Required env vars (GitHub Actions Secrets):**
- `ETSY_CLIENT_ID` - OAuth2 PKCE client ID (from developer.etsy.com)
- `ETSY_SHOP_ID` - Shop identifier (obtained via `npm run authorize`)
- `PRINTIFY_API_KEY` - Personal access token (from Printify account)
- `PRINTIFY_SHOP_ID` - Optional (auto-selected if omitted)
- `HIGGSFIELD_API_KEY` - Higgsfield API key (for future Phase 3)
- `R2_ACCESS_KEY_ID` - Cloudflare R2 access key
- `R2_SECRET_ACCESS_KEY` - Cloudflare R2 secret key
- `R2_BUCKET` - Cloudflare R2 bucket name

**Secrets location:**
- GitHub Actions Settings > Secrets and variables > Actions
- Never in `.env`, `.gitignore`-d if present locally
- Development: local `.env` file (template `MCP/etsy/.env.example`, `MCP/printify/.env.example`)
- CI: GitHub Actions secrets only

## Webhooks & Callbacks

**Incoming:**
- None configured (workflows are pull-based, scheduled via cron)
- Future: Etsy webhook events (order updates, review notifications) not yet wired

**Outgoing:**
- Etsy API write tools (`etsy_listing_create`, `etsy_listing_delete`, etc.) — no webhooks, direct HTTP calls
- Printify API write tools (product publish, image upload) — no webhooks, direct HTTP calls
- GitHub — automatic pushes to `Products/`, `Knowledge/`, `Reports/` on routine completion (implicit via Git commits in workflows, not webhook-based)

## API Rate Limits & Quotas

**Etsy API v3:**
- Documented: 10 requests/second (burst limit: 300/5min) per access token
- Not enforced in code yet (Phase 1); handled by convention

**Printify API:**
- Documented: 60 requests/minute
- Not enforced in code yet (Phase 1); handled by convention

**Higgsfield AI (remote MCP):**
- Not yet known (Phase 3)

## MCP Server Status

| Server | Status | Auth | External Dependency |
|--------|--------|------|---------------------|
| `etsy` | ✅ Phase 1 | OAuth2 PKCE | Etsy API v3 |
| `printify` | ✅ Phase 1 | Bearer token | @tsavo/printify-mcp (npm) |
| `higgsfield` | Remote only (Phase 3) | Browser login | https://mcp.higgsfield.ai/mcp |
| `market` | Skeleton | TBD | Etsy Search API (future) |
| `seo` | Skeleton | None | Internal + Etsy metadata |
| `analytics` | Skeleton | TBD | Etsy API v3 + Printify API |
| `storage` | Skeleton | TBD | Cloudflare R2 (AWS SDK v3) |
| `quality` | Skeleton | None | Etsy policy checks (local logic) |
| `competitor` | Skeleton | TBD | Etsy Search API (future) |
| `pricing` | Skeleton | None | Algorithm (local logic) |
| `assets` | Skeleton | TBD | Cloudflare R2 + local cache |
| `knowledge` | Skeleton | None | Obsidian vault (Git + file system) |
| `experiments` | Skeleton | None | Local A/B test tracking |
| `notifications` | Skeleton | TBD | TBD (email, Slack, etc.) |
| `publishing` | Skeleton | None | etsy + printify (via their MCPs) |

## Security Considerations

**Secrets Management:**
- All credentials in GitHub Actions Secrets (never in code/repo)
- Local `.env` files (if used) are gitignored, never committed
- Token cache (`.etsy-tokens.json`) is gitignored, local-only (not persisted on CI runners)

**Input Validation:**
- MCP servers are responsible for input validation (etsy-mcp-2026-complete, @tsavo/printify-mcp)
- EtsyOS wrapper (`MCP/etsy/src/`) does not add additional validation

**API Key Rotation:**
- Etsy: refresh tokens rotate on every use (automatic, handled by token refresh logic)
- Printify: personal access token (no rotation; manual update required)
- Higgsfield: browser login (future; rotation via Higgsfield account)

---

*Integration audit: 2026-07-21*
