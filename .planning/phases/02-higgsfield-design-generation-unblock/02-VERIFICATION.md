---
phase: 02-higgsfield-design-generation-unblock
verified: 2026-07-29T00:00:00Z
status: gaps_found
score: 3/5 must-haves verified
behavior_unverified: 0
overrides_applied: 0
gaps:
  - truth: "Live credentialed generate_image call returns a real image URL using only HF_API_KEY/HF_API_SECRET, no browser, no OAuth, no human in the loop (ROADMAP Phase 2 Success Criterion 1; HIGGS-03's core deliverable)"
    status: failed
    reason: "Every live probe attempt to date (original FLUX_ENDPOINT string, then the owner-approved higgsfield-ai/popcorn/auto default, across two separate HF_API_KEY/HF_API_SECRET credential sets) returned either model_not_found or 403 not_enough_credits. No real image URL has ever been produced by MCP/higgsfield. This is an external Higgsfield-Cloud-account-credit blocker, not a code defect — but the phase goal ('design generation runs unattended from a niche+product brief') has never been observed true end-to-end in the codebase or any recorded run."
    artifacts:
      - path: "MCP/higgsfield/src/liveProbe.ts"
        issue: "Exists, is correctly implemented (real network path, no injected fakes, never prints credentials), and was actually run multiple times — but every invocation has failed on account credits/model availability, never on code"
    missing:
      - "Reda must top up the Higgsfield Cloud account's credit balance at cloud.higgsfield.ai (or upgrade plan) so at least one higgsfield-ai/popcorn/auto generation (~1.47 credits) succeeds"
      - "Re-run npm --prefix MCP/higgsfield run probe:live until it exits 0 with a real https:// image URL"
      - "Only then can plan 02-03 Task 2 (dated live-call evidence in mcp-registry.yaml, maturity bump to beta) be attempted"
  - truth: "The idempotency cache key uniquely identifies each (prompt, aspect_ratio) pair, so two unrelated generation requests can never collide and silently return each other's cached image (HIGGS-03 / D-05's correctness guarantee)"
    status: failed
    reason: "02-REVIEW.md's CR-01 finding (already on record, not re-discovered here — confirmed still present and unfixed in the current codebase) stands: HiggsfieldClient.hashKey() at MCP/higgsfield/src/higgsfieldClient.ts hashes `${prompt}::${aspectRatio}` with an unescaped, non-length-prefixed delimiter. Two different (prompt, aspect_ratio) pairs whose concatenation collides on the literal substring '::' (e.g. generateImage('a::b','c') vs generateImage('a','b::c')) produce the identical SHA-256 digest and therefore the identical cache key in both `jobs` and `inFlight` — the second call silently returns the first call's image, not an error. This undermines the same idempotency guarantee ROADMAP Success Criterion 3 and D-05 require, even though the narrower unit-tested scenario (exact same prompt+aspect_ratio retried) passes correctly."
    artifacts:
      - path: "MCP/higgsfield/src/higgsfieldClient.ts"
        issue: "hashKey() (private method, ~line 150) still concatenates prompt + '::' + aspectRatio unescaped — unfixed since 02-REVIEW.md flagged it critical"
    missing:
      - "Hash prompt and aspectRatio independently and unambiguously — e.g. length-prefix each field before hashing, or hash JSON.stringify([prompt, aspectRatio]) — so no prompt text can produce a colliding key"
deferred: []
human_verification:
  - test: "Once Higgsfield Cloud credits are topped up and probe:live succeeds, open the returned image URL and confirm it is a usable square (1:1) print-on-demand design — correct framing, no watermark, adequate resolution for a Printify blueprint (this is 02-03-PLAN.md's own <human-check>, never reached because the probe has never succeeded)"
    expected: "A real, print-usable square design image, confirming D-01's Popcorn Auto replacement default actually meets the original Flux-era intent"
    why_human: "Visual/print-quality judgment cannot be verified programmatically; the plan itself defers this to a human check gated on a successful live call, which has not yet occurred"
---

# Phase 2: Higgsfield Design-Generation Unblock Verification Report

