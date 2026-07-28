# Phase 1: MCP Registry & Systematic Audit - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-07-28
**Phase:** 1-MCP Registry & Systematic Audit
**Areas discussed:** Domain prioritization, Audit depth per domain, Security hard-gate criteria, Registry format & location

---

## Domain prioritization

| Option | Description | Selected |
|--------|-------------|----------|
| Next-milestone-critical only | Audit market, seo, assets, analytics now; defer the rest as "not yet audited" | ✓ |
| All 12 domains now | Full audit across every skeleton domain in one pass, per AUDIT-02's literal wording | |
| All 12, tiered depth | Every domain gets at least a placeholder; critical ones get full 6-source depth | |

**User's choice:** Next-milestone-critical only (market, seo, assets, analytics)
**Notes:** Directly applies VISION.md's governance gate — defer what isn't needed for the immediate next
milestone (building market/seo/design agents). Narrows AUDIT-02's literal "all 12" wording; flagged for
REQUIREMENTS.md update during planning.

---

## Audit depth per domain

| Option | Description | Selected |
|--------|-------------|----------|
| Time-boxed, best-candidate | Check GitHub + MCP Registry + one web search; stop once a clear candidate (or clear gap) emerges | ✓ |
| Exhaustive 6-source pass | Check all 6 named sources for every domain regardless of how quickly a candidate is found | |

**User's choice:** Time-boxed, best-candidate
**Notes:** Matches VISION's anti-over-engineering stance. Full 6-source fallback only if the first two sources
don't resolve.

---

## Security hard-gate criteria

| Option | Description | Selected |
|--------|-------------|----------|
| Concrete checklist | Auto-reject on any of: no license, 12+ months no commits, excessive fs/shell access, unauditable network calls, unpatched CVE | ✓ |
| Looser judgment call | Note concerns per candidate, let overall judgment decide reject vs. accept-with-caveats | |

**User's choice:** Concrete checklist
**Notes:** Keeps the security gate binary and consistent across the 4 domains rather than a subjective call
that could vary by who's doing the audit.

---

## Registry format & location

| Option | Description | Selected |
|--------|-------------|----------|
| Root, MCP.md becomes generated | mcp-registry.yaml at repo root as single source of truth; MCP.md's table becomes derived | ✓ |
| New file, MCP.md stays manual | Registry as a separate companion file; MCP.md kept independently hand-maintained | |
| Inside .planning/ | Treat as a planning artifact rather than a repo-root operational file | |

**User's choice:** Root, MCP.md becomes generated
**Notes:** Avoids two documents (MCP.md and mcp-registry.yaml) drifting out of sync. MCP.md gets a note at the
top marking it as derived.

---

## Claude's Discretion

- Exact YAML schema fields for `mcp-registry.yaml` beyond what REQUIREMENTS.md already specifies.
- Whether MCP.md regeneration is a manual sync or a small script during this phase.

## Deferred Ideas

- Full audit of the remaining 8 domains + higgsfield — deferred to when each is scheduled for building, not
  lost.
- MCP Manager UI, Adapter Layer, weekly maintenance automation — already Backlog Phase 999.1-999.3 in
  ROADMAP.md prior to this discussion; reconfirmed out of scope here.
