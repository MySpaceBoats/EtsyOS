---
phase: 02-higgsfield-design-generation-unblock
plan: 04
subsystem: MCP/higgsfield
tags: [higgsfield, gap-closure, idempotency, code-review, registry]
dependency-graph:
  requires: ["02-03"]
  provides: ["collision-proof-cache-key", "shared-request-id-regex", "registry-model-name-sync"]
  affects: ["MCP/higgsfield/src/higgsfieldClient.ts", "MCP/higgsfield/src/server.ts", "mcp-registry.yaml", "MCP.md"]
tech-stack:
  added: []
  patterns: ["JSON.stringify pair serialization for injective cache keys", "single exported regex constant shared across module boundary"]
key-files:
  created: []
  modified:
    - MCP/higgsfield/src/higgsfieldClient.ts
    - MCP/higgsfield/tests/higgsfieldClient.test.ts
    - MCP/higgsfield/src/server.ts
    - mcp-registry.yaml
    - MCP.md
decisions:
  - "hashKey() now serializes [prompt, aspectRatio] via JSON.stringify instead of joining with '::' — closes 02-REVIEW.md CR-01"
  - "REQUEST_ID_RE promoted to an exported constant; server.ts imports it instead of hand-duplicating the regex literal — closes WR-02"
  - "mcp-registry.yaml role_fr renamed Flux -> Popcorn Auto; MCP.md regenerated — closes WR-01; historical Flux mentions in higgsfieldClient.ts header comment and README.md deliberately preserved"
  - "Task 3 live probe re-run once: still 403 not_enough_credits (NotEnoughCreditsError). No registry or README change made — maturity stays unknown, justification stays pending, per the plan's Branch B instructions"
metrics:
  duration: ~35min
  completed: 2026-07-29
status: complete
---

# Phase 02 Plan 04: Gap Closure — Cache-Key Collision Fix, Review Warnings, Live Probe Re-check Summary

Fixed a critical cache-key collision bug in `HiggsfieldClient.hashKey()` proven by a regression test that failed before the fix and passed after; closed two recorded review warnings (stale "Flux" registry name, duplicated request-id regex); re-ran the live D-07 probe once and recorded — honestly, without fabrication — that the credits blocker from 02-03 is still unresolved.

## What Was Built

### Task 1 — Cache-key collision fix (TDD, tracer)

`HiggsfieldClient.hashKey()` previously derived its idempotency cache key as `` `${prompt}::${aspectRatio}` ``. Because `"::"` is unescaped and non-length-prefixed, two logically distinct `(prompt, aspect_ratio)` pairs whose concatenated text collided on that literal substring produced the same SHA-256 digest, the same `jobs`/`inFlight` map key, and therefore the same cached `request_id`/image URL — the second caller silently received the first caller's image.

**RED:** Added a new test to `MCP/higgsfield/tests/higgsfieldClient.test.ts` driving the public `generateImage()` API (not the private hash function) with `generateImage("retro::poster", "1:1")` followed by `generateImage("retro", "poster::1:1")` — two pairs whose old-derivation concatenation is identical (`"retro::poster::1:1"` both times). Asserted `kickoffs.length === 2` and that the two results' `request_id`/`url` differ.

Run against the unmodified code, the test failed exactly as CR-01 predicted:

```
Expected values to be strictly equal:

1 !== 2

expected: 2
actual: 1
operator: 'strictEqual'
```

