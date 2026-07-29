---
phase: 02-higgsfield-design-generation-unblock
plan: 02
subsystem: infra
tags: [mcp, higgsfield, mcp-registry, docs, yaml, config]

requires:
  - phase: 02-01
    provides: "MCP/higgsfield stdio server (generate_image, get_generation_status), HiggsfieldClient, package.json/start script"
provides:
  - "`.mcp.json` higgsfield entry resolves to the local in-house wrapper (no type/url remote pair)"
  - "MCP/higgsfield README.md, interface.md, config.example.json rewritten for the in-house wrapper"
  - "mcp-registry.yaml higgsfield entry flipped to evaluated/build_in_house with honest D-07-pending justification"
  - "MCP.md regenerated (idempotent), Statut prose corrected to count higgsfield as built"
  - "Codebase maps (STACK.md, INTEGRATIONS.md, CONCERNS.md) corrected to describe the in-house wrapper"
affects: [02-03, phase-4-design-agents, phase-5-niche-to-draft-orchestration]

tech-stack:
  added: []
  patterns:
    - "Registry-to-MCP.md regeneration via Scripts/regen-mcp-md.mjs, scoped to marker region only"

key-files:
  created: []
  modified:
    - .mcp.json
    - MCP/higgsfield/README.md
    - MCP/higgsfield/interface.md
    - MCP/higgsfield/config.example.json
    - mcp-registry.yaml
    - MCP.md
    - .planning/codebase/STACK.md
    - .planning/codebase/INTEGRATIONS.md
    - .planning/codebase/CONCERNS.md

key-decisions:
  - "Justification for build_in_house records the live generate_image test as pending credentials (D-06/D-07), never claiming a completed live call — plan 02-03 is the only place that success claim may later be written"
  - "maturity kept at unknown (not beta) until a live call succeeds, per D-07"
  - "MCP.md's hand-written Statut prose updated by hand (higgsfield now counted among built servers, remaining skeleton count dropped from 12 to 11) — the regen script never touches prose outside the markers"

patterns-established:
  - "build_in_house registry entries (assets/analytics precedent) extended to higgsfield: security_gate.verdict not_applicable, evaluated false, when no OSS candidate was scored because it's a first-party SDK replacement, not a build-vs-buy search"

requirements-completed: [HIGGS-01, HIGGS-02]

coverage:
  - id: D1
    description: ".mcp.json's higgsfield entry resolves via npm --prefix MCP/higgsfield start, with no type/url keys, matching etsy/printify/storage's shape"
    requirement: "HIGGS-01"
    verification:
      - kind: other
        ref: "node -e assertion on require('./.mcp.json').mcpServers.higgsfield (command==npm, args==[--prefix,MCP/higgsfield,start], no type/url keys)"
        status: pass
    human_judgment: false
  - id: D2
    description: "MCP/higgsfield's README.md, interface.md, config.example.json rewritten to describe the real generate_image/get_generation_status tools, HF_API_KEY/HF_API_SECRET auth, and the in-process idempotency scoping, with zero residual reference to the hosted remote"
    requirement: "HIGGS-01"
    verification:
      - kind: other
        ref: "grep -rIl 'mcp\\.higgsfield\\.ai' MCP/higgsfield .mcp.json | wc -l == 0; grep HF_API_KEY/get_generation_status/phase-2-implemented/process lifetime present"
        status: pass
    human_judgment: false
  - id: D3
    description: "mcp-registry.yaml's higgsfield entry reads decision: build_in_house, status: evaluated, with a non-empty justification honestly recording the D-07 live-test state as pending, and maturity kept at unknown"
    requirement: "HIGGS-02"
    verification:
      - kind: other
        ref: "node -e assertion via js-yaml on mcp-registry.yaml's higgsfield entry (decision, status, justification, security_gate.verdict, rejected_alternatives.length==1, maturity==unknown, /pending/i.test(justification))"
        status: pass
    human_judgment: false
  - id: D4
    description: "Scripts/regen-mcp-md.mjs run twice in a row reports MCP.md already up to date on the second run; git diff --exit-code MCP.md is clean after commit; markers and Contrat commun prose survive"
    requirement: "HIGGS-02"
    verification:
      - kind: other
        ref: "node Scripts/regen-mcp-md.mjs (first run: regenerated; second run: already up to date); git diff --exit-code MCP.md; grep -c mcp-registry:begin/end ==1; grep -c 'Contrat commun' ==1"
        status: pass
    human_judgment: false
  - id: D5
    description: "The three codebase maps (STACK.md, INTEGRATIONS.md, CONCERNS.md) no longer describe higgsfield as a browser-login hosted remote, no longer list HIGGSFIELD_API_KEY, and CONCERNS.md's headless-auth entry is marked resolved by Phase 2"
    requirement: "HIGGS-01"
    verification:
      - kind: other
        ref: "grep -rc HIGGSFIELD_API_KEY STACK.md INTEGRATIONS.md == 0 for both; grep HF_API_SECRET present in both; CONCERNS.md headless-auth entry contains 'RESOLVED' and 'Phase 2'"
        status: pass
    human_judgment: false
  - id: D6
    description: "No file in the repo claims a live Higgsfield generate_image call has succeeded (T-02-08 repudiation mitigation)"
    verification: []
    human_judgment: true
    rationale: "Absence-of-claim is a negative/textual property best confirmed by human review of the justification wording alongside the automated /pending/i regex check (D3), not a single automatable assertion."

duration: ~12min
completed: 2026-07-29
status: complete
---

