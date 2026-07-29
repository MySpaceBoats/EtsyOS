# Phase 2: Higgsfield Design-Generation Unblock - Research

**Researched:** 2026-07-29
**Domain:** In-house MCP wrapper around a third-party image-generation SDK (`@higgsfield/client`), headless API-key auth, timeout/idempotency mechanics
**Confidence:** MEDIUM-HIGH (SDK surface itself is HIGH — verified from the actual published package source, not docs; Higgsfield's live API behavior, pricing, and rate limits remain LOW/unverifiable without credentials — this matches D-06's known constraint)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Design generation defaults**
- **D-01:** Default Higgsfield model/style is **Flux** — fast, general-purpose text-to-image, better fit for print-on-demand graphics than Soul (which is character/branding-consistency-focused and heavier for one-off niche art).
- **D-02:** Default output is **square (1:1), print-safe resolution** — matches common Etsy thumbnail framing and works as a safe default across most Printify blueprints (mugs, shirts, posters). No per-blueprint dimension lookup this phase.
- **D-03:** **Design-Agent owns prompt construction.** `MCP/higgsfield`'s `generate_image` stays a thin pass-through (prompt string in, image out) — no prompt engineering/templating inside the MCP wrapper. This matches the existing architectural rule that MCPs are stateless adapters and all reasoning lives in agents (see `.planning/codebase/ARCHITECTURE.md` "Stateless MCP Servers" anti-pattern).

**Timeout & retry mechanics**
- **D-04:** Timeout is a **60-second poll cap**. `generate_image` kicks off the job, then polls `get_generation_status`; if not complete within 60s total, abort with an explicit timeout error (per HIGGS-03 — no unbounded hang).
- **D-05:** Idempotent retry works by **checking job status before retrying**: before starting a new generation for the same brief, the wrapper checks Higgsfield's job status for the prior request's job ID (if one exists). If that prior job actually completed after the client-side timeout, the wrapper reuses that result instead of creating a second artifact. This is the mechanism satisfying HIGGS-03's "exactly one artifact, not two" requirement.

**Credential & verification readiness**
- **D-06:** Reda does **not currently have** Higgsfield Cloud `HF_API_KEY`/`HF_API_SECRET`. Research and planning proceed from the `@higgsfield/client` SDK's documented interface alone; no live test call is possible until credentials are obtained.
- **D-07:** The `mcp-registry.yaml` `higgsfield` entry's `build_in_house` justification (HIGGS-02) is **not considered fully evidenced until a successful `generate_image` test call has been made** during this phase (mirroring the assets/analytics precedent's evidence-based rigor). Because D-06 means credentials aren't available yet, **this is a live blocker on fully closing HIGGS-02**: structure Phase 2 so the wrapper/SDK integration, timeout/retry logic, and documentation can all be built and unit-tested (mocked, no live API — mirroring `MCP/storage`'s test convention) now, with the final registry justification + byte-identical `MCP.md` regen step gated on Reda supplying `HF_API_KEY`/`HF_API_SECRET` and a successful live test call. Do not mark HIGGS-02 done on SDK documentation alone.

### Claude's Discretion
- Exact Higgsfield SDK method/parameter names for model selection (`Flux`), aspect ratio, and job-status polling — subject to what research finds in `@higgsfield/client`'s actual API surface (STATE.md flags this as only MEDIUM confidence — official docs 401'd during prior research). **Resolved below with HIGH confidence** by extracting the actual published package (not just docs) — see Code Examples and Common Pitfalls.
- Error message format/structure for the explicit timeout error.
- Whether the job-status check (D-05) needs any local state persisted between calls (e.g., last job ID cached) or can rely entirely on Higgsfield's own job ID being deterministically derivable from the brief. **Resolved below**: job IDs are server-generated random UUIDs (`request_id`), not derivable from input — local state persistence is required. See "Idempotency Requires Persisted State" pitfall below for the ephemeral-runner implication.

### Deferred Ideas (OUT OF SCOPE)
None raised during this discussion — stayed within Phase 2's scope (Higgsfield auth + generation unblock only). `create_character`/Soul ID cross-product consistency remains deferred per REQUIREMENTS.md (not re-litigated here).
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| HIGGS-01 | Headless/service-account auth resolved — in-house `MCP/higgsfield/` wrapper around `@higgsfield/client`, authenticated via `HF_API_KEY`/`HF_API_SECRET`, replaces the OAuth-only hosted remote MCP entry in `.mcp.json` | SDK's `auth.ts` reads exactly `HF_API_KEY`/`HF_API_SECRET` (v1-format fallback) or `HF_CREDENTIALS`/`HF_KEY` (v2-preferred single-string format) from `process.env` — no OAuth, no browser, confirmed from the actual shipped package source. See Code Examples §1, Standard Stack. |
| HIGGS-02 | `mcp-registry.yaml`'s `higgsfield` entry updated from `not_yet_audited`/`deferred` to `build_in_house` with justification, mirroring `assets`/`analytics` precedent | `assets`/`analytics` entries read in full and their exact YAML shape (required fields, `rejected_alternatives`, `regen-mcp-md.mjs`'s validation rules) documented below — see Package Legitimacy Audit and Architecture Patterns §"Registry Entry Shape." D-07's live-test gate means this requirement has two completion states: code-ready (this phase, always achievable) vs. registry-flipped (gated on credentials — flag as a phase risk, not a blocker on the rest of the plan). |
| HIGGS-03 | `MCP/higgsfield` generates a single design image from a niche+product brief (`generate_image` + `get_generation_status` polling), explicit timeout, idempotent retry — no unbounded hang, no duplicate artifact | SDK's v2 `subscribe()` internally polls `/requests/{request_id}/status` but does **not** expose a standalone status-check method — `get_generation_status` must be hand-implemented as a raw HTTP call mirroring the SDK's internal `pollV2Request` logic. See Common Pitfalls §"No Public Status-Check Method" and Code Examples §2-3. |
</phase_requirements>

## Summary

`@higgsfield/client` is a real, actively-maintained, officially-published npm package (verified via `npm view`, package extraction, and GitHub org match — not training-data recall). It ships two client generations: a deprecated v1 (`HiggsfieldClient` class, `generate()` method, header-based auth `hf-api-key`/`hf-secret`) and a recommended v2 (`@higgsfield/client/v2`, functional `higgsfield.subscribe()`, `Authorization: Key ID:SECRET` header). Both read credentials from `process.env.HF_API_KEY` / `process.env.HF_API_SECRET` as a documented fallback when `HF_CREDENTIALS`/`HF_KEY` aren't set — this is an exact match for CONTEXT.md's locked env var names, confirmed by reading the SDK's actual `auth.ts`/`auth.js` source, not just its README.

