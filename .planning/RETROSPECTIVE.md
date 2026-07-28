# Project Retrospective

*A living document updated after each milestone. Lessons feed forward into future planning.*

## Milestone: v1.0 — MCP Registry & Systematic Audit

**Shipped:** 2026-07-28
**Phases:** 1 | **Plans:** 2 | **Sessions:** 1

### What Was Built
- `mcp-registry.yaml` — single-source-of-truth catalogue of all 15 MCP domains across 6 categories, each entry carrying maturity/compat/status metadata
- A security-hard-gated scoring rubric (SEC-1..SEC-5 kept structurally separate from the averaged maturity/docs/community score) — proven with a real rejection (`image-worker-mcp`, `failed_rules: [SEC-2]`)
- Documented install decisions for `market`/`seo` (small/new candidates, human-verification precondition) and build-in-house decisions for `assets`/`analytics` (OSS search came up empty first)
- `Scripts/regen-mcp-md.mjs` — makes `MCP.md` a byte-identity-gated generated view of the registry, eliminating a second hand-maintained document
- Full verify+UAT+security chain closed out: 18/18 must-haves verified, 2/2 human-judgment UAT items passed, 8/8 STRIDE threats closed

### What Worked
- Applying VISION.md's 4-question governance gate mid-planning cut the milestone from 4 phases to 1 before any work started — avoided building speculative Adapter Layer/Control Center infrastructure with no shop-facing value yet
- Structurally separating the security hard-gate from the averaged score (rather than folding it into one number) made the gate demonstrably real — a candidate that scores well everywhere else still gets hard-rejected on a security failure
- The generation/drift-gate chain (`mcp-registry.yaml` → `regen-mcp-md.mjs` → `MCP.md`) was verified by actually running it twice (idempotence check, and a deliberately corrupted-input rejection check) rather than trusting the SUMMARY's claim

### What Was Inefficient
- `gsd-execute-phase`'s own workflow exits early ("no matching incomplete plans") when a phase's plans are already summarized but VERIFICATION.md was never generated — had to spawn the `gsd-verifier` agent directly instead of through the normal command, since the documented re-run path doesn't reach the verify step in that state
- `gsd-tools.cjs query phase.complete` mechanically pointed `next_phase` at a deferred Backlog item (999.1) even though the roadmap's own text says "Execution Order: Phase 1 only" — STATE.md needed manual correction to avoid reading as "ready to plan 999.1" when the milestone was actually done

### Patterns Established
- Security threat registers authored at PLAN time (`<threat_model>` blocks with STRIDE entries) let `/gsd-secure-phase` short-circuit straight to a clean SECURITY.md when every threat already has demonstrated mitigation evidence — no separate auditor spawn needed at ASVS level 1
- Registry-style "not yet audited — deferred" placeholders (as opposed to rejecting or rushing a decision) is the right shape for scope narrowing under time-boxing — it's honest about what wasn't evaluated without pretending it was rejected

### Key Lessons
1. When a milestone's roadmap has been deliberately narrowed (fewer phases than originally planned), STATE.md's mechanical "next phase" pointer can drift out of sync with that narrowing — check it against the roadmap's own governance text before trusting it, especially at milestone-close time.
2. A security threat register is only as good as its demonstrated (not claimed) mitigations — live-running the actual failure mode (e.g. corrupting a registry entry to confirm the validation gate rejects it) catches what a read-only review would miss.

### Cost Observations
- Model mix: verifier + security-auditor context spawned at `sonnet`; orchestration at Sonnet 5
- Sessions: 1
- Notable: the goal-backward verifier re-executed live commands (YAML parse, script regeneration, deliberate corruption test) rather than trusting SUMMARY.md claims — caught nothing wrong here, but this is the check that would have caught a false "done" claim if one existed

---

## Cross-Milestone Trends

### Process Evolution

| Milestone | Sessions | Phases | Key Change |
|-----------|----------|--------|------------|
| v1.0 | 1 | 1 | First milestone — VISION.md governance gate introduced mid-planning, narrowed scope from 4 phases to 1 |

### Cumulative Quality

| Milestone | Tests | Coverage | Zero-Dep Additions |
|-----------|-------|----------|-------------------|
| v1.0 | 0 (registry/docs phase, no test suite) | n/a | 1 (`js-yaml`, pinned + locked) |

### Top Lessons (Verified Across Milestones)

1. Structurally separating a security hard-gate from an averaged quality score prevents good docs/community scores from masking a real security failure.
