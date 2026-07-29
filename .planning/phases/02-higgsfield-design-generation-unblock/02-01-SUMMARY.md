---
phase: 02-higgsfield-design-generation-unblock
plan: 01
subsystem: infra
tags: [mcp, higgsfield, image-generation, stdio, node-test, axios, zod]

requires: []
provides:
  - "MCP/higgsfield stdio server: generate_image + get_generation_status tools"
  - "HiggsfieldClient — env-creds auth, 60s poll cap, idempotent-by-prior-job-status generate"
  - "In-house replacement for the OAuth-only hosted remote mcp.higgsfield.ai/mcp entry"
affects: [02-02, 02-03, phase-4-design-agents, phase-5-niche-to-draft-orchestration]

tech-stack:
  added: ["@higgsfield/client@^0.2.1", "axios@^1.6.5 (direct dep)"]
  patterns:
    - "Env-var creds loading via require_() closure (mirrors r2ConfigFromEnv)"
    - "Two-phase kickoff + own-loop capped poll (withPolling: false + pollUntilDoneOrTimeout)"
    - "In-process idempotency: inFlight Map dedupes concurrent calls, jobs Map reuses completed prior jobs by promptHash"

key-files:
  created:
    - MCP/higgsfield/package.json
    - MCP/higgsfield/tsconfig.json
    - MCP/higgsfield/.env.example
    - MCP/higgsfield/src/higgsfieldClient.ts
    - MCP/higgsfield/src/server.ts
    - MCP/higgsfield/src/run.ts
    - MCP/higgsfield/tests/higgsfieldClient.test.ts
    - MCP/higgsfield/tests/smoke.test.ts
  modified: []

key-decisions:
  - "run.ts deliberately does NOT wrap the server in MCP/shared/readonlyGate.ts, unlike etsy/printify — ROADMAP Phase 2 criterion 1 requires generate_image to work with only HF_API_KEY/HF_API_SECRET set; the gate would additionally require ALLOW_WRITES=true"
  - "get_generation_status is hand-rolled HTTP (not an SDK method) — @higgsfield/client v2 exposes no public status-check-by-request_id API"
  - "Idempotency scoped to a single MCP server process lifetime (in-memory Map) — cross-process durability deferred, documented as a known limitation"

patterns-established:
  - "MCP server package structure mirrors MCP/storage exactly: package.json/tsconfig.json/.env.example/src/tests"

requirements-completed: [HIGGS-01, HIGGS-03]

