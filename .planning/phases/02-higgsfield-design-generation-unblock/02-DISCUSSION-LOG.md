# Phase 2: Higgsfield Design-Generation Unblock - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-07-29
**Phase:** 2-Higgsfield Design-Generation Unblock
**Areas discussed:** Design generation defaults, Timeout & retry mechanics, Credential & verification readiness

---

## Design generation defaults

| Option | Description | Selected |
|--------|-------------|----------|
| Flux (Recommended) | Fast, general-purpose text-to-image — well-suited for print-on-demand graphics/patterns | ✓ |
| Soul | Character/branding-consistent model — better for recurring visual identity | |
| Let research decide | Research investigates the model catalog and picks the best fit | |

**User's choice:** Flux

| Option | Description | Selected |
|--------|-------------|----------|
| Square 1:1, print-safe resolution (Recommended) | Matches Etsy thumbnail framing, safe default across Printify blueprints | ✓ |
| Match Printify blueprint per product | Look up exact print-area dimensions per blueprint | |
| Let research decide | Research checks Higgsfield output sizes + Printify norms | |

**User's choice:** Square 1:1, print-safe resolution

| Option | Description | Selected |
|--------|-------------|----------|
| Design-Agent builds the full prompt (Recommended) | MCP wrapper stays a thin pass-through; all prompt reasoning lives in Design-Agent | ✓ |
| MCP wrapper adds a style template | Wrapper appends fixed style modifiers to the prompt | |

**User's choice:** Design-Agent builds the full prompt
**Notes:** Matches the existing architectural rule that MCPs are stateless adapters — no reasoning inside the MCP layer.

---

## Timeout & retry mechanics

| Option | Description | Selected |
|--------|-------------|----------|
| 60 seconds poll cap (Recommended) | Poll get_generation_status; abort with explicit error if not complete within 60s | ✓ |
| 5 minutes poll cap | Longer ceiling, safer against false timeouts but risks longer CI stalls | |
| Let research decide | Research checks documented typical generation latency | |

**User's choice:** 60 seconds poll cap

| Option | Description | Selected |
|--------|-------------|----------|
| Check job status before retrying (Recommended) | Before retrying, check prior job's status; reuse result if it actually completed | ✓ |
| Client-side idempotency key | Deterministic key from the brief passed to Higgsfield's API for dedup | |
| Let research decide | Research checks whether Higgsfield's API supports idempotency keys or job-status lookup | |

**User's choice:** Check job status before retrying

---

## Credential & verification readiness

| Option | Description | Selected |
|--------|-------------|----------|
| No, not yet | Research/planning proceed from SDK docs alone; live verification happens later | ✓ |
| Yes, I have them | Live test call possible now | |
| Not sure / need to check | Will check and report back before execution | |

**User's choice:** No, not yet

| Option | Description | Selected |
|--------|-------------|----------|
| SDK + successful test call (Recommended) | Justification cites SDK docs AND a successful test call — matches assets/analytics precedent's rigor | ✓ |
| SDK documentation only | Justification cites SDK docs alone; live test deferred to execution | |

**User's choice:** SDK + successful test call
**Notes:** Creates a live blocker: HIGGS-02's final justification + registry write-up can't be marked done until Reda supplies HF_API_KEY/HF_API_SECRET and a test call succeeds. Wrapper build, timeout/retry logic, and mocked tests can proceed now regardless.

---

## Claude's Discretion

- Exact Higgsfield SDK method/parameter names for model selection, aspect ratio, and job-status polling — resolved by research against `@higgsfield/client`'s actual API surface.
- Error message format/structure for the explicit timeout error.
- Whether job-status checking needs locally-persisted state (e.g., cached last job ID) or can rely on a deterministically derivable job ID — left to research/planning.

## Deferred Ideas

None — discussion stayed within Phase 2 scope. `create_character`/Soul ID cross-product consistency remains deferred per REQUIREMENTS.md (not re-litigated).