The critical finding that changes the plan: **the v2 SDK does not expose a public "check status of an arbitrary request_id" method.** `subscribe()` always POSTs a *new* generation request and then (optionally) polls that same request internally; there is no `getStatus(requestId)` or equivalent public export. The wrapper's `get_generation_status` MCP tool therefore cannot be a thin pass-through to an SDK method — it must issue its own `GET /requests/{request_id}/status` call against the SDK's `baseURL` (`https://platform.higgsfield.ai` by default) with the same `Authorization: Key KEY_ID:KEY_SECRET` header the SDK builds internally. This is a small, well-contained piece of hand-rolled HTTP (not a violation of "don't hand-roll" — there's nothing to reuse; the SDK's internal polling function is not exported).

The second critical finding: **job IDs (`request_id`) are server-generated random UUIDs, not derivable from the input brief.** D-05's idempotent-retry design ("check job status before retrying") therefore requires the wrapper to persist a `{brief → request_id}` mapping *somewhere* between calls. An in-memory `Map` only survives for the lifetime of one running MCP server process. Given LOOP-01 (Phase 5) will invoke this MCP from `workflow_dispatch`-triggered ephemeral GitHub Actions runners — the same environment where `MCP/etsy`'s refresh-token had to be mirrored to R2 because local file state doesn't survive between runs — an in-process cache alone will **not** satisfy "re-running the same brief after a failure leaves exactly one generated artifact" once this wrapper is invoked across separate runner instances. Recommend scoping Phase 2's idempotency guarantee explicitly to "within one MCP server process lifetime" (in-memory cache, cheap, testable, satisfies HIGGS-03's literal text) and documenting the cross-process gap as a known limitation for Phase 4/5 to close (optionally via `MCP/storage` (R2), mirroring the token-persistence precedent) rather than silently under- or over-building in Phase 2.

**Primary recommendation:** Build `MCP/higgsfield` as a v2-client wrapper (not v1 — v1 is explicitly deprecated in the SDK's own README) structured exactly like `MCP/storage` (package.json/tsconfig.json/src/tests/.env.example, Node built-in test runner, config-loading/error-path-only tests, no live API calls in tests). Implement `generate_image` as: kick off `subscribe(..., { withPolling: false })`, then poll the hand-rolled status endpoint in a loop capped at 60s wall-clock, caching `{promptHash: request_id}` in memory; implement `get_generation_status` as a single hand-rolled status check by request ID. Gate the registry's `build_in_house` status flip and `MCP.md` regen on a real credentialed test call per D-07.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Prompt construction (niche+product brief → text prompt) | API / Backend (Design-Agent, out of Phase 2 scope) | — | D-03 locks this out of the MCP layer entirely; `generate_image` receives a finished prompt string. |
| Higgsfield API auth (`HF_API_KEY`/`HF_API_SECRET` → request header) | API / Backend (`MCP/higgsfield`) | — | MCP servers own their own credential-to-header translation, same as `MCP/etsy`'s OAuth wrapper and `MCP/storage`'s R2 client. |
| Image generation kickoff + poll-until-timeout | API / Backend (`MCP/higgsfield`) | — | Stateless per-call operation; no reasoning, just SDK/HTTP orchestration. |
| Idempotency state (`{brief/prompt-hash → request_id}`) | API / Backend (`MCP/higgsfield`, in-process for Phase 2) | Database/Storage (R2 via `MCP/storage`, if cross-runner durability is added later) | Server-generated job IDs aren't derivable from input, so *some* tier must remember them; scoping to in-process avoids introducing a cross-MCP dependency this phase. |
| `.mcp.json` server registration | Config / Process boundary | — | Declarative wiring, not application logic — moves from remote-HTTP entry to local `npm --prefix` entry, matching `etsy`/`printify`/`storage`. |
| `mcp-registry.yaml` status/justification | Documentation / Governance | — | Single source of truth consumed mechanically by `Scripts/regen-mcp-md.mjs`; not runtime-executed. |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@higgsfield/client` | `0.2.1` (latest on npm; published 2025-11-24, "8 months ago" per registry) [VERIFIED: npm registry] | Official Higgsfield SDK — v2 module (`@higgsfield/client/v2`) is the credential-in-env, headless-friendly client this phase needs | Official first-party SDK; matches CONTEXT.md's explicit choice; confirmed real (not slopsquatted) via GitHub org match, official maintainer emails, and ~120K downloads/month |
| `@modelcontextprotocol/sdk` | `^1.0.0` (already pinned in `MCP/storage/package.json`, `MCP/etsy/package.json`) [VERIFIED: repo] | MCP server/tool registration (`McpServer`, `registerTool`, `StdioServerTransport`) | Already the project-wide MCP server library — reuse the exact version already vendored, don't introduce a second one |
| `zod` | `^3.24.1` (already pinned in `MCP/storage/package.json`) [VERIFIED: repo] | Input schema validation for `generate_image`/`get_generation_status` tool params | Already the project-wide validation library for MCP tool `inputSchema` |

### Supporting (transitive, pulled in by `@higgsfield/client`)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `axios` | `^1.6.5` declared, `1.18.1` latest on npm [VERIFIED: npm registry] | HTTP client the SDK uses internally; also needed directly in the wrapper for the hand-rolled `get_generation_status` call (mirrors what the SDK does internally, since it's not exported) | Already a transitive dep — no new top-level dependency needed if the wrapper imports `axios` directly for the status-check call, but this does add axios as a *direct* dependency of `MCP/higgsfield/package.json` (currently `MCP/storage` doesn't need it — its SDK, `@aws-sdk/client-s3`, needs no separate HTTP client) |
| `form-data` | `^4.0.0` declared, `4.0.6` latest [VERIFIED: npm registry] | Multipart upload support inside the SDK (not needed for this phase's text-to-image path; no file upload required) | Not directly used by the wrapper this phase — transitive only |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `@higgsfield/client` v2 module | `@higgsfield/client` v1 (`HiggsfieldClient` class) | v1 is explicitly marked deprecated in the SDK's own README ("will continue to work but will not receive new features or updates"); v1 also supports browser usage (irrelevant/unwanted here) and uses different auth headers (`hf-api-key`/`hf-secret` vs v2's `Authorization: Key ...`) — no reason to pick v1 for new code |
| Hand-rolled `get_generation_status` HTTP call | Reusing SDK internals (`JobSet.pollV2`, `pollV2Request`) | Neither is exported from the package's public entry points (`dist/index.d.ts`, `dist/v2/index.d.ts` only re-export `HiggsfieldClient`/`subscribe`/`configure`/types/errors/helpers) — there is no supported way to call the SDK's internal status-check logic without re-implementing the ~15-line HTTP GET |
| In-process idempotency cache | R2-backed persistence via `MCP/storage` (mirroring `MCP/etsy`'s remote-token pattern) | R2-backed is the *only* option that survives ephemeral GitHub Actions runners, but introduces a cross-MCP dependency and is arguably Phase 4/5 scope (staging already goes through `MCP/storage` per AGENT-01) — recommend deferring, not building in Phase 2, unless the planner/user decides otherwise |

**Installation:**
```bash
cd MCP/higgsfield
npm install @higgsfield/client@^0.2.1 @modelcontextprotocol/sdk@^1.0.0 zod@^3.24.1
npm install --save-dev typescript@^5.7.3 @types/node@^22.10.5
```

**Version verification:** `npm view @higgsfield/client version` → `0.2.1` (confirmed live 2026-07-29). `npm view @higgsfield/client time --json` shows first publish 2025-10-01, package "created" 2025-11-18, latest metadata modification 2026-05-12 — the version-numbering history is slightly irregular (a `1.0.0` predating `0.1.0`/`0.1.2`/`0.2.1` in the time log, likely an unpublished/republished early version), but this is cosmetic; it does not affect the currently-published `0.2.1`'s legitimacy (see Package Legitimacy Audit).

## Package Legitimacy Audit

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|--------------|---------|-------------|
| `@higgsfield/client` | npm | ~8 months (0.2.1 published 2025-11-24; package first published 2025-10-01) | 120,285/month (last-month, as of 2026-07-29) [VERIFIED: npm download API] | `github.com/higgsfield-ai/higgsfield-js` (matches `repository`/`homepage` fields; org name matches product name) [VERIFIED: npm registry + GitHub] | OK | Approved |
| `axios` (transitive, and proposed direct dep for status-check call) | npm | Years; extremely widely used | N/A (ubiquitous) | `github.com/axios/axios` | OK | Approved |
| `form-data` (transitive only) | npm | Years; widely used | N/A | `github.com/form-data/form-data` | OK | Approved, not directly used |

**Packages removed due to [SLOP] verdict:** none.
**Packages flagged as suspicious [SUS]:** none.

**Legitimacy signals for `@higgsfield/client`:** maintainers list includes 3 accounts with `@higgsfield.ai` email addresses plus one external contributor; `repository`/`homepage` point to the vendor's own domain and GitHub org; package name, README, and code are internally consistent (env var names, header shapes, error classes all cross-reference correctly across `auth.ts`/`client.ts`/`v2/client.ts`); 120K/month downloads is a strong signal against slopsquatting (a hallucinated or malicious package would not have this volume). `npm view @higgsfield/client scripts.postinstall` returned nothing — no postinstall script present. **Note:** package name was discovered from CONTEXT.md/user's own prior research (not from this session's WebSearch), and independently confirmed here via direct registry/package inspection — tag as `[VERIFIED: npm registry]` per the provenance rule (authoritative source: the published package's own metadata and source code, cross-checked against its GitHub org).

## Architecture Patterns

### System Architecture Diagram

```
 Design-Agent (Phase 4, not built yet)
     │  prompt string (niche+product brief, already composed)
     ▼
 MCP/higgsfield  (stdio MCP server, spawned by `.mcp.json`: npm --prefix MCP/higgsfield start)
 ┌──────────────────────────────────────────────────────────────────────┐
 │ tools/call generate_image { prompt, aspect_ratio? }                  │
 │   1. build v2 client from env (HF_API_KEY/HF_API_SECRET)             │
 │   2. subscribe('flux-pro/kontext/max/text-to-image',                 │
 │        { input: { prompt, aspect_ratio: "1:1" }, withPolling:false })│
 │        → POST https://platform.higgsfield.ai/flux-pro/...            │
 │        ← { status: "queued"|"in_progress", request_id, status_url }  │
 │   3. cache { promptHash → request_id } in-process                    │
 │   4. poll loop (own impl, 2s interval, 60s wall-clock cap):          │
 │        GET https://platform.higgsfield.ai/requests/{id}/status       │
 │        ← { status, images: [{url}] } once completed                 │
 │   5. on 60s cap exceeded → throw explicit TimeoutError-shaped result │
 │                                                                        │
 │ tools/call get_generation_status { request_id }                      │
 │   → same GET /requests/{id}/status call, single check, no loop       │
 └──────────────────────────────────────────────────────────────────────┘
     │  { status: "completed", url: "https://..." }  (single design image URL)
     ▼
 (Phase 4: staged to R2 via MCP/storage, then handed to Publishing-Agent)
```

### Recommended Project Structure
```
MCP/higgsfield/
├── package.json          # @higgsfield/client, @modelcontextprotocol/sdk, zod, axios; test/typecheck/start scripts
├── tsconfig.json          # identical to MCP/storage/tsconfig.json
├── .env.example            # HF_API_KEY=, HF_API_SECRET=  (mirrors MCP/storage's .env.example shape)
├── config.example.json     # rewritten from URL-only shape to credential-var-name doc (no secrets)
├── README.md               # rewritten: role, setup, tools, tests, statut — mirrors MCP/storage/README.md
├── interface.md            # rewritten: generate_image / get_generation_status schemas
├── src/
│   ├── run.ts               # entry point: build client from env, buildServer(client), connect stdio transport
│   ├── higgsfieldClient.ts  # thin wrapper: credsFromEnv(), kickoff(), pollStatus(), 60s-capped poll loop
│   └── server.ts            # McpServer + registerTool("generate_image"/"get_generation_status")
└── tests/
    ├── higgsfieldClient.test.ts  # config-loading/error-path tests only (missing env var throws, etc.) — no live API calls
    └── smoke.test.ts             # MCP initialize-handshake test, spawns src/run.ts with fake env vars (mirrors MCP/storage/tests/smoke.test.ts)
```

### Pattern 1: Env-var credential loading (mirrors `MCP/storage/src/r2Client.ts`'s `r2ConfigFromEnv`)
**What:** A `credsFromEnv()` function that throws a helpful, named error when a required var is missing — same shape as `r2ConfigFromEnv`.
**When to use:** `MCP/higgsfield/src/run.ts`'s entry point, before constructing the v2 client.
**Example:**
```typescript
// Source: MCP/storage/src/r2Client.ts (existing repo pattern), applied to Higgsfield's two env vars
export interface HiggsfieldCreds {
  apiKey: string;
  apiSecret: string;
}

export function higgsfieldCredsFromEnv(): HiggsfieldCreds {
  const require_ = (name: string): string => {
    const v = process.env[name];
    if (!v) throw new Error(`Missing ${name} — see MCP/higgsfield/.env.example`);
    return v;
  };
  return {
    apiKey: require_("HF_API_KEY"),
    apiSecret: require_("HF_API_SECRET"),
  };
}
```

### Pattern 2: Two-phase kickoff + capped poll (NOT the SDK's `withPolling: true` default)
**What:** Call `subscribe(..., { withPolling: false })` to get the `request_id` immediately, then run your own poll loop capped at 60s, so `generate_image` can throw an *explicit, named* timeout error instead of relying on the SDK's own `TimeoutError` (which uses the client's `maxPollTime` config, default 300000ms/5min — would need per-client override to 60000ms, and even then throws generically, not distinguishing "timed out" from other failure modes in a way the MCP tool's response schema controls).
**When to use:** `generate_image` tool implementation.
**Example:**
```typescript
// Source: @higgsfield/client v0.2.1 package source, dist/v2/client.js — reimplements the same
// GET /requests/{request_id}/status call the SDK makes internally in pollV2Request(), since that
// function is not exported. Verified by reading the actual shipped package, not the README.
import axios from "axios";

const POLL_INTERVAL_MS = 2000;
const TIMEOUT_MS = 60_000; // D-04

interface V2StatusResponse {
  status: "queued" | "in_progress" | "completed" | "failed" | "nsfw";
  request_id: string;
  images?: { url: string }[];
  video?: { url: string };
}

export class HiggsfieldTimeoutError extends Error {
  constructor(public requestId: string) {
    super(`Generation ${requestId} did not complete within ${TIMEOUT_MS}ms`);
  }
}

async function pollUntilDoneOrTimeout(
  http: import("axios").AxiosInstance,
  requestId: string
): Promise<V2StatusResponse> {
  const start = Date.now();
  while (true) {
    if (Date.now() - start > TIMEOUT_MS) throw new HiggsfieldTimeoutError(requestId);
    const { data } = await http.get<V2StatusResponse>(`/requests/${requestId}/status`);
    if (data.status === "completed" || data.status === "failed" || data.status === "nsfw") {
      return data;
    }
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
  }
}
```

### Pattern 3: Idempotent retry via in-process cache
**What:** Before kicking off a new generation, check whether a prior in-flight/completed job for the same prompt (hashed) already exists in an in-process `Map`; if so, check its status via the same status endpoint instead of POSTing a new job.
**When to use:** `generate_image` tool, before calling `subscribe()`.
**Example:**
```typescript
// Source: repo pattern (own design, informed by SDK's lack of a public status-check method)
import { createHash } from "node:crypto";

const inFlightJobs = new Map<string, string>(); // promptHash -> request_id

function hashPrompt(prompt: string, aspectRatio: string): string {
  return createHash("sha256").update(`${prompt}::${aspectRatio}`).digest("hex");
}

export async function generateImageIdempotent(
  http: import("axios").AxiosInstance,
  subscribe: (input: { prompt: string; aspect_ratio: string }) => Promise<{ request_id: string }>,
  prompt: string,
  aspectRatio = "1:1"
) {
  const key = hashPrompt(prompt, aspectRatio);
  const priorRequestId = inFlightJobs.get(key);
  if (priorRequestId) {
    // D-05: check prior job's status before starting a new one
    const { data } = await http.get(`/requests/${priorRequestId}/status`);
    if (data.status === "completed") return data; // reuse — no second artifact
    // else: prior job is still queued/in_progress/failed — fall through and let the
    // caller decide whether to poll the existing job (not start a new one) or surface the failure
  }
  const { request_id } = await subscribe({ prompt, aspect_ratio: aspectRatio });
  inFlightJobs.set(key, request_id);
  return pollUntilDoneOrTimeout(http, request_id);
}
```
**Known limitation (flag for planner):** `inFlightJobs` is a module-level `Map` — it survives repeated tool calls within one running MCP server process, but is lost when the process restarts (e.g., a fresh `npm --prefix MCP/higgsfield start` on a new ephemeral GitHub Actions runner in Phase 5's `workflow_dispatch` flow). Cross-process idempotency would require persisting this map externally (R2 via `MCP/storage`, mirroring `MCP/etsy/src/remoteTokenStore.ts`'s ephemeral-runner pattern) — not built here; see Open Questions.

### Pattern 4: Registry entry shape (for HIGGS-02)
**What:** `mcp-registry.yaml`'s `higgsfield` entry, rewritten to mirror `assets`/`analytics`'s `build_in_house` shape.
**When to use:** Editing `mcp-registry.yaml` (lines ~99-120 currently).
**Example — required fields per `Scripts/regen-mcp-md.mjs`'s validation (all must be non-empty strings when `status: evaluated`):**
```yaml
- name: higgsfield
  category: product_platforms
  role_fr: "Generation d'images (Flux) — wrapper in-house autour de @higgsfield/client."
  status: evaluated
  status_label: "Build in-house — wrapper @higgsfield/client (v2, HF_API_KEY/HF_API_SECRET)"
  maturity: beta   # or "unknown" until a live test call succeeds per D-07
  compatibility:
    claude_code: true
    workflow_engine: false
    cloudflare: false
  decision: build_in_house
  security_gate:
    verdict: not_applicable   # mirrors assets/analytics — no OSS candidate scored
    failed_rules: []
    evaluated: false
  justification: >
    [Must state: the hosted remote (mcp.higgsfield.ai/mcp) has no headless/service-account
    auth path — browser login only, confirmed unworkable for GitHub Actions runners (see
    CONCERNS.md "Higgsfield Headless Auth Unresolved"). @higgsfield/client is Higgsfield's
    own official SDK (npm, MIT, ~120K downloads/month, github.com/higgsfield-ai/higgsfield-js)
    and documents exactly the HF_API_KEY/HF_API_SECRET headless auth this milestone needs —
    no OSS alternative search was necessary because this is a first-party SDK for the vendor
    already selected, not a build-vs-buy candidate search. State the D-07 live-test status here
    once known: "SDK integration built and unit-tested (mocked); live generate_image call
    [pending credentials | confirmed successful on <date>]."]
  rejected_alternatives:
    - name: "hosted remote MCP (mcp.higgsfield.ai/mcp)"
      reason: >
        Browser-login-only auth; no service-account/API-key path exists for this endpoint,
        making it unusable from headless GitHub Actions runners. This is a replacement, not
        a build-vs-buy comparison against a third-party OSS candidate.
      failed_rules: []
```
**Validation note:** `regen-mcp-md.mjs` requires `status: "evaluated"` entries to have non-empty `justification` AND non-empty `security_gate.verdict` — both satisfied above. `status_label` (not `status`) is what's rendered into `MCP.md`'s table row.

### Anti-Patterns to Avoid
- **Using v1 `HiggsfieldClient.generate()`:** Deprecated per the SDK's own README; different auth header shape (`hf-api-key`/`hf-secret` vs v2's `Authorization: Key ...`); no reason to introduce it for new code.
- **Relying on `jobSet.isCompleted` after calling v2 `subscribe()`:** The v2 client's `subscribe()` returns a raw `V2Response` object (`{status, request_id, status_url, cancel_url, images?, video?}`), **not** a `JobSet` class instance. `JobSet`'s `isCompleted`/`isFailed`/etc. getters only exist on the v1 flow's `JobSet` model. The v2 README's own example (`if (jobSet.isCompleted)`) does not match the actual v2 `client.js` return value — check `response.status === 'completed'` (a plain string) instead. See Common Pitfalls below.
- **Setting `maxPollTime: 60000` on the client config and calling `subscribe(..., { withPolling: true })` to get the 60s cap "for free":** Works, but the SDK throws a generic `TimeoutError` with no `request_id` context accessible to the caller after the throw (the SDK swallows the partial state), and the client-level config applies to *every* call from that client instance, not per-request. Prefer Pattern 2 (`withPolling: false` + own loop) for explicit control and testability.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|--------------|-----|
| Kicking off a Higgsfield generation job | Raw `axios.post` to `platform.higgsfield.ai` endpoints | `@higgsfield/client/v2`'s `subscribe(endpoint, { input, withPolling: false })` | Handles auth header construction, retry/backoff (`maxRetries`/`retryBackoff` config), and the `Authorization: Key ...` format correctly — reimplementing this is pure risk for zero benefit |
| Auth header construction | Manual `Authorization` header string building | SDK's internal `initializeClient()` (invoked via `subscribe()`/`configure()`) | Header format (`Key KEY_ID:KEY_SECRET`) and credential precedence (`HF_CREDENTIALS`/`HF_KEY` first, then `HF_API_KEY`+`HF_API_SECRET`) are already correct in the SDK — don't reimplement, just consume via `subscribe()`/`config()` |
| Retry/backoff on transient 5xx during the initial POST | Custom retry loop | SDK's built-in `retryWithBackoff` (configured via `maxRetries`/`retryBackoff`/`retryMaxBackoff` on `createHiggsfieldClient()`) | Already implemented and exercised in the SDK; only the *status-check GET* needs a hand-rolled call (see below), not the generation POST |

**Key insight:** Almost everything is legitimately covered by the SDK — the one gap (status-check by `request_id` outside of an active `subscribe()` call) is a genuine hole in the SDK's public API, not a case of "the wrapper reinventing something that already exists." Confirmed by reading `dist/v2/index.d.ts`'s full export list (`HiggsfieldClient` interface only exposes `subscribe`/`configure`) and `dist/index.d.ts`'s v1 export list (no `getStatus`-shaped method either).

## Common Pitfalls

### Pitfall 1: README's v2 example doesn't match the SDK's actual v2 return type
**What goes wrong:** Code written against the README (`if (jobSet.isCompleted) { ... jobSet.jobs[0].results?.raw.url }`) will silently fail — `subscribe()`'s return value in v2 has no `.isCompleted` getter and no `.jobs` array; it's `{status: string, request_id, images?: [{url}], video?: {url}}`.
**Why it happens:** The README was likely written for an aspirational/earlier design (there's a `JobSet.pollV2()` method in the codebase that *does* do this conversion — mapping `images[0].url` into a `results.raw`/`results.min` shape — but it's not what `v2/client.js`'s exported `subscribe()` actually calls).
**How to avoid:** Check `response.status === "completed"` and read `response.images[0].url` directly (or `response.video.url` for video). Verified by reading `dist/v2/client.js` line-by-line — this is not a docs-only claim.
**Warning signs:** `jobSet.isCompleted` evaluates to `undefined`/falsy even when the generation actually succeeded; `.jobs` is `undefined`.

### Pitfall 2: No public status-check method for an arbitrary `request_id`
**What goes wrong:** Planning `get_generation_status` as "call the SDK's status method" will stall — there isn't one exported. `HiggsfieldClient` (v2 interface) only exposes `subscribe` and `configure`.
**Why it happens:** The SDK's design assumes you always poll *from within* a `subscribe()` call (`withPolling: true`), not standalone.
**How to avoid:** Implement the status GET directly (Pattern 2/3 above) — same endpoint (`/requests/{request_id}/status`) and same auth header the SDK builds internally, so it's not guessing at an undocumented endpoint, just reusing the one already proven to work inside `subscribe()`.
**Warning signs:** Searching the SDK's TypeScript types for `getStatus`/`checkStatus`/`status(` comes back empty.

### Pitfall 3: Job IDs aren't derivable from input — idempotency needs persisted state
**What goes wrong:** Assuming "the wrapper can recompute the same job ID for the same brief" (making idempotency stateless) doesn't hold — `request_id` is a server-assigned UUID (example in README: `d7e6c0f3-6699-4f6c-bb45-2ad7fd9158ff`), unrelated to the input prompt.
**Why it happens:** Some generation APIs support client-supplied idempotency keys; Higgsfield's does not appear to (no such parameter is documented in any endpoint's input shape found in `dist/v2/types.d.ts`).
**How to avoid:** Persist `{promptHash: request_id}` explicitly (Pattern 3). Decide explicitly whether Phase 2 scopes this to in-process only (simple, testable, matches `MCP/storage`'s "no live external calls in tests" convention) or needs cross-process durability now (adds R2 dependency, likely Phase 4/5 territory since staging to R2 is already AGENT-01's job).
**Warning signs:** A design review assumes "just recompute the ID" is possible.

### Pitfall 4: Client-level `maxPollTime`/`pollInterval` config is global, not per-call
**What goes wrong:** Setting `maxPollTime: 60000` when constructing the client applies to *every* `subscribe()` call from that client instance for the process's lifetime — fine for a single-purpose MCP server (only ever calling one endpoint), but worth being deliberate about rather than assuming it's a per-request option.
**Why it happens:** `Config` is constructed once per `createHiggsfieldClient()`/`configure()` call and stored as `globalConfig` (v2) — there's no per-`subscribe()`-call override for `maxPollTime`/`pollInterval` in the v2 `SubscribeOptions` type.
**How to avoid:** Either (a) accept the global-config timeout for the whole wrapper (simple, matches D-04's single fixed 60s cap — no per-call variation is needed anyway), or (b) bypass the SDK's built-in polling entirely (Pattern 2, `withPolling: false` + own loop) for full control. Recommend (b) for explicit, testable timeout-error behavior.
**Warning signs:** N/A for this phase, since D-04 only needs one fixed timeout value — flagging for awareness, not as a blocker.

### Pitfall 5: `Config.maxRetries` is hard-capped at 5
**What goes wrong:** `new Config({ maxRetries: 10 })` throws `Error('maxRetries cannot be greater than 5')` at construction time — a config typo could crash the MCP server at startup rather than failing a single call.
**Why it happens:** `Config`'s `validate()` (in `dist/config.js`) enforces `0 <= maxRetries <= 5` and `timeout > 0`, `pollInterval > 0`, `maxPollTime > 0` — synchronously, in the constructor.
**How to avoid:** Keep the wrapper's client construction wrapped in a try/catch at startup (or accept the crash-on-bad-config as intended fail-fast behavior, consistent with `r2ConfigFromEnv`'s throw-on-missing-var pattern) — don't expose `maxRetries` as a wrapper-configurable env var without validating the 0-5 range first.
**Warning signs:** MCP server fails to start with a `Config` validation error.

## Code Examples

### 1. Full env-var-driven client bootstrap (v2)
```typescript
// Source: @higgsfield/client v0.2.1, dist/v2/client.js + dist/auth.js (verified from published package)
import { createHiggsfieldClient } from "@higgsfield/client/v2";

// No explicit config needed if HF_API_KEY + HF_API_SECRET (or HF_CREDENTIALS="ID:SECRET") are
// already in process.env — createHiggsfieldClient() called with no args will lazily read them
// on first subscribe() call. Passing them explicitly here for clarity/testability:
const client = createHiggsfieldClient({
  apiKey: process.env.HF_API_KEY,
  apiSecret: process.env.HF_API_SECRET,
  // Not setting maxPollTime here — using withPolling: false and our own 60s loop instead (Pattern 2)
});
```

### 2. `generate_image` MCP tool registration
```typescript
// Source: repo pattern (MCP/storage/src/server.ts's registerTool shape) + SDK calls verified above
mcp.registerTool(
  "generate_image",
  {
    description: "Generate a design image from a text prompt (Flux, square 1:1, print-safe default)",
    inputSchema: {
      prompt: z.string().describe("Finished prompt string — no prompt engineering happens here"),
      aspect_ratio: z.string().default("1:1").describe("Higgsfield aspect ratio string, e.g. '1:1'"),
    },
    annotations: { readOnlyHint: false, destructiveHint: false },
  },
  async ({ prompt, aspect_ratio }) => {
    try {
      const result = await generateImageIdempotent(httpClient, subscribeInput, prompt, aspect_ratio);
      return { content: [{ type: "text", text: JSON.stringify({ url: result.images?.[0]?.url }) }] };
    } catch (err) {
      if (err instanceof HiggsfieldTimeoutError) {
        return { content: [{ type: "text", text: `Timeout: ${err.message}` }], isError: true };
      }
      throw err;
    }
  }
);
```

### 3. `get_generation_status` MCP tool registration
```typescript
mcp.registerTool(
  "get_generation_status",
  {
    description: "Check the status of a prior Higgsfield generation by request_id",
    inputSchema: { request_id: z.string() },
    annotations: { readOnlyHint: true },
  },
  async ({ request_id }) => {
    const { data } = await httpClient.get(`/requests/${request_id}/status`);
    return { content: [{ type: "text", text: JSON.stringify(data) }] };
  }
);
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|-------------------|---------------|--------|
| Higgsfield hosted remote MCP (`mcp.higgsfield.ai/mcp`), browser-login OAuth | In-house wrapper around official `@higgsfield/client` v2, `HF_API_KEY`/`HF_API_SECRET` | This phase (Phase 2, v1.1) | Unblocks headless CI (GitHub Actions) generation — the hosted remote had no service-account path |
| `@higgsfield/client` v1 (`HiggsfieldClient` class, `generate()`) | `@higgsfield/client` v2 (`@higgsfield/client/v2`, `subscribe()`) | Within the SDK's own versioning — v2 is "the modern, recommended way" per the SDK's own README, v1 marked deprecated | v2 uses simplified, obfuscated User-Agent, server-side-only enforcement (throws `BrowserNotSupportedError` in browser contexts — irrelevant here but confirms server-first design intent), single-string `credentials` option |

**Deprecated/outdated:**
- `@higgsfield/client` v1 (`HiggsfieldClient`, `client.generate()`): still functional but explicitly deprecated by the vendor; do not use for new code.
- `.planning/codebase/STACK.md`'s/`INTEGRATIONS.md`'s references to `HIGGSFIELD_API_KEY` (singular, old naming) and "browser login via Higgsfield account": both stale, superseded by this phase's `HF_API_KEY`/`HF_API_SECRET` decision — these codebase docs will need a refresh pass (not necessarily in this phase's scope, but flag for the planner).

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|----------------|
| A1 | `'flux-pro/kontext/max/text-to-image'` is the correct/only v2 endpoint string for a "Flux, default model" generation matching D-01's intent | Architecture Patterns, Code Examples | Low-medium — this exact string is the only Flux-family endpoint shown anywhere in the SDK's README/types; it is plausible other Flux variants (e.g. a plain `flux` or `flux-schnell` endpoint) exist and are cheaper/faster/more appropriate, but they're undocumented in the package itself and `docs.higgsfield.ai` returned 401 in prior research (per STATE.md). Needs a live-credentials check (D-06/D-07) to confirm this is the right endpoint, or find a better one, before the registry justification is finalized. **RESOLVED FALSE 2026-07-29 (plan 02-03):** settled false in a stronger way than anticipated — a live credentialed `GET /models` call returned 13 models total, zero Flux-branded of any variant. No Flux endpoint exists on this account/API to enumerate or reconcile. Reda approved `higgsfield-ai/popcorn/auto` as the replacement default the same day; see `02-CONTEXT.md` D-01 amendment. |
| A2 | `aspect_ratio: "1:1"` is a valid/accepted value for the `flux-pro/kontext/max/text-to-image` endpoint (only `"9:16"` is shown in the README's own example) | Standard Stack, Code Examples | Low — `1:1` is an extremely standard aspect-ratio string and D-02 explicitly wants square output; if the live API rejects it, the wrapper's error will surface it clearly (400/422 → `BadInputError`/`ValidationError`) rather than fail silently, and this is exactly what D-07's live-test gate exists to catch. |
| A3 | `safety_tolerance` and `seed` fields shown in the README's Flux example are optional (not required) for a minimal `generate_image` call | Code Examples | Low — no formal JSON schema for this specific endpoint is available in the shipped package (it's absent from `EndpointInputMap`); if `safety_tolerance` turns out to be required, the wrapper's thin pass-through (D-03) means `Design-Agent`, not the MCP, would need to always include it — worth confirming once credentials exist. |
| A4 | Higgsfield Cloud API base URL for actual generation calls is `https://platform.higgsfield.ai` (SDK's hardcoded default), distinct from `https://cloud.higgsfield.ai` (the key-management dashboard mentioned in secondary web sources) | Summary, Code Examples | Low — the SDK's own compiled `config.js` hardcodes `baseURL: 'https://platform.higgsfield.ai'` as the default, which is a directly-observed fact (HIGH confidence), not assumed; only the *dashboard-vs-API domain split* claim itself comes from a secondary web source (LOW-MEDIUM confidence) rather than official docs. |
| A5 | Higgsfield Cloud's free tier/rate limits are sufficient for this milestone's generation volume | STATE.md pending todo (unresolved by this research) | Medium — could not be verified without an account; multiple secondary sources agree pricing is credit-based ($15-$99/mo tiers) and rate limits are unpublished. This remains an open item requiring a live account check, not something this research can resolve. |

**If this table is empty:** N/A — see entries above; all are LOW-MEDIUM risk and each has a concrete verification path (a live credentialed test call, which D-07 already mandates before the registry justification is finalized).

## Open Questions (RESOLVED)

1. **RESOLVED — Should `MCP/higgsfield` be wrapped in the shared read-only gate (`MCP/shared/readonlyGate.ts`), matching `MCP/etsy` and `MCP/printify`?**
   - What we know: Both other *external, write-capable, consequential* MCPs (`etsy`, `printify`) are spawned through `runReadOnlyGate()` in their `run.ts`, requiring `ALLOW_WRITES=true` to permit non-`get_`/`list_`-prefixed (or non-`readOnlyHint`) tool calls. `MCP/storage` (internal infra) does not use it. `generate_image` costs real money/credits per call and is arguably in the same risk category as `printify`'s writes.
   - What's unclear: CONTEXT.md doesn't lock this decision either way — it's not mentioned in the Decisions or Claude's Discretion sections.
   - Recommendation: Flag to the planner/user as a genuine open architectural question rather than silently deciding either way — the pattern strongly suggests "yes, gate it," but it wasn't part of the discussed scope.
   - Resolution: Plan 02-01 Task 3 deliberately does NOT wire `MCP/higgsfield` into the shared read-only gate. ROADMAP Phase 2 success criterion 1 requires `generate_image` to return an image with only `HF_API_KEY`/`HF_API_SECRET` present in the environment — the gate additionally requires `ALLOW_WRITES=true`, which would contradict that criterion. The `readOnlyHint: false` annotation is retained on `generate_image` so the gate can be added later without touching tool code; D-04's 60s cap and D-05's check-before-kickoff idempotency serve as compensating controls in the interim (recorded as threat T-02-04, disposition "accept", in 02-01-PLAN.md's threat model).

2. **RESOLVED — Should idempotency state persist beyond one MCP server process (R2-backed), or is in-process-only acceptable for Phase 2?**
   - What we know: In-process-only is simple, testable without live credentials, and technically satisfies HIGGS-03's text within a single process lifetime. Cross-process durability (surviving separate ephemeral GitHub Actions runs) requires R2 persistence, mirroring `MCP/etsy`'s token pattern, and would introduce a `MCP/higgsfield` → `MCP/storage` coupling.
   - What's unclear: Whether Phase 5's `workflow_dispatch`-triggered `Niche-To-Draft` routine will retry a failed `generate_image` call *within the same workflow run* (same process — in-process cache suffices) or via a *separate* workflow re-trigger (new process — in-process cache is lost).
   - Recommendation: Build in-process-only for Phase 2 (satisfies the literal requirement, keeps scope contained), document the cross-process gap explicitly in `MCP/higgsfield/README.md`'s "Statut" section, and let Phase 5's LOOP-02/LOOP-03 failure-handling design (already flagged in STATE.md as "a Phase 5 core deliverable") decide whether to close it there.
   - Resolution: In-process-only decided for Phase 2, per Plan 02-01 Task 2; cross-process gap deferred to Phase 5 as documented above.

3. **RESOLVED — What is the exact/complete input schema for the Flux endpoint(s), and is `'flux-pro/kontext/max/text-to-image'` really the right one for "default Flux, print-safe square"?**
   - What we know: This exact endpoint string is Higgsfield's own README example; the package ships no formal schema for it (`EndpointInputMap` only documents DoP/Speak/Soul).
   - What's unclear: Whether a plainer/cheaper Flux variant exists and is more appropriate; whether `safety_tolerance`/`seed` are required.
   - Recommendation: Treat as a D-07-gated verification item — confirm against the live API once `HF_API_KEY`/`HF_API_SECRET` exist, before finalizing the registry justification.
   - Resolution: Plan 02-03 Task 1 runs a live probe against the endpoint to verify this assumption before finalizing.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|--------------|-----------|---------|----------|
| Node.js | MCP server runtime (`node --experimental-strip-types`) | ✓ (assumed present — used by `MCP/storage`/`MCP/etsy` already in this repo) | — (not independently re-checked this session; unchanged from existing repo baseline) | — |
| `HF_API_KEY` / `HF_API_SECRET` (Higgsfield Cloud credentials) | Live `generate_image` test call (D-07), final registry justification (HIGGS-02) | ✗ (per D-06, confirmed by the user) | — | None for the live-test/registry-flip portion of HIGGS-02 — this is a hard, acknowledged phase-completion gate, not something research/planning can route around. The SDK integration, timeout/retry logic, and tests (mocked) have no fallback-needed — they don't require live credentials. |
| npm registry access | `npm install @higgsfield/client` | ✓ (confirmed this session — package installed/inspected successfully) | `@higgsfield/client@0.2.1` | — |

**Missing dependencies with no fallback:**
- `HF_API_KEY`/`HF_API_SECRET` — blocks only the live-test-call and registry-status-flip portions of this phase (D-07's explicit, acknowledged gate). Does not block building/testing the wrapper itself.

**Missing dependencies with fallback:**
- None beyond the above — everything else needed for Phase 2 (SDK, MCP SDK, zod, test runner) is either already installed elsewhere in the repo or freely installable from npm.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Node.js built-in test runner (`node --test`) — no separate framework config file; same as `MCP/storage`/`MCP/etsy` |
| Config file | none — invoked directly via `package.json`'s `"test"` script (`node --experimental-strip-types --test "tests/**/*.test.ts"`) |
| Quick run command | `npm --prefix MCP/higgsfield test` |
| Full suite command | `npm --prefix MCP/higgsfield test` (same — this MCP's test suite is small/fast by design, config-loading and error-path only, mirroring `MCP/storage`) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|---------------------|--------------|
| HIGGS-01 | `higgsfieldCredsFromEnv()` throws a named error when `HF_API_KEY`/`HF_API_SECRET` missing; reads both when present | unit | `node --experimental-strip-types --test tests/higgsfieldClient.test.ts` | ❌ Wave 0 — create `MCP/higgsfield/tests/higgsfieldClient.test.ts` |
| HIGGS-01 | MCP server responds to `initialize` handshake over stdio with fake env vars (no live API call) | smoke | `node --experimental-strip-types --test tests/smoke.test.ts` | ❌ Wave 0 — create `MCP/higgsfield/tests/smoke.test.ts` (mirrors `MCP/storage/tests/smoke.test.ts`) |
| HIGGS-03 | Poll loop throws `HiggsfieldTimeoutError` after simulated 60s cap exceeded (inject a fake clock or a mock HTTP client that never returns `completed`) | unit | `node --experimental-strip-types --test tests/higgsfieldClient.test.ts` | ❌ Wave 0 — same file, additional test case; needs a mockable HTTP/poll interface (don't call live `platform.higgsfield.ai`) |
| HIGGS-03 | Idempotent retry: given a cached `promptHash → request_id` with prior status `completed`, a second `generateImageIdempotent()` call for the same prompt reuses the result and does not issue a second POST (assert on mock call count) | unit | `node --experimental-strip-types --test tests/higgsfieldClient.test.ts` | ❌ Wave 0 — same file |
| HIGGS-03 | Live `generate_image` call against real Higgsfield API succeeds and returns an image URL | manual (D-07-gated) | N/A — requires `HF_API_KEY`/`HF_API_SECRET`, run manually once credentials exist, not part of automated CI test suite (matches `MCP/storage`'s "no live external calls in tests" convention) | N/A |
| HIGGS-02 | `Scripts/regen-mcp-md.mjs` produces byte-identical `MCP.md` after the registry edit (i.e., the script itself already reflects the new entry correctly, no drift) | integration | `node Scripts/regen-mcp-md.mjs` (checked via `git diff --exit-code MCP.md` after running, or run-twice-and-diff) | ✓ Script already exists at `Scripts/regen-mcp-md.mjs` — no new test file needed, this is a direct script invocation + git diff check |

### Sampling Rate
- **Per task commit:** `npm --prefix MCP/higgsfield test` (fast — mocked only, no network)
- **Per wave merge:** same command (this MCP's suite is small; no separate "full suite" distinction needed)
- **Phase gate:** `npm --prefix MCP/higgsfield test` green, plus `node Scripts/regen-mcp-md.mjs` producing no diff, before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `MCP/higgsfield/tests/higgsfieldClient.test.ts` — covers HIGGS-01 (creds loading), HIGGS-03 (timeout, idempotent retry) — needs a mockable HTTP layer (inject an `axios`-compatible client or use a lightweight fetch-mock, since these tests must not call `platform.higgsfield.ai` live per the `MCP/storage` no-live-calls convention)
- [ ] `MCP/higgsfield/tests/smoke.test.ts` — covers HIGGS-01 (MCP initialize handshake), mirrors `MCP/storage/tests/smoke.test.ts` structure exactly (spawn `src/run.ts` with fake `HF_API_KEY`/`HF_API_SECRET` env vars)
- [ ] Framework install: none — Node's built-in test runner requires no new dependency

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|-----------------|---------|---------------------|
| V2 Authentication | Yes | `HF_API_KEY`/`HF_API_SECRET` read only from `process.env`, never hardcoded; `.env` gitignored (existing repo-wide `.gitignore` convention already excludes `.env`); GitHub Actions Secrets for CI, matching `etsy`/`printify`/`storage`'s existing pattern |
| V3 Session Management | No | Stateless HTTP calls per generation; no session/cookie concept in this MCP |
| V4 Access Control | Partial | Open question #1 above (read-only gate wrapping) is the relevant control point — `generate_image` costs money per call, similar risk profile to `printify`'s writes which are already gated |
| V5 Input Validation | Yes | `zod` schemas on `generate_image`/`get_generation_status` tool `inputSchema` (already the project-wide pattern); SDK itself surfaces `BadInputError`/`ValidationError` on 400/422 responses from the live API — don't swallow these, propagate as MCP tool errors |
| V6 Cryptography | No new surface | No cryptography implemented in this wrapper — auth is a static API key pair over TLS (`https://platform.higgsfield.ai`), same as `etsy`'s bearer token, no hand-rolled crypto |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|-------------------------|
| Secret leakage via error messages/logs (e.g., an `APIError`'s `responseData` accidentally including the request that contained the key in a header echo) | Information Disclosure | Never log full request/response objects containing `Authorization` headers; the SDK's error classes (`APIError.responseData`) come from the *response* body, not request headers, so this is lower risk than typical, but still worth a `// ponytail:`-style deliberate note in `server.ts` if any error object is logged/returned verbatim to the MCP client |
| Uncontrolled resource consumption (a runaway retry loop calling a paid generation API repeatedly) | Denial of Service (of the Higgsfield credit balance, not the app itself) | D-04's 60s cap + D-05's idempotent-retry-checks-before-new-job design directly mitigate this; the SDK's own `maxRetries` cap (hard-limited to 5, validated at `Config` construction) additionally bounds retry storms on the initial POST |
| SSRF via unvalidated webhook URLs (the SDK supports an optional `webhook: {url, secret}` param) | Tampering / SSRF | Not used this phase (D-03's thin pass-through + no webhook mentioned in CONTEXT.md) — if a future phase adds webhook support, the `url` must be validated/allowlisted before being passed to `subscribe()`, since it becomes a query param appended server-side by Higgsfield, not called by this wrapper directly, but still worth noting as a future risk if webhooks are ever added |

## Sources

### Primary (HIGH confidence)
- `@higgsfield/client@0.2.1` — full package extracted and read directly (`npm pack` + `tar -xzf`): `README.md`, `dist/index.d.ts`, `dist/v2/index.d.ts`, `dist/v2/client.d.ts`/`.js`, `dist/client.d.ts`/`.js`, `dist/auth.d.ts`/`.js`, `dist/types.d.ts`, `dist/v2/types.d.ts`, `dist/models/JobSet.d.ts`/`.js`, `dist/config.d.ts`/`.js`, `dist/errors.d.ts`, `dist/helpers.d.ts`, `dist/utils/retry.d.ts`, `dist/v2/schema-loader.d.ts`/`.js`, `dist/v2/client.test.js`, `package.json` — this is the actual shipped code, not marketing docs, and is the authoritative source for every SDK-behavior claim in this document
- `npm view @higgsfield/client` (version, repository, maintainers, publish dates, download counts via `api.npmjs.org`) — confirms package legitimacy
- Repo-local files read directly: `mcp-registry.yaml` (higgsfield/assets/analytics/printify entries, categories, scoring rubric), `Scripts/regen-mcp-md.mjs` (full source), `.mcp.json`, `MCP/storage/` (package.json, tsconfig.json, README.md, interface.md, src/run.ts, src/r2Client.ts, src/server.ts, tests/r2Client.test.ts, tests/smoke.test.ts), `MCP/higgsfield/` (existing README.md, interface.md, config.example.json), `MCP/etsy/src/ensureToken.ts`, `MCP/printify/src/run.ts`, `MCP/shared/readonlyGate.ts`, `.planning/codebase/STACK.md`/`INTEGRATIONS.md`/`CONCERNS.md`/`ARCHITECTURE.md`, `MCP.md`

### Secondary (MEDIUM confidence)
- WebSearch: "Higgsfield Cloud API HF_API_KEY HF_API_SECRET documentation platform.higgsfield.ai" — confirms `cloud.higgsfield.ai` as the credential-issuance dashboard (distinct domain from the SDK's `platform.higgsfield.ai` API base URL) and cross-checks the Python SDK's matching `HF_KEY`/`HF_API_KEY`/`HF_API_SECRET` env var behavior
- GitHub repo `higgsfield-ai/higgsfield-js` fetch — confirms repository identity match with the npm package's `repository` field

### Tertiary (LOW confidence)
- WebSearch: "Higgsfield API pricing credits per generation Flux" and "Higgsfield API rate limit requests per minute free tier trial credits" — multiple third-party blog/review sites agree pricing is credit-based ($15-$99/mo tiers) and rate limits are unpublished, but none is an official Higgsfield source; flagged in Assumptions Log (A5) and remains an open STATE.md todo requiring a live account check

## Metadata

**Confidence breakdown:**
- Standard stack (SDK identity, version, env vars, auth headers): HIGH — verified from the actual shipped package source, cross-checked against npm registry metadata and GitHub org
- Architecture (thin-wrapper pattern, project structure, registry entry shape): HIGH — directly mirrors existing, working repo patterns (`MCP/storage`, `assets`/`analytics` registry entries) read in full
- Pitfalls (README/implementation mismatch, missing public status-check method, non-derivable job IDs): HIGH — each is a direct code-read finding, not inference
- Live API behavior (exact Flux endpoint correctness, required vs optional params, pricing, rate limits): LOW — cannot be verified without credentials (D-06); explicitly gated to a future live-test step (D-07) already built into the locked decisions

**Research date:** 2026-07-29
**Valid until:** 2026-08-28 (30 days) for the SDK-surface findings (stable, versioned package); the LOW-confidence live-API items (Assumptions A1/A3/A5) have no reliable "valid until" — they need re-verification whenever `HF_API_KEY`/`HF_API_SECRET` actually become available, regardless of elapsed time
