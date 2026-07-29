---
phase: 02-higgsfield-design-generation-unblock
plan: 03
subsystem: infra
tags: [mcp, higgsfield, live-probe, blocker]

requires:
  - phase: 02-02
    provides: "mcp-registry.yaml higgsfield entry flipped to build_in_house/evaluated with an honest D-07-pending justification"
provides:
  - "Confirmation, via a real live `GET /models` call, that Higgsfield's account/API has zero Flux-branded models — D-01's 'Flux' default is unimplementable as originally locked, not just a wrong endpoint string"
  - "Owner-approved replacement default `higgsfield-ai/popcorn/auto` applied in code (`higgsfieldClient.ts`, `server.ts`) and docs (`README.md`, `interface.md`)"
  - "Second live probe attempt (new credentials, new model) still returns 403 not_enough_credits — the credits blocker is confirmed to persist independent of the Flux/model question"
affects: [02-03-continuation, phase-4-design-agents, phase-5-niche-to-draft-orchestration]

tech-stack:
  added: []
  patterns: []

key-files:
  created: []
  modified:
    - MCP/higgsfield/src/higgsfieldClient.ts
    - MCP/higgsfield/src/server.ts
    - MCP/higgsfield/README.md
    - MCP/higgsfield/interface.md
    - .planning/phases/02-higgsfield-design-generation-unblock/02-CONTEXT.md
    - .planning/phases/02-higgsfield-design-generation-unblock/02-RESEARCH.md
    - .planning/STATE.md

key-decisions:
  - "Reda explicitly approved replacing D-01's Flux default with higgsfield-ai/popcorn/auto (2026-07-29), recorded as a dated amendment in 02-CONTEXT.md and 02-RESEARCH.md rather than a silent rewrite"
  - "FLUX_ENDPOINT renamed to DEFAULT_MODEL_ENDPOINT in higgsfieldClient.ts — the old name was actively misleading once the value stopped being a Flux endpoint"
  - "mcp-registry.yaml NOT touched this session — Task 2 stays un-run because the live probe still fails; maturity stays unknown per D-07's explicit prohibition"

requirements-completed: []

coverage:
  - id: D1
    description: "Flux confirmed unavailable on this account/API via live GET /models (13 models, zero Flux-branded); default model swapped in code+docs to owner-approved higgsfield-ai/popcorn/auto"
    verification:
      - kind: other
        ref: "npm --prefix MCP/higgsfield run typecheck && npm --prefix MCP/higgsfield test (12/12 pass) after the rename/repoint"
        status: pass
    human_judgment: false
  - id: D2
    description: "Live generate_image call against the real API with new credentials and the new default model"
    verification:
      - kind: other
        ref: "npm --prefix MCP/higgsfield run probe:live"
        status: fail
    human_judgment: true
    rationale: "The probe failed (403 not_enough_credits) — this is a real, currently-unresolved account blocker, not a code defect. A human (Reda) must top up Higgsfield Cloud credits before this can be re-attempted."

duration: ~20min
completed: 2026-07-29
status: blocked
---

# Phase 02 Plan 03 (continuation): Flux swapped to Popcorn Auto — probe still blocked on credits Summary

**Confirmed live that Higgsfield's account/API has no Flux model at all (13 models total, zero Flux-branded); applied Reda's owner-approved replacement default `higgsfield-ai/popcorn/auto` in code and docs; re-ran the live probe with fresh credentials and the new model — still `403 not_enough_credits`, so HIGGS-02/HIGGS-03 remain unclosed.**

## Performance

