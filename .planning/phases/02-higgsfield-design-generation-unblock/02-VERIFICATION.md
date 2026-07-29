---
phase: 02-higgsfield-design-generation-unblock
verified: 2026-07-29T18:00:00Z
status: gaps_found
score: 7/8 truths verified
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 5/8 (frontmatter previously summarized as 3/5 core must-haves)
  gaps_closed:
    - "The idempotency cache key uniquely identifies each (prompt, aspect_ratio) pair — hashKey() now hashes JSON.stringify([prompt, aspectRatio]); a regression test proves it fails against the old `${prompt}::${aspectRatio}` join (1 !== 2) and passes against the fix (kickoffs.length === 2, distinct request_id/url pairs). 02-REVIEW.md's CR-01 confirmed closed on independent re-review."
    - "D-01 Flux -> Popcorn Auto drift in mcp-registry.yaml/MCP.md (previously truth #6, 'mostly verified with known drift', WR-01) is now fully resolved — 'Flux' is gone from both governance files, 'Popcorn Auto' present in both, MCP.md regeneration confirmed idempotent, and the historical Flux reference deliberately survives in higgsfieldClient.ts's header comment and README.md as the amendment's audit trail."
  gaps_remaining:
    - "No live credentialed generate_image call has ever succeeded. Plan 02-04 Task 3 re-ran npm --prefix MCP/higgsfield run probe:live exactly once with the same .env credentials as 02-03's attempt and received the identical result: {\"error\":\"Not enough credits\",\"type\":\"NotEnoughCreditsError\"}, exit code 1. This is an external Higgsfield Cloud account-credit blocker, not a code defect — registry maturity correctly stays `unknown`, not bumped to `beta`, and no dated success sentence was fabricated."
  regressions: []
gaps:
  - truth: "Live credentialed generate_image call returns a real image URL using only HF_API_KEY/HF_API_SECRET, no browser, no OAuth, no human in the loop (ROADMAP Phase 2 Success Criterion 1; HIGGS-03's core deliverable)"
    status: failed
    reason: "Re-tested once this plan (Branch B of 02-04 Task 3, per the plan's own conditional design): npm --prefix MCP/higgsfield run probe:live still returns 403 not_enough_credits on higgsfield-ai/popcorn/auto, the cheapest available model. Identical outcome to every prior attempt across two credential sets and three models. No code or credential change occurred between the 02-03 attempt and this one. This is a real, external, unresolved blocker on Reda's Higgsfield Cloud account balance — not a regression, not a new finding, and not fixable in code."
    artifacts:
      - path: "MCP/higgsfield/src/liveProbe.ts"
        issue: "Exists, correctly implemented, was not modified or re-written this plan (as instructed) — ran exactly once per the plan's Branch A/B contract and correctly took Branch B"
    missing:
      - "Reda must top up the Higgsfield Cloud account's credit balance at cloud.higgsfield.ai (or upgrade plan) so at least one higgsfield-ai/popcorn/auto generation (~1.47 credits) succeeds"
      - "Re-run npm --prefix MCP/higgsfield run probe:live until it exits 0 with a real https:// image URL"
      - "Only then can the registry maturity bump to beta (and REQUIREMENTS.md's HIGGS-02/HIGGS-03 checkboxes) be honestly completed"
deferred: []
human_verification:
  - test: "Once Higgsfield Cloud credits are topped up and probe:live succeeds, open the returned image URL and confirm it is a usable square (1:1) print-on-demand design — correct framing, no watermark, adequate resolution for a Printify blueprint (02-04-PLAN.md Task 3's own deferred <human-check>, still unreachable because the probe still fails on credits)"
    expected: "A real, print-usable square design image, confirming D-01's Popcorn Auto replacement default actually meets the original Flux-era intent"
    why_human: "Visual/print-quality judgment cannot be verified programmatically; still gated on a successful live call, which has not yet occurred"
---

# Phase 2: Higgsfield Design-Generation Unblock Verification Report (Re-verification after gap-closure plan 02-04)

