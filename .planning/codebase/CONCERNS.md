# Codebase Concerns

**Analysis Date:** 2026-07-21

## Tech Debt

**MCP Write Gate (Critical):**
- Issue: `MCP/etsy` and `MCP/printify` expose full CRUD (create, update, delete) without a write-gate. Until `Quality-Agent` (Phase 4) is implemented, write operations are protected only by prompt discipline — a single errant tool invocation could delete a live Etsy listing or Printify product.
- Files: `MCP/etsy/README.md` (§ "⚠️ Not read-only"), `MCP/printify/README.md` (§ "⚠️ Not read-only"), `ROADMAP.md` (Phase 4)
- Impact: Accidental data loss, shop integrity risk, financial impact (deleted listings cannot be recovered without manual Etsy intervention).
- Fix approach: Implement tool allowlist at MCP client config level before moving beyond Phase 1. Read tools only (`list_shops`, `list_products`, `get_listing`, etc.) until Quality-Agent exists.

**Etsy OAuth Refresh Token Persistence (Blocks Phase 1):**
- Issue: The Etsy access token refresher caches the refresh_token in a local file (`.etsy-tokens.json`, gitignored) per `MCP/etsy/src/tokenStore.ts`. On ephemeral GitHub Actions runners, this file is lost after the job ends. The next run starts with no cached refresh token, cannot authenticate, and routines fail.
- Files: `MCP/etsy/src/tokenStore.ts` (local file cache), `MCP/etsy/README.md` (§ "Known limitation"), `ROADMAP.md` (Phase 1 incomplete item)
- Impact: Blocks all automated routines that depend on Etsy MCP — `Printify-Sync`, `Market-Scan`, `Analytics`, any future read-only operations.
- Fix approach: Persist refresh_token to GitHub secret via `gh secret set` at job end (see `.github/workflows/` pattern), or write to R2 storage (`/Storage` MCP, not yet implemented). Requires implementing one of: (a) `gh` CLI calls in workflows + GitHub token auth, or (b) R2 write capability in `MCP/storage`.

**Higgsfield Headless Auth Unresolved — RESOLVED by Phase 2:**
- Issue (as originally analyzed 2026-07-21): `MCP/higgsfield` was a hosted remote MCP at
  `https://mcp.higgsfield.ai/mcp`. Authentication happened via browser login to a Higgsfield
  account, which could not work in headless GitHub Actions runners.
- Resolution: Phase 2 (v1.1) replaced the hosted remote with an in-house `MCP/higgsfield`
  wrapper around `@higgsfield/client` v2, authenticated purely via `HF_API_KEY`/`HF_API_SECRET`
  environment variables. No browser login sits in the path any more; the server runs as a local
  stdio process (`npm --prefix MCP/higgsfield start`) identically to `etsy`/`printify`/`storage`.
- Files: `MCP/higgsfield/README.md`, `MCP/higgsfield/src/higgsfieldClient.ts`, `.mcp.json`,
  `mcp-registry.yaml`
- Remaining follow-up (not a blocker): a live `generate_image` call against real Higgsfield Cloud
  credentials is still pending (D-06/D-07) — the SDK integration is built and unit-tested with
  mocked HTTP only, tracked in plan 02-03.

**12 of 15 MCP Domains Are Skeleton Stubs (Blocking Entire Roadmap):**
- Issue: Only `MCP/etsy` and `MCP/printify` are implemented. The remaining 12 — `storage`, `market`, `analytics`, `pricing`, `experiments`, `quality`, `seo`, `assets`, `knowledge`, `publishing`, `competitor`, `notifications` — are empty README skeletons with no code.
- Files: `MCP/storage/README.md`, `MCP/market/README.md`, `MCP/analytics/README.md`, `MCP/pricing/README.md`, `MCP/experiments/README.md`, `MCP/quality/README.md`, `MCP/seo/README.md`, `MCP/assets/README.md`, `MCP/knowledge/README.md`, `MCP/publishing/README.md`, `MCP/competitor/README.md`, `MCP/notifications/README.md`
- Impact: Phases 2–6 of ROADMAP cannot progress until these are implemented. Risk of schedule slippage.
- Fix approach: Prioritize `MCP/storage` (R2 client) and `MCP/knowledge` (memory persistence) as enablers for other MCPs. Implement incrementally per roadmap phase.

