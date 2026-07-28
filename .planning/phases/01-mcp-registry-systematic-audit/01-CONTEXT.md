# Phase 1: MCP Registry & Systematic Audit - Context

**Gathered:** 2026-07-28
**Status:** Ready for planning

<domain>
## Phase Boundary

This phase produces a registry (`mcp-registry.yaml`) that catalogues candidate MCPs for EtsyOS's four
next-milestone-critical domains — market, seo, assets, analytics — each scored on a security-hard-gated
rubric with a documented install/ignore/build-in-house decision. The other 8 skeleton domains (competitor,
pricing, quality, knowledge, experiments, notifications, publishing) and higgsfield get a lightweight
placeholder entry ("not yet audited") rather than a full decision, per the VISION.md governance gate
(deferring what isn't needed for the immediate next milestone). No code is built or installed in this phase —
that's Backlog Phase 999.1 (Adapter Layer & Install Pipeline).

</domain>

<decisions>
## Implementation Decisions

### Domain prioritization
- **D-01:** Full audit now: `market`, `seo`, `assets`, `analytics` — these gate the market→collection→listing
  loop VISION.md prioritizes as the next milestone after this phase.
- **D-02:** Placeholder-only for now: `competitor`, `pricing`, `quality`, `knowledge`, `experiments`,
  `notifications`, `publishing`, `higgsfield`. Registry entry states "not yet audited — deferred, revisit when
  this domain is scheduled," not a rejection or a rushed decision.
- **D-03 (requirement impact):** This narrows REQUIREMENTS.md's `AUDIT-02` literal wording ("every one of the
  12... has a written decision"). The planner/executor should treat AUDIT-02 as satisfied by: full decisions
  for the 4 critical domains + explicit "deferred, not yet audited" placeholder entries for the other 8 —
  not by rushing shallow decisions on all 12. REQUIREMENTS.md should be updated during planning to reflect
  this narrowed scope explicitly (currently still reads as literal 12/12).

### Audit depth per domain
- **D-04:** Time-boxed, best-candidate search per critical domain: check GitHub + MCP Registry + one general
  web search first; stop once 1-3 credible candidates are found (or confirm none exist). Only fall through to
  the remaining sources (Smithery, Glama, Awesome MCP, MCP Marketplace) if the first two don't surface a clear
  candidate or a clear "nothing exists" signal. Do not exhaustively check all 6 sources for every domain
  regardless of findings — matches VISION.md's anti-over-engineering stance.

### Security hard-gate criteria
- **D-05:** Concrete auto-reject checklist (any ONE of these triggers a hard reject, independent of
  maturity/community score):
  1. No OSS license
  2. No commits in 12+ months (abandoned)
  3. Requires filesystem/shell access broader than its stated domain
  4. Closed-source or obfuscated — no way to audit what network calls it makes
  5. Known unpatched CVE
- **D-06:** Anything not on this checklist is a scored factor (maturity/docs/tests/maintenance/community/
  performance/compatibility), not an auto-reject — keeps the security gate binary and consistent across
  domains rather than a subjective judgment call.

### Registry format & location
- **D-07:** `mcp-registry.yaml` lives at the **repo root** (not `.planning/`) — it's an operational artifact,
  discoverable by anything that reads it later (a future MCP Manager, if Backlog Phase 999.2 is ever
  reinstated).
- **D-08:** `MCP.md`'s existing hand-written table becomes **generated from** `mcp-registry.yaml`, not a
  second manually-maintained source of truth. Add a note at the top of `MCP.md` stating it's derived from the
  registry, and regenerate its table content from the registry as part of this phase's execution.

### Claude's Discretion
- Exact YAML schema fields for `mcp-registry.yaml` (beyond what REQUIREMENTS.md `REG-01` and
  `AUDIT-02`/`AUDIT-03` already specify: maturity/compat/status metadata, per-domain decision + justification,
  rejected-alternatives list for fragmented domains) — left to the planner/executor to design, informed by
  D-05 through D-08.
- Whether `MCP.md`'s regeneration is a one-time manual sync during this phase or a small script — planner's
  call given "avoid over-engineering."

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Governance
- `VISION.md` — North Star; success measured only by the real niche→listing→learn loop, never MCP/agent/file
  count. The 4-question governance gate that drove D-01/D-02 (domain prioritization) and D-04 (audit depth).

### Project & Requirements
- `.planning/PROJECT.md` — MCP Ecosystem milestone context; "prefer existing MCP over proprietary" governing
  principle.
- `.planning/REQUIREMENTS.md` — `AUDIT-01`, `AUDIT-02` (narrowed per D-03), `AUDIT-03`, `REG-01` are this
  phase's requirements.
- `.planning/ROADMAP.md` — Phase 1 success criteria; `## Backlog` section (999.1-999.3) shows what was
  deliberately deferred out of this milestone.

### Existing System State
- `.planning/codebase/INTEGRATIONS.md` — current MCP Server Status table: `etsy`/`printify` are ✅ built,
  `storage` is now also built (post-P0-pass, not yet reflected in this doc's "Phase 1" status label), the
  other 12 are skeletons with their intended external dependency noted.
- `MCP.md` — existing hand-written registry-equivalent doc (15 servers, one-line role/status each) that D-08
  turns into a generated view of `mcp-registry.yaml`.
- `docs/ETSYOS_AUDIT_REPORT.md` — 2026-07-28 full system audit; Phase 9 maturity score, Phase 4 integration
  scores for `etsy`/`printify` relevant to why they're excluded from re-audit.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- None directly reusable for this phase — it's a research/documentation phase, not a code-building one. The
  only artifact produced is `mcp-registry.yaml` plus `MCP.md`'s regenerated table.

### Established Patterns
- `MCP/etsy`, `MCP/printify`, `MCP/storage` each follow a shared contract per `MCP.md` §"Contrat commun":
  `README.md`, `interface.md`, `config.example.json`, `examples/`, `tests/`. Any "install" decision from this
  audit should scaffold new MCPs to the same contract (relevant context for Backlog Phase 999.1, not this
  phase — but the registry's schema should be aware of it).

### Integration Points
- `mcp-registry.yaml` at repo root is a new file, no existing integration point to wire into yet (Adapter
  Layer / MCP Manager that would consume it programmatically are both in Backlog).

</code_context>

<specifics>
## Specific Ideas

No specific product references beyond what's captured in Decisions above. The security checklist (D-05) and
audit-depth heuristic (D-04) are the most concrete/specific outputs of this discussion — planner should treat
them as close to prescriptive as CONTEXT.md gets.

</specifics>

<deferred>
## Deferred Ideas

- Full audit of the remaining 8 domains + higgsfield — explicitly deferred to whenever each domain is
  scheduled for building (per D-02), not lost, just not now.
- MCP Manager UI, Adapter Layer, weekly maintenance automation — already captured as Backlog Phase 999.1-999.3
  in ROADMAP.md before this discussion; reconfirmed as out of scope for Phase 1 during D-01 discussion.

</deferred>

---

*Phase: 1-MCP Registry & Systematic Audit*
*Context gathered: 2026-07-28*
