---
phase: 2
slug: higgsfield-design-generation-unblock
status: planned
nyquist_compliant: true
wave_0_complete: false
created: 2026-07-29
updated: 2026-07-29
---

# Phase 2 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Node.js built-in test runner (`node --test`) — no separate framework config, same as `MCP/storage`/`MCP/etsy` |
| **Config file** | none — invoked directly via `package.json`'s `"test"` script (`node --experimental-strip-types --test "tests/**/*.test.ts"`) |
| **Quick run command** | `npm --prefix MCP/higgsfield test` |
| **Full suite command** | `npm --prefix MCP/higgsfield test` (same — small, mocked-only suite by design) |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm --prefix MCP/higgsfield test`
- **After every plan wave:** Run `npm --prefix MCP/higgsfield test`
- **Before `/gsd-verify-work`:** Full suite must be green, plus `node Scripts/regen-mcp-md.mjs` produces no diff against committed `MCP.md`
- **Max feedback latency:** ~5 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| T2 | 02-01 | 1 | HIGGS-01 | T-02-01 | `higgsfieldCredsFromEnv()` throws a named error when `HF_API_KEY`/`HF_API_SECRET` missing; reads both when present | unit | `npm --prefix MCP/higgsfield test` | ❌ W0 → created by 02-01 T2 | ⬜ pending |
| T3 | 02-01 | 1 | HIGGS-01 | T-02-04 | MCP server responds to `initialize` handshake over stdio with fake env vars (no live API call, no interactive prompt) | smoke | `npm --prefix MCP/higgsfield test` | ❌ W0 → created by 02-01 T3 | ⬜ pending |
| T2 | 02-01 | 1 | HIGGS-03 | T-02-02 | Poll loop throws `HiggsfieldTimeoutError` after the simulated 60s cap (injected clock + mocked HTTP that never returns `completed`) | unit | `npm --prefix MCP/higgsfield test` | ❌ W0 → created by 02-01 T2 | ⬜ pending |
| T2 | 02-01 | 1 | HIGGS-03 | T-02-02 | Idempotent retry: cached `promptHash → request_id` with prior status `completed` reuses the result, issues no second POST | unit | `npm --prefix MCP/higgsfield test` | ❌ W0 → created by 02-01 T2 | ⬜ pending |
| T2 | 02-01 | 1 | HIGGS-03 | T-02-02 | Concurrency: two overlapping `generateImage()` calls for the same prompt issue exactly one kickoff POST (edge-probe row) | unit | `npm --prefix MCP/higgsfield test` | ❌ W0 → created by 02-01 T2 | ⬜ pending |
| T2 | 02-01 | 1 | HIGGS-03 | T-02-06 | `failed`/`nsfw`/URL-less `completed` responses throw instead of returning a URL — no fabricated result | unit | `npm --prefix MCP/higgsfield test` | ❌ W0 → created by 02-01 T2 | ⬜ pending |
| T2 | 02-01 | 1 | HIGGS-03 | T-02-03 | `getStatus()` rejects a `request_id` outside `[A-Za-z0-9_-]{1,64}` before any HTTP call | unit | `npm --prefix MCP/higgsfield test` | ❌ W0 → created by 02-01 T2 | ⬜ pending |
| T1 | 02-02 | 2 | HIGGS-01 | T-02-07 | `.mcp.json`'s higgsfield entry is the local npm entry with no `type`/`url` keys, and no higgsfield-facing file names the hosted remote host | integration | `node -e "const c=require('./.mcp.json').mcpServers.higgsfield;if(c.command!=='npm'\|\|'url' in c\|\|'type' in c)process.exit(1)"` | ✅ (file exists) | ⬜ pending |
| T2 | 02-02 | 2 | HIGGS-02 | T-02-09 | `Scripts/regen-mcp-md.mjs` is idempotent after the registry edit; hand-written prose outside the markers survives | integration | `node Scripts/regen-mcp-md.mjs \| grep -q 'already up to date'` then `git diff --exit-code MCP.md` | ✅ (script already exists) | ⬜ pending |
| T2 | 02-02 | 2 | HIGGS-02 | T-02-08 | Registry justification records the live test as pending and `maturity` stays `unknown` until 02-03 | integration | `node -e` parse of `mcp-registry.yaml` higgsfield entry | ✅ (file exists) | ⬜ pending |
| T3 | 02-02 | 2 | HIGGS-01 | — | Codebase maps no longer name `HIGGSFIELD_API_KEY` or browser-login auth; CONCERNS.md headless-auth entry marked resolved | integration | `grep -rc 'HIGGSFIELD_API_KEY' .planning/codebase/STACK.md .planning/codebase/INTEGRATIONS.md` | ✅ (files exist) | ⬜ pending |
| T1 | 02-03 | 3 | HIGGS-03 | T-02-11 | Live credentialed `generate_image` returns a real image URL under the 60s cap with only the two env vars set | integration (credential-gated) | `npm --prefix MCP/higgsfield run probe:live` | ❌ → created by 02-03 T1 | ⬜ pending |
| T2 | 02-03 | 3 | HIGGS-02 | T-02-13 | Registry justification carries a dated live-call record and `maturity` reads `beta`; `MCP.md` unchanged | integration | `node Scripts/regen-mcp-md.mjs \| grep -q 'already up to date' && git diff --exit-code MCP.md` | ✅ (script already exists) | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*
*Task IDs are `T<n>` positions within the named plan. Threat Refs point at the `<threat_model>` register in that plan.*

---

## Wave 0 Requirements

- [ ] `MCP/higgsfield/tests/higgsfieldClient.test.ts` — covers HIGGS-01 (creds loading), HIGGS-03 (timeout, idempotent retry); needs a mockable HTTP layer (inject an axios-compatible client or fetch-mock) — must not call `platform.higgsfield.ai` live
- [ ] `MCP/higgsfield/tests/smoke.test.ts` — covers HIGGS-01 (MCP initialize handshake); mirrors `MCP/storage/tests/smoke.test.ts` structure (spawn `src/run.ts` with fake `HF_API_KEY`/`HF_API_SECRET`)
- [ ] Framework install: none — Node's built-in test runner requires no new dependency

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Live `generate_image` call against the real Higgsfield API succeeds and returns an image URL | HIGGS-03, HIGGS-02 | D-06/D-07-gated: requires real `HF_API_KEY`/`HF_API_SECRET`, which are not available as of this phase's planning. Cannot be part of automated CI (matches `MCP/storage`'s no-live-external-calls test convention). | Once Reda supplies `HF_API_KEY`/`HF_API_SECRET`: set them in `.env`, run `npm --prefix MCP/higgsfield start`, call `generate_image` with a sample niche+product prompt via an MCP client, confirm a real image URL is returned within the 60s cap. Record the result (success + date, or failure + reason) in `mcp-registry.yaml`'s `higgsfield.justification` per D-07 before flipping `decision: build_in_house` as fully evidenced. |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies — all 8 tasks across 02-01/02-02/02-03 carry `<automated>`
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references — both test files are created by 02-01 Tasks 2 and 3, before any task depends on them
- [x] No watch-mode flags
- [x] Feedback latency < 5s (mocked suite; the 02-03 live probe is credential-gated and explicitly excluded from the per-commit sampling rate)
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** planned — 3 plans, 8 tasks, 3 waves