(One kickoff instead of two — the second call resolved to the first's cached job.)

**GREEN:** Changed `hashKey()`'s body to:

```ts
private hashKey(prompt: string, aspectRatio: string): string {
  return createHash("sha256").update(JSON.stringify([prompt, aspectRatio])).digest("hex");
}
```

JSON string escaping makes the pair injective — no prompt text can be re-split to reproduce another pair's serialized form. Method name, signature, visibility, and both call sites in `generateImage()` are unchanged. A comment above the method documents why the derivation is serialized rather than joined, citing CR-01/D-05, without reproducing the old joined-template expression (so the acceptance gate that greps for its absence stays honest).

Post-fix: `npm --prefix MCP/higgsfield test` reports `# tests 13 / # pass 13 / # fail 0` — the 12 pre-existing tests (including the untouched "same prompt+aspect_ratio reuses a prior job" and "two concurrent identical calls dedupe to one kickoff" tests) plus the one new regression case. `npm --prefix MCP/higgsfield run typecheck` exits 0. `git diff` on `higgsfieldClient.ts` is confined to `hashKey()`'s body and its new comment — no other method touched.

Per the tracer-feedback gate: this is a real, production-quality fix with a real `<verify>`, not a throwaway slice, so no separate expansion phase follows it — Task 2 proceeds directly.

### Task 2 — Close WR-01 and WR-02

**WR-01 (stale "Flux" name in governance files).** `mcp-registry.yaml`'s higgsfield `role_fr` changed from `"Generation d'images (Flux) — wrapper in-house autour de @higgsfield/client."` to `"Generation d'images (Popcorn Auto) — wrapper in-house autour de @higgsfield/client."` — the only field touched; `justification`, `maturity`, `status_label`, `decision`, `security_gate` left byte-identical (Task 3's business). Ran `node Scripts/regen-mcp-md.mjs`: exactly the higgsfield table row in `MCP.md` changed (`git diff --stat HEAD~1 -- MCP.md` shows 1 insertion, 1 deletion). Re-ran the script a second time — reported "already up to date," confirming idempotence.

The pre-amendment model name deliberately survives in `MCP/higgsfield/src/higgsfieldClient.ts`'s header comment (lines 6-10) and `MCP/higgsfield/README.md` line 16, where it documents *why* the default changed — this is the amendment's audit trail, not drift.

**WR-02 (duplicated request-id regex).** Promoted `REQUEST_ID_RE` in `higgsfieldClient.ts` from a module-private `const` to `export const`. In `server.ts`, added `REQUEST_ID_RE` to the existing named import from `./higgsfieldClient.ts` and replaced the inline `/^[A-Za-z0-9_-]{1,64}$/` literal in the `get_generation_status` zod schema with the imported constant. The charset, length cap, and `assertRequestId()`'s use of the constant are all unchanged — only the number of places the rule is defined moved from two to one.

**IN-01 and IN-02** (no `aspect_ratio` format validation at the tool boundary; duplicated `"1:1"` default) were deliberately left alone per the plan — both are info-level, neither is a verification gap, and both would change the tool's accepted-input surface, which is out of scope for a gap-closure plan.

Post-change: `npm --prefix MCP/higgsfield test` still reports `# fail 0` (13 tests, including the pre-existing invalid-request-id test at the boundary), `typecheck` exits 0, and `grep -c '^export const REQUEST_ID_RE'` prints `1`. The charset literal `[A-Za-z0-9_-]{1,64}` now appears exactly once across `MCP/higgsfield/src`.

### Task 3 — Re-run the live D-07 probe once (Branch B: still blocked)

**Precondition check (read-only):** confirmed `MCP/higgsfield/.env` exists and defines both `HF_API_KEY` and `HF_API_SECRET` (checked variable presence only via `node --env-file-if-exists=.env`, values never printed or logged). Precondition met — proceeded.

**Probe run (exactly once, no retry, `liveProbe.ts` not modified):**

```
$ npm --prefix MCP/higgsfield run probe:live
{"error":"Not enough credits","type":"NotEnoughCreditsError"}
```

Exit code: 1. Attempt date: 2026-07-29 — same day, same `.env` credentials as the `02-03-SUMMARY.md`-recorded attempt; no code or credential change occurred between the two attempts.

**Branch B applies** (probe exited non-zero). Per the plan's instructions: `mcp-registry.yaml` and `MCP/higgsfield/README.md` were changed in **neither** — `git diff --exit-code -- mcp-registry.yaml MCP/higgsfield/README.md` (relative to Task 2's commit) exits 0, confirming zero drift. `maturity` stays `unknown`, `justification` keeps its pending wording. The registry biconditional gate (`maturity: beta` present iff a dated success justification is present) holds — both absent.

`.planning/STATE.md`'s Blockers/Concerns section was updated on disk with a new dated bullet recording this re-check (same conclusion, re-verified rather than assumed) — see "Working-tree note" below for why this edit was not committed as part of this plan's git history.

