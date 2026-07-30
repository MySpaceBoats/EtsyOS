---
gsd_state_version: 1.0
milestone: v1.1
milestone_name: Market/SEO/Design MCPs
current_phase: 02
current_phase_name: higgsfield-design-generation-unblock
status: executing
stopped_at: "Phase 02 Plan 03 (continuation): Flux confirmed unavailable via live GET /models (owner-approved swap to higgsfield-ai/popcorn/auto applied). Live probe.live re-run with new credentials still returns 403 not_enough_credits on Popcorn Auto. Task 2 (registry maturity bump) still not run -- no successful live call has occurred."
last_updated: "2026-07-29T16:30:04.680Z"
last_activity: 2026-07-29
last_activity_desc: Phase 02 execution started
progress:
  total_phases: 1
  completed_phases: 0
  total_plans: 4
  completed_plans: 3
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-07-28)

**Core value:** Every external integration EtsyOS needs goes through one identified, supervised MCP — chosen from the open-source ecosystem whenever a mature option exists, built in-house only when none does — and all of it is visible and controllable from one Control Center screen.
**Current focus:** Phase 02 — higgsfield-design-generation-unblock

## Current Position

Phase: 02 (higgsfield-design-generation-unblock) — EXECUTING
Plan: 1 of 4
Status: Executing Phase 02
Last activity: 2026-07-29 — Phase 02 execution started

Progress: [███████░░░] 67% (0/4 v1.1 phases complete)

### v1.1 Phase Tracking

| Phase | Name | Requirements | Depends on | Status |
|-------|------|--------------|------------|--------|
| 2 | Higgsfield Design-Generation Unblock | HIGGS-01/02/03 | — | Not started |
| 3 | Market + SEO MCP Install & Agents | MARKET-01/02, SEO-01/02 | — (parallel with 2) | Not started |
| 4 | Design & Publishing Agents | AGENT-01/02/03 | Phase 2, Phase 3 | Not started |
| 5 | Niche-to-Draft Orchestration | LOOP-01/02/03/04 | Phase 3, Phase 4 | Not started |

## Performance Metrics

**Velocity:**

- Total plans completed: 0 (this milestone)
- Average duration: - min
- Total execution time: 0 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| - | - | - | - |

**Recent Trend:**

- Last 5 plans: -
- Trend: -

*Updated after each plan completion*

**Per-Plan Metrics:**

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| Phase 02 P01 | 15min | 3 tasks | 8 files |
| Phase 02 P02 | 12min | 3 tasks | 9 files |

## Accumulated Context

### Decisions

Full log in PROJECT.md Key Decisions table.

- v1.0 closed 2026-07-28: VISION.md governance gate narrowed the milestone to Phase 1 only (audit/registry); Phases 2-4 sit deferred in ROADMAP.md `## Backlog` (999.1-999.3).
- v1.1 scope confirmed 2026-07-29: direct install (no Adapter Layer — 999.1 stays deferred) of market/seo/higgsfield, resolving higgsfield's auth blocker first, building the niche→draft-listing loop (market→higgsfield→Printify→seo→Etsy draft), stopping before QA/publish/analytics/learning.
- Higgsfield fix is a *replacement*, not a repair: the OAuth-only hosted remote (`mcp.higgsfield.ai/mcp`) has no headless path; an in-house `MCP/higgsfield/` wrapper around `@higgsfield/client` (Higgsfield Cloud `HF_API_KEY`/`HF_API_SECRET`) replaces it — same shape as `MCP/storage` wrapping the S3 SDK.
- Core-generation-only for Higgsfield this milestone — `create_character`/Soul-ID cross-product consistency deferred until multi-product collections exist.
- Failure-handling is a Phase 5 core deliverable, not later hardening: user chose "full hard-fail + compensation, built in from the start" over a happy-path-first build.
- Roadmap numbering continues the integer sequence at Phase 2 (v1.0 consumed only Phase 1); Backlog 999.1-999.3 are placeholders, not consumed integers.
- [Phase ?]: MCP/higgsfield built as an in-house @higgsfield/client v2 wrapper (env-only HF_API_KEY/HF_API_SECRET auth); run.ts deliberately not wrapped in the shared read-only gate, per ROADMAP Phase 2 criterion 1
- [Phase ?]: get_generation_status is hand-rolled HTTP (no public SDK status-check method exists in @higgsfield/client v2); idempotency state is in-process only, cross-process durability deferred
- [Phase ?]: Higgsfield registry justification records the D-07 live-test state as pending credentials, never claiming a completed live call; maturity kept at unknown until plan 02-03's live test succeeds
- [Phase ?]: MCP.md's hand-written Statut prose updated by hand to count higgsfield among built servers (11 skeletons remain, down from 12) — the regen script never touches prose outside the markers
- [Phase ?]: Plan 02-03 live probe: Higgsfield's real API (GET /models) lists 13 models total (DoP video, Popcorn Auto, 4 Soul variants, Soul ID) — no Flux-branded model exists on this account/API at all. D-01's 'Flux' default is unimplementable as locked; RESEARCH.md assumption A1 is settled false in a stronger way than anticipated (not just a wrong endpoint string). Needs a human product decision on the real default model (candidates: higgsfield-ai/popcorn/auto or higgsfield-ai/soul/standard, but Soul was the model D-01 explicitly ruled out).
- [Phase ?]: Plan 02-03 live probe: every real text2image model tried (higgsfield-ai/popcorn/auto, higgsfield-ai/soul/standard, higgsfield-ai/soul/v2/standard) returned 403 {detail: not_enough_credits} from the live API — confirming RESEARCH.md assumption A5 (credit sufficiency) as a real, current blocker, not a hypothetical. mcp-registry.yaml's higgsfield maturity stays unknown and justification stays pending per D-07 — no live call has succeeded.
- [Phase ?]: Plan 02-03 continuation 2026-07-29: Reda supplied a new HF_API_KEY/HF_API_SECRET and explicitly approved replacing D-01's unimplementable Flux default with `higgsfield-ai/popcorn/auto` (`FLUX_ENDPOINT` renamed to `DEFAULT_MODEL_ENDPOINT` in `higgsfieldClient.ts`). Re-ran `probe:live` with the new credentials and the new model: still `403 not_enough_credits`, even at Popcorn Auto's ~1.47-credit cost. The account genuinely has no usable credit balance for any text2image call. No live success occurred; mcp-registry.yaml maturity stays `unknown` and justification stays pending per D-07 — Task 2 of 02-03-PLAN.md still not run.