- **Duration:** ~20 min
- **Completed:** 2026-07-29T12:49:54Z
- **Tasks:** 0 new plan tasks completed (Task 1's live-call acceptance criterion still not met; Task 2 correctly not run)
- **Files modified:** 7

## What happened before this session (already committed, not redone)

Commits `5a3442d` and `632aba3` (prior session) built `MCP/higgsfield/src/liveProbe.ts` and the `probe:live` script, ran it live, and found two real problems: the `FLUX_ENDPOINT` 404'd (`model_not_found`), and every real text2image model tried returned `403 not_enough_credits`. That session correctly stopped without fabricating success and recorded the blocker honestly in STATE.md. This summary was not written then because the plan genuinely wasn't finished — it is written now, at the point the plan's outcome is settled (still blocked, but for a narrower reason).

## This session

1. Reda added a new `HF_API_KEY`/`HF_API_SECRET` to `MCP/higgsfield/.env` (gitignored, not read/logged/committed).
2. Re-ran `probe:live` with the new credentials: same 404 `model_not_found` on the old Flux endpoint string.
3. Direct `GET https://platform.higgsfield.ai/models` with the same credentials returned 200 with exactly 13 models, zero Flux-branded (6 DoP video variants, Popcorn Auto, 4 Soul variants, Soul ID) — the same catalog the prior session found, now confirmed account-wide and current, not stale. Flux is permanently unavailable, not an enumeration problem.
4. Reda explicitly approved (direct confirmation) replacing D-01's Flux default with `higgsfield-ai/popcorn/auto` — closest fast/general-purpose text2image match to the original intent; Soul stays ruled out per D-01's original rationale.
5. Applied the swap: `FLUX_ENDPOINT` renamed to `DEFAULT_MODEL_ENDPOINT` in `higgsfieldClient.ts` and repointed to `higgsfield-ai/popcorn/auto`; every "Flux" reference in `server.ts`'s tool description, `README.md`, and `interface.md` corrected to name Popcorn Auto so code and docs agree.
6. Ran `npm --prefix MCP/higgsfield run typecheck` (pass) and `npm --prefix MCP/higgsfield test` (12/12 pass) after the change.
7. Ran `npm --prefix MCP/higgsfield run probe:live` for real (real credits spent, as authorized). **Result: `{"error":"Not enough credits","type":"NotEnoughCreditsError"}`, exit 1.** Popcorn Auto is the cheapest text2image model on the account (~1.47 credits per the earlier `/models` listing) — the account still cannot afford even this call. No image URL was ever produced this session, so there is nothing to log or omit per the URL-logging convention; the point is moot.
8. Because the probe did not succeed, per the plan's own Task 2 instruction ("If Task 1 did not produce a successful live call, do not run this task at all"), Task 2 was **not run**: `mcp-registry.yaml` is untouched, `maturity` stays `unknown`, and the justification's pending wording from plan 02-02 stays in place. No `MCP.md` regen was needed since no registry edit occurred.
9. Recorded the Flux-unavailable finding as a dated amendment (not a silent rewrite) in `02-CONTEXT.md`'s D-01 entry and `02-RESEARCH.md`'s A1 assumption row, following this repo's existing "RESOLVED —" convention used elsewhere in `02-RESEARCH.md`'s Open Questions section.
10. Updated `STATE.md`'s decision log and Blockers/Concerns section to reflect the narrowed blocker: Flux-unavailability is resolved (model swapped), credits-insufficiency is not.

## Files Created/Modified
- `MCP/higgsfield/src/higgsfieldClient.ts` - `FLUX_ENDPOINT` renamed to `DEFAULT_MODEL_ENDPOINT`, value changed to `higgsfield-ai/popcorn/auto`, with a comment recording the 2026-07-29 finding and owner approval
- `MCP/higgsfield/src/server.ts` - `generate_image` tool description no longer says "Flux"
- `MCP/higgsfield/README.md` - Role section corrected to Popcorn Auto, with the amendment noted inline
- `MCP/higgsfield/interface.md` - tool table's `generate_image` row corrected to Popcorn Auto
- `.planning/phases/02-higgsfield-design-generation-unblock/02-CONTEXT.md` - D-01 amended in place with a dated, explicit note (not silently rewritten)
- `.planning/phases/02-higgsfield-design-generation-unblock/02-RESEARCH.md` - A1 assumption row marked "RESOLVED FALSE 2026-07-29" with the live finding
- `.planning/STATE.md` - decision log entry + Blockers/Concerns updated to the narrowed (credits-only) blocker; session continuity fields updated

## Decisions Made
- Flux→Popcorn Auto default swap is an owner-approved deviation from D-01's literal locked text, not a unilateral judgment call — recorded as such in both planning docs it touches
- `mcp-registry.yaml` and `maturity` deliberately left untouched — the plan's own prohibition ("MUST NOT record a live-call success date... unless a real credentialed call actually returned an image URL") applies exactly here

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Renamed misleading `FLUX_ENDPOINT` constant after it stopped referring to Flux**
- **Found during:** applying the owner-approved model swap
- **Issue:** Keeping the name `FLUX_ENDPOINT` while its value pointed at Popcorn Auto would make the code lie to the next reader
- **Fix:** Renamed to `DEFAULT_MODEL_ENDPOINT` and updated the sole reference in `kickoff()`
- **Files modified:** `MCP/higgsfield/src/higgsfieldClient.ts`
- **Verification:** `npm --prefix MCP/higgsfield run typecheck` and `test` both pass
- **Committed in:** see Task Commits below

**2. [Rule 1 - Bug] Fixed `server.ts`'s tool description, which also called the default "Flux"**
- **Found during:** the doc-consistency pass the plan named for `liveProbe.ts`/`higgsfieldClient.ts`/`README.md`/`interface.md`
- **Issue:** `server.ts`'s `generate_image` MCP tool description was not in the plan's explicit file list but contained the same stale "Flux" claim, which would mislead any MCP client reading the tool's description
- **Fix:** Corrected to "Popcorn Auto"
- **Files modified:** `MCP/higgsfield/src/server.ts`
- **Verification:** `grep -rn Flux MCP/higgsfield/src` now returns nothing outside the explanatory comment in `higgsfieldClient.ts`
- **Committed in:** see Task Commits below

---

**Total deviations:** 2 auto-fixed (both Rule 1, both scoped strictly to the owner-approved Flux→Popcorn Auto swap)
**Impact on plan:** No scope creep — both fixes are the direct, necessary consequence of the swap the owner authorized.

## Issues Encountered
The live probe still fails with `403 not_enough_credits` even on the cheapest available text2image model (Popcorn Auto, ~1.47 credits). This is a real, current account-balance blocker, not a code or configuration defect — no further code change can resolve it. Reda must top up Higgsfield Cloud credits at `cloud.higgsfield.ai` before a live `generate_image` call can succeed.

## Task Commits

1. **Swap default model Flux → Popcorn Auto in code and docs** - `4696886` (fix)
2. **Record the dated Flux-unavailable amendment in planning docs** - `5e9c2a9` (docs)

**Plan metadata:** (this commit, docs: SUMMARY.md + STATE.md)

## User Setup Required

**External service requires manual configuration — Higgsfield Cloud account credits.** Reda must:
1. Go to `cloud.higgsfield.ai` → billing/plan
2. Top up credits or upgrade the plan so at least one Popcorn Auto generation (~1.47 credits) succeeds
3. Re-run `npm --prefix MCP/higgsfield run probe:live` — if it exits 0 with a real `https://` image URL, plan 02-03's Task 2 (registry maturity bump to `beta`) can finally run

## Next Phase Readiness

- HIGGS-01 remains satisfied (from plan 02-01/02-02); HIGGS-02 and HIGGS-03 remain **not** satisfied — no live `generate_image` call has ever succeeded
- `mcp-registry.yaml`'s higgsfield entry still correctly reads `maturity: unknown` with the pending-credentials justification from plan 02-02 — nothing false was recorded
- The Flux-unavailability half of the blocker is closed for good (confirmed via live API, not guesswork); only the credits half remains, and it is entirely outside this executor's control
- Phase 2 cannot be marked complete until Reda resolves the credit balance and a follow-up run of `probe:live` succeeds

---
*Phase: 02-higgsfield-design-generation-unblock*
*Completed: 2026-07-29*

## Self-Check: PASSED

All 8 modified/created files confirmed present on disk. Both commits (`4696886`, `5e9c2a9`) confirmed present in `git log --oneline --all`. `DEFAULT_MODEL_ENDPOINT` confirmed present in `higgsfieldClient.ts` (2 occurrences); no residual "Flux" claim outside the explanatory historical comment.