**Git Submodule Dirty State:**
- Issue: `MCP/etsy/vendor/etsy-mcp-2026-complete` shows as modified in git status with uncommitted changes to `package-lock.json`. The submodule is on branch `main` and appears to have diverged after `npm install` was run.
- Files: `.gitmodules`, `MCP/etsy/vendor/etsy-mcp-2026-complete` (submodule ref)
- Impact: Unclear what version of the submodule is actually pinned. CI/CD may pull inconsistent versions. Complicates future updates.
- Fix approach: In `MCP/etsy/vendor/etsy-mcp-2026-complete`, run `git checkout package-lock.json` to discard changes, then commit the submodule ref in parent repo. Document that `npm install` inside the submodule must not be committed to the submodule itself (only run it during CI, not in development).

---

## Known Bugs

**OAuth Token Expiry Calculation Off By Skew Milliseconds:**
- Symptoms: If `EXPIRY_SKEW_MS` (60 seconds) is too aggressive and system is under load, token might refresh just after the expiry window, causing a transient failure on the first request.
- Files: `MCP/etsy/src/ensureToken.ts` (line 4, `EXPIRY_SKEW_MS = 60_000`)
- Trigger: Observed only in high-concurrency scenarios or when the system is under heavy load and refresh takes > 60ms.
- Workaround: Increase `EXPIRY_SKEW_MS` to 120_000 (2 minutes) to add buffer.

**Error Messages Leak Tokens in Logs:**
- Symptoms: If Etsy token request fails, `MCP/etsy/src/auth.ts` (line 37) logs the full HTTP response body, which may contain partial token data or error details revealing auth flow state.
- Files: `MCP/etsy/src/auth.ts` (line 37, `await res.text()`)
- Trigger: Any failed token exchange or refresh.
- Workaround: Sanitize error messages to exclude response body; log only status code and summary.

---

## Security Considerations

**No Write Access Control (Tier 0 Risk):**
- Risk: Any agent or routine can invoke any tool from `etsy` and `printify` MCPs, including write operations. No RBAC or allowlist enforcement.
- Files: `MCP/etsy/vendor/etsy-mcp-2026-complete/src/`, `MCP/printify/node_modules/@tsavo/printify-mcp`
- Current mitigation: Prompt discipline + code review before deploying agents.
- Recommendations: (1) Implement tool allowlist in `.mcp.json` or a wrapper layer (Phase 4 Quality-Agent). (2) Add pre-deployment checklist to verify no write tools are referenced. (3) Log all tool invocations with agent name and timestamp to `17-Decisions/` (SECURITY.md rule).

**No Audit Logging for Irreversible Operations:**
- Risk: SECURITY.md requires tracing all publications, deletions, and payments to `17-Decisions/`, but no implementation exists.
- Files: `SECURITY.md` (rule), no corresponding code in `MCP/etsy/` or `MCP/printify/`
- Current mitigation: None.
- Recommendations: Add a wrapper layer around write tools that auto-logs to `17-Decisions/` with agent name, timestamp, operation type, and parameters (sanitized).

**Vendored Submodule Supply Chain Risk:**
- Risk: `MCP/etsy/vendor/etsy-mcp-2026-complete` is a third-party Git submodule from `https://github.com/BusyBee3333/etsy-mcp-2026-complete`. If that repository is compromised, malicious code runs inside EtsyOS.
- Files: `MCP/etsy/vendor/etsy-mcp-2026-complete`, `.gitmodules`
- Current mitigation: (1) MIT license verified against `package.json`; (2) Pinned to specific commit; (3) Read-only for Phase 1.
- Recommendations: (1) Implement submodule integrity checks (e.g., verify commit signature). (2) Run security scans on vendored code via `npm audit` before every workflow. (3) Consider a soft fork if upstream becomes inactive or untrustworthy.

**No Secrets Scanning in CI:**
- Risk: `.env` files and GitHub secrets could be accidentally committed via copy-paste or misconfiguration.
- Files: `.github/workflows/security.yml` (skeleton, not implemented)
- Current mitigation: `.gitignore` entries for `.env*` files.
- Recommendations: Add `git-secrets` or `trivy` secret scan to `.github/workflows/security.yml`. Fail CI if any hardcoded secrets detected.