**Phase Goal:** Design generation runs unattended from a niche+product brief, with no interactive OAuth anywhere in the path.
**Verified:** 2026-07-29
**Status:** gaps_found
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | `.mcp.json` no longer resolves `higgsfield` to the OAuth-only hosted remote; resolves to the in-house `MCP/higgsfield/` wrapper (ROADMAP SC2, HIGGS-01) | ✓ VERIFIED | `node -e` check confirms `mcpServers.higgsfield` = `{command: "npm", args: ["--prefix","MCP/higgsfield","start"]}`, no `type`/`url` keys. `grep -rIl 'mcp\.higgsfield\.ai'` across `MCP/higgsfield` and `.mcp.json` returns 0 files. |
| 2 | `MCP/higgsfield`'s `generate_image`/`get_generation_status` are implemented with env-only creds, a 60s poll cap, and idempotent-retry-by-prior-job-status, all covered by passing unit tests with injected fakes (code-level half of ROADMAP SC1 + SC3, HIGGS-01/HIGGS-03) | ✓ VERIFIED | `npm --prefix MCP/higgsfield test` → 12/12 pass (11 unit + 1 smoke) confirmed live in this session. `npm run typecheck` exits 0. Smoke test asserts `serverInfo.name === "@etsyos/higgsfield"` with only `HF_API_KEY`/`HF_API_SECRET` set, no prompt/TTY. |
| 3 | `mcp-registry.yaml`'s higgsfield entry reads `decision: build_in_house`, `status: evaluated`, with a non-empty justification, and `MCP.md` still regenerates byte-identically (ROADMAP SC4, HIGGS-02) | ✓ VERIFIED | Confirmed by direct read of `mcp-registry.yaml` and `node Scripts/regen-mcp-md.mjs` → "MCP.md already up to date (15 servers)"; `git diff --stat -- MCP.md` empty. |
| 4 | The registry justification honestly records the D-07 live-test state as pending — no claimed success date, and `maturity` stays `unknown`, never bumped to `beta` | ✓ VERIFIED | Justification text ends "...the live generate_image call is pending credentials per D-06, not yet performed." No `20\d\d-\d\d-\d\d` date pattern present. `maturity: unknown` confirmed by direct read. |
| 5 | Plan 02-03 Task 2 (registry maturity bump to `beta`, dated success sentence) was correctly never run, per the plan's own prohibition ("MUST NOT record a live-call success date... unless a real credentialed call actually returned an image URL") | ✓ VERIFIED | No date/success wording present in the justification; `maturity` unchanged. `MCP.md`'s Statut prose still reads `etsy`, `printify`, `storage`, `higgsfield` built / 11 skeletons — unchanged from plan 02-02, consistent with Task 2 never running. |
| 6 | D-01's owner-approved amendment (Flux → `higgsfield-ai/popcorn/auto`) is applied consistently in code and docs | ⚠️ Mostly VERIFIED, with a known drift | `higgsfieldClient.ts` exports `DEFAULT_MODEL_ENDPOINT = "higgsfield-ai/popcorn/auto"` with a dated comment; `grep -rn Flux MCP/higgsfield/src` returns nothing outside the explanatory historical comment. **However** `mcp-registry.yaml`'s `role_fr` field (and the `MCP.md` row generated from it) still reads "Generation d'images (Flux)..." — this is 02-REVIEW.md's WR-01 finding, confirmed still unresolved. Non-blocking (registry `justification` text itself is current), but a real, already-flagged documentation drift. |
| 7 | A live credentialed `generate_image` call, with only `HF_API_KEY`/`HF_API_SECRET` present, returns a real Higgsfield image URL within the 60s cap, no browser/OAuth, no human in the loop (ROADMAP SC1, HIGGS-03's core functional deliverable) | ✗ FAILED | No live call has ever succeeded. Session 1: `FLUX_ENDPOINT` 404'd (`model_not_found`); every model tried returned `403 not_enough_credits`. Session 2 (fresh credentials + owner-approved Popcorn Auto swap): confirmed via live `GET /models` that zero Flux-branded models exist (13 models total); re-ran `probe:live` against Popcorn Auto — still `403 not_enough_credits`. Confirmed via `STATE.md`'s Blockers/Concerns entry and `02-03-SUMMARY.md`'s own honest admission ("HIGGS-02 and HIGGS-03 remain not satisfied — no live generate_image call has ever succeeded"). |
| 8 | The idempotency cache key (`hashKey`) uniquely identifies each `(prompt, aspect_ratio)` pair so unrelated requests can never collide on cached results (HIGGS-03/D-05 correctness guarantee) | ✗ FAILED | 02-REVIEW.md's CR-01 (critical, already on record) confirmed still present and unfixed in the current `MCP/higgsfield/src/higgsfieldClient.ts`: `hashKey()` concatenates `${prompt}::${aspectRatio}` with an unescaped delimiter, so a prompt containing the literal substring `"::"` can collide with a genuinely different request and silently return the wrong cached image. |

**Score:** 5/8 truths fully verified (2 failed, 1 verified-with-known-drift). Roadmap-level: 3/4 Success Criteria fully verified (SC2, SC3 code-level, SC4); SC1 (the phase's central "generation actually works unattended" claim) is not met.

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `MCP/higgsfield/package.json` | manifest w/ deps + scripts incl. `probe:live` | ✓ VERIFIED | `@higgsfield/client`, `@modelcontextprotocol/sdk`, `axios`, `zod`; `start`/`typecheck`/`test`/`probe:live` scripts all present |
| `MCP/higgsfield/tsconfig.json` | NodeNext/strict, mirrors `MCP/storage` | ✓ VERIFIED | present, `tsc -p . --noEmit` exits 0 |
| `MCP/higgsfield/.env.example` | documents `HF_API_KEY`/`HF_API_SECRET`, no values | ✓ VERIFIED | present |
| `MCP/higgsfield/src/higgsfieldClient.ts` | creds, 60s poll, idempotent generate | ✓ VERIFIED (with CR-01 open, see truth #8) | present, substantive, exports all required symbols (`higgsfieldCredsFromEnv`, `HiggsfieldClient`, `HiggsfieldTimeoutError`, `HiggsfieldGenerationError`, `DEFAULT_MODEL_ENDPOINT`, `TIMEOUT_MS`, `POLL_INTERVAL_MS`) |
| `MCP/higgsfield/src/server.ts` | registers `generate_image`/`get_generation_status` | ✓ VERIFIED | `grep -c registerTool` = 2; `readOnlyHint: true` appears exactly once (get_generation_status only) |
| `MCP/higgsfield/src/run.ts` | stdio entry point | ✓ VERIFIED | wired, no readonly-gate import (documented, deliberate) |
| `MCP/higgsfield/tests/higgsfieldClient.test.ts` | unit tests | ✓ VERIFIED | 11 tests, all passing |
| `MCP/higgsfield/tests/smoke.test.ts` | handshake smoke test | ✓ VERIFIED | 1 test, passing |
| `MCP/higgsfield/src/liveProbe.ts` | one-shot live probe | ✓ VERIFIED (exists, correct) — but **never produced a success** | Correctly implemented, no credential leakage, real network path confirmed by code read; every recorded run failed on external blockers, not code |
| `.mcp.json` | local wrapper entry | ✓ VERIFIED | confirmed live in this session |
| `mcp-registry.yaml` | `build_in_house`/`evaluated` w/ justification | ✓ VERIFIED (honest, `maturity: unknown`) | confirmed live in this session |
| `MCP.md` | regenerated table row | ✓ VERIFIED, with drift | table row still says "Flux" (WR-01, unresolved) |
| `.planning/codebase/{STACK,INTEGRATIONS,CONCERNS}.md` | corrected maps | ✓ VERIFIED | `HIGGSFIELD_API_KEY` absent, `HF_API_SECRET` present, CONCERNS.md headless-auth entry marked resolved |

### Key Link Verification

| From | To | Via | Status | Details |
|------|-----|-----|--------|---------|
| `run.ts` | `higgsfieldClient.ts` | constructs client from `higgsfieldCredsFromEnv()` | ✓ WIRED | confirmed |
| `server.ts` | `higgsfieldClient.ts` | `client.generateImage()`/`client.getStatus()` | ✓ WIRED | automated tool reported a false negative (regex-escaping artifact); manually confirmed via `grep -n "client\.\(generateImage\|getStatus\)" MCP/higgsfield/src/server.ts` → both call sites present (lines 32, 53) |
| `higgsfieldClient.ts` | `@higgsfield/client/v2` | `createHiggsfieldClient()` + `subscribe(...)` | ✓ WIRED | confirmed |
| `.mcp.json` | `MCP/higgsfield/package.json` | `npm --prefix MCP/higgsfield start` | ✓ WIRED | confirmed |
| `mcp-registry.yaml` | `MCP.md` | `Scripts/regen-mcp-md.mjs` marker splice | ✓ WIRED | confirmed, idempotent regen verified live |
| `liveProbe.ts` | `higgsfieldClient.ts` | real `generateImage()` call, no injected fakes | ✓ WIRED | confirmed by code read |
| `mcp-registry.yaml` | `liveProbe.ts` | justification's success sentence evidenced by probe output | N/A — no success sentence exists, correctly, because the probe has never succeeded | consistent with the honest-pending state |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Unit + smoke suite passes | `npm --prefix MCP/higgsfield test` | 12/12 pass | ✓ PASS |
| Typecheck passes | `npm --prefix MCP/higgsfield run typecheck` | exit 0 | ✓ PASS |
| `.mcp.json` higgsfield entry shape | `node -e "..."` on `require('./.mcp.json')` | `{command: npm, args: [--prefix, MCP/higgsfield, start]}`, no type/url | ✓ PASS |
| Registry regen idempotent | `node Scripts/regen-mcp-md.mjs` | "MCP.md already up to date (15 servers)" | ✓ PASS |
| No stale hosted-remote host string | `grep -rIl 'mcp\.higgsfield\.ai' MCP/higgsfield .mcp.json` | 0 files | ✓ PASS |
| Live credentialed generation (`probe:live`) | Not re-run this verification | Skipped deliberately | ? SKIP — running this would spend real Higgsfield Cloud credits on an account already confirmed to have insufficient balance, with a known, already-documented, reproducible outcome (`403 not_enough_credits`). Re-running would not produce new evidence and would violate the spot-check "no side effects / no state mutation" constraint against a paid external API. Relying instead on `02-03-SUMMARY.md` and `STATE.md`'s recorded, dated command output. |

### Probe Execution

No `scripts/*/tests/probe-*.sh`-convention probes exist in this repo. The phase's only "probe" is the npm script `probe:live`, which is a live, credentialed, credit-spending call against a real paid external API with a documented, current, reproducible failure (`403 not_enough_credits`) — not re-executed here per the constraints above (see Behavioral Spot-Checks).

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| HIGGS-01 | 02-01, 02-02 | Headless/service-account auth resolved; in-house wrapper replaces OAuth-only hosted remote | ✓ SATISFIED | `.mcp.json` rewired, smoke test proves headless handshake, docs rewritten, codebase maps corrected |
| HIGGS-02 | 02-02, 02-03 (incomplete) | `mcp-registry.yaml` updated to `build_in_house` with justification | ⚠️ PARTIALLY SATISFIED | The literal requirement text (registry flip + justification) is met and honest. However, this phase's own planning docs (`02-CONTEXT.md` D-07, `02-RESEARCH.md`) treat HIGGS-02 as fully closed only once a dated live-call success is recorded and `maturity` raised to `beta` — that half is blocked on external credits and has not occurred. **`REQUIREMENTS.md` currently shows HIGGS-02 checked `[x]`, which is inconsistent with the phase's own D-07 completion bar and with `02-03-SUMMARY.md`'s explicit statement that "HIGGS-02 and HIGGS-03 remain not satisfied."** |
| HIGGS-03 | 02-01, 02-03 (blocked) | `MCP/higgsfield` generates a single design image from a niche+product brief, explicit timeout, idempotent retry, no unbounded hang, no duplicate artifact | ✗ NOT SATISFIED | Timeout + idempotent-retry mechanics are implemented and unit-tested (code-complete), but (a) no live image generation has ever succeeded (blocked on account credits), and (b) the idempotency cache key has an open, already-flagged critical collision bug (CR-01). `REQUIREMENTS.md` shows this checked `[x]`, which contradicts `02-03-SUMMARY.md`'s own status (`status: blocked`) and explicit statement that HIGGS-03 "remain[s] not satisfied." |

**Orphaned requirements:** None — HIGGS-01/02/03 are the only IDs mapped to Phase 2 in `REQUIREMENTS.md`, and all three are accounted for above.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `MCP/higgsfield/src/higgsfieldClient.ts` | `hashKey()` (~line 150) | Unescaped `::` delimiter concatenation in idempotency cache key (CR-01, 02-REVIEW.md, already on record) | 🛑 Blocker (unresolved) | Two genuinely different `(prompt, aspect_ratio)` pairs can collide and silently return the wrong cached image — undermines the exact correctness guarantee HIGGS-03/D-05 exists to provide |
| `mcp-registry.yaml` | `role_fr` field (~line 101), mirrored in `MCP.md` | Stale "Flux" reference post-swap (WR-01, 02-REVIEW.md, already on record) | ⚠️ Warning (unresolved) | Governance-record drift: the registry's own generated table still names a model that no longer exists on the account, contradicting the code/README/interface.md, which were all corrected |
| `MCP/higgsfield/src/server.ts` + `higgsfieldClient.ts` | request-id regex (WR-02, 02-REVIEW.md, already on record) | `/^[A-Za-z0-9_-]{1,64}$/` hand-duplicated in two files, not exported/shared | ℹ️ Info (unresolved) | Low current risk (values still match), but no mechanism prevents future drift |
| `.planning/REQUIREMENTS.md` | HIGGS-02/HIGGS-03 checkboxes | Both marked `[x]` (done) | ⚠️ Warning | Contradicts this phase's own `02-03-SUMMARY.md` (`status: blocked`, "HIGGS-02 and HIGGS-03 remain not satisfied") — the requirements-tracking artifact is out of sync with the phase's actual, honestly-recorded state |

No `TBD`/`FIXME`/`XXX` debt markers found in any file touched by this phase.

### Human Verification Required

1. **Print-quality check of the first successful live generation (blocked, cannot run yet)**
   - **Test:** Once Higgsfield Cloud credits are topped up and `npm --prefix MCP/higgsfield run probe:live` exits 0, open the returned image URL.
   - **Expected:** A usable square (1:1) print-on-demand design — correct framing, no watermark, resolution adequate for a Printify blueprint.
   - **Why human:** Visual/print-quality judgment; this is `02-03-PLAN.md`'s own deferred `<human-check>`, never reached because the probe has never succeeded.

### Gaps Summary

The phase is **not complete**. Two plans (`02-01`, `02-02`) fully closed their scope and are well-evidenced: the in-house wrapper is built, unit-tested, wired into `.mcp.json`, and the registry entry honestly reads `build_in_house`/`evaluated` with a pending-not-fabricated justification. Plan `02-03` — the plan that actually proves the phase's central claim ("design generation runs unattended... with no interactive OAuth anywhere in the path") — remains genuinely blocked, and the SUMMARY.md and STATE.md are both honest about this (`status: blocked`, "no live generate_image call has ever succeeded").

Two concrete gaps block the phase goal:

1. **No live generation has ever succeeded.** This is external (Higgsfield Cloud account has insufficient credits, confirmed on two separate credential sets and two different models, including the cheapest available). Not a code defect, but the phase's own Success Criterion 1 ("generate_image returns a design image... no human in the loop") has never been observed true. Requires Reda to top up credits before this can close.
2. **An open, already-flagged critical correctness bug (CR-01)** in the idempotency cache key remains unfixed: `hashKey()`'s unescaped `::` delimiter can cause unrelated requests to collide and silently return the wrong image. This should be fixed regardless of the credits blocker, since it is a code-only fix with no external dependency.

Neither the D-01 Flux→Popcorn-Auto amendment nor the "no premature success claim" prohibitions were violated — both were handled correctly and honestly. The registry's `maturity: unknown` (not `beta`) and the absence of any dated success claim are both confirmed accurate. Plan 02-03's Task 2 was, correctly, never executed.

A minor, non-blocking documentation drift (WR-01: `mcp-registry.yaml`'s `role_fr`/`MCP.md`'s table row still say "Flux") and a requirements-tracking inconsistency (`REQUIREMENTS.md` shows HIGGS-02/03 as `[x]` despite the phase's own SUMMARY calling them unsatisfied) are recorded above but do not independently change the overall verdict.

---

_Verified: 2026-07-29_
_Verifier: Claude (gsd-verifier)_