coverage:
  - id: D1
    description: "higgsfieldCredsFromEnv() reads HF_API_KEY/HF_API_SECRET from process.env only, throwing a named error per missing var"
    requirement: "HIGGS-01"
    verification:
      - kind: unit
        ref: "MCP/higgsfield/tests/higgsfieldClient.test.ts#higgsfieldCredsFromEnv: throws with a helpful message when HF_API_KEY is missing"
        status: pass
      - kind: unit
        ref: "MCP/higgsfield/tests/higgsfieldClient.test.ts#higgsfieldCredsFromEnv: throws with a helpful message when HF_API_SECRET is missing"
        status: pass
      - kind: unit
        ref: "MCP/higgsfield/tests/higgsfieldClient.test.ts#higgsfieldCredsFromEnv: returns both creds when present"
        status: pass
    human_judgment: false
  - id: D2
    description: "MCP server answers the JSON-RPC initialize handshake over stdio with serverInfo.name @etsyos/higgsfield, using only HF_API_KEY/HF_API_SECRET, no interactive prompt"
    requirement: "HIGGS-01"
    verification:
      - kind: integration
        ref: "MCP/higgsfield/tests/smoke.test.ts#higgsfield MCP: responds to the MCP initialize handshake"
        status: pass
    human_judgment: false
  - id: D3
    description: "generateImage() rejects with HiggsfieldTimeoutError once 60000ms of wall-clock poll time elapse without a terminal status (D-04)"
    requirement: "HIGGS-03"
    verification:
      - kind: unit
        ref: "MCP/higgsfield/tests/higgsfieldClient.test.ts#generateImage: poll loop rejects with HiggsfieldTimeoutError naming the request id and 60000ms budget when status never completes"
        status: pass
    human_judgment: false
  - id: D4
    description: "Second generateImage() call for the same prompt+aspect_ratio, with a cached prior job already completed, reuses that result and issues zero additional kickoff POSTs (D-05)"
    requirement: "HIGGS-03"
    verification:
      - kind: unit
        ref: "MCP/higgsfield/tests/higgsfieldClient.test.ts#generateImage: second call for same prompt+aspect_ratio reuses a prior completed job and issues zero additional kickoff POSTs"
        status: pass
    human_judgment: false
  - id: D5
    description: "Two concurrent generateImage() calls for the same prompt+aspect_ratio issue exactly one kickoff POST and resolve to the same request_id"
    requirement: "HIGGS-03"
    verification:
      - kind: unit
        ref: "MCP/higgsfield/tests/higgsfieldClient.test.ts#generateImage: two concurrent calls for the same prompt+aspect_ratio issue exactly one kickoff POST and resolve to the same request_id"
        status: pass
    human_judgment: false
  - id: D6
    description: "failed/nsfw terminal statuses and completed-with-no-image-url responses all throw HiggsfieldGenerationError — never a fabricated or missing URL returned as success"
    requirement: "HIGGS-03"
    verification:
      - kind: unit
        ref: "MCP/higgsfield/tests/higgsfieldClient.test.ts#generateImage: a failed terminal status rejects with HiggsfieldGenerationError, never returns a URL"
        status: pass
      - kind: unit
        ref: "MCP/higgsfield/tests/higgsfieldClient.test.ts#generateImage: nsfw terminal status rejects with HiggsfieldGenerationError"
        status: pass
      - kind: unit
        ref: "MCP/higgsfield/tests/higgsfieldClient.test.ts#generateImage: a completed response with no images[0].url rejects, never returns a URL"
        status: pass
    human_judgment: false
  - id: D7
    description: "getStatus() rejects before any HTTP call when the request id contains a character outside [A-Za-z0-9_-] (path-injection guard, T-02-03)"
    requirement: "HIGGS-03"
    verification:
      - kind: unit
        ref: "MCP/higgsfield/tests/higgsfieldClient.test.ts#getStatus: rejects before any HTTP call when the request id contains an invalid character"
        status: pass
    human_judgment: false
  - id: D8
    description: "generate_image and get_generation_status MCP tools registered with correct zod schemas and annotations (readOnlyHint false/true respectively); no webhook param exposed"
    requirement: "HIGGS-01"
    verification:
      - kind: other
        ref: "grep -c 'registerTool' MCP/higgsfield/src/server.ts == 2; grep -c 'readOnlyHint: true' MCP/higgsfield/src/server.ts == 1"
        status: pass
    human_judgment: false
  - id: D9
    description: "Idempotency guarantee is scoped to a single MCP server process lifetime; a process restart loses the promptHash→request_id map — recorded as a known limitation, not closed this phase"
    verification: []
    human_judgment: true
    rationale: "This is a documented architectural limitation (backstop truth), not a testable behavior — confirmed by code inspection (in-memory Map, no persistence layer) rather than an automated check."

duration: ~15min
completed: 2026-07-29
status: complete
---

# Phase 02 Plan 01: MCP/higgsfield Package Summary

**In-house `MCP/higgsfield` stdio MCP server wrapping `@higgsfield/client` v2, authenticated purely from `HF_API_KEY`/`HF_API_SECRET`, with a hard 60s poll cap and in-process idempotent-retry-by-prior-job-status.**

## Performance

- **Duration:** ~15 min
- **Completed:** 2026-07-29
- **Tasks:** 3
- **Files modified:** 8 created (package.json, tsconfig.json, .env.example, src/higgsfieldClient.ts, src/server.ts, src/run.ts, tests/higgsfieldClient.test.ts, tests/smoke.test.ts)

## Accomplishments
- `MCP/higgsfield/` package scaffolded byte-mirroring `MCP/storage/`'s package.json/tsconfig.json/.env.example shape, with `@higgsfield/client`, `@modelcontextprotocol/sdk`, `axios`, `zod` installed and verified (`npm ls` exits 0, `@higgsfield/client@0.2.1`)
- `higgsfieldClient.ts` implements env-only credential loading, a 60s-capped poll loop (`HiggsfieldTimeoutError`), and idempotent `generateImage()` — concurrent-call dedupe via an `inFlight` promise map, completed-prior-job reuse via a `jobs` promptHash map — with `failed`/`nsfw`/URL-less responses always throwing, never returning a fabricated URL
- `server.ts`/`run.ts` register `generate_image` (`readOnlyHint: false`, costs credits) and `get_generation_status` (`readOnlyHint: true`), and boot the stdio server from env creds alone — verified via a spawned-process smoke test asserting `serverInfo.name === "@etsyos/higgsfield"` with no interactive prompt
- 12/12 tests passing (11 unit + 1 smoke), typecheck clean, zero live network calls in any test

## Task Commits

Each task was committed atomically (Tasks 2 and 3 followed TDD RED→GREEN):

1. **Task 1: Scaffold the MCP/higgsfield package** - `c72f8e3` (feat)
2. **Task 2 RED: failing higgsfieldClient tests** - `6acf92e` (test)
3. **Task 2 GREEN: implement higgsfieldClient.ts** - `7bcc210` (feat)
4. **Task 3 RED: failing smoke test** - `5b8acd6` (test)
5. **Task 3 GREEN: server.ts + run.ts** - `423ff69` (feat)

