# Project Research Summary

**Project:** EtsyOS — MCP Ecosystem (v1.1 Market/SEO/Design MCPs)
**Domain:** Automated niche-to-draft-listing pipeline (print-on-demand, Etsy) via 3 new MCP integrations
**Researched:** 2026-07-29
**Confidence:** MEDIUM-HIGH

## Executive Summary

This milestone wires up `market` (selloracle-mcp), `seo` (seerxo), and design generation (Higgsfield) as directly-installed MCPs — same pattern as the existing `etsy`/`printify` — and chains them into EtsyOS's first real niche→draft-listing loop: niche input → market (demand/niche score) → higgsfield (design generation) → Printify (existing, product creation) → seo (listing copy) → an Etsy draft.

The one genuine blocker going in — Higgsfield's headless/service-account auth — turned out to be resolvable, but not the way it looked. The hosted remote MCP currently wired in `.mcp.json` (`mcp.higgsfield.ai/mcp`) is OAuth-only and cannot run unattended; there is no "fix the auth" path for that specific server. The actual fix is to stop using it and build a thin in-house `MCP/higgsfield/` wrapper around Higgsfield's official `@higgsfield/client` SDK, which authenticates against a separate developer product (Higgsfield Cloud) with a long-lived API key/secret pair — architecturally identical to how `MCP/storage` already wraps the AWS S3 SDK for Cloudflare R2. No Adapter Layer is needed for any of this: `Market-Agent`, `Design-Agent`, `SEO-Agent`, `Publishing-Agent`, and `MCP/market`/`MCP/seo`/`MCP/higgsfield` already exist as scaffolded skeletons from before the v1.0 OSS-first reversal — this milestone implements them, it doesn't create new architecture.

The main risks are not technical unknowns so much as discipline gaps: skipping the registry's already-recorded `install_preconditions` (human verification) for the two low-star `market`/`seo` packages, and building the 5-stage pipeline's happy path without failure-halt/compensation logic — a mid-chain failure (especially the async, hosted-remote Higgsfield step) can otherwise silently produce a real, broken Printify product and Etsy draft that has to be found and cleaned up manually.

## Key Findings

### Recommended Stack

Two of the three new integrations are straightforward: `seerxo@1.13.0` (seo, global npm install, current as of 2026-07-26) and `com.selloracle/etsy-data` (market, pure remote HTTP, bearer-key auth, protocol `2025-06-18`) both wire into `.mcp.json` the same way `printify`/`higgsfield` already do. The interesting one is design generation — Higgsfield's consumer product (hosted MCP + CLI) is confirmed interactive-OAuth-only via three independent official sources, but Higgsfield Cloud (`cloud.higgsfield.ai`) issues a headless-compatible API-key/secret pair consumed by the official `@higgsfield/client` SDK (v0.2.1, MIT). A community alternative (`higgsfield-mcp` npm package) was checked and rejected — its GitHub repo returns 404, making it unauditable, functionally equivalent to a security hard-gate failure.

**Core technologies:**
- `@higgsfield/client@0.2.1` (official Node/TS SDK): design/asset generation, headless via `HF_API_KEY`/`HF_API_SECRET` — resolves the milestone's key blocker, wrapped in a new in-house `MCP/higgsfield/` package
- `seerxo@1.13.0` (npm global CLI): SEO domain — Etsy listing titles/descriptions/13 tags — registry-selected, current on npm
- `com.selloracle/etsy-data` (remote HTTP, no local package): market domain — niche/demand Blue Ocean scoring — registry-selected, key-based auth (revocable, headless-safe)
- `@modelcontextprotocol/sdk` (already a project dependency, currently pinned `^1.0.0` in `MCP/storage`): MCP server framework for the new higgsfield wrapper — reuse, don't add a second framework

### Expected Features

The loop is a 5-6 stage hard-dependency chain: niche input → `market.get_niche_score` → `higgsfield.generate_image` (+ poll `get_generation_status`) → stage the result through the already-adopted R2 `storage` MCP → `printify.upload_image` → `printify.create_product` → `seerxo generate` → `etsy_listing_create` (`state=draft`). Higgsfield is the one asynchronous, job-based stage in an otherwise all-synchronous chain, and needs explicit timeout/retry handling. No MCP in the chain owns niche→Printify blueprint/category mapping — this must be a hardcoded default for v1.1, not inferred.

