---
phase: 1
slug: mcp-registry-systematic-audit
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-07-28
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | None — this phase produces static YAML/Markdown, not application code |
| **Config file** | none — see Wave 0 |
| **Quick run command** | `node -e "require('js-yaml').load(require('fs').readFileSync('mcp-registry.yaml','utf8'))"` (parses without throwing) — only relevant if the planner adds `js-yaml` |
| **Full suite command** | Same as quick run — no broader suite applies to a docs-only phase |
| **Estimated runtime** | ~1 second |

---

## Sampling Rate

- **After every task commit:** Run the YAML-parses smoke check (if scripted) after `mcp-registry.yaml` is edited.
- **After every plan wave:** Re-run the full smoke check + `MCP.md` sync check.
- **Before `/gsd-verify-work`:** Both checks green (or manual review complete).
- **Max feedback latency:** ~1 second.

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 01-01-01 | 01 | 1 | REG-01 | — | `mcp-registry.yaml` parses as valid YAML and contains an entry for every one of the 15 `MCP/*` domains + higgsfield | smoke | `node -e "const y=require('js-yaml').load(require('fs').readFileSync('mcp-registry.yaml','utf8')); const names=y.servers.map(s=>s.name); ['etsy','printify','higgsfield','market','seo','analytics','storage','quality','competitor','pricing','assets','knowledge','experiments','notifications','publishing'].forEach(n=>{if(!names.includes(n)) throw new Error('missing '+n)})"` | ❌ W0 | ⬜ pending |
| 01-01-02 | 01 | 1 | AUDIT-02 | T-01-01 | Every `market`/`seo`/`assets`/`analytics` entry has both a `decision` and non-empty `justification` field | smoke | Same script extended with a per-entry field-presence assertion | ❌ W0 | ⬜ pending |
| 01-01-03 | 01 | 1 | D-08 | — | `MCP.md`'s table content matches `mcp-registry.yaml` (no second hand-maintained source drifts) | manual-only (or scripted diff, if regeneration is scripted) | Manual: diff by eye during phase review. Scripted: re-run the regeneration script and `git diff --exit-code MCP.md` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] YAML-validity smoke check for `mcp-registry.yaml` — trivial to add if `js-yaml` is installed; otherwise a manual read-through substitutes.
- [ ] Diff check between `mcp-registry.yaml` and `MCP.md` — manual review substitutes if regeneration stays manual (Claude's Discretion per CONTEXT.md).

*(These are novel-artifact gaps, not gaps in pre-existing test infrastructure — this phase creates the file the checks would validate.)*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| `MCP.md` table content matches `mcp-registry.yaml` | D-08 | No regeneration script may exist yet (Claude's Discretion in CONTEXT.md) | Read both files side by side; confirm every registry entry appears correctly in MCP.md's table and vice versa |
| D-05 security checklist applied correctly per candidate | AUDIT-02, AUDIT-03 | Judgment call against 5 concrete criteria, not a mechanically checkable property | Re-derive each candidate's license/staleness/fs-scope/auditability/CVE status from the registry's cited evidence and confirm the recorded decision matches |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 5s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
