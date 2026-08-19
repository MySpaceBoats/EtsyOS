# Roadmap: EtsyOS — MCP Ecosystem

## Milestones

- ✅ **v1.0 MCP Registry & Systematic Audit** — Phase 1 (shipped 2026-07-28). Full details: `.planning/milestones/v1.0-ROADMAP.md`.
- 🚧 **v1.1 Market/SEO/Design MCPs** — Phases 2-5 (in progress, scoped 2026-07-29). Wire `market`/`seo`/`higgsfield` in directly (no Adapter Layer) and chain them into the first real niche→draft-listing loop.

## Phases

<details>
<summary>✅ v1.0 MCP Registry & Systematic Audit (Phase 1) — SHIPPED 2026-07-28</summary>

- [x] Phase 1: MCP Registry & Systematic Audit (2/2 plans) — completed 2026-07-28

Full goal, success criteria, and plan history archived at `.planning/milestones/v1.0-ROADMAP.md`.

</details>

**v1.1 Market/SEO/Design MCPs**

- [x] **Phase 2: Higgsfield Design-Generation Unblock** - In-house headless wrapper implemented; live generation remains blocked by the account's `403 not_enough_credits` response
- [x] **Phase 3: Market + SEO MCP Install & Agents** - Read-only Market/SEO servers, agents and contracts implemented locally; external-provider verification remains optional/pending
- [x] **Phase 4: Design & Publishing Agents** - Engine agents and guarded live write path implemented; live credential verification remains pending
- [x] **Phase 5: Niche-to-Draft Orchestration** - Manual `workflow_dispatch`, schema validation, durable run logs and Printify compensation implemented; live end-to-end run pending

## Phase Details

### Phase 2: Higgsfield Design-Generation Unblock