**No Input Validation at MCP Boundaries:**
- Risk: If agents pass unsanitized user input to Etsy/Printify tools, could trigger API injection or bypass rate limits.
- Files: No validation layer observed in `MCP/etsy/src/` or `MCP/printify/`
- Current mitigation: Tools come from upstream MCPs which may validate; not explicit in EtsyOS.
- Recommendations: Add input validation wrapper around tool execution — sanitize strings, validate numeric ranges, check for SQL/command injection patterns.

**Higgsfield API HTTPS-Only but No Certificate Pinning:**
- Risk: MITM attack on the outbound connection if DNS is compromised or network is hostile. The
  referenced `.mcp.json` remote-URL line no longer exists (Phase 2 replaced it with a local
  `npm --prefix MCP/higgsfield start` entry); the TLS surface is now the outbound HTTP call from
  `MCP/higgsfield/src/higgsfieldClient.ts` to the Higgsfield API base host, not a Claude Code MCP
  connection.
- Files: `MCP/higgsfield/src/higgsfieldClient.ts`
- Current mitigation: HTTPS required (enforced by `@higgsfield/client`'s base URL).
- Recommendations: (1) Implement certificate pinning for the Higgsfield API host. (2) Verify the
  Higgsfield cert against a known fingerprint on first connection.

---

## Performance Bottlenecks

**No Rate Limiting or Backoff Strategy:**
- Problem: `MCP/etsy` and `MCP/printify` tools invoke API endpoints without checking rate limits, exponential backoff, or circuit breakers. Hitting Etsy's rate limit (e.g., 10 req/sec) will fail all subsequent requests with no recovery.
- Files: `MCP/etsy/vendor/etsy-mcp-2026-complete/src/` (no backoff logic), `MCP/printify/node_modules/@tsavo/printify-mcp` (same)
- Cause: Upstream MCPs don't implement backoff; EtsyOS doesn't wrap them with retry logic.
- Improvement path: (1) Add retry middleware in `MCP/etsy/src/run.ts` to catch 429 responses and backoff. (2) Implement circuit breaker for Printify if it's frequently rate-limited. (3) Log rate-limit headers to understand quota usage.

**No Connection Pooling or Keep-Alive:**
- Problem: Each MCP tool invocation may open a new HTTP connection, causing latency spikes and connection exhaustion under high concurrency.
- Files: No explicit connection management observed in auth or run code.
- Cause: Upstream MCPs use default fetch/node behavior; not optimized for persistent connections.
- Improvement path: (1) Configure Node HTTP agent with `keepAlive: true` and `maxSockets: 10`. (2) Use connection pooling library (e.g., `agentkeepalive`). (3) Monitor actual connection count under test load.

**No Caching of Immutable API Responses:**
- Problem: Routine calls to fetch shop info, inventory, or product listings re-query the API each time instead of caching.
- Files: No cache layer between agents and MCPs.
- Cause: Upstream MCPs don't cache; EtsyOS doesn't add one.
- Improvement path: (1) Implement Redis-based cache in `MCP/knowledge` for frequently accessed entities (shops, products, listings). (2) Invalidate cache on write operations. (3) Respect Etsy/Printify Cache-Control headers.

---

## Fragile Areas

**Etsy PKCE Auth Flow Timing Sensitivity:**
- Files: `MCP/etsy/scripts/authorize.ts`, `MCP/etsy/src/pkce.ts`
- Why fragile: PKCE flow requires user to click authorization link and return to localhost:3945 within a few minutes. If network is slow or user steps away, the authorization request times out without a clear error. Re-running the script may leave orphaned pending authorizations.
- Safe modification: (1) Add timeout and explicit user prompts. (2) Log the authorization URL to stderr for manual retry. (3) Implement authorization state cleanup on timeout.
- Test coverage: Only `pkce.test.ts` exists; no integration test for the full flow with network failure scenarios.

**Token Refresh Watermark:**
- Files: `MCP/etsy/src/ensureToken.ts` (line 13, expiry check)
- Why fragile: `cached.expires_at - EXPIRY_SKEW_MS > Date.now()` is exact equality check. If system clock is adjusted backward (e.g., NTP sync), token could be considered expired when it's not, or vice versa.
- Safe modification: (1) Add randomized jitter to refresh timing (refresh between 50-70s before expiry, not exactly at 60s). (2) Log token state before/after refresh. (3) Add unit tests for clock skew scenarios.
- Test coverage: `tokenStore.test.ts` and `auth.test.ts` exist but no clock skew tests.

**Vendor Build Dependency:**
- Files: `MCP/etsy/package.json` (line 9, `npm run vendor:build`), `MCP/etsy/vendor/etsy-mcp-2026-complete/package.json`
- Why fragile: Build step depends on upstream submodule having a `build` script. If upstream renames or removes it, `npm run vendor:build` silently fails. Subsequent `npm start` runs old/outdated code from `dist/`.
- Safe modification: (1) Fail fast if submodule build is missing — check for `dist/main.js` existence before spawning MCP. (2) Add integration test that verifies the spawned MCP actually loads. (3) Document expected file structure.
- Test coverage: `npm test` only checks PKCE and token logic; doesn't verify spawned MCP is functional.

**GitHub Actions Ephemeral Runner State Loss:**
- Files: `.github/workflows/*`, `MCP/etsy/src/tokenStore.ts`
- Why fragile: All state (tokens, logs, working files) is lost at job end. Subsequent jobs must be idempotent and assume no prior state. Easy to introduce stateful bugs (e.g., "retry from saved checkpoint") that work locally but fail in CI.
- Safe modification: (1) Explicitly persist required state (tokens, logs, decision traces) to R2/GitHub secrets at job end. (2) Add pre-job state validation to detect missing persistence. (3) Design all routines as stateless functions; avoid assuming files exist.
- Test coverage: No CI dry-run tests; workflows are only tested on-demand or on schedule.

---

## Scaling Limits

**Single-Node Execution Model:**
- Current capacity: One routine at a time via GitHub Actions scheduler (15-minute frequency limit).
- Limit: Max ~4 executions per hour, ~100 per day. Scales to only ~36K operations/year assuming sequential execution.
- Scaling path: (1) Implement distributed task queue (e.g., Cloudflare Durable Objects) instead of cron. (2) Add concurrent routine execution guard to prevent race conditions on shared state (shop inventory, listings). (3) Switch to event-driven model (webhook from Etsy → trigger routine).

**No Concurrency Control:**
- Current: All routines run independently. If `Market-Scan` and `Printify-Sync` run simultaneously, they may conflict reading/writing shared state (inventory, listings).
- Scaling path: (1) Implement distributed lock (e.g., R2 lease file) for shared resources. (2) Add semaphore around writes to ensure only one routine modifies a listing at a time. (3) Design for eventual consistency if concurrency is unavoidable.

**No Batch API Operations:**
- Current: Etsy/Printify tools invoke single operations per call. Listing 100 products = 100 API calls.
- Scaling path: (1) Implement batch operations in `MCP/etsy` (Etsy supports batch endpoints for some operations). (2) Add buffer/coalesce logic in `MCP/printify` for multi-product operations. (3) Cache results to reduce duplicate calls.

**Memory Footprint of Vendored Code:**
- Current: `etsy-mcp-2026-complete` and `@tsavo/printify-mcp` are fully loaded into memory per routine. No lazy-loading or tree-shaking.
- Scaling path: (1) Profile memory usage under load. (2) Consider splitting MCPs by domain (e.g., `etsy-listings-mcp`, `etsy-inventory-mcp`). (3) Implement dynamic MCP loading (load only needed tools).

---

## Dependencies at Risk

**Upstream etsy-mcp-2026-complete Dependency:**
- Risk: Third-party submodule from unmaintained or unknown author (`BusyBee3333`). No way to guarantee continued support or security updates.
- Impact: If upstream is abandoned and a vulnerability is found, EtsyOS is stuck unless the vulnerability is in code EtsyOS doesn't use (all tools are used in Phase 1).
- Migration plan: (1) Monitor upstream for security updates and test them immediately. (2) Consider forking to a MySpaceBoats org if upstream disappears. (3) Build minimal Etsy MCP in-house as fallback (read-only subset of CRUD tools).

**@tsavo/printify-mcp npm Dependency:**
- Risk: Published npm package (`^0.1.1`). Minor/patch updates could break compatibility.
- Impact: `npm install` may pull incompatible version without warning.
- Migration plan: (1) Pin to exact version (`0.1.1` not `^0.1.1`) to prevent surprise upgrades. (2) Monitor package for security advisories via `npm audit`. (3) Test major version upgrades before deploying.

**Cloudflare R2 (Undeclared Dependency):**
- Risk: `MCP/storage` is planned but not implemented. If R2 pricing or availability changes, storage strategy fails.
- Impact: Token persistence (critical for Phase 1 completion) depends on R2 being available and affordable.
- Migration plan: (1) Implement `MCP/storage` to support multiple backends (R2, GCS, S3). (2) Add cost monitoring dashboard. (3) Test failover to GitHub secrets as backup.

---

## Missing Critical Features

**No Write-Gate Enforcement:**
- Problem: ROADMAP.md Phase 4 `Quality-Agent` is planned but doesn't exist yet. Until then, no protection against accidental writes.
- Blocks: Deployment to automated routines that touch Etsy/Printify.
- Estimated effort: Medium (implement tool allowlist + review checklist).

**No Token Persistence for CI:**
- Problem: Etsy OAuth refresh_token is lost on ephemeral runners.
- Blocks: Phase 1 completion; all automated routines.
- Estimated effort: Low-to-medium (implement R2 write or GitHub secret update in workflow).

**No Security Scanning Workflow:**
- Problem: `.github/workflows/security.yml` is a skeleton stub.
- Blocks: Can't detect secrets or vulnerable dependencies automatically.
- Estimated effort: Low (integrate `git-secrets`, `npm audit`, `trivy`).

**No Audit Trail for Write Operations:**
- Problem: SECURITY.md requires logging irreversible operations to `17-Decisions/`, not implemented.
- Blocks: Can't answer "who deleted that listing?" or "when was this product published?"
- Estimated effort: Medium (wrap write tools, add logging layer).

**No Graceful Degradation / Fallback:**
- Problem: If Etsy API is down, entire workflow stops with unclear error.
- Blocks: Production reliability.
- Estimated effort: High (implement circuit breaker, retry logic, partial-failure handling).

---

## Test Coverage Gaps

**MCP Vendored Code Not Tested:**
- What's not tested: All functionality in `etsy-mcp-2026-complete` (50+ tools) and `@tsavo/printify-mcp`.
- Files: `MCP/etsy/vendor/etsy-mcp-2026-complete/src/` (no tests), `MCP/printify/node_modules/@tsavo/printify-mcp` (upstream responsibility)
- Risk: Bugs in listings, inventory, or shop operations won't be caught by EtsyOS test suite.
- Priority: Medium (upstream is responsible, but EtsyOS should smoke-test key tools).

**No Agent Tests:**
- What's not tested: Any agent logic (none exists yet in Phase 0).
- Files: `04-Agents/` (structure only, no implementation)
- Risk: When agents are implemented, they won't have unit tests. Bugs will surface in production.
- Priority: High (add TDD/contract tests before implementing agents).

**No Routine Workflow Tests:**
- What's not tested: GitHub Actions workflows (12 skeletons, 1 placeholder).
- Files: `.github/workflows/*`
- Risk: Workflows may fail silently or with unclear errors when moved to production.
- Priority: Medium (dry-run workflows locally before deploying).

**No Integration Tests (End-to-End):**
- What's not tested: Full workflows like "discover niche → list product → track analytics".
- Files: None.
- Risk: System integration bugs won't surface until production deployment.
- Priority: High (add E2E tests for each phase after implementation).

**No Performance Tests:**
- What's not tested: How system behaves under load (concurrent routines, high API call volumes).
- Files: None.
- Risk: Scaling issues (rate limits, timeouts) won't appear until production traffic.
- Priority: Medium (add load tests once Phase 2+ is implemented).

**No Security Tests:**
- What's not tested: Input validation, unauthorized access, token leakage.
- Files: None.
- Risk: Security vulnerabilities won't be detected by test suite.
- Priority: High (add security tests for token handling, input validation, error messages).

---

*Concerns audit: 2026-07-21*
