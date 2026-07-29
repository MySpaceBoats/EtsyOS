# Phase 2: Higgsfield Design-Generation Unblock - Context

**Gathered:** 2026-07-29
**Status:** Ready for planning

<domain>
## Phase Boundary

Design generation runs unattended from a niche+product brief, with no interactive OAuth anywhere in the path. Concretely: an in-house `MCP/higgsfield/` wrapper around `@higgsfield/client`, authenticated via `HF_API_KEY`/`HF_API_SECRET`, replaces the OAuth-only hosted remote MCP (`mcp.higgsfield.ai/mcp`) currently registered in `.mcp.json`; the wrapper's `generate_image` + `get_generation_status` polling produces a single design image per niche+product brief with an explicit timeout and idempotent retry (no unbounded hang, no duplicate artifact on retry); `mcp-registry.yaml`'s `higgsfield` entry moves from `not_yet_audited` to `build_in_house` with written justification, and `MCP.md` still regenerates byte-identically via `Scripts/regen-mcp-md.mjs`.

</domain>

<decisions>
## Implementation Decisions

### Design generation defaults
- **D-01:** Default Higgsfield model/style is **Flux** — fast, general-purpose text-to-image, better fit for print-on-demand graphics than Soul (which is character/branding-consistency-focused and heavier for one-off niche art).
  - **AMENDED 2026-07-29 (plan 02-03):** Flux does not exist on this account/API at all — confirmed via a live credentialed `GET /models` call returning exactly 13 models, zero Flux-branded (DoP video x6, Popcorn Auto, 4 Soul variants, Soul ID). This is not a wrong-endpoint-string problem the original contingency plan (enumerate Flux variants, pick the plainest) can resolve. Reda explicitly approved replacing the default with **`higgsfield-ai/popcorn/auto`** the same day — closest fast/general-purpose text2image match to D-01's original intent; Soul remains ruled out per the original rationale (character/branding-consistency-focused, heavier for one-off niche art). `FLUX_ENDPOINT` in `higgsfieldClient.ts` renamed to `DEFAULT_MODEL_ENDPOINT` and repointed accordingly.
- **D-02:** Default output is **square (1:1), print-safe resolution** — matches common Etsy thumbnail framing and works as a safe default across most Printify blueprints (mugs, shirts, posters). No per-blueprint dimension lookup this phase.
- **D-03:** **Design-Agent owns prompt construction.** `MCP/higgsfield`'s `generate_image` stays a thin pass-through (prompt string in, image out) — no prompt engineering/templating inside the MCP wrapper. This matches the existing architectural rule that MCPs are stateless adapters and all reasoning lives in agents (see `.planning/codebase/ARCHITECTURE.md` "Stateless MCP Servers" anti-pattern).

### Timeout & retry mechanics
- **D-04:** Timeout is a **60-second poll cap**. `generate_image` kicks off the job, then polls `get_generation_status`; if not complete within 60s total, abort with an explicit timeout error (per HIGGS-03 — no unbounded hang).
- **D-05:** Idempotent retry works by **checking job status before retrying**: before starting a new generation for the same brief, the wrapper checks Higgsfield's job status for the prior request's job ID (if one exists). If that prior job actually completed after the client-side timeout, the wrapper reuses that result instead of creating a second artifact. This is the mechanism satisfying HIGGS-03's "exactly one artifact, not two" requirement.

### Credential & verification readiness
- **D-06:** Reda does **not currently have** Higgsfield Cloud `HF_API_KEY`/`HF_API_SECRET`. Research and planning proceed from the `@higgsfield/client` SDK's documented interface alone; no live test call is possible until credentials are obtained.
- **D-07:** The `mcp-registry.yaml` `higgsfield` entry's `build_in_house` justification (HIGGS-02) is **not considered fully evidenced until a successful `generate_image` test call has been made** during this phase (mirroring the assets/analytics precedent's evidence-based rigor — see `mcp-registry.yaml` `assets`/`analytics` entries). Because D-06 means credentials aren't available yet, **this is a live blocker on fully closing HIGGS-02**: the planner should structure Phase 2 so the wrapper/SDK integration, timeout/retry logic, and documentation can all be built and unit-tested (mocked, no live API — mirroring `MCP/storage`'s test convention) now, with the final registry justification + byte-identical `MCP.md` regen step gated on Reda supplying `HF_API_KEY`/`HF_API_SECRET` and a successful live test call. Do not mark HIGGS-02 done on SDK documentation alone.

### Claude's Discretion
- Exact Higgsfield SDK method/parameter names for model selection (`Flux`), aspect ratio, and job-status polling — subject to what research finds in `@higgsfield/client`'s actual API surface (STATE.md flags this as only MEDIUM confidence — official docs 401'd during prior research).
- Error message format/structure for the explicit timeout error.
- Whether the job-status check (D-05) needs any local state persisted between calls (e.g., last job ID cached) or can rely entirely on Higgsfield's own job ID being deterministically derivable from the brief — left to research/planning to resolve against the actual SDK.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements & scope
- `.planning/REQUIREMENTS.md` — HIGGS-01/02/03 (locked v1.1 requirements for this phase)
- `.planning/ROADMAP.md` Phase 2 section — goal, success criteria, dependencies
- `.planning/PROJECT.md` — Key Decisions table (Higgsfield-fix-is-a-replacement decision, core-generation-only scope), Out of Scope section
- `.planning/STATE.md` — Pending Todos (Higgsfield tool schema MEDIUM confidence, pricing/free-tier verification), Blockers/Concerns