### Pending Todos

- Phase 2 planning needs direct SDK/API introspection of Higgsfield's tool schema (prompt structure, aspect-ratio/model params) — research reached only MEDIUM confidence via secondary sources (official docs 401'd).
- Phase 2 install time: verify Higgsfield Cloud pricing/free-tier covers this milestone's generation volume.
- Phase 4/5 planning needs Reda's product decision on the hardcoded niche→Printify blueprint/category default.
- Phase 4/5: verify Printify's size ceiling for URL-based (non-base64) image uploads — only the 10MB base64 ceiling is confirmed.

### Blockers/Concerns

- Higgsfield headless/service-account auth — IN SCOPE for v1.1 Phase 2 (hard blocker for Phases 4-5); registry entry currently `not_yet_audited`.
- `market`/`seo` are low-star/new packages with a live supply-chain precedent (postmark-mcp) — the registry's `decision: install` is NOT the install-time human verification their `install_preconditions` still require (Phase 3 criterion 1).
- Pre-existing, still out of scope for v1.1 (tracked in base ROADMAP.md): Etsy CRUD write-gate, ephemeral-runner refresh-token persistence.
- `.mcp.json` currently wires `etsy`/`printify`/`higgsfield` directly by name; v1.1 adds `market`/`seo` the same way and rewrites the `higgsfield` entry (direct install, no Adapter Layer this milestone).
- `etsy-mcp-2026-complete` git submodule has an uncommitted dirty state (noted in codebase/CONCERNS.md) — not directly relevant to v1.1's direct-install approach, but still unresolved.
- Phase 2 Plan 03 STILL BLOCKED (checked again 2026-07-29 with fresh credentials): the Flux-unavailable half of the original blocker is resolved — Reda approved `higgsfield-ai/popcorn/auto` as the new default, and the code/docs now reflect it. The credits half is NOT resolved: a live probe with the new credentials against Popcorn Auto (the cheapest text2image model on the account, ~1.47 credits) still returned `403 not_enough_credits`. Needs Reda to top up Higgsfield Cloud credits/plan at cloud.higgsfield.ai before any live `generate_image` call can succeed. Until then, HIGGS-02's registry justification cannot honestly claim a completed live call and `maturity` stays `unknown`.
- Plan 02-04 Task 3 re-checked the same blocker once more (2026-07-29, same .env credentials): `npm --prefix MCP/higgsfield run probe:live` again returned `{"error":"Not enough credits","type":"NotEnoughCreditsError"}`, exit code 1. No code or credential change occurred between this attempt and 02-03's. `mcp-registry.yaml`'s higgsfield `maturity` and `justification` are unchanged (still `unknown` / pending) — the biconditional (`maturity: beta` present iff a dated success justification is present) holds. Nothing left to re-check without a credit top-up at cloud.higgsfield.ai.

## Deferred Items

Items acknowledged and carried forward from previous milestone close:

| Category | Item | Status | Deferred At |
|----------|------|--------|-------------|
| *(none)* | | | |

## Session Continuity

Last session: 2026-07-29T12:49:47.430Z
Stopped at: Phase 02 Plan 03 (continuation): Flux confirmed unavailable via live GET /models (owner-approved swap to higgsfield-ai/popcorn/auto applied). Live probe.live re-run with new credentials still returns 403 not_enough_credits on Popcorn Auto. Task 2 (registry maturity bump) still not run -- no successful live call has occurred.
Resume file: 02-03-PLAN.md

## Operator Next Steps

- `/gsd-plan-phase 2` — Higgsfield Design-Generation Unblock (Phase 3 is independent and can be planned/run in parallel)
