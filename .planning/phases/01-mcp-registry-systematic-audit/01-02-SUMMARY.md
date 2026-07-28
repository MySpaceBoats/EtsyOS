---
phase: 01-mcp-registry-systematic-audit
plan: 02
subsystem: infra
tags: [mcp-registry, docs-generation, js-yaml, requirements-traceability]

requires: ["mcp-registry.yaml (01-01)"]
provides:
  - "Scripts/regen-mcp-md.mjs — validate-then-generate script that turns mcp-registry.yaml into MCP.md's table"
  - "Root package.json/package-lock.json declaring js-yaml as EtsyOS's first root-level dependency"
  - "MCP.md as a generated view of mcp-registry.yaml, drift-gated by byte-identity re-run"
  - "Closed-out REQUIREMENTS.md traceability for AUDIT-01, AUDIT-02, AUDIT-03, REG-01"
affects: [adapter-layer, mcp-manager]

tech-stack:
  added: ["js-yaml@5.2.2"]
  patterns:
    - "Node repoRoot resolution via fileURLToPath + node:path join, no external path lib (matches Routines/Health-Check/run.mjs)"
    - "validate-before-write: collect all schema problems, print each with offending entry name, exit 1 before touching output file"
    - "marker-delimited splice (<!-- mcp-registry:begin/end -->) so a generator only owns the block between two comments"

key-files:
  created:
    - package.json
    - package-lock.json
    - Scripts/regen-mcp-md.mjs
  modified:
    - MCP.md
    - .planning/REQUIREMENTS.md

key-decisions:
  - "js-yaml has no ESM default export in v5.x — import { load } explicitly rather than `import yaml from 'js-yaml'`, discovered via node --check failure, not documented in RESEARCH.md"
  - "REQUIREMENTS.md's checkbox/traceability closeout for AUDIT-01/02/03/REG-01 had already happened in wave 1's final metadata commit (4101479); this plan's Task 3 only needed to add the Coverage-line evidence sentence naming mcp-registry.yaml/MCP.md"

requirements-completed: [AUDIT-01, AUDIT-02, AUDIT-03, REG-01]

coverage:
  - id: D1
    description: "Root package.json declares exactly one dependency (js-yaml) and one script (regen:mcp); package-lock.json committed; node_modules stays untracked"
    requirement: "REG-01"
    verification:
      - kind: unit
        ref: "npm ls js-yaml; node -e \"Object.keys(require('./package.json').dependencies).length === 1\""
        status: pass
    human_judgment: false
  - id: D2
    description: "Scripts/regen-mcp-md.mjs validates mcp-registry.yaml's shape and refuses to write MCP.md on a malformed registry, naming the offending entry"
    requirement: "REG-01"
    verification:
      - kind: unit
        ref: "Manually stripped 'category' from the etsy entry, ran the script: exited 1 printing 'etsy: missing or empty required field \"category\"', MCP.md untouched (diff -q confirmed)"
        status: pass
    human_judgment: false
  - id: D3
    description: "MCP.md's table is generated between markers from mcp-registry.yaml, declares itself derived, and re-running the generator against the committed file is byte-identical (D-08 drift gate)"
    requirement: "AUDIT-01, AUDIT-02, AUDIT-03, REG-01"
    verification:
      - kind: unit
        ref: "cp MCP.md /tmp; node Scripts/regen-mcp-md.mjs; diff -q identical; grep -c begin/end markers == 1 each; grep -cE row pattern == 17"
        status: pass
    human_judgment: false
  - id: D4
    description: "Contrat commun and Vendored vs squelette sections survive regeneration unchanged; Statut section corrected to state storage is built"
    requirement: "AUDIT-01"
    verification:
      - kind: unit
        ref: "git diff MCP.md shows no changes inside Contrat commun / Vendored vs squelette bodies"
        status: pass
    human_judgment: true
    rationale: "Whether the corrected Statut prose accurately reflects mcp-registry.yaml's current state is a human-readable judgment, not purely mechanical — flagged in the plan's own human-check verify item."
  - id: D5
    description: "REQUIREMENTS.md's four Phase 1 requirements are checked off, traceability rows read Complete, D-03 narrowing is explicit, and the Coverage line cites mcp-registry.yaml as evidence"
    requirement: "AUDIT-01, AUDIT-02, AUDIT-03, REG-01"
    verification:
      - kind: unit
        ref: "grep counts: 4 checked boxes, 4 Complete traceability rows, 10 Deferred rows, 'not yet audited' and 'mcp-registry.yaml' both present"
        status: pass
    human_judgment: false

duration: 20min
completed: 2026-07-28
status: complete
---

# Phase 1 Plan 2: MCP.md Generation & Requirements Closeout Summary

**`Scripts/regen-mcp-md.mjs` turns `mcp-registry.yaml` into `MCP.md`'s table via a validate-then-splice script gated by byte-identity, closing out D-08 and Phase 1's requirement traceability.**

## Performance

- **Duration:** ~20 min
- **Tasks:** 3
- **Files modified:** 5 (2 created: `Scripts/regen-mcp-md.mjs`; 1 created data file: `package-lock.json`; 1 created: `package.json`; 2 modified: `MCP.md`, `.planning/REQUIREMENTS.md`)

## Accomplishments