# Phase 02 Plan 02: Repoint higgsfield to in-house wrapper + registry flip Summary

**`.mcp.json`/`mcp-registry.yaml`/`MCP.md`/codebase maps all rewired from the OAuth-only hosted-remote higgsfield story to the in-house `@higgsfield/client` v2 wrapper, with the registry justification honestly recording the live-test state as pending credentials rather than claiming evidence that doesn't exist.**

## Performance

- **Duration:** ~12 min
- **Completed:** 2026-07-29T11:13:18Z
- **Tasks:** 3
- **Files modified:** 9 (.mcp.json, MCP/higgsfield/README.md, MCP/higgsfield/interface.md, MCP/higgsfield/config.example.json, mcp-registry.yaml, MCP.md, .planning/codebase/STACK.md, .planning/codebase/INTEGRATIONS.md, .planning/codebase/CONCERNS.md)

## Accomplishments
- `.mcp.json`'s higgsfield entry is now byte-identical in shape to `storage`'s (`command: npm`, `args: [--prefix, MCP/higgsfield, start]`) — no `type`/`url` remote pair survives
- `MCP/higgsfield/README.md`, `interface.md`, `config.example.json` fully rewritten against `MCP/storage`'s structure: real tool schemas, `HF_API_KEY`/`HF_API_SECRET` setup, mocked-tests convention, and the in-process idempotency scoping (D-05/D-09) documented explicitly
- `mcp-registry.yaml`'s higgsfield entry flipped from `not_yet_audited`/`deferred` to `evaluated`/`build_in_house`, mirroring the `assets`/`analytics` build-in-house precedent, with a justification that records the D-07 live-test state as pending credentials — never claiming a live call succeeded
- `MCP.md` regenerated via `Scripts/regen-mcp-md.mjs` (idempotent: second run reports "already up to date"), and its hand-written Statut prose updated to count higgsfield among the 4 built servers (11 skeletons remain, down from 12)
- Three codebase maps (`STACK.md`, `INTEGRATIONS.md`, `CONCERNS.md`) corrected: `HIGGSFIELD_API_KEY` retired everywhere, `HF_API_KEY`/`HF_API_SECRET` in its place, `.mcp.json` description and readiness table updated, and CONCERNS.md's "Higgsfield Headless Auth Unresolved" entry marked resolved by Phase 2 (kept for audit trail, not deleted) alongside a restated certificate-pinning entry pointed at the real outbound API call

## Task Commits

Each task was committed atomically:

1. **Task 1: Repoint `.mcp.json` and rewrite MCP/higgsfield's README, interface, and config example** - `74646bf` (feat)
2. **Task 2: Flip mcp-registry.yaml's higgsfield entry to build_in_house and regenerate MCP.md** - `fb7610d` (feat)
3. **Task 3: Refresh the codebase maps so they stop describing higgsfield as a browser-login remote** - `ec0f40c` (docs)

**Plan metadata:** (this commit, docs: complete plan)

## Files Created/Modified
- `.mcp.json` - higgsfield entry replaced with local npm-script shape (no type/url)
- `MCP/higgsfield/README.md` - role/setup/tools/tests/statut rewritten for the in-house wrapper
- `MCP/higgsfield/interface.md` - tool table + schema doc for generate_image/get_generation_status
- `MCP/higgsfield/config.example.json` - credentials_env shape, no secrets, no remote URL
- `mcp-registry.yaml` - higgsfield entry: status evaluated, decision build_in_house, honest pending-credentials justification, rejected_alternatives naming the hosted remote
- `MCP.md` - regenerated table row for higgsfield + hand-edited Statut prose
- `.planning/codebase/STACK.md` - env var list, .mcp.json description, external-account line, readiness table row corrected
- `.planning/codebase/INTEGRATIONS.md` - integration section, auth summary, env var lists, per-server table row, rate-limits section, credential-rotation line corrected
- `.planning/codebase/CONCERNS.md` - headless-auth entry marked resolved by Phase 2; cert-pinning entry restated against the real outbound call

## Decisions Made
- Justification wording follows RESEARCH.md's Pattern 4 block closely, closing with the D-07 status recorded verbatim as pending (SDK built + unit-tested with mocked HTTP; live call pending credentials per D-06) — no date, no success claim
- `maturity` kept at `unknown` rather than `beta` — D-07 gates the bump to plan 02-03, once a live call actually succeeds
- MCP.md's Statut prose edited by hand (outside the regen markers) since the script only ever touches the table rows between `<!-- mcp-registry:begin -->`/`<!-- mcp-registry:end -->`

## Deviations from Plan

None - plan executed exactly as written for all three tasks. All acceptance criteria commands were run and passed before each commit.

## Issues Encountered

None.

## User Setup Required

None — no external service configuration required. Obtaining real Higgsfield Cloud credentials to close D-06/D-07 remains a follow-up for plan 02-03, not this plan's scope.

## Next Phase Readiness

- `.mcp.json` and `mcp-registry.yaml` now agree: higgsfield resolves to the in-house wrapper and reads `build_in_house`/`evaluated`
- `MCP.md` regenerates idempotently and its hand-written prose sections are current
- The three codebase maps no longer propagate the retired browser-login story into Phase 4/5 planning
- Plan 02-03's live-credentialed `generate_image` test is the only remaining step before `maturity` can be raised past `unknown` and before the registry justification can honestly claim a completed live call

---
*Phase: 02-higgsfield-design-generation-unblock*
*Completed: 2026-07-29*

## Self-Check: PASSED

All 9 modified files and 3 task commits verified present on disk / in git log.