_Note: commit `731b006` ("docs(02): correct stale read-only-gate resolution note in RESEARCH.md") appears interleaved in git history between Task 2's RED and GREEN commits. It was NOT authored by this execution — no task in this plan touches `02-RESEARCH.md`, and this executor made no commit at that timestamp. It landed concurrently (likely a parallel process operating on the same working tree, per this run's degraded worktree isolation) and happens to correct RESEARCH.md's Open Question #1 note to match this plan's actual Task 3 no-gate decision, coincidentally resolving the contradiction flagged in Deviations below._

**Plan metadata:** (this commit, docs: complete plan)

## Files Created/Modified
- `MCP/higgsfield/package.json` - manifest: `@higgsfield/client`, `@modelcontextprotocol/sdk`, `axios`, `zod`; start/typecheck/test scripts
- `MCP/higgsfield/tsconfig.json` - NodeNext/strict, copied byte-identical from `MCP/storage`
- `MCP/higgsfield/.env.example` - documents `HF_API_KEY`/`HF_API_SECRET`, no values
- `MCP/higgsfield/src/higgsfieldClient.ts` - creds loading, 60s-capped poll (D-04), idempotent generate (D-05), `getStatus()` with path-injection guard
- `MCP/higgsfield/src/server.ts` - `buildServer()` registering `generate_image`/`get_generation_status`
- `MCP/higgsfield/src/run.ts` - stdio entry point; documents the deliberate no-read-only-gate decision
- `MCP/higgsfield/tests/higgsfieldClient.test.ts` - 11 unit tests covering creds, timeout, idempotency, concurrency, fail-loud paths
- `MCP/higgsfield/tests/smoke.test.ts` - initialize handshake smoke test

## Decisions Made
- `MCP/higgsfield/src/run.ts` is NOT wrapped in `MCP/shared/readonlyGate.ts`, unlike `MCP/etsy`/`MCP/printify`. Plan's `<action>` text for Task 3 was explicit and authoritative on this point, and was followed as written, even though a stale "Resolution" note in `02-RESEARCH.md`'s Open Question #1 claimed the opposite (that Task 3 *does* gate the server) — see Issues Encountered.
- `axios` is a direct (not just transitive) dependency — the hand-rolled `getStatus()` GET needs it directly since `@higgsfield/client` v2 exposes no public status-check method.
- Idempotency state (`jobs`/`inFlight` Maps) lives in-process only, per D-05/RESEARCH.md Open Question #2 — cross-process durability explicitly out of scope this phase.

## Deviations from Plan

None - plan executed exactly as written for all three tasks. `02-01-PLAN.md`'s Task 3 `<action>` text was followed verbatim (no read-only gate in `run.ts`) — this executor made no edits outside the plan's declared `files_modified` list.

## Issues Encountered
- Task 3's `read_first` step surfaced a contradiction: `02-RESEARCH.md`'s Open Question #1 "Resolution" note claimed "Plan 02-01 Task 3 gates `MCP/higgsfield` behind the shared read-only gate," which is the opposite of `02-01-PLAN.md`'s actual Task 3 `<action>` text (explicitly NOT gating, with a fully reasoned justification tied to ROADMAP Phase 2 criterion 1). Per plan-executor scope rules, `02-RESEARCH.md` is not in this plan's `files_modified` list, so it was not edited by this execution. `PLAN.md` was treated as authoritative and followed as written. The stale note was independently corrected by a concurrent commit (`731b006`, not authored by this execution — see Task Commits) that landed in the repo's history during this run.

## User Setup Required

None — no external service configuration required. `HF_API_KEY`/`HF_API_SECRET` are documented in `.env.example` but obtaining real Higgsfield Cloud credentials is a D-06/D-07-gated follow-up (tracked as a pending STATE.md todo), not required to complete this plan's code-only scope.

## Next Phase Readiness

- `MCP/higgsfield/` is fully built, typechecked, and unit-tested with mocked/injected dependencies — no live Higgsfield credentials were needed or used
- HIGGS-01 (headless auth) and HIGGS-03 (generation with timeout + idempotency) are code-complete
- HIGGS-02 (registry status flip) remains gated on plan 02-02/02-03 and, ultimately, on D-07's live-credentialed test call — not this plan's scope
- Plan 02-03's live endpoint probe (Assumption A1/A2/A3 verification) can proceed once `HF_API_KEY`/`HF_API_SECRET` are available
- `.mcp.json`'s `higgsfield` entry still needs rewiring from the remote-HTTP shape to the local `npm --prefix MCP/higgsfield start` shape — tracked in a later plan of this phase, not built here

---
*Phase: 02-higgsfield-design-generation-unblock*
*Completed: 2026-07-29*

## Self-Check: PASSED

All 8 created files and 5 task commits verified present on disk / in git log.
