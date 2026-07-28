---
phase: 01-mcp-registry-systematic-audit
verified: 2026-07-28T21:00:00Z
status: human_needed
score: 18/18 must-haves verified
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Read mcp-registry.yaml end to end and confirm three judgment calls: (1) the 6-category assignment for the deferred domains — quality/experiments under development, knowledge/notifications under productivity, competitor/pricing under market_research — is a reasonable taxonomy (RESEARCH.md flagged this as unverified assumption A1); (2) seo filed under market_research rather than its own category; (3) the market/seo install recommendations are acceptable given both candidates are small and new (3 and 25 stars respectively) and both carry an install-time human-verification precondition."
    expected: "A human reviewer confirms these three judgment calls are reasonable before Backlog Phase 999.1 acts on any install decision."
    why_human: "These are subjective quality/fit judgments on freshly-discovered, low-star open-source projects and a taxonomy choice — not mechanically verifiable via grep or schema checks. Flagged explicitly in 01-01-PLAN.md's own verify block."
  - test: "Open MCP.md and confirm the generated table reads correctly as a document: every one of the 15 rows carries its original French role description in column 2, the status column distinguishes adopted servers from audited candidates from deferred domains, and the corrected ## Statut prose matches what the registry actually says."
    expected: "The generated document reads coherently and the corrected prose is factually accurate."
    why_human: "Document readability and prose-accuracy judgment — not a grep-checkable property. Flagged explicitly in 01-02-PLAN.md's own verify block."
---

# Phase 1: MCP Registry & Systematic Audit Verification Report

