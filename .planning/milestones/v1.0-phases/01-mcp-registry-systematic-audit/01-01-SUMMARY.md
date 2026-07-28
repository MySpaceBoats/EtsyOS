---
phase: 01-mcp-registry-systematic-audit
plan: 01
subsystem: infra
tags: [mcp-registry, yaml, audit, supply-chain-security, governance]

requires: []
provides:
  - "mcp-registry.yaml at repo root — single catalogue of all 15 MCP/* domains"
  - "D-05/D-06 security-hard-gated scoring rubric (5 gate rules + 7 averaged factors)"
  - "Install decisions for market (com.selloracle/etsy-data) and seo (semihbugrasezer/seerxo)"
  - "build_in_house decisions for assets and analytics, each with a documented OSS search"
  - "not_yet_audited deferred placeholders for the 8 non-critical domains + higgsfield"
affects: [01-02, adapter-layer, mcp-manager]

tech-stack:
  added: []
  patterns:
    - "snake_case YAML field naming (matches MCP/storage/config.example.json convention)"
    - "security_gate as a hard binary gate, structurally separate from the averaged score block"

key-files:
  created:
    - mcp-registry.yaml
  modified: []

key-decisions:
  - "market and seo get decision: install with a checkpoint:human-verify-equivalent install_preconditions list — both candidates are small/new and require human confirmation before Backlog 999.1 actually installs anything"
  - "assets and analytics get decision: build_in_house on absence of a suitable OSS candidate (AUDIT-03), not by proprietary-by-default assumption — each justification names the evaluated alternatives that were rejected"
  - "storage's compatibility.cloudflare recorded as true (discretionary, not explicitly specified in the plan) since it is literally the Cloudflare R2 client — more accurate than leaving it false alongside etsy/printify"
  - "security_gate.evaluated set false for deferred/build_in_house entries (no winning candidate reached the gate) and true for adopted/install entries (gate was actually applied)"

patterns-established:
  - "Pattern 1: mcp-registry.yaml servers[] entries share one fixed field order (name, category, role_fr, status, status_label, maturity, compatibility, decision, security_gate, [candidate], justification, rejected_alternatives, [score, audit_sources, audit_sources_skipped, audit_skip_reason, install_preconditions]) — future entries (Backlog 999.1 installs, later domain audits) should follow this order"

requirements-completed: [AUDIT-01, AUDIT-02, AUDIT-03, REG-01]

coverage:
  - id: D1
    description: "mcp-registry.yaml exists at repo root with schema_version, 6 categories, and a D-05/D-06 security-hard-gated scoring rubric"
    requirement: "REG-01"
    verification:
      - kind: unit
        ref: "grep -c 'security_excluded_from_mean: true' mcp-registry.yaml == 1; grep -cE '^      - id: SEC-[1-5]$' mcp-registry.yaml == 5"
        status: pass
    human_judgment: false
  - id: D2
    description: "All 15 MCP/* domains present as servers[] entries, one per domain folder"
    requirement: "AUDIT-01"
    verification:
      - kind: unit
        ref: "grep -c '^  - name:' mcp-registry.yaml == 15; per-name grep loop for all 15 domain names"
        status: pass
    human_judgment: false
  - id: D3
    description: "market and seo carry install decisions with a candidate block, security_gate pass, and install_preconditions"
    requirement: "AUDIT-02"
    verification:
      - kind: unit
        ref: "python3 yaml-load check: market/seo decision=install, security_gate.verdict=pass, candidate.repository present, install_preconditions non-empty"
        status: pass
    human_judgment: true
    rationale: "Whether com.selloracle/etsy-data and semihbugrasezer/seerxo are the *right* picks (vs. the rejected alternatives) is a judgment call on freshly-discovered, low-star projects — the plan's own verify block flags this as a human-check item, not something a grep/schema check can validate."
  - id: D4
    description: "assets and analytics carry build_in_house decisions, each justified by a completed OSS search naming rejected alternatives (AUDIT-03 evidence), including the image-worker-mcp SEC-2 hard-reject worked example and the analytics etsy/open-api#1386 API-ceiling citation"
    requirement: "AUDIT-03"
    verification:
      - kind: unit
        ref: "grep -c 'decision: build_in_house' mcp-registry.yaml == 2; grep -q 'SEC-2'; grep -q '1386'"
        status: pass
    human_judgment: false
  - id: D5
    description: "The 8 deferred domains (competitor, pricing, quality, knowledge, experiments, notifications, publishing, higgsfield) carry decision: not_yet_audited with deferral wording, never a rejection"
    requirement: "AUDIT-02"
    verification:
      - kind: unit
        ref: "grep -c 'decision: not_yet_audited' mcp-registry.yaml == 8"
        status: pass
    human_judgment: false

duration: 25min
completed: 2026-07-28
status: complete
---

# Phase 1 Plan 1: MCP Registry Authoring Summary

**mcp-registry.yaml at repo root catalogues all 15 MCP domains with a D-05/D-06 security-hard-gated scoring rubric — market/seo install decisions, assets/analytics build_in_house decisions, 8 deferred placeholders.**

## Performance

- **Duration:** ~25 min
- **Started:** 2026-07-28T19:30:00Z (approx.)
- **Completed:** 2026-07-28T19:55:00Z (approx.)
- **Tasks:** 2
- **Files modified:** 1

