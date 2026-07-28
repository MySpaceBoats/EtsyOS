# Milestones

## v1.0 MCP Registry & Systematic Audit (Shipped: 2026-07-28)

**Phases completed:** 1 phases, 2 plans, 5 tasks

**Key accomplishments:**

- mcp-registry.yaml at repo root catalogues all 15 MCP domains with a D-05/D-06 security-hard-gated scoring rubric — market/seo install decisions, assets/analytics build_in_house decisions, 8 deferred placeholders.
- `Scripts/regen-mcp-md.mjs` turns `mcp-registry.yaml` into `MCP.md`'s table via a validate-then-splice script gated by byte-identity, closing out D-08 and Phase 1's requirement traceability.

**Closeout type:** override_closeout — 10/14 v1 requirements deferred by design (not gaps)

**Known Deferrals** (deliberate, not incomplete work — see VISION.md governance gate applied 2026-07-28):

| Requirement | Deferred To | Reason |
|--------------|-------------|--------|
| ADAPT-01, INSTALL-01, INSTALL-02 | Backlog 999.1 | Adapter Layer / install pipeline — no shop-facing value until MCPs are actually installed |
| MGR-01, MGR-02, RESEARCH-01, REG-02 | Backlog 999.2 | MCP Manager / Control Center / Research Hub — premature before a real collection exists |
| MAINT-01, MAINT-02, REPORT-01 | Backlog 999.3 | Weekly maintenance automation + final reporting — nothing to maintain yet |

Revisit once a first real collection ships or v1.0's manual registry approach proves it doesn't scale.

---