**Phase Goal:** Every MCP EtsyOS could use — whether already adopted, a candidate, or a rejected alternative — is known, scored against a security-hard-gated rubric, and has a documented install/ignore/build-in-house decision, recorded in a single registry.
**Verified:** 2026-07-28T21:00:00Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths (Roadmap Success Criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | `mcp-registry.yaml` exists and lists every MCP across all 6 categories, each entry carrying maturity/compat/status metadata | ✓ VERIFIED | File exists at repo root; `python3 -c "import yaml; ..."` confirms 15 `servers[]` entries, all 6 declared categories present, every category value used by at least one entry, every entry has `maturity`/`compatibility`/`status` keys |
| 2 | The 4 next-milestone-critical domains (market, seo, assets, analytics) each have a written decision with justification; the remaining 8 domains + higgsfield have an explicit "not yet audited — deferred" placeholder, not a rushed decision | ✓ VERIFIED | `market`/`seo` = `decision: install` with candidate block + justification; `assets`/`analytics` = `decision: build_in_house` with justification naming rejected OSS alternatives; all 8 deferred domains (`quality`, `competitor`, `pricing`, `knowledge`, `experiments`, `notifications`, `publishing`) + `higgsfield` = `decision: not_yet_audited`, `grep -c 'decision: not_yet_audited'` = 8, wording explicitly reads "never a rejection" |
| 3 | The scoring rubric treats security as a hard pass/fail gate, kept separate from maturity/docs/community/performance averaging | ✓ VERIFIED | `scoring_rubric.security_hard_gate` (5 rules SEC-1..SEC-5) is a distinct top-level sub-key from `scoring_rubric.scored_factors` (7 factors, mean aggregation); `security_excluded_from_mean: true` present exactly once; worked proof: `BoomLinkAi/image-worker-mcp` hard-rejected with `failed_rules: [SEC-2]` despite being "otherwise a clean, well-shaped, MIT-licensed fit" |
| 4 | For any domain fragmented across multiple competing repos, exactly one is selected as the registry entry, with rejected alternatives listed and reasoned | ✓ VERIFIED | `market` entry selects `com.selloracle/etsy-data`, lists 3 reasoned `rejected_alternatives` (Trends-MCP, 2x google-trends-mcp forks); `seo` selects `semihbugrasezer/seerxo`, lists 2 reasoned alternatives; `assets` lists 3 reasoned alternatives (incl. the SEC-2 worked example); `analytics` lists 2 reasoned alternative groups |

**Score:** 4/4 roadmap success criteria verified

### PLAN-Level Must-Haves (01-01)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | `mcp-registry.yaml` exists at repo root and declares exactly the 6 AUDIT-01 categories | ✓ VERIFIED | Confirmed via YAML parse: `['market_research', 'product_platforms', 'assets', 'development', 'analytics', 'productivity']` |
| 2 | `servers[]` contains exactly 15 entries, one per MCP/* domain folder | ✓ VERIFIED | `grep -c '^  - name:'` = 15; all 15 names match `MCP/*` directory names exactly (`MCP/shared` is a support library, not a domain, correctly excluded) |
| 3 | Every server entry carries category, status, maturity, compatibility, decision metadata | ✓ VERIFIED | Confirmed structurally via YAML parse of all 15 entries |
| 4 | market, seo, assets, analytics each carry install/build_in_house decision + non-empty justification | ✓ VERIFIED | All 4 confirmed with non-empty `justification` block scalars |
| 5 | The 8 deferred domains carry `not_yet_audited` with deferred wording, never rejection | ✓ VERIFIED | 8 entries confirmed, all justification text reads "Not yet audited — deferred... never a rejection" or equivalent |
| 6 | `scoring_rubric` declares the 5-rule security hard gate separately from 7 averaged factors, security excluded from mean | ✓ VERIFIED | Structurally separate keys confirmed; `security_excluded_from_mean: true` count = 1 |
| 7 | market, seo, assets, analytics each list rejected_alternatives with per-alternative reason | ✓ VERIFIED | Confirmed above (SC4) |
| 8 | assets and analytics record an OSS search was performed and came up empty/unsuitable before build_in_house | ✓ VERIFIED | Both justifications open with "An OSS search was performed first per AUDIT-03" |

### PLAN-Level Must-Haves (01-02)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | `MCP.md`'s table is generated from `mcp-registry.yaml` and carries a do-not-hand-edit note (D-08) | ✓ VERIFIED | Blockquote note present at MCP.md:6-7 naming both `mcp-registry.yaml` and `Scripts/regen-mcp-md.mjs` |
| 2 | Running `node Scripts/regen-mcp-md.mjs` reproduces committed `MCP.md` byte for byte | ✓ VERIFIED | Live-executed: copied MCP.md, ran script, `diff -q` reported byte-identical, script printed "already up to date (15 servers)" |
| 3 | The regeneration script validates registry shape and exits non-zero naming the offending entry before writing, on a malformed registry | ✓ VERIFIED | Live-executed: stripped `category` from the `etsy` entry in a working copy, ran the script — printed `etsy: missing or empty required field "category"`, exited 1, `MCP.md` left untouched (confirmed via `git diff --stat` after restoring the registry) |
| 4 | `MCP.md` still shows all 15 servers, `## Contrat commun` and `## Vendored vs squelette` unchanged | ✓ VERIFIED | 15 table rows confirmed (17 total rows incl. header+separator); both sections present verbatim, matching git history |
| 5 | REQUIREMENTS.md AUDIT-02 explicitly records the D-03 narrowing | ✓ VERIFIED | AUDIT-02 line in REQUIREMENTS.md reads "Full scoring applies to the 4 next-milestone-critical domains... the other 8 domains + higgsfield get a 'not yet audited — deferred' placeholder entry, not a rushed decision" |
| 6 | AUDIT-01, AUDIT-02, AUDIT-03, REG-01 checked off, traceability rows read Complete | ✓ VERIFIED | 4 checked boxes confirmed via grep; 4 traceability rows read `Complete`; remaining 10 rows read `Deferred` |

**Score:** 18/18 must-haves verified (8 from 01-01 + 6 from 01-02 + 4 roadmap SCs, with overlap collapsed where identical)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `mcp-registry.yaml` | 15 servers, 6 categories, security-gated rubric | ✓ VERIFIED | Exists, parses, structurally complete |
| `package.json` | root manifest, js-yaml only | ✓ VERIFIED | `private: true`, 1 dependency, 1 script |
| `package-lock.json` | committed lockfile | ✓ VERIFIED | Present, `npm ls js-yaml` resolves cleanly to `js-yaml@5.2.2` |
| `Scripts/regen-mcp-md.mjs` | validate-then-generate script | ✓ VERIFIED | `node --check` passes; live-executed twice (idempotence + malformed-input rejection) |
| `MCP.md` | generated table view | ✓ VERIFIED | Byte-identical after live regeneration |
| `.planning/REQUIREMENTS.md` | closed-out traceability | ✓ VERIFIED | 4 Complete, 10 Deferred, D-03 narrowing on record |

### Key Link Verification

| From | To | Via | Status | Details |
|------|-----|-----|--------|---------|
| `mcp-registry.yaml` servers[].name | 15 `MCP/*` directory names | 1:1 name mapping | ✓ WIRED | Live-compared `ls -d MCP/*/` against registry names — exact set match (15=15); `MCP/shared` correctly excluded as a non-domain support library |
| `servers[].category` | top-level `categories[]` | membership | ✓ WIRED | Python-verified: zero out-of-set category values, zero unused categories |
| `security_gate.failed_rules` | `scoring_rubric.security_hard_gate` rule ids | SEC-1..SEC-5 reference | ✓ WIRED | `image-worker-mcp` entry's `failed_rules: [SEC-2]` matches a declared rubric rule id |
| `mcp-registry.yaml` → `Scripts/regen-mcp-md.mjs` → `MCP.md` | generation chain | ✓ WIRED | Live-executed end to end; drift gate holds; validation gate correctly rejects malformed input before write |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| AUDIT-01 | 01-01 | Systematic audit across 6 categories | ✓ SATISFIED | 15 domains catalogued, 6 categories declared and used |
| AUDIT-02 | 01-01, 01-02 | Scoring model driving install/ignore/build-in-house decision, D-03 narrowing | ✓ SATISFIED | Rubric present; D-03 narrowing explicit in both `mcp-registry.yaml` header and REQUIREMENTS.md |
| AUDIT-03 | 01-01 | Challenge proprietary-build assumption against OSS alternatives first | ✓ SATISFIED | `assets`/`analytics` justifications open with explicit OSS-search-first language |
| REG-01 | 01-01, 01-02 | `mcp-registry.yaml` cataloguing every MCP with maturity/compat/status metadata | ✓ SATISFIED | Registry exists, structurally complete |

No orphaned requirements — REQUIREMENTS.md's Traceability table maps exactly AUDIT-01, AUDIT-02, AUDIT-03, REG-01 to Phase 1, matching the PLAN frontmatter `requirements` field on both plans.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| — | — | No TBD/FIXME/XXX/TODO/HACK/PLACEHOLDER found in any phase-modified file | — | none |

A separate code review (`01-REVIEW.md`, already on record) found 0 critical, 3 warning, 3 info issues — all data-modeling/robustness nits (e.g. `Scripts/regen-mcp-md.mjs` lacks a try/catch around raw YAML syntax errors; inconsistent `score` field shape between scored and build-in-house entries; one bundled multi-name `rejected_alternatives` entry). None of these block the phase goal: the registry is complete, the security gate is real and demonstrated, decisions are documented, and the generation/drift-gate chain works for every case the must-haves require. These are legitimate follow-up quality items, not gaps in goal achievement.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Registry parses as valid YAML with correct structure | `python3 -c "import yaml; ..."` | 15 servers, 6 categories, 0 category-membership violations, 0 unused categories | ✓ PASS |
| Generation script is idempotent against committed state | `node Scripts/regen-mcp-md.mjs` (live run) | "MCP.md already up to date (15 servers)"; byte-identical diff | ✓ PASS |
| Validation gate rejects malformed registry before writing | Stripped `category` from `etsy`, ran script | Exited 1, named `etsy` and the missing field, `MCP.md` untouched | ✓ PASS |
| `js-yaml` dependency resolves cleanly | `npm ls js-yaml` | `js-yaml@5.2.2` resolved, no errors | ✓ PASS |
| Script passes syntax check | `node --check Scripts/regen-mcp-md.mjs` | No output (pass) | ✓ PASS |

### Probe Execution

Not applicable — this phase produces no `scripts/*/tests/probe-*.sh` conventional probes, and none are declared in the PLAN/SUMMARY files. Skipped.

### Human Verification Required

Two items were deliberately deferred to end-of-phase human review inside the plans' own `<verify><human-check>` blocks (harvested per protocol, not newly invented here):

#### 1. Registry judgment calls (deferred domain taxonomy, seo category placement, market/seo install picks)

**Test:** Read `mcp-registry.yaml` end to end and confirm: (1) the category assignment for deferred domains (quality/experiments → development, knowledge/notifications → productivity, competitor/pricing → market_research) is a reasonable taxonomy — RESEARCH.md itself flagged this as an unverified assumption (A1); (2) `seo` filed under `market_research` rather than a dedicated category is acceptable; (3) the `market`/`seo` install recommendations are acceptable given both candidates are small and new (3 and 25 GitHub stars respectively).
**Expected:** A human reviewer confirms these are reasonable before Backlog Phase 999.1 acts on any install decision.
**Why human:** Subjective fit/taxonomy judgment on freshly-discovered, low-star open-source projects — not mechanically verifiable.

#### 2. Generated MCP.md document readability

**Test:** Open `MCP.md` and confirm the generated table reads correctly: all 15 French role descriptions intact, status column correctly distinguishes adopted/candidate/deferred, and the corrected `## Statut` prose is factually accurate.
**Expected:** Document reads coherently and correctly.
**Why human:** Document-quality/prose-accuracy judgment, not grep-checkable.

### Gaps Summary

No gaps found. All 4 roadmap success criteria, all 18 PLAN-level must-haves, all 4 requirement IDs, and all key links are verified against the live codebase — not just against SUMMARY.md claims. The generation/drift-gate/validation chain was independently re-executed (not just read) and behaves exactly as documented, including its failure-mode behavior on a deliberately corrupted registry copy. The only reason this report is not `passed` is that the plans themselves flagged 2 human-judgment items that were correctly deferred rather than rushed — these are exactly the kind of "verification humaine avant install" caution this phase was designed to produce, not a defect.

---

_Verified: 2026-07-28T21:00:00Z_
_Verifier: Claude (gsd-verifier)_
