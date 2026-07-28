# Architecture Research

**Domain:** Brownfield integration — wiring 3 new MCPs (`market`, `seo`, `higgsfield`) into an existing agent/routine automation system, v1.1 milestone
**Researched:** 2026-07-29 (supersedes the 2026-07-21 version of this file, written for v1.0's Adapter-Layer/MCP-Manager scope)
**Confidence:** HIGH (grounded directly in repo files: `.mcp.json`, `mcp-registry.yaml`, `Agents/*/README.md`, `Routines/*/README.md`, `MCP/*/README.md`, `.planning/codebase/*`, `.planning/ROADMAP.md`) — no external research needed for this question.

## Critical Finding First: the "Workflow Engine" constraint does not describe built code

PROJECT.md's Constraints section for this milestone states: *"MCPs communicate only with the Workflow Engine; no business component calls an MCP directly — non-negotiable per mission brief."* This does not match what's actually built:

- `mcp-registry.yaml` has a `compatibility.workflow_engine` flag on **every one of the 15 domains, including `etsy` and `printify`** — and it is `false` on all 15, with zero exceptions (verified: `grep -n workflow_engine mcp-registry.yaml` → 15 matches, all `false`).
- The mapped codebase architecture (`.planning/codebase/ARCHITECTURE.md`, 2026-07-21) documents the *actual* current data flow as `GitHub Actions → Routines → Agents → MCPs`, with agents calling MCPs directly: *"Agent calls MCPs (e.g., MCP/market, MCP/etsy)"* is step 4 of the primary data flow, and `Publishing-Agent` explicitly calls four MCPs directly (`quality`, `etsy`, `printify`, `assets`) in the documented secondary flow.
- This project's own v1.0-era research (the prior version of this file, 2026-07-21) informally labeled the existing **`Routines/` layer** as "Workflow Engine — existing, unchanged" while describing a **separate, never-built `Adapters/<domain>/` layer** as the actual strict-mediation seam. Those are two different things wearing the same name.
- The literal "Workflow Engine → Business Services → MCP Layer, via a new Adapter Layer; no business module calls an MCP directly" requirement is `ADAPT-01` in `.planning/milestones/v1.0-REQUIREMENTS.md`, scoped to **Backlog Phase 999.1** — and PROJECT.md for *this* milestone explicitly defers it: *"No Adapter Layer this milestone (Backlog 999.1 stays deferred) — direct install matches the existing etsy/printify/higgsfield wiring in `.mcp.json`."*

**Conclusion:** "Workflow Engine" is the name of a future compatibility target and a Backlog-999.1 deliverable (the strict Adapter Layer), not a component that exists today under enforced mediation. There is no code to integrate against for that meaning of the term. The "non-negotiable" constraint is aspirational end-state governance; PROJECT.md's own scope section already resolves the apparent conflict by choosing the existing precedent instead: agents call MCPs directly, exactly like `etsy`/`printify`/`higgsfield` do today. Roadmap phases for this milestone should not attempt to build or simulate an Adapter Layer / Workflow Engine mediation — that would silently re-scope Backlog 999.1 into this milestone.

## Standard Architecture (as it exists today)

### System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                    GitHub Actions (Cron + workflow_dispatch)         │
│   hourly.yml · daily.yml · weekly.yml · market.yml (all skeletons)   │
└────────────────────────────────┬──────────────────────────────────────┘
                                  │ invokes
┌────────────────────────────────┴──────────────────────────────────────┐
│                          Routines/<Name>/                              │
│  Market-Scan · Product-Generation · SEO-Optimization ·                │
│  Mockup-Generation · Publishing   (orchestration only — no reasoning) │
└────────────────────────────────┬──────────────────────────────────────┘
                                  │ invokes, in sequence
┌────────────────────────────────┴──────────────────────────────────────┐
│                          Agents/<Name>/                                │
│  Market-Agent · Design-Agent · SEO-Agent · Publishing-Agent           │
│  (each owns Memory/, Prompts/, config.yml; reads/writes Knowledge/)   │
└────────────────────────────────┬──────────────────────────────────────┘
                                  │ calls directly (documented, current pattern)
┌────────────────────────────────┴──────────────────────────────────────┐
│                          MCP/<domain>/                                 │
│  etsy (vendored) · printify (npm) · higgsfield (remote HTTP) ·        │
│  market (skeleton→selloracle-mcp) · seo (skeleton→seerxo) ·           │
│  storage (built, R2) · assets/knowledge (skeleton)                    │
└────────────────────────────────┬──────────────────────────────────────┘
                                  │
┌────────────────────────────────┴──────────────────────────────────────┐
│      Etsy API · Printify API · Higgsfield API · Cloudflare R2         │
└─────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities (existing, unchanged by this milestone)

| Component | Responsibility | Current status |
|-----------|----------------|-----------------|
| `Routines/<Name>/` | Sequencing, idempotence, logging to `/Logs/<Routine>/`. No decision logic (anti-pattern if it has any). | All 15 skeletons (`non-implemente`) |
| `Agents/<Name>/` | One reasoning domain; may call **multiple** MCPs if its role says so (`Publishing-Agent` is the precedent: etsy+printify+publishing) | 13 skeletons (`non-implemente`) |
| `MCP/<domain>/` | Stateless adapter for one external API; no reasoning | `etsy`/`printify` built+vendored, `storage` built (R2), `higgsfield` remote-only stub, `market`/`seo` skeleton (`interface.md` says "A definir") |
| `Knowledge/` (via `MCP/knowledge`) | Shared cross-agent state | **MCP/knowledge is itself a skeleton** — see gap below |
| `.mcp.json` | Registers which MCP servers Claude Code can invoke | Currently wires only `etsy`, `printify`, `storage`, `higgsfield` — **`market` and `seo` are absent** |

## Gaps this milestone must account for (verified against actual files, not assumed)

1. **`.mcp.json` is missing `market` and `seo` entries.** It currently has 4 servers (`etsy`, `printify`, `storage`, `higgsfield`); `market` and `seo` don't exist there yet even though `MCP/market/` and `MCP/seo/` directories already exist as skeletons. Adding them is a required, concrete first step — mechanically identical to the existing `printify` entry (`npm --prefix MCP/<domain> start`).

2. **`MCP/knowledge` (the shared-state mediator) is itself an unimplemented skeleton.** The documented architecture says agents pass state to each other via `Knowledge/` through `MCP/knowledge`, but that MCP has no interface defined ("A definir lors de l'implementation"). A 5-step pipeline (market → higgsfield → printify → seo → etsy draft) needs *some* way to pass the niche's chosen keyword, the generated design asset reference, and the Printify product ID from one agent invocation to the next. Do not block this milestone on building out the full `knowledge` domain (it's one of the 8 "not yet audited — deferred" domains, not one of this milestone's 3 targets). Recommended minimal fix: have the new orchestrating routine pass structured JSON directly between agent invocations within a single routine run (in-memory / a scratch file under `Logs/<Routine>/<run-id>/state.json`), and only write the final result (niche, design ref, Printify product ID, Etsy draft ID) to `Knowledge/` as a durable record — a narrow, unblocking use of the existing pattern rather than a full `MCP/knowledge` build-out.

3. **`Design-Agent`'s documented contract depends on `MCP/assets`** ("Genere images et mockups produits via le MCP `higgsfield` et le MCP `assets`") — but `assets` is registry-confirmed **build-in-house, and not this milestone's target** (only `market`, `seo`, `higgsfield` are). Building it now would silently expand scope. Recommended workaround: skip `MCP/assets` this milestone; have Design-Agent pass Higgsfield's returned asset URL straight to Publishing-Agent for Printify image upload (Printify's MCP already supports image upload from a URL). Revisit `MCP/assets` when a real need for asset lifecycle management (versioning, dedup, archival) shows up — consistent with VISION.md's "don't build ahead of shop-facing value" gate.