HIGGS-02's evidence half and HIGGS-03's live half remain blocked on the external credits item. This is the expected, correct outcome as of 2026-07-29 per the plan's own framing — not a failure to work around.

Never printed: `process.env`, the axios request config, any header, or the credential values. `MCP/higgsfield/.env` remains untracked (`git ls-files --error-unmatch` confirms).

## Working-Tree Note (Not a Deviation From the Plan — a Constraint From the Execution Prompt)

The execution prompt for this plan carried a hard constraint: *"Do not touch unrelated pre-existing uncommitted changes in the working tree ... stage only files this plan's frontmatter declares."* At session start, `git status` showed pre-existing uncommitted modifications to `.planning/STATE.md`, `ROADMAP.md`, `README.md`, and `MCP/etsy/README.md`, plus several untracked directories (`.planning/research/.cache/`, `05-MCP/Higgsfield/`, `MCP/higgsfield/.agents/`, `MCP/higgsfield/.claude/`, `MCP/higgsfield/skills-lock.json`) — none of which are declared in this plan's `files_modified` frontmatter and none of which relate to the cache-key fix, the review warnings, or the D-07 probe. Inspecting `ROADMAP.md`'s diff in particular showed it records unrelated Phase-1 work (write-gate, refresh-token persistence, storage MCP, Health-Check routine) with no connection to this plan.

I added the one required STATE.md blocker bullet directly to the file (so the on-disk record is accurate for the next reader), but did **not** stage or commit `STATE.md` in either task commit, because doing so would have bundled those unrelated pre-existing edits into this plan's git history. `STATE.md` remains uncommitted in the working tree with both the pre-existing unrelated edits and this plan's added bullet present together — exactly as it was before this plan ran, plus one more line. `ROADMAP.md`, `README.md`, `MCP/etsy/README.md`, and the untracked directories were not touched at all.

This SUMMARY.md is committed on its own, since it is a new file this plan is specifically responsible for producing and carries no unrelated content.

## Deviations from Plan

None — all three tasks executed exactly as specified. Task 3 correctly took Branch B (the plan explicitly anticipated this as "the expected branch as of 2026-07-29").

## Known Stubs

None. No hardcoded empty values, placeholder text, or unwired data sources were introduced.

## Verification

- `npm --prefix MCP/higgsfield test` — `# tests 13`, `# pass 13`, `# fail 0`
- `npm --prefix MCP/higgsfield run typecheck` — exit 0
- `grep -qF 'JSON.stringify([prompt, aspectRatio])' MCP/higgsfield/src/higgsfieldClient.ts` — exit 0
- Old joined-template derivation (`${aspectRatio}` outside comments) absent from `higgsfieldClient.ts` — confirmed
- `! grep -qF 'Flux' mcp-registry.yaml MCP.md` — exit 0; `Popcorn Auto` present in both
- `Flux` still present in `higgsfieldClient.ts` header comment and `README.md` (deliberate historical record) — confirmed
- `node Scripts/regen-mcp-md.mjs` idempotent; `git diff --exit-code MCP.md` clean both after Task 2 and after Task 3
- `grep -c '^export const REQUEST_ID_RE' MCP/higgsfield/src/higgsfieldClient.ts` — `1`
- Charset literal `[A-Za-z0-9_-]{1,64}` appears exactly once across `MCP/higgsfield/src`
- Registry biconditional (`maturity: beta` iff dated justification) — holds (both absent, post-probe)
- `MCP/higgsfield/.env` untracked; no `HF_API_KEY=`/`HF_API_SECRET=` value in any committed artifact

## Self-Check: PASSED

- FOUND: MCP/higgsfield/src/higgsfieldClient.ts (exports REQUEST_ID_RE, JSON.stringify hashKey)
- FOUND: MCP/higgsfield/tests/higgsfieldClient.test.ts (new collision regression test)
- FOUND: MCP/higgsfield/src/server.ts (imports REQUEST_ID_RE)
- FOUND: mcp-registry.yaml (role_fr: Popcorn Auto)
- FOUND: MCP.md (regenerated higgsfield row)
- FOUND: e65ffbc (git log --oneline --all | grep e65ffbc)
- FOUND: 3f0190b (git log --oneline --all | grep 3f0190b)