**Must have (table stakes):**
- Niche-score lookup before spending design-generation credits (`market`, LOW complexity)
- Design/mockup generation from niche+product brief (`higgsfield`, MEDIUM-HIGH — the async stage)
- Asset staging through R2 before Printify sees it (LOW-MEDIUM — mandatory buffer, not optional)
- Printify product creation from the staged image (`upload_image` → `image_id` → `create_product`, MEDIUM — existing MCP, no new capability)
- SEO listing copy generation, hard-fail if seerxo returns fewer than 13 tags or no title (LOW)
- Etsy draft-listing creation (LOW — pure wiring of an already-CRUD-complete tool)
- An explicit, even if hardcoded, niche→Printify blueprint/category mapping (MEDIUM — a gap between stages, not an MCP capability)
- Per-stage failure short-circuiting so a bad step halts the chain rather than propagating garbage (MEDIUM)

**Should have (competitive):**
- `find_blue_ocean` niche discovery (proactive niche surfacing vs. requiring a human-supplied keyword)
- `get_top_shops`/`get_best_sellers` competitive context enriching the higgsfield prompt
- `market.profit_calculator` margin-aware niche filtering

**Defer (v2+):**
- QA/quality-control gate on generated designs, publish automation, daily analytics, continuous learning loop — all later VISION.md loop stages, explicitly out of this milestone
- `higgsfield.create_character` (Soul ID) for multi-product collection consistency — valuable once collections (multiple products per niche) exist, not this milestone's single niche→draft slice
- `seerxo analyze`/`optimize` retrofits on already-published listings — operates on existing listings, not new-draft generation

### Architecture Approach

The "Workflow Engine → Business Services → MCP Layer via a new Adapter Layer" constraint in PROJECT.md describes Backlog Phase 999.1 (`ADAPT-01`), not built code — every domain in `mcp-registry.yaml`, including `etsy`/`printify`, has `compatibility.workflow_engine: false`. The real, current pattern (confirmed directly against the codebase) is `Routines/<Name>/` → `Agents/<Name>/` → `MCP/<domain>/`, with agents calling MCPs directly. This milestone follows that existing precedent — no Adapter Layer, no new abstraction layer.

**Major components:**
1. `MCP/higgsfield/` — modified from a remote-HTTP stub to an in-house wrapper around `@higgsfield/client`, resolving the auth blocker
2. `MCP/market/`, `MCP/seo/` — modified from empty skeletons to implementations of the registry-selected candidates, plus new `.mcp.json` entries (currently missing both)
3. `Agents/{Market,Design,SEO,Publishing}-Agent/` — modified from skeletons to implementations; `Publishing-Agent` is the existing precedent for one agent calling multiple MCPs (already documented as calling `etsy`+`printify`+`publishing`) and covers both the Printify-create and Etsy-draft-create steps
4. `Routines/Niche-To-Draft/` — the one genuinely new directory, sequencing the 5 agent calls in order; `workflow_dispatch`-triggered only, not added to any cron schedule this milestone

### Critical Pitfalls