4. **No agent is named "Printify-Agent" or "Product-Agent."** Printify product creation is covered by `Publishing-Agent`, whose README already states its role as: *"Publie les listings sur Etsy et cree les produits correspondants sur Printify via les MCP `etsy`, `printify`, `publishing`."* This is the existing precedent for one agent calling multiple MCPs (it's the only agent documented that way) — reuse it rather than inventing a new agent for the Printify step.

## Recommended integration: reuse existing skeletons, add one new routine

No new `Agents/` or `MCP/` directories are needed — `Market-Agent`, `Design-Agent`, `SEO-Agent`, `Publishing-Agent`, `MCP/market`, `MCP/seo`, `MCP/higgsfield` all already exist as scaffolded skeletons from the original brownfield structure. This milestone's job is to **implement** those skeletons (flesh out `interface.md`, `config.yml`, prompts, actual MCP-calling code) and **add one new routine** for the end-to-end chain, because none of the 5 existing routines (`Market-Scan` [hourly], `Product-Generation` [daily: Market+Design], `Mockup-Generation` [daily], `SEO-Optimization` [daily], `Publishing` [daily: Publishing+Quality]) currently spans the full niche→draft chain in one sequence — they're separate cron-scheduled slices of the pipeline, not an on-demand, niche-parameterized, single run.

### New component: `Routines/Niche-To-Draft/` (new directory)

- **Trigger:** `workflow_dispatch` only for this milestone, with a `niche` text input (mirrors the existing `market.yml` skeleton's manual-trigger convention — do not add it to `hourly.yml`/`daily.yml` cron yet; VISION.md's loop is what's being proven here, not yet a scheduled production routine).
- **Responsibility:** sequencing and logging only (per the existing "Mixing Business Logic into Routines" anti-pattern already documented in `.planning/codebase/ARCHITECTURE.md`) — it invokes agents in order and logs to `/Logs/Niche-To-Draft/YYYY-MM-DD.md`; it does not itself decide anything about niche viability, design quality, or SEO copy.
- **Sequence** (each step = one agent call, each agent calls its one-or-more MCPs directly, per current pattern):
  1. `Market-Agent` (niche input) → `MCP/market` (selloracle-mcp) → niche/demand analysis
  2. `Design-Agent` → `MCP/higgsfield` → generated design asset (URL)
  3. `Publishing-Agent` → `MCP/printify` → creates Printify product from the design asset
  4. `SEO-Agent` → `MCP/seo` (seerxo) → title/description/13 tags for the product
  5. `Publishing-Agent` → `MCP/etsy` → creates the Etsy **draft** listing (not published) using the SEO copy + Printify product

This keeps every MCP call one hop from an agent (satisfies the *current*, real layering) and does not require inventing the Adapter Layer / Workflow Engine to satisfy an aspirational constraint that isn't built yet.

### Modified vs New — explicit

| Component | New or Modified | Notes |
|-----------|------------------|-------|
| `.mcp.json` | **Modified** | Add `market` and `seo` entries (same shape as `printify`) |
| `MCP/market/` | **Modified** (skeleton → implemented) | Wire to `com.selloracle/etsy-data` per registry decision + `install_preconditions` |
| `MCP/seo/` | **Modified** (skeleton → implemented) | Wire to `semihbugrasezer/seerxo` per registry decision + `install_preconditions` |
| `MCP/higgsfield/` | **Modified** | Resolve headless/service-account auth (currently browser-login only, CI-incompatible); update `mcp-registry.yaml` entry from `not_yet_audited` |
| `Agents/Market-Agent/` | **Modified** (skeleton → implemented) | Fill in agent contract, `Prompts/`, actual `MCP/market` calls |
| `Agents/Design-Agent/` | **Modified** (skeleton → implemented) | Call `MCP/higgsfield`; skip `MCP/assets` this milestone (see Gap 3) |
| `Agents/SEO-Agent/` | **Modified** (skeleton → implemented) | Call `MCP/seo` |
| `Agents/Publishing-Agent/` | **Modified** (skeleton → implemented, partial) | Only the Printify-product-create + Etsy-draft-create paths; publish/QA-gate paths stay out of scope |
| `Routines/Niche-To-Draft/` | **New** | The only new directory this milestone needs |
| `mcp-registry.yaml` | **Modified** | Update `higgsfield` entry post-audit; `market`/`seo` move from `evaluated`/`install` to actually-installed status |
| `MCP/assets`, `MCP/knowledge`, `Agents/Planning-Agent`, `Routines/Product-Generation`, `Routines/SEO-Optimization`, `Routines/Mockup-Generation`, `Routines/Publishing` | **Untouched** | Existing skeletons for other domains/routines; do not expand scope into them |

## Build order (dependency-driven)

1. **Higgsfield headless/service-account auth** — resolve first. It's the one true hard blocker: every downstream step (Printify product creation, SEO copy about a product, Etsy draft) depends on a design asset existing. `Market-Agent`/`MCP/market` and `SEO-Agent`/`MCP/seo` can be built in parallel with this since they're independent MCP installs, but the *end-to-end loop* cannot be exercised until Higgsfield auth works headlessly (or at minimum works from an interactive Claude Code session for the first manual test run).
2. **`market` install** (selloracle-mcp) — small, independent; honor the registry's `install_preconditions` (human verification of repo legitimacy; re-verify activity if >14 days have passed since the 2026-07-28 research date — check this at execution time, since it's now 2026-07-29).
3. **`seo` install** (seerxo) — same shape as step 2, independent of steps 1/2.
4. **`.mcp.json` update** — add `market`/`seo` entries once both installs are verified.
5. **Agent implementation** — `Market-Agent` → `Design-Agent` (only once step 1 is unblocked) → `SEO-Agent` → `Publishing-Agent` (Printify-create + Etsy-draft-create paths).
6. **`Routines/Niche-To-Draft/` build** — last, since it just sequences the now-implemented agents.
7. **`mcp-registry.yaml` status updates** — flip `higgsfield` from `not_yet_audited`, flip `market`/`seo` `status_label` to reflect actual install, once each step lands (matches the existing byte-identity-gated `MCP.md` generation convention from v1.0).

Do not parallelize step 1 behind steps 2-3 in a way that leaves Higgsfield as the last thing tried — if it's discovered late that Higgsfield's headless auth is unresolvable within this milestone's timebox, the whole loop cannot demo end-to-end regardless of how well `market`/`seo` turned out. Front-load the risk.

## Anti-Patterns to avoid (already documented in this repo — do not reintroduce)

### Anti-Pattern 1: Building an Adapter Layer / Workflow Engine "just to satisfy the constraint"

**What people might do:** Read PROJECT.md's Constraints section literally and start building a mediation layer this milestone.
**Why it's wrong:** That's explicitly Backlog Phase 999.1 (`ADAPT-01`), deliberately deferred by the VISION.md governance gate until a real collection ships. Building it now duplicates future work and blows the milestone's scope.
**Do this instead:** Follow the existing `etsy`/`printify`/`higgsfield` direct-wiring precedent for `market`/`seo` too — this is literally what PROJECT.md's own milestone scope says to do.

### Anti-Pattern 2: Putting pipeline decision logic in `Routines/Niche-To-Draft/README.md` or its workflow YAML

**What people might do:** Encode "if market score < threshold, stop" or "retry design generation on failure" directly in the routine.
**Why it's wrong:** Already documented as an anti-pattern in `.planning/codebase/ARCHITECTURE.md` — routines are sequencing/logging only; reasoning belongs in agents.
**Do this instead:** Push that logic into the relevant agent (e.g., `Market-Agent` decides if a niche is worth continuing; `Publishing-Agent` decides whether to retry Etsy draft creation).

### Anti-Pattern 3: Expanding into `MCP/assets` or `MCP/knowledge` to make the pipeline "feel complete"

**What people might do:** Notice `Design-Agent`'s README mentions `MCP/assets` and `Knowledge/` mentions `MCP/knowledge`, and build both out fully.
**Why it's wrong:** Both are out of this milestone's explicit target list (`market`, `seo`, `higgsfield` only); `assets` is registry-confirmed build-in-house but not prioritized; `knowledge` is one of the 8 "not yet audited — deferred" domains.
**Do this instead:** Use the minimal workarounds in Gaps 2 and 3 above (direct URL pass-through for assets; scratch-file/JSON state within a single routine run instead of a full knowledge-base build-out).

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| selloracle-mcp (`market`) | `streamable-http` per registry (`bearer-api-key-free-tier` auth) — same `npm --prefix MCP/market start` shape as `printify` in `.mcp.json` | Very small community (3 stars) — registry flags re-verification if >14 days since 2026-07-28 (i.e. now, at 2026-07-29, re-verification is not yet required but will be soon) |
| seerxo (`seo`) | `stdio`, no auth, npm package `seerxo@1.13.0` | Formerly published as `etsy-seo-mcp`; verify current npm name still resolves at install time |
| Higgsfield | remote HTTP MCP (`https://mcp.higgsfield.ai/mcp`), browser-login auth today | Headless/service-account auth is the one hard blocker for CI use — resolve before wiring the design step into anything scheduled |
| Printify (existing) | `MCP/printify`, npm `@tsavo/printify-mcp`, Bearer token | Already validated; reused unchanged as the product-creation step |
| Etsy (existing) | `MCP/etsy`, vendored OAuth2 PKCE | Draft-listing creation only this milestone — do not touch the publish/write-gate concerns tracked separately in `CONCERNS.md` |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| `Routines/Niche-To-Draft/` ↔ `Agents/*` | Sequential invocation, routine passes the niche string in, receives structured result out | New routine; matches existing Routine→Agent invocation pattern in `.planning/codebase/ARCHITECTURE.md` |
| `Agents/*` ↔ `MCP/*` | Direct MCP tool calls (current, real pattern — not "Workflow Engine"-mediated) | See Critical Finding above |
| Pipeline step-to-step state (niche → design ref → Printify product ID → SEO copy → Etsy draft) | Structured JSON passed within the single routine run; final result written to `Knowledge/` | Avoids depending on the unimplemented `MCP/knowledge` (Gap 2) |

## Sources

- `.planning/PROJECT.md` (this repo, read directly — Constraints, Context, Current Milestone sections)
- `.mcp.json` (this repo, root — read directly)
- `mcp-registry.yaml` (this repo, root — read directly, all 15 domain entries including `compatibility.workflow_engine`)
- `MCP.md` (this repo, root — generated view of the registry)
- `.planning/codebase/ARCHITECTURE.md`, `STRUCTURE.md`, `INTEGRATIONS.md`, `CONCERNS.md` (brownfield map, dated 2026-07-21)
- `.planning/ROADMAP.md` and `.planning/milestones/v1.0-REQUIREMENTS.md`, `v1.0-ROADMAP.md` (Backlog Phase 999.1 `ADAPT-01` definition)
- `.planning/research/ARCHITECTURE.md` (prior, 2026-07-21 version of this same file — used to cross-check the "Workflow Engine" naming ambiguity)
- `Agents/{Market,SEO,Design,Publishing,Quality,Planning}-Agent/README.md`, `Routines/{Market-Scan,Publishing,Product-Generation}/README.md`, `MCP/{market,seo,assets,knowledge}/README.md` (this repo — read directly to confirm actual, current skeleton contracts)
- `.github/workflows/*.yml` (this repo — confirms `workflow_dispatch` manual-trigger convention already used by `market.yml` and others)

---
*Architecture research for: EtsyOS v1.1 market/seo/design MCP integration*
*Researched: 2026-07-29*