## Accomplishments
- Authored `mcp-registry.yaml` at repo root (D-07) with `schema_version`, the 6 AUDIT-01 categories, and a scoring rubric that keeps the D-05 5-rule security hard gate structurally separate from the 7 D-06 averaged scored factors (`security_excluded_from_mean: true`)
- Recorded 3 adopted entries (`etsy`, `printify`, `storage`) excluded from re-audit, and 8 deferred placeholder entries (`competitor`, `pricing`, `quality`, `knowledge`, `experiments`, `notifications`, `publishing`, `higgsfield`) worded as deferrals per D-02, never rejections
- Appended 4 fully-audited domain entries: `market` (install `com.selloracle/etsy-data`) and `seo` (install `semihbugrasezer/seerxo`), each with a `candidate` block, a mechanically-derived `score`, and human-verification `install_preconditions`; `assets` and `analytics` (both `build_in_house`), each justified by a documented, empty OSS search (AUDIT-03)
- Recorded the worked security-gate proof: `BoomLinkAi/image-worker-mcp` hard-rejected under `failed_rules: [SEC-2]` (no commits in 12+ months) despite otherwise being a clean, well-shaped MIT-licensed fit
- Cited the Etsy API v3 daily-stats ceiling (`etsy/open-api#1386`) directly in the `analytics` justification so the eventual build-in-house work doesn't over-promise

## Task Commits

Each task was committed atomically:

1. **Task 1: Create mcp-registry.yaml header, scoring rubric, and the 11 non-audited entries** - `2d12a42` (feat)
2. **Task 2: Append the 4 audited domain entries with security gate, scores and rejected alternatives** - `eff6619` (feat)

## Files Created/Modified
- `mcp-registry.yaml` - Repo-root registry catalogue of all 15 MCP/* domains, security-hard-gated scoring rubric, per-domain decisions and justifications

## Decisions Made
- `market`/`seo`: `install` with `install_preconditions` requiring human verification before Backlog Phase 999.1 actually installs anything — both candidates are small/new (3 and 25 stars) per RESEARCH.md's own recommendation
- `assets`/`analytics`: `build_in_house` — an OSS search was performed first (AUDIT-03) and came up empty/unsuitable in both cases; `assets` extends the already-built `MCP/storage`, `analytics` aggregates the already-adopted `etsy`+`printify` MCPs
- `storage.compatibility.cloudflare` recorded as `true` (Claude's Discretion, not explicitly specified by the plan) — it is literally the Cloudflare R2 client, so `true` is more accurate than mirroring `etsy`/`printify`'s `false`
- `security_gate.evaluated`: `true` for entries where a winning candidate actually passed the D-05 gate (`etsy`, `printify`, `storage`, `market`, `seo`); `false` for entries where no candidate reached the gate stage (`assets`, `analytics`, and all 8 deferred domains) — a discretionary field-value convention since the plan specified the sub-key but not its value logic

## Deviations from Plan

None — plan executed exactly as written. Both tasks' automated `<verify>` gates pass exactly as specified in 01-01-PLAN.md, and the file was additionally spot-checked by loading it with Python's `yaml.safe_load` (no `js-yaml`/Node YAML parser exists in the repo yet — that lands in plan 01-02 per the plan's own `<verification>` note) to confirm it parses as valid YAML, all 15 `servers[]` entries are present, all 6 declared categories are used by at least one entry, and the `market`/`seo`/`assets`/`analytics` field-level assertions (decision, verdict, candidate presence, `install_preconditions` non-empty, `failed_rules` containing `SEC-2` for `image-worker-mcp`) hold structurally, not just via grep.

## Issues Encountered

None. The commit sequence was staged deliberately in two steps to keep each task's commit atomic and independently reproducible: the file was first written with only the 11 Task 1 entries, verified, and committed; then the 4 Task 2 entries were appended, re-verified (including re-confirming Task 1's gates still hold), and committed separately.

## User Setup Required

None — no external service configuration required. This phase installs nothing; `market` and `seo`'s `install_preconditions` explicitly defer any actual install action to Backlog Phase 999.1, which is out of this phase's scope.

## Next Phase Readiness

- `mcp-registry.yaml` is ready to be consumed by plan 01-02, which introduces `js-yaml` + a root `package.json` and regenerates `MCP.md`'s table from this registry (D-08), plus narrows/closes `REQUIREMENTS.md` traceability for `AUDIT-02`
- The plan's `<verification>` section notes plan 01-02 also closes the "no YAML parser exists yet" Wave 0 gap with a real parser-backed validation script — this plan's grep-based gates were the only option available at this point and all passed
- The plan's `<verify><human-check>` item (three judgment calls: the 8-deferred-domain category taxonomy, `seo` filed under `market_research`, and the `market`/`seo` install recommendations given both candidates are small/new) remains open for a human reviewer per `human_judgment: true` on coverage item D3 above — recommend reading `mcp-registry.yaml` end-to-end before Backlog Phase 999.1 acts on any install decision
- No blockers for 01-02

---
*Phase: 01-mcp-registry-systematic-audit*
*Completed: 2026-07-28*

## Self-Check: PASSED