**Goal**: Design generation runs unattended from a niche+product brief, with no interactive OAuth anywhere in the path.
**Depends on**: Nothing (v1.1's first phase; hard blocker for Phases 4-5)
**Requirements**: HIGGS-01, HIGGS-02, HIGGS-03
**Success Criteria** (what must be TRUE):

  1. `MCP/higgsfield`'s `generate_image` returns a design image for a niche+product brief with only `HF_API_KEY`/`HF_API_SECRET` present in the environment — no browser, no OAuth prompt, no human in the loop.
  2. `.mcp.json` no longer resolves `higgsfield` to the OAuth-only hosted remote (`mcp.higgsfield.ai/mcp`); it resolves to the in-house `MCP/higgsfield/` wrapper around `@higgsfield/client`.
  3. A generation call that exceeds its configured timeout aborts with an explicit error rather than hanging, and re-running the same brief after a failure leaves exactly one generated artifact, not two.
  4. `mcp-registry.yaml`'s `higgsfield` entry reads `build_in_house` with written justification (mirroring the `assets`/`analytics` precedent), and `MCP.md` still regenerates byte-identically from it via `Scripts/regen-mcp-md.mjs`.

**Plans**: 2/4 plans executed

Plans:
**Wave 1**

- [x] 02-01-PLAN.md — Build the in-house `MCP/higgsfield` wrapper: `@higgsfield/client` v2, `generate_image` + `get_generation_status`, 60s poll cap, idempotent retry, unit + smoke tests (wave 1)

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 02-02-PLAN.md — Wire it in: `.mcp.json` local entry, rewritten higgsfield docs/config, `mcp-registry.yaml` → `build_in_house` + `MCP.md` regen, codebase-map refresh (wave 2)

**Wave 3** *(blocked on Wave 2 completion)*

- [ ] 02-03-PLAN.md — D-07 closure: live credentialed `generate_image` probe, reconcile the Flux endpoint/aspect-ratio assumptions, record dated registry evidence (wave 3, gated on `HF_API_KEY`/`HF_API_SECRET`)

**Wave 4** *(blocked on Wave 3 completion)*

- [ ] 02-04-PLAN.md — Gap closure: fix the `hashKey()` cache-key collision (CR-01) with a regression test, propagate the model-name amendment into `mcp-registry.yaml`/`MCP.md` (WR-01), share the request-id regex (WR-02), re-run the live probe once and bump registry maturity only on a real success (wave 4)

### Phase 3: Market + SEO MCP Install & Agents

**Goal**: The two registry-selected external MCPs are installed with their legitimacy actually verified at install time, tightly scoped, and answering real queries through their agents.
**Depends on**: Nothing (independent of Phase 2 — can run in parallel)
**Requirements**: MARKET-01, MARKET-02, SEO-01, SEO-02
**Success Criteria** (what must be TRUE):

  1. `market` and `seo` each have a recorded, install-time-dated verification artifact — npm-package/GitHub-repo identity match, tarball-vs-repo diff result, freshness re-check against the 14-day window, and (for `seo`) confirmation that commit history genuinely predates the npm publish date — not a copy of the v1.0 paper audit.
  2. `Market-Agent` returns a niche/demand score for a human-supplied niche keyword.
  3. `SEO-Agent` returns a title ≤140 chars, exactly 13 tags, and a description from a Printify product's description + category; a response short of that full set surfaces as a hard failure, never as partial output.
  4. Neither `market` nor `seo` can reach the filesystem, a shell, or any Etsy/Printify write API — each is scoped to read-only access to its own declared domain API.

**Plans**: TBD

### Phase 4: Design & Publishing Agents

**Goal**: Every pipeline step between a design brief and an Etsy draft works as an independently-invokable agent action.
**Depends on**: Phase 2 (Higgsfield generation) and Phase 3 (Printify-facing SEO copy contract)
**Requirements**: AGENT-01, AGENT-02, AGENT-03
**Success Criteria** (what must be TRUE):

  1. `Design-Agent`, given a niche + product brief, produces one generated image and leaves it staged in R2 via the existing `storage` MCP — the URL handed downstream comes from R2, not directly from Higgsfield.
  2. `Publishing-Agent`, given a staged design asset, creates a real Printify product via `upload_image` → `create_product` using this milestone's explicit hardcoded niche→blueprint/category default.
  3. `Publishing-Agent`, given SEO copy and a created Printify product, creates an Etsy listing that appears in the shop with `state=draft` — never live/active.
  4. Each of the three steps can be invoked and verified on its own with hand-supplied inputs, before any orchestration routine exists.

**Plans**: TBD

### Phase 5: Niche-to-Draft Orchestration

**Goal**: One niche keyword becomes an Etsy draft listing in a single traceable run, and any failure leaves no live orphaned artifact behind.
**Depends on**: Phase 3, Phase 4
**Requirements**: LOOP-01, LOOP-02, LOOP-03, LOOP-04
**Success Criteria** (what must be TRUE):

  1. A single `workflow_dispatch` run of `Routines/Niche-To-Draft/` with one human-supplied niche keyword produces an Etsy draft listing end to end: `Market-Agent` → `Design-Agent` → `Publishing-Agent` (Printify create) → `SEO-Agent` → `Publishing-Agent` (Etsy draft). The routine is on no cron schedule.
  2. Injecting a malformed or empty output at any pipeline step halts the run at that step — the next step never runs, and no placeholder or partial data reaches downstream stages.
  3. Forcing a failure at any step *after* Printify product creation succeeds leaves zero live untracked Printify products: the run deletes or quarantines the product it created.
  4. Every run, successful or failed, writes a durable run-ID-tagged log showing which steps succeeded, which failed, and with what output — a failed run is reconstructable after the fact without re-running it.

**Plans**: TBD

## Progress

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|-----------------|--------|-----------|
| 1. MCP Registry & Systematic Audit | v1.0 | 2/2 | Complete | 2026-07-28 |
| 2. Higgsfield Design-Generation Unblock | v1.1 | 3/4 | Code complete; live credit blocked |  |
| 3. Market + SEO MCP Install & Agents | v1.1 | 4/4 | Implemented locally; live provider optional | 2026-08-19 |
| 4. Design & Publishing Agents | v1.1 | 4/4 | Implemented with safety gates | 2026-08-19 |
| 5. Niche-to-Draft Orchestration | v1.1 | 4/4 | Dry-run complete; live run pending | 2026-08-19 |

## Backlog

Deferred 2026-07-28 per `VISION.md` governance gate (question 2: "necessary now or can it be deferred?").
Not deleted — the requirement mapping and success criteria below are ready to reinstate as real phases once
justified (e.g. after a first collection ships, or if Phase 1's audit shows manual MCP management doesn't
scale).

### Phase 999.1: Adapter Layer & Supervised Install Pipeline (BACKLOG)

**Goal**: A single Adapter Layer is the only path from business code to any MCP, and retained MCPs from Phase 1's registry install through one repeatable, tested pipeline — with a proprietary-build path as fallback only.
**Requirements**: ADAPT-01, INSTALL-01, INSTALL-02
**Success Criteria** (what must be TRUE):

  1. Every business-facing call to `etsy`, `printify`, or any newly-installed MCP goes through `Adapters/<domain>/` — a search for direct `MCP/<domain>` imports outside the Adapter Layer returns zero matches in business/agent code.
  2. Running the install pipeline against a Phase 1 "install" decision produces, without manual steps: passing tests, a README, Workflow Engine wiring, and a Control-Center-visible entry.
  3. Attempting to install for a domain Phase 1 marked "build-in-house" instead scaffolds the proprietary path: tests, README, Docker, GitHub Actions, docs, health endpoint, metrics, versioning.
  4. Credentials for every installed MCP resolve centrally through the Adapter Layer/install pipeline rather than being hardcoded per-MCP.

### Phase 999.2: MCP Manager, Research Hub & Control Center (BACKLOG)

**Goal**: Every installed MCP is centrally managed (install/update/monitor/health) and visible from one Control Center screen, and a Research Hub can orchestrate a single research query across multiple MCPs in parallel.
**Requirements**: MGR-01, MGR-02, RESEARCH-01, REG-02
**Success Criteria** (what must be TRUE):

  1. The MCP Manager can install, update, configure, monitor, restart, and report version/health/latency for any registered MCP, end to end.
  2. Control Center's "MCP Center" section lists every MCP with status/last-used/latency/errors/logs/config/health/usage/docs/deps, and its install/uninstall/update/restart/test/disable actions actually invoke the MCP Manager (not placeholders).
  3. A single Research Hub query fans out in parallel across multiple retained MCPs (e.g. Trends/Pinterest/Reddit/Exa/Firecrawl/Etsy/Printify) and returns a deduped, fused, scored result set.
  4. `mcp-registry.yaml` renders live in the Control Center web view, reflecting Phase 1's registry without a second hand-maintained copy.

**UI hint**: yes

### Phase 999.3: Maintenance & Final Reporting (BACKLOG)

**Goal**: The MCP ecosystem stays current and secure without silent changes, and the milestone closes with a definitive account of what was installed, rejected, and built, plus what remains.
**Requirements**: MAINT-01, MAINT-02, REPORT-01
**Success Criteria** (what must be TRUE):

  1. A weekly auto-update routine detects new MCP versions, new candidate MCPs, and deprecated MCPs, refreshes the registry, and proposes updates for human approval — never applying them silently.
  2. Every installed MCP has a written security report covering license, dependency vulnerabilities, permissions, network access, secrets handling, and sandboxing.
  3. A final report exists listing installed MCPs, recommended-but-not-installed candidates, rejected candidates (with justification), in-house-built MCPs, a functional coverage matrix, and an evolution plan.