### Registry & MCP wiring
- `mcp-registry.yaml` — `higgsfield` entry (lines ~99-118, currently `not_yet_audited`/`deferred`) to be updated to `build_in_house`; `assets` (line ~448) and `analytics` (line ~510) entries as the justification-writing precedent to mirror
- `.mcp.json` — currently wires `higgsfield` as `{"type": "http", "url": "https://mcp.higgsfield.ai/mcp"}`; must be rewritten to a local `npm --prefix MCP/higgsfield start` entry (matching `etsy`/`printify`/`storage`'s pattern)
- `Scripts/regen-mcp-md.mjs` — regenerates `MCP.md` from `mcp-registry.yaml`; must remain byte-identical after the registry edit

### Existing MCP wrapper (higgsfield — to be replaced)
- `MCP/higgsfield/README.md` — current "hosted remote, browser-login" documentation, to be rewritten
- `MCP/higgsfield/interface.md` — current "not enumerated, discovered dynamically" tool doc, to be rewritten with actual `generate_image`/`get_generation_status` schemas
- `MCP/higgsfield/config.example.json` — current config (URL only), to be rewritten for `HF_API_KEY`/`HF_API_SECRET`

### Pattern to mirror (in-house SDK wrapper, same shape)
- `MCP/storage/` (README.md, interface.md, package.json, tsconfig.json, src/, tests/, .env.example) — the established in-house MCP-wrapping-an-SDK pattern this phase should follow structurally (per STATE.md decision: "same shape as MCP/storage wrapping the S3 SDK")
- `MCP/storage/README.md` "Tests" section — convention of testing config-loading/error-paths only, no live external API calls in tests

### Codebase maps
- `.planning/codebase/STACK.md` — current Higgsfield status (remote-only, Phase 3 placeholder), env var conventions
- `.planning/codebase/INTEGRATIONS.md` — current Higgsfield integration description (stale on auth mechanism — REQUIREMENTS.md/PROJECT.md supersede it on the HF_API_KEY/HF_API_SECRET approach)
- `.planning/codebase/ARCHITECTURE.md` — MCP layer responsibilities, "Stateless MCP Servers" anti-pattern (informs D-03), error handling patterns
- `.planning/codebase/CONCERNS.md` — "Higgsfield Headless Auth Unresolved" entry (the blocker this phase resolves)

### Governance
- `VISION.md` — North Star governance gate referenced by the `higgsfield` registry entry's justification and by PROJECT.md's milestone framing

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `MCP/storage/` — fully-built in-house MCP wrapping an external SDK (`@aws-sdk/client-s3` for R2); directly reusable as a structural template (package.json/tsconfig.json/src layout/tests/.env.example) for the new `MCP/higgsfield/` wrapper around `@higgsfield/client`.
- `MCP/etsy/src/ensureToken.ts` / `MCP/etsy/src/run.ts` — existing token-refresh-before-call pattern; not directly reusable (different auth type — API key/secret vs OAuth) but shows the established "ensure valid auth, then call" wrapper shape.

### Established Patterns
- MCP servers are TypeScript, run via `node --experimental-strip-types` (no bundler) — `MCP/etsy/package.json`, `MCP/storage/package.json`.
- Config: `.env` locally (gitignored) + GitHub Actions Secrets in CI; `.env.example` documents required vars (`MCP/storage/.env.example` pattern) alongside a `config.example.json`.
- MCPs are stateless adapters — no reasoning, no session/state caching across calls (`.planning/codebase/ARCHITECTURE.md` "Stateless MCP Servers" anti-pattern) — informs D-03 (Design-Agent owns prompting, not the MCP).
- Tests use Node's built-in test runner, cover config-loading/error-paths only, no live external API calls (`MCP/storage` "Tests" convention) — informs the mocked-testing approach implied by D-07.

### Integration Points
- `.mcp.json` (repo root) — server registration point; higgsfield entry needs rewriting from `type: http` remote to `command: npm, args: [--prefix, MCP/higgsfield, start]` local entry.
- `mcp-registry.yaml` (repo root) — single source of truth for MCP status/decisions; `Scripts/regen-mcp-md.mjs` regenerates `MCP.md` from it (byte-identity gate).

</code_context>

<specifics>
## Specific Ideas

No specific visual/branding references given for generated designs — Flux + square print-safe defaults (D-01, D-02) apply generically across niches/products this phase.

</specifics>

<deferred>
## Deferred Ideas

None raised during this discussion — stayed within Phase 2's scope (Higgsfield auth + generation unblock only). `create_character`/Soul ID cross-product consistency remains deferred per REQUIREMENTS.md (not re-litigated here).

</deferred>

---

*Phase: 2-Higgsfield Design-Generation Unblock*
*Context gathered: 2026-07-29*
