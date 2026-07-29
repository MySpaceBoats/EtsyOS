---
phase: 02-higgsfield-design-generation-unblock
reviewed: 2026-07-29T00:00:00Z
depth: standard
files_reviewed: 14
files_reviewed_list:
  - MCP/higgsfield/package.json
  - MCP/higgsfield/tsconfig.json
  - MCP/higgsfield/.env.example
  - MCP/higgsfield/src/higgsfieldClient.ts
  - MCP/higgsfield/src/server.ts
  - MCP/higgsfield/src/run.ts
  - MCP/higgsfield/tests/higgsfieldClient.test.ts
  - MCP/higgsfield/tests/smoke.test.ts
  - .mcp.json
  - MCP/higgsfield/README.md
  - MCP/higgsfield/interface.md
  - MCP/higgsfield/config.example.json
  - mcp-registry.yaml
  - MCP.md
findings:
  critical: 0
  warning: 2
  info: 1
  total: 3
status: issues_found
---

# Phase 02: Code Review Report (Re-review after gap closure)

**Reviewed:** 2026-07-29T00:00:00Z
**Depth:** standard
**Files Reviewed:** 14
**Status:** issues_found

## Summary

Re-review of the 02-04 gap-closure commits (`e65ffbc`, `3f0190b`) against the prior 02-REVIEW.md
(1 critical + 2 warning + 2 info). Ran `npm test` (13/13 pass) and `npm run typecheck` (clean) to
confirm the fixes hold, then re-checked each prior finding individually rather than assuming the
gap-closure summary was accurate:

- **CR-01 (cache-key collision) — CLOSED.** `hashKey()` now hashes
  `JSON.stringify([prompt, aspectRatio])` (`higgsfieldClient.ts:158`) instead of the old
  `` `${prompt}::${aspectRatio}` `` unescaped join. Grepped the whole `src/` tree for any other
  unescaped join/delimiter pattern that could reproduce the same class of bug — none found;
  `hashKey()` is the only cache-key derivation site in the codebase. The gap-closure commit added
  a regression test (`retro::poster`/`1:1` vs `retro`/`poster::1:1`) that correctly proves two
  kickoffs and two distinct URLs — verified this test actually exercises the fixed code path (it
  does; the diff is confined to `hashKey()` plus the new test, nothing else touched).
- **WR-01 (stale "Flux" in registry/docs) — CLOSED.** `mcp-registry.yaml:101` and `MCP.md:14` now
  say "Popcorn Auto" only; confirmed by grepping both files for `-i flux` (no hits). Remaining
  "Flux" mentions (`higgsfieldClient.ts:7-8`, `README.md:16`) are the deliberately-preserved
  historical D-01-amendment record explaining why the default changed — correctly left alone, not
  a re-flag.
- **WR-02 (duplicated request-id regex) — CLOSED.** `REQUEST_ID_RE` is exported once from
  `higgsfieldClient.ts:80` and imported into `server.ts:7,49`, which no longer hand-duplicates the
  literal pattern.
- **IN-01 (aspect_ratio has no format validation)** and **IN-02 (duplicated "1:1" default, one
  copy dead)** — both deliberately deferred per the 02-04 commit message, not addressed by this
  round, and not re-flagged here as new findings since neither has gotten more severe.

Two new Warnings surfaced during this standard-depth pass, both about error/timeout handling at
the network boundary — pre-existing code, not touched by the 02-04 diff, but not previously
recorded either. No new critical issues.

## Warnings

### WR-01: 60s poll cap does not bound the initial kickoff() call — contradicts the T-02-04 mitigation claim

**File:** `MCP/higgsfield/src/higgsfieldClient.ts:102-112`, `MCP/higgsfield/src/run.ts:8-9`
**Issue:** `run.ts`'s header comment states "Runaway paid-API spend is instead bounded by the 60s
poll cap (D-04)." In `generateImage()`, `TIMEOUT_MS` (60s) is enforced only inside
`pollUntilDoneOrTimeout()` (`higgsfieldClient.ts:126-136`), whose clock starts *after* `kickoff()`
has already resolved with a `request_id` (`higgsfieldClient.ts:183-185`). The default `kickoff`
implementation (`higgsfieldClient.ts:102-108`) calls `client.subscribe(...)` from
`@higgsfield/client` with no timeout configured on that call — unlike the status-check `axios`
instance, which does set `timeout: POLL_INTERVAL_MS * 2` (`higgsfieldClient.ts:99`). If the
kickoff HTTP call itself hangs (slow/partitioned network to the Higgsfield API), `generateImage()`
never resolves or rejects and the documented 60s ceiling never engages — a real gap between the
stated threat mitigation (T-02-04, referenced in `run.ts`'s own comment) and the code's actual
behavior.
**Fix:** Wrap the `kickoff()` call in its own deadline (`Promise.race` against a timer, or
configure a request timeout on the `@higgsfield/client` call if the SDK exposes one) so the total
request lifecycle — not just the polling phase — is bounded, matching what the code comment
claims.

### WR-02: Non-terminal network errors bypass the two documented error types

**File:** `MCP/higgsfield/src/server.ts:32-41,53-56`, `MCP/higgsfield/src/higgsfieldClient.ts:120-124`
**Issue:** `generate_image`'s handler only special-cases `HiggsfieldTimeoutError` and
`HiggsfieldGenerationError` (`server.ts:36`); any other thrown error — e.g. an `AxiosError` from a
transport failure or non-2xx response inside `getStatus()`, which has no try/catch of its own — is
rethrown unmodified (`server.ts:39`). `get_generation_status`'s handler (`server.ts:53-56`) has no
error handling at all. `interface.md` documents exactly two failure outcomes ("Un timeout ou un
statut terminal non-complete revient comme un resultat d'erreur MCP, jamais comme une URL") — a raw
axios exception surfaces a different shape (an uncaught exception object / stack trace) than what
callers are told to expect from this tool.
**Fix:** Catch generic errors from `client.getStatus()` / `client.generateImage()` in both tool
handlers and normalize them into the same `{ content: [...], isError: true }` shape (or a new
typed `HiggsfieldNetworkError`), so the documented interface contract holds for every failure
mode, not just the two currently modeled.

## Info

### IN-01: Smoke test's 5000ms handshake timeout is tight for a cold `--experimental-strip-types` process start

**File:** `MCP/higgsfield/tests/smoke.test.ts:22`
**Issue:** The test spawns a real `node --experimental-strip-types src/run.ts` child process and
waits up to 5000ms for the MCP `initialize` response. Node's experimental TS-strip startup plus
module resolution (`@modelcontextprotocol/sdk`, `@higgsfield/client`) adds real cold-start latency;
under load (CI runners, parallel test workers) this margin is thin and could produce an
intermittent false failure ("timed out waiting for response") unrelated to any real regression.
**Fix:** Bump the timeout to a more generous value (e.g. 10-15s) or make it configurable via an env
var for slower CI environments.

---

_Reviewed: 2026-07-29T00:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