1. **Treating Higgsfield's auth gap as a code problem, not a business/vendor-confirmation problem** — confirm a headless auth surface exists (it does: Higgsfield Cloud) before writing any pipeline plumbing around it; don't discover this mid-build.
2. **Skipping the registry's recorded `install_preconditions` for `market`/`seo`** — both are low-star/new packages with a real supply-chain precedent (postmark-mcp, live ~1 week exfiltrating emails before detection); `decision: install` in the registry is not the same as the install-time human verification the precondition still requires.
3. **Building the pipeline's happy path without failure-halt/compensation logic** — a mid-chain failure (especially the async Higgsfield step) must hard-stop the chain, not silently produce a broken Printify product / Etsy draft; Printify product creation is the pipeline's first hard-to-reverse, real-world-visible action and needs a defined compensating action (delete/quarantine) if a later step fails.
4. **No per-call timeout/idempotent retry on the hosted-remote Higgsfield step** — without a bound, a slow/hung call either stalls the pipeline indefinitely or duplicate-creates artifacts on naive retry.
5. **Granting `market`/`seo` the same broad trust/scope as `etsy`/`printify` by default** — neither needs write access to Etsy/Printify; scope each to only its declared domain (the registry's own SEC-3 rule, applied operationally at install, not just on paper during audit).

## Implications for Roadmap

Based on research, suggested phase structure:

### Phase 1: Higgsfield Design-Generation Unblock
**Rationale:** The one true hard blocker — every downstream step (Printify product creation, SEO copy about a product, Etsy draft) depends on a design asset existing. Front-load this risk; do not discover late that it's unresolvable within the milestone's timebox.
**Delivers:** A working `MCP/higgsfield/` in-house wrapper around `@higgsfield/client`, authenticated via `HF_API_KEY`/`HF_API_SECRET`, replacing the OAuth-only hosted remote entry in `.mcp.json`. `mcp-registry.yaml`'s `higgsfield` entry updated from `not_yet_audited` to `build_in_house` with justification.
**Addresses:** Design/mockup image generation table-stakes feature
**Avoids:** Pitfalls 1, 2, 6 (auth-as-code-problem, session-token-for-CI, no timeout/idempotency)

### Phase 2: Market + SEO MCP Install
**Rationale:** Independent of Phase 1 (different MCPs entirely) — can run in parallel, but must complete its own human-verification gate before Phase 4 needs both wired.
**Delivers:** `market` (selloracle-mcp) and `seo` (seerxo) installed and verified per their `install_preconditions` (repo/package identity match, tarball-vs-repo diff, freshness re-check), new `.mcp.json` entries added, each scoped to only its declared domain (no Etsy/Printify write access).
**Uses:** `com.selloracle/etsy-data` remote HTTP entry, `seerxo@1.13.0` global npm install
**Implements:** `MCP/market/`, `MCP/seo/` (skeleton → implemented)
**Avoids:** Pitfalls 3, 4 (skipped human verification, excessive trust scope)

### Phase 3: Agent Implementation
**Rationale:** Depends on Phases 1-2 completing their respective MCP installs; `Design-Agent` specifically cannot be implemented until Higgsfield's design generation actually works.
**Delivers:** `Market-Agent`, `Design-Agent`, `SEO-Agent`, `Publishing-Agent` (Printify-create + Etsy-draft-create paths only) implemented from their existing skeletons — contracts, prompts, actual MCP-calling code.
**Addresses:** Per-agent reasoning for each pipeline stage

### Phase 4: Niche-to-Draft Orchestration
**Rationale:** Sequences the now-implemented agents; this is where the pipeline's central failure-handling design decision belongs, not an afterthought after a happy-path demo.
**Delivers:** New `Routines/Niche-To-Draft/` (workflow_dispatch, niche text input), the hardcoded niche→Printify blueprint/category default, R2 asset-staging step between Higgsfield and Printify, and — as this phase's core design requirement, not a stretch goal — explicit success/failure validation per step, hard-fail-and-halt on any step failure, and a compensating/cleanup action for Printify product creation specifically if a later step fails.
**Addresses:** The full niche→draft loop end to end; per-stage failure short-circuiting
**Avoids:** Pitfalls 5, 6 (silent garbage propagation, no timeout/idempotency) — these are this phase's defining constraint, not deferred hardening

### Phase Ordering Rationale

- Higgsfield unblock comes first because it's the one true hard dependency for every later phase's ability to demo end-to-end — if it's discovered unresolvable, that must be known before Phases 3-4 are built assuming it works.
- Market/SEO install can run in parallel with Phase 1 since both are independent MCP integrations with no shared dependency.
- Agent implementation must wait for both installs (Phase 3 depends on 1 AND 2) since `Publishing-Agent` alone spans both the Printify and Etsy MCPs, and `Design-Agent` specifically needs Higgsfield working.
- Orchestration is last because it only sequences already-implemented agents — building it earlier would mean sequencing agents that don't exist yet.
- Failure-handling is folded into Phase 4 as a first-class requirement (not "add hardening later") specifically because research found this is the single most consequential pitfall category — a happy-path-only demo creates real, live, broken artifacts that need manual cleanup.

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 1:** Higgsfield Cloud API practical integration — the official SDK's exact tool schema/parameter list (prompt structure, aspect ratio/model selection) wasn't found in this research pass; official docs endpoint returned 401 unauthenticated, so higgsfield's actual tool surface was triangulated from secondary sources (MEDIUM confidence) — needs direct MCP introspection once auth is wired.

Phases with standard patterns (skip research-phase):
- **Phase 2:** Well-documented — both `market`/`seo` install procedures and their existing registry `install_preconditions` are already fully specified.
- **Phase 3:** Follows the existing, well-documented `Agents/<Name>/` skeleton contract pattern (Memory/, Prompts/, config.yml) already used by `etsy`/`printify` agent implementations.
- **Phase 4:** Established distributed-systems patterns (saga/compensating-transaction, fail-fast) apply directly; no novel research needed, just disciplined implementation.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Market/seo verified via npm registry API + GitHub API + official docs; Higgsfield auth-surface split cross-verified across 3 independent official sources |
| Features | MEDIUM | Market/seo tool surfaces confirmed from repo READMEs (HIGH); Higgsfield's tool surface confirmed only via secondary sources — official docs endpoint returned 401 |
| Architecture | HIGH | Every claim grounded in direct reads of repo files (`.mcp.json`, `mcp-registry.yaml`, agent/routine READMEs), not external research |
| Pitfalls | MEDIUM | Web-corroborated across multiple independent sources (real postmark-mcp precedent, documented MCP headless-auth patterns), but no EtsyOS-specific incident history yet — these three risk areas are greenfield for this project |

**Overall confidence:** MEDIUM-HIGH

### Gaps to Address

- Higgsfield's exact MCP tool input schema (prompt structure, aspect ratio/model params) is unresolved by research alone — resolve during Phase 1 implementation via direct SDK/API introspection once credentials are obtained.
- The v1.1 niche→Printify blueprint/category mapping default (which physical product type to hardcode) is a product decision, not a research question — needs Reda's input during Phase 4 planning.
- Printify's exact size ceiling for URL-based (non-base64) image uploads wasn't found — only the 10MB base64 ceiling was confirmed; verify at Phase 4 implementation time.
- Whether Higgsfield Cloud's free tier (if any) covers this milestone's expected design-generation volume wasn't priced out — verify at Phase 1 install time, similar to the registry's existing `install_preconditions` pattern for market/seo.

## Sources

### Primary (HIGH confidence)
- https://github.com/simonlin1212/selloracle-mcp — market MCP tool list, input/output shapes, credit costs
- https://github.com/semihbugrasezer/seerxo — seo MCP tool list, Etsy-compliance enforcement, auth model
- https://registry.npmjs.org/seerxo, https://registry.npmjs.org/@higgsfield/client — npm registry API, version/publish-date verification
- https://higgsfield.ai/mcp, https://higgsfield.ai/cli, https://github.com/higgsfield-ai/cli, https://github.com/higgsfield-ai/higgsfield-js — official Higgsfield product/SDK docs confirming the OAuth-only vs. API-key auth-surface split
- https://api.github.com/repos/Storyvord/higgsfield-mcp — GitHub API, confirms rejected alternative's repo is 404/unauditable
- https://github.com/TSavo/printify-mcp — Printify MCP image-upload/product-creation flow (existing, already-adopted MCP)
- `mcp-registry.yaml`, `.mcp.json`, `.planning/PROJECT.md`, `.planning/codebase/ARCHITECTURE.md`, `.planning/codebase/STRUCTURE.md`, `.planning/codebase/INTEGRATIONS.md`, `.planning/codebase/CONCERNS.md`, `Agents/*/README.md`, `Routines/*/README.md`, `MCP/*/README.md` (this repo, read directly)

### Secondary (MEDIUM confidence)
- https://github.com/geopopos/higgsfield_ai_mcp — considered-and-rejected Python alternative wrapper (headless-capable but wrong-language-runtime)
- Secondary Higgsfield write-ups (FrankX, Loadout, TECHSY, MCP.Directory) — used to triangulate Higgsfield's tool surface since official docs were auth-walled
- https://thehackernews.com/2025/09/first-malicious-mcp-server-found.html, https://semgrep.dev/blog/2025/so-the-first-malicious-mcp-server-has-been-found-on-npm-what-does-this-mean-for-mcp-security/ — postmark-mcp supply-chain precedent
- https://learn.microsoft.com/en-us/azure/architecture/patterns/saga, https://learn.microsoft.com/en-us/azure/architecture/patterns/compensating-transaction — saga/compensating-transaction pattern applied to the Printify-product-creation failure scenario
- https://github.blog/ai-and-ml/generative-ai/multi-agent-workflows-often-fail-heres-how-to-engineer-ones-that-dont/, https://futureagi.substack.com/p/why-do-multi-agent-llm-systems-fail — multi-agent pipeline failure-mode research

### Tertiary (LOW confidence)
- WebSearch aggregate on "cloud.higgsfield.ai api-keys headless CI service account" — corroborates the HF_API_KEY/HF_API_SECRET pattern but is an aggregated search summary, not a directly-fetched primary source

---
*Research completed: 2026-07-29*
*Ready for roadmap: yes*
