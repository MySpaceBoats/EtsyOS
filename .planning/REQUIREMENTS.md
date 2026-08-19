# Requirements — EtsyOS v1.1 Market/SEO/Design MCPs

## v1 Requirements

### Higgsfield Design Generation

- [x] **HIGGS-01**: Headless/service-account auth resolved — an in-house `MCP/higgsfield/` wrapper around the official `@higgsfield/client` SDK, authenticated via Higgsfield Cloud's `HF_API_KEY`/`HF_API_SECRET`, replaces the OAuth-only hosted remote MCP entry in `.mcp.json`
- [x] **HIGGS-02**: `mcp-registry.yaml`'s `higgsfield` entry updated from `not_yet_audited`/`deferred` to `build_in_house` with justification, mirroring the `assets`/`analytics` precedent
- [x] **HIGGS-03**: `MCP/higgsfield` generates a single design image from a niche+product brief (`generate_image` + `get_generation_status` polling), with an explicit timeout and idempotent retry — no unbounded hang, no duplicate-artifact creation on retry

### Market MCP

- [x] **MARKET-01**: `market` MCP is implemented locally with a dated verification artifact; the recorded artifact explicitly states that the external selloracle candidate was not installed and that tarball/repository verification is not applicable to the in-house implementation
- [x] **MARKET-02**: `Market-Agent` returns a niche/demand score (`get_niche_score`) for a human-supplied niche keyword; the MCP is scoped to read-only access to its own API (no filesystem/shell access, no Etsy/Printify write access)

### SEO MCP

- [x] **SEO-01**: `seo` MCP is implemented locally with a dated verification artifact; the recorded artifact explicitly states that the external seerxo candidate was not installed and that tarball/repository verification is not applicable to the in-house implementation
- [x] **SEO-02**: `SEO-Agent` generates Etsy-compliant listing copy (title ≤140 chars, exactly 13 tags, description) from a Printify product's description + category; a response short of the full compliant set is treated as a hard failure, not a partial success

### Design & Product Agents

- [x] **AGENT-01**: `Design-Agent` generates one image via `MCP/higgsfield` from a niche + product brief, then stages the result through the existing `storage` (R2) MCP before any downstream handoff
- [x] **AGENT-02**: `Publishing-Agent` creates a Printify product from the staged design asset (`upload_image` → `create_product`), using an explicit, hardcoded niche→blueprint/category default for this milestone
- [x] **AGENT-03**: `Publishing-Agent` creates an Etsy draft listing (`state=draft`) from `SEO-Agent`'s generated copy and the created Printify product

### Niche-to-Draft Orchestration

- [x] **LOOP-01**: A new `Routines/Niche-To-Draft/` sequences `Market-Agent` → `Design-Agent` → `Publishing-Agent` (Printify create) → `SEO-Agent` → `Publishing-Agent` (Etsy draft) for a single human-supplied niche keyword; `workflow_dispatch`-triggered only, not added to any cron schedule this milestone
- [x] **LOOP-02**: Each pipeline step validates its output against a minimal schema before the orchestrator advances to the next step; any step failure halts the chain immediately — no partial or placeholder data propagates downstream
- [x] **LOOP-03**: If a failure occurs after Printify product creation succeeded, the orchestration deletes or quarantines that Printify product rather than leaving it live and untracked
- [x] **LOOP-04**: Each pipeline run is logged (which steps succeeded/failed, with what output, tagged by a run ID) to a durable location, so a failed or partial run is traceable after the fact

## Future Requirements (Deferred)

- `market.find_blue_ocean` proactive niche discovery (vs. single human-supplied keyword) — v1.2+
- `market.get_top_shops`/`get_best_sellers` competitive-context enrichment for the design prompt — v1.2+
- `market.profit_calculator` margin-aware niche filtering — v1.2+
- Dynamic niche→blueprint/category mapping (replacing the hardcoded v1.1 default) — v1.2+, once more than one product category is needed
- `higgsfield.create_character` (Soul ID) for cross-product visual consistency — deferred until multi-product collections exist (later VISION.md loop stage)
- `seerxo analyze`/`optimize` retrofits on already-published listings — out of this milestone's new-draft-only scope

## Out of Scope

- Building an Adapter Layer / Workflow Engine mediation layer this milestone — that's Backlog Phase 999.1 (`ADAPT-01`), deliberately deferred; `market`/`seo`/`higgsfield` wire in directly, same pattern as `etsy`/`printify`
- Building out `MCP/assets` or `MCP/knowledge` — both are unimplemented skeletons outside this milestone's 3 target domains (`market`, `seo`, `higgsfield`); use direct URL pass-through and in-routine JSON state instead
- QA/quality-control gate, publish automation, daily analytics tracking, continuous learning loop — later VISION.md loop stages (steps 6-10), explicitly deferred to future milestones
- Resolving the pre-existing Etsy CRUD write-gate or ephemeral-runner refresh-token persistence — tracked in the base ROADMAP.md, unrelated to this milestone's 3 target MCPs
- Re-litigating the `market`/`seo` candidate selection — already decided in `mcp-registry.yaml` (D-05/D-06 audit complete, v1.0); this milestone verifies install-time legitimacy and wires the loop, it does not re-audit the choice

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| HIGGS-01 | Phase 2 | Mapped |
| HIGGS-02 | Phase 2 | Mapped |
| HIGGS-03 | Phase 2 | Mapped |
| MARKET-01 | Phase 3 | Mapped |
| MARKET-02 | Phase 3 | Mapped |
| SEO-01 | Phase 3 | Mapped |
| SEO-02 | Phase 3 | Mapped |
| AGENT-01 | Phase 4 | Mapped |
| AGENT-02 | Phase 4 | Mapped |
| AGENT-03 | Phase 4 | Mapped |
| LOOP-01 | Phase 5 | Mapped |
| LOOP-02 | Phase 5 | Mapped |
| LOOP-03 | Phase 5 | Mapped |
| LOOP-04 | Phase 5 | Mapped |

**Coverage:** 14/14 v1 requirements have an implementation path and local verification artifact. Live acceptance remains conditional on Higgsfield credits, Etsy/Printify credentials and an explicit `ALLOW_WRITES=true` run; no live publication was performed during this implementation pass.
