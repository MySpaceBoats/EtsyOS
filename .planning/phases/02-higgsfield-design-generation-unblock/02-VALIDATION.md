---
phase: 2
slug: higgsfield-design-generation-unblock
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-07-29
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
| TBD | TBD | TBD | HIGGS-01 | — | `higgsfieldCredsFromEnv()` throws a named error when `HF_API_KEY`/`HF_API_SECRET` missing; reads both when present | unit | `node --experimental-strip-types --test tests/higgsfieldClient.test.ts` | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | HIGGS-01 | — | MCP server responds to `initialize` handshake over stdio with fake env vars (no live API call) | smoke | `node --experimental-strip-types --test tests/smoke.test.ts` | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | HIGGS-03 | — | Poll loop throws `HiggsfieldTimeoutError` after simulated 60s cap exceeded (mocked HTTP client that never returns `completed`) | unit | `node --experimental-strip-types --test tests/higgsfieldClient.test.ts` | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | HIGGS-03 | — | Idempotent retry: cached `promptHash → request_id` with prior status `completed` reuses the result, does not issue a second POST | unit | `node --experimental-strip-types --test tests/higgsfieldClient.test.ts` | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | HIGGS-02 | — | `Scripts/regen-mcp-md.mjs` produces byte-identical `MCP.md` after the registry edit | integration | `node Scripts/regen-mcp-md.mjs` (check via `git diff --exit-code MCP.md`) | ✅ (script already exists) | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*
*Task ID/Plan/Wave columns are TBD — filled in by the planner once PLAN.md task IDs exist.*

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

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 5s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