- Added a minimal root `package.json` (private, one dependency `js-yaml@5.2.2`, one script `regen:mcp`) — EtsyOS's first root-level Node manifest; `MCP/etsy`, `MCP/printify`, `MCP/storage` keep their own manifests untouched
- Wrote `Scripts/regen-mcp-md.mjs`: validates the parsed registry (required per-entry fields, category membership, `justification`/`security_gate.verdict` on `evaluated` entries) before writing anything, collecting all problems and naming the offending entry rather than throwing on the first error
- Converted `MCP.md`'s hand-written table into a generated block between `<!-- mcp-registry:begin -->`/`<!-- mcp-registry:end -->` markers, with a blockquote note declaring the table's derived status (D-08)
- Corrected `MCP.md`'s `## Statut` prose, which incorrectly claimed `storage` remained to be built — it was built during the P0 pass
- Ran the generator twice: first run wrote the table (15 servers), second run reported "already up to date," proving idempotence — the D-08 drift gate the plan requires
- Closed out `.planning/REQUIREMENTS.md`'s Coverage line with the evidence-artifact sentence naming `mcp-registry.yaml` and `MCP.md`

## Task Commits

1. **Task 1: Add root package.json with js-yaml and write Scripts/regen-mcp-md.mjs** - `dcdd728` (feat)
2. **Task 2: Convert MCP.md's table into the generated block and regenerate it** - `185ee09` (feat)
3. **Task 3: Close out REQUIREMENTS.md — D-03 narrowing and Phase 1 traceability** - `5ce268f` (docs)

## Files Created/Modified

- `package.json` - Root manifest, `private: true`, one dependency (`js-yaml`), one script (`regen:mcp`)
- `package-lock.json` - Locked dependency tree for the root manifest
- `Scripts/regen-mcp-md.mjs` - Validate-then-generate script; parses `mcp-registry.yaml` with `js-yaml`, splices a generated table into `MCP.md` between markers
- `MCP.md` - Table replaced with generated markers + do-not-edit note; `## Statut` prose corrected; `## Contrat commun` and `## Vendored vs squelette` unchanged
- `.planning/REQUIREMENTS.md` - Coverage line now names `mcp-registry.yaml`/`MCP.md` as the evidence for AUDIT-01/02/03/REG-01

## Decisions Made

- **js-yaml ESM import shape**: `js-yaml@5.2.2` ships no default export in its ESM build (`dist/js-yaml.mjs`) — `import yaml from "js-yaml"` throws `SyntaxError: The requested module 'js-yaml' does not provide an export named 'default'` at runtime. Fixed to `import { load } from "js-yaml"`. This wasn't called out in 01-RESEARCH.md's code examples; worth flagging for any future script that imports `js-yaml` under ESM.
- **REQUIREMENTS.md checkbox/traceability rows were already closed**: wave 1's final metadata commit (`4101479`, per the standard `state_updates`/`requirements mark-complete` step) had already checked off `AUDIT-01`/`AUDIT-02`/`AUDIT-03`/`REG-01` and marked their traceability rows `Complete`, and the D-03 narrowing was already explicit in `AUDIT-02`'s wording (commit `e996463`, prior to this plan). Task 3's automated `<verify>` gate therefore passed before any edit; the only remaining action per the plan's Task 3 `<action>` was appending the Coverage-line evidence sentence, which was added.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking issue] Fixed js-yaml ESM default-import failure**
- **Found during:** Task 1 (`node --check` passed, but a runtime smoke test of the validation path failed at import time)
- **Issue:** `import yaml from "js-yaml"` throws `SyntaxError: The requested module 'js-yaml' does not provide an export named 'default'` — js-yaml 5.x's ESM build exports named functions only (`load`, `dump`, etc.), no default export
- **Fix:** Changed to `import { load } from "js-yaml"` and `load(readFileSync(...))` instead of `yaml.load(...)`
- **Files modified:** `Scripts/regen-mcp-md.mjs`
- **Commit:** `dcdd728`

**2. [Not a deviation, note only] REQUIREMENTS.md checkbox/traceability closeout predated this plan**
- **Found during:** Task 3 pre-check (ran the plan's own `<verify>` grep block before editing, per this plan's read-first instruction to "confirm... if that wording is present, change nothing")
- **Observation:** All four checkboxes and traceability rows were already `[x]`/`Complete` from wave 1's execution; only the Coverage-line evidence sentence was missing. No fix needed beyond the one edit specified in the plan's Task 3 fourth action item.
- **Files modified:** `.planning/REQUIREMENTS.md`
- **Commit:** `5ce268f`

## Issues Encountered

None blocking. The js-yaml import fix (above) was caught and resolved within Task 1 before any commit, so it never reached `MCP.md` or a broken state.

## User Setup Required

None. `js-yaml` installs cleanly with no external service configuration; `node_modules/` is already gitignored (line 8 of `.gitignore`).

## Next Phase Readiness

- Phase 1 is now fully executed: `mcp-registry.yaml` (01-01) + `MCP.md`'s generated view and closed-out `REQUIREMENTS.md` traceability (01-02).
- The plan's `<verify><human-check>` item for Task 2 (does the generated table read correctly as a document — role descriptions intact, status column distinguishing adopted/candidate/deferred, corrected `## Statut` prose accurate) remains open for a human reviewer, consistent with 01-01-SUMMARY.md's carried-forward human-judgment item on the `market`/`seo` install recommendations.
- No blockers for `/gsd-verify-phase 1`. Backlog Phase 999.1 (Adapter Layer & Install Pipeline) is the next phase that would consume `mcp-registry.yaml`'s install/build-in-house decisions, if/when reinstated from the Backlog.

---
*Phase: 01-mcp-registry-systematic-audit*
*Completed: 2026-07-28*

## Self-Check: PASSED