**Phase Goal:** Design generation runs unattended from a niche+product brief, with no interactive OAuth anywhere in the path.
**Verified:** 2026-07-29
**Status:** gaps_found
**Re-verification:** Yes — after gap-closure plan 02-04 (commits `e65ffbc`, `3f0190b`, `044d413`, `771bc77`)

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | `.mcp.json` no longer resolves `higgsfield` to the OAuth-only hosted remote; resolves to the in-house `MCP/higgsfield/` wrapper (ROADMAP SC2, HIGGS-01) | ✓ VERIFIED (regression check, unchanged) | `mcpServers.higgsfield` still `{command: npm, args: [--prefix, MCP/higgsfield, start]}`; not touched by 02-04. |
| 2 | `MCP/higgsfield`'s `generate_image`/`get_generation_status` are implemented with env-only creds, a 60s poll cap, and idempotent-retry-by-prior-job-status, all covered by passing unit tests with injected fakes (code-level half of ROADMAP SC1 + SC3, HIGGS-01/HIGGS-03) | ✓ VERIFIED | `npm --prefix MCP/higgsfield test` re-run live this session: `# tests 13 / # pass 13 / # fail 0` (12 pre-existing + 1 new CR-01 regression). `npm run typecheck` exits 0. |
| 3 | `mcp-registry.yaml`'s higgsfield entry reads `decision: build_in_house`, `status: evaluated`, with a non-empty justification, and `MCP.md` still regenerates byte-identically (ROADMAP SC4, HIGGS-02) | ✓ VERIFIED | Confirmed live by direct read and `node Scripts/regen-mcp-md.mjs` -> "MCP.md already up to date (15 servers)"; `git diff --exit-code MCP.md` clean. |
| 4 | The registry justification honestly records the D-07 live-test state as pending — no claimed success date, and `maturity` stays `unknown`, never bumped to `beta` | ✓ VERIFIED | Justification text still ends "...the live generate_image call is pending credentials per D-06, not yet performed." `maturity: unknown` confirmed by direct read. Biconditional (`maturity: beta` iff dated justification) holds — both absent. |
| 5 | Plan 02-04 Task 3's registry maturity bump to `beta` was correctly run only on real success, and correctly skipped on this attempt's failure (Branch B) | ✓ VERIFIED | No date/success wording present in the justification; `maturity` unchanged from prior verification. `mcp-registry.yaml`/`README.md` are byte-identical to the state Task 2 left them in (per SUMMARY's `git diff --exit-code` claim, independently confirmed no dated sentence or `beta` string exists in the file). |
| 6 | D-01's owner-approved amendment (Flux -> `higgsfield-ai/popcorn/auto`) is applied consistently in code **and** docs, with no stale registry/`MCP.md` drift (previously truth #6, "mostly verified with known drift" / WR-01) | ✓ VERIFIED — **gap closed** | `grep -i flux mcp-registry.yaml MCP.md` -> 0 hits; both files now say "Popcorn Auto". `MCP.md` regeneration confirmed idempotent. The historical "Flux" mention deliberately survives in `higgsfieldClient.ts:7-8`'s header comment and `README.md:16` as the amendment's audit trail — confirmed by direct read, this is documentation, not drift. |
| 7 | A live credentialed `generate_image` call, with only `HF_API_KEY`/`HF_API_SECRET` present, returns a real Higgsfield image URL within the 60s cap, no browser/OAuth, no human in the loop (ROADMAP SC1, HIGGS-03's core functional deliverable) | ✗ FAILED — **unchanged, external blocker** | Plan 02-04 Task 3 re-ran `probe:live` exactly once (per its own Branch A/B contract, no retry loop): `{"error":"Not enough credits","type":"NotEnoughCreditsError"}`, exit 1. Identical failure mode to every prior attempt. `STATE.md`'s Blockers/Concerns section carries a fresh 2026-07-29 re-check bullet recording this. Not re-run again in this verification pass — re-running would spend real paid-API credits against an account already confirmed insufficient, with a known, reproducible, unchanged outcome; would violate the "no side effects" spot-check constraint for no new evidence. |
| 8 | The idempotency cache key (`hashKey`) uniquely identifies each `(prompt, aspect_ratio)` pair so unrelated requests can never collide on cached results (HIGGS-03/D-05 correctness guarantee, previously truth #8 / CR-01, FAILED) | ✓ VERIFIED — **gap closed** | Direct read of `MCP/higgsfield/src/higgsfieldClient.ts:157-159` confirms `hashKey()` now returns `createHash("sha256").update(JSON.stringify([prompt, aspectRatio])).digest("hex")` — the unescaped `${prompt}::${aspectRatio}` join is gone from executable code (only survives, correctly, inside comment prose). The regression test (`higgsfieldClient.test.ts:211-238`) drives the public `generateImage()` API — not the private hash — with `generateImage("retro::poster","1:1")` then `generateImage("retro","poster::1:1")` (two pairs whose old-derivation concatenation collided) and asserts `kickoffs.length === 2`, `first.request_id !== second.request_id`, `first.url !== second.url`. Ran live this session: passes. The two pre-existing idempotency tests (identical-repeat reuses prior job; concurrent identical calls dedupe via `inFlight`) are byte-unchanged in the diff (`git show e65ffbc` confirms the diff is confined to `hashKey()`'s body/comment + the one new test) and still pass. 02-REVIEW.md's independent re-review (committed `771bc77`) reached the same conclusion by grepping the whole `src/` tree for any other unescaped-join pattern — none found. |

**Score:** 7/8 truths fully verified (1 failed — the external credits blocker). Up from 5/8 (previous verification) / 3/5 (previous verification's core-must-have frontmatter score). Both gaps the prior verification recorded have been addressed: the idempotency correctness gap is genuinely closed with proof-by-regression-test; the live-call gap was honestly re-tested once and remains open, as expected.

Roadmap-level: 3/4 Success Criteria fully verified (SC2, SC3 code-level + now-correctness-proven, SC4); SC1 (the phase's central "generation actually works unattended, end to end" claim) is still not met — this is the one truth blocking a `passed` status, and it is blocked by something outside this codebase's control.

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `MCP/higgsfield/src/higgsfieldClient.ts` | creds, 60s poll, idempotent generate, collision-proof cache key | ✓ VERIFIED | Present, substantive, exports all required symbols including the newly-exported `REQUEST_ID_RE`; `hashKey()` fix confirmed by direct read |
| `MCP/higgsfield/tests/higgsfieldClient.test.ts` | 12 pre-existing tests + 1 new CR-01 regression, all passing | ✓ VERIFIED | 13 tests, 13 pass, 0 fail, confirmed live this session |
| `MCP/higgsfield/src/server.ts` | `get_generation_status` reads the shared `REQUEST_ID_RE` instead of a hand-copied literal | ✓ VERIFIED | `import { ... REQUEST_ID_RE } from "./higgsfieldClient.ts"` at line 7; used at line 49 in the zod schema; `grep -rF '[A-Za-z0-9_-]{1,64}'` across `MCP/higgsfield/src` returns exactly one hit (the export site in `higgsfieldClient.ts`) |
| `mcp-registry.yaml` | `role_fr` names Popcorn Auto; `justification`/`maturity` byte-identical (honest pending) | ✓ VERIFIED | `role_fr: "Generation d'images (Popcorn Auto)..."`; `maturity: unknown`; justification unchanged from prior verification's pending wording |
| `MCP.md` | Regenerated higgsfield row matching corrected `role_fr`, no stale "Flux" | ✓ VERIFIED | Row now reads "Popcorn Auto"; regeneration confirmed idempotent this session |
| `MCP/higgsfield/README.md` | Statut section unchanged (Branch B); historical Flux reference preserved | ✓ VERIFIED | `grep -n -i flux README.md` -> line 16 only, the deliberate historical amendment note |
| `.planning/STATE.md` | Blockers/Concerns entry re-checked with a fresh 2026-07-29 date | ✓ VERIFIED (uncommitted, by design) | Line 109 carries the new re-check bullet; SUMMARY.md explains this was deliberately left uncommitted to avoid bundling unrelated pre-existing STATE.md edits into this plan's git history — verified this reasoning against `git status`, which does show `M .planning/STATE.md` alongside unrelated modified files (`ROADMAP.md`, `README.md`, `MCP/etsy/README.md`) that predate this plan |

### Key Link Verification

| From | To | Via | Status | Details |
|------|-----|-----|--------|---------|
| `MCP/higgsfield/tests/higgsfieldClient.test.ts` | `MCP/higgsfield/src/higgsfieldClient.ts` | regression test calls public `generateImage()`, not the private hash | ✓ WIRED | Confirmed by direct read — test at line 232-233 calls `client.generateImage(...)` twice, same entry point `server.ts`'s tool handler uses |
| `MCP/higgsfield/src/server.ts` | `MCP/higgsfield/src/higgsfieldClient.ts` | imports `REQUEST_ID_RE`, uses as zod regex | ✓ WIRED | Confirmed, line 7 import + line 49 usage |
| `mcp-registry.yaml` | `MCP.md` | `Scripts/regen-mcp-md.mjs` marker splice | ✓ WIRED | Confirmed, idempotent regen re-verified live this session |
| `MCP/higgsfield/src/liveProbe.ts` | `mcp-registry.yaml` | dated success sentence + `maturity: beta` written only on real probe success | N/A — Branch B, correctly no write occurred | Consistent with the honest-pending state; biconditional holds |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Full unit + smoke + regression suite passes | `npm --prefix MCP/higgsfield test` | `# tests 13 / # pass 13 / # fail 0` | ✓ PASS |
| Typecheck passes | `npm --prefix MCP/higgsfield run typecheck` | exit 0, no output | ✓ PASS |
| `hashKey()` fix present in executable code | `grep -qF 'JSON.stringify([prompt, aspectRatio])' higgsfieldClient.ts` | match found, line 158 | ✓ PASS |
| Old joined-template derivation gone from executable code | `grep -v '^[[:space:]]*[/*]' higgsfieldClient.ts \| grep -qF '\${aspectRatio}'` | no match (comment-only occurrence excluded) | ✓ PASS |
| Registry regen idempotent | `node Scripts/regen-mcp-md.mjs && git diff --exit-code MCP.md` | "MCP.md already up to date (15 servers)", clean diff | ✓ PASS |
| No stale "Flux" in governance files | `grep -i flux mcp-registry.yaml MCP.md` | 0 hits | ✓ PASS |
| Historical "Flux" preserved in code/README | `grep -n -i flux higgsfieldClient.ts README.md` | 1 hit each, both the deliberate historical comment/note | ✓ PASS |
| Request-id charset defined exactly once | `grep -rF '[A-Za-z0-9_-]{1,64}' MCP/higgsfield/src` | 1 hit (the export site) | ✓ PASS |
| Live credentialed generation (`probe:live`) | Not re-run this verification pass | 02-04-SUMMARY.md/STATE.md record the same-day re-attempt already exited 1 with `NotEnoughCreditsError` | ? SKIP — re-running would spend real paid-API credits with a known, dated, reproducible, already-recorded outcome and no new evidence; would violate the "no side effects on external state" spot-check constraint |

### Probe Execution

No `scripts/*/tests/probe-*.sh`-convention probes exist in this repo. The phase's only "probe" is `npm --prefix MCP/higgsfield run probe:live`, a live, credentialed, credit-spending call against a real paid external API. Plan 02-04 Task 3 ran it exactly once this cycle (2026-07-29) and recorded exit 1 / `NotEnoughCreditsError` — not re-executed again here per the reasoning above.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| HIGGS-01 | 02-01, 02-02 | Headless/service-account auth resolved; in-house wrapper replaces OAuth-only hosted remote | ✓ SATISFIED | Unchanged from prior verification; `REQUIREMENTS.md` correctly shows `[x]` |
| HIGGS-02 | 02-02, 02-03, 02-04 | `mcp-registry.yaml` updated to `build_in_house` with justification | ⚠️ PARTIALLY SATISFIED (unchanged) | Literal registry flip + honest justification met. `02-CONTEXT.md`'s own D-07 decision explicitly states this requirement's justification "is **not considered fully evidenced** until a successful `generate_image` test call has been made" — so the phase's own decision record, not just this verifier's judgment, treats HIGGS-02 as still open. `REQUIREMENTS.md` correctly leaves it `[ ]`, consistent with `02-04-SUMMARY.md`'s Branch B outcome |
| HIGGS-03 | 02-01, 02-03, 02-04 | Single design image, explicit timeout, idempotent retry, no unbounded hang, no duplicate artifact | ⚠️ IMPROVED, still NOT SATISFIED | Idempotent-retry correctness is now genuinely proven collision-free (truth #8, closed this cycle) — a real improvement over the prior "code-complete but bug-open" state. However, the requirement's core clause ("generates a single design image from a niche+product brief") still requires an actual successful generation, which has never occurred (blocked on credits). `REQUIREMENTS.md` correctly leaves it `[ ]` |

**Orphaned requirements:** None — HIGGS-01/02/03 remain the only IDs mapped to Phase 2 in `REQUIREMENTS.md`, and all three are accounted for above. `REQUIREMENTS.md`'s checkbox state (`[x]`/`[ ]`/`[ ]`) is accurate and consistent with the phase's own artifacts (02-04-SUMMARY.md, 02-CONTEXT.md's D-07) — this resolves the requirements-tracking inconsistency the prior verification flagged as a Warning.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `MCP/higgsfield/src/higgsfieldClient.ts` | `hashKey()` (~line 157) | *(resolved)* Previously CR-01 — unescaped `::` delimiter concatenation | — | **Closed this cycle.** No longer present in executable code; confirmed by direct read and independent 02-REVIEW.md re-review |
| `mcp-registry.yaml` / `MCP.md` | `role_fr` field | *(resolved)* Previously WR-01 — stale "Flux" reference | — | **Closed this cycle.** Confirmed 0 hits via grep |
| `MCP/higgsfield/src/server.ts` + `higgsfieldClient.ts` | request-id regex | *(resolved)* Previously WR-02 — hand-duplicated charset literal | — | **Closed this cycle.** Now defined exactly once, exported and imported |
| `MCP/higgsfield/src/higgsfieldClient.ts` | `kickoff()` default impl, lines 102-108 | New finding (02-REVIEW.md, this cycle's re-review, not part of prior verification's scope): the documented 60s poll cap (`TIMEOUT_MS`) only bounds `pollUntilDoneOrTimeout()`, whose clock starts *after* `kickoff()` already resolved. The default `kickoff` calls `client.subscribe(...)` with no timeout of its own — unlike the status-check axios instance, which sets `timeout: POLL_INTERVAL_MS * 2`. If the kickoff HTTP call itself hangs, `generateImage()` never resolves and the 60s ceiling never engages | ⚠️ Warning (pre-existing, not introduced or touched by 02-04's diff) | Contradicts `run.ts`'s own header-comment claim that "runaway paid-API spend is bounded by the 60s poll cap (D-04)" for the kickoff phase specifically. Not part of the two gaps this re-verification was scoped to close, and not required by any previously-established must-have truth (truth #2's "60s poll cap... covered by passing unit tests" refers to the polling phase, which is correctly bounded) — flagged here for future tracking, does not change this cycle's verdict |
| `MCP/higgsfield/src/server.ts` | `generate_image`/`get_generation_status` handlers | New finding (same re-review): only `HiggsfieldTimeoutError`/`HiggsfieldGenerationError` are caught in `generate_image`'s handler; any other error (e.g. a raw `AxiosError` from `getStatus()`) is rethrown unmodified, and `get_generation_status`'s handler has no error handling at all — contradicts `interface.md`'s documented "exactly two failure outcomes" contract | ⚠️ Warning (pre-existing, not introduced or touched by 02-04's diff) | Same disposition as above — noted for future work, not a blocker for this re-verification's scope |

No `TBD`/`FIXME`/`XXX` debt markers found in any file touched by this phase.

### Human Verification Required

1. **Print-quality check of the first successful live generation (still blocked, cannot run yet)**
   - **Test:** Once Higgsfield Cloud credits are topped up and `npm --prefix MCP/higgsfield run probe:live` exits 0, open the returned image URL.
   - **Expected:** A usable square (1:1) print-on-demand design — correct framing, no watermark, resolution adequate for a Printify blueprint.
   - **Why human:** Visual/print-quality judgment; this is `02-04-PLAN.md` Task 3's own deferred `<human-check>`, still unreachable because the probe still fails on credits.

### Gaps Summary

**Progress since the last verification:** plan 02-04 closed the one gap that was genuinely fixable in code. `HiggsfieldClient.hashKey()` no longer produces colliding cache keys for distinct `(prompt, aspect_ratio)` pairs — the fix is proven by a regression test that was observed failing against the pre-fix code (`1 !== 2`) and passing against the fix (two distinct kickoffs, two distinct results), and an independent code re-review reached the same conclusion by grepping the whole source tree for any other instance of the same bug class. The two folded-in review warnings (stale "Flux" naming in the registry/`MCP.md`, duplicated request-id regex) are also genuinely closed, confirmed by direct grep. `REQUIREMENTS.md`'s checkbox state is now internally consistent with the phase's own decision record (D-07) rather than contradicting it.

**One gap remains, and it is the same one, for the same reason:** no live credentialed `generate_image` call has ever succeeded. Plan 02-04 Task 3 re-tested this once, exactly as its own Branch A/B contract required — no retry loop, no rewritten probe, no fabricated success — and got the identical `403 not_enough_credits` result recorded in `02-03-SUMMARY.md`, on the same credentials, same day. This is an external Higgsfield Cloud account-credit blocker, not a code defect, and the codebase continues to handle it honestly: `maturity` stays `unknown`, no dated success sentence exists, and `REQUIREMENTS.md` correctly leaves HIGGS-02/HIGGS-03 unchecked.

This is the expected, correct outcome given the stated constraint. The phase goal ("design generation runs unattended... no interactive OAuth anywhere in the path") is code-complete and unit-proven, but has never been observed true end-to-end against the live API, and cannot be until Reda tops up the Higgsfield Cloud account balance. That single remaining item is what keeps this verification at `gaps_found` rather than `passed`.

Two new, non-blocking Warning-level findings surfaced during this cycle's independent code re-review (kickoff-phase timeout boundary; incomplete error normalization in the MCP tool handlers) — both are pre-existing, untouched by 02-04's diff, outside the scope of the two gaps this plan targeted, and not required by any previously-established must-have truth. Recorded above for future tracking; they do not change this verdict.

---

_Verified: 2026-07-29_
_Verifier: Claude (gsd-verifier)_
