---
phase: 01
slug: mcp-registry-systematic-audit
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: 2026-07-28
---

# Phase 1 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| public MCP ecosystem → EtsyOS registry | Third-party, mostly single-maintainer, low-star repositories cross into an EtsyOS artifact a later phase acts on by installing them | candidate metadata (repo URL, stars, license, transport, auth) |
| registry decision → future install (Backlog 999.1) | A recommendation written today is executed later, possibly after the candidate's state has changed | install decision + preconditions |
| `mcp-registry.yaml` (hand-authored data) → `Scripts/regen-mcp-md.mjs` | Untrusted-shape input crosses into a code path that overwrites a git-tracked document | registry YAML shape |
| npm registry → repo root `node_modules` | A third-party package enters the repo for the first time at root level | `js-yaml` package |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-01-01 | Tampering | `mcp-registry.yaml` install decisions consumed by Backlog 999.1 | high | mitigate | `scoring_rubric.security_hard_gate` (rules SEC-1..SEC-5) is structurally separate from the averaged score; a `fail` verdict may never carry `decision: install`. Demonstrated live: `assets` domain's rejected alternative `BoomLinkAi/image-worker-mcp` carries `failed_rules: [SEC-2]`. | closed |
| T-01-02 | Information Disclosure / Spoofing | closed-source or remote-only candidate MCPs whose network calls cannot be audited | high | mitigate | SEC-4 requires a public auditable `candidate.repository` URL for any `decision: install`. Confirmed on both installed candidates: `market` → `https://github.com/simonlin1212/selloracle-mcp`, `seo` → `https://github.com/semihbugrasezer/seerxo`. | closed |
| T-01-03 | Elevation of Privilege | candidate MCPs requesting filesystem/shell scope beyond their stated domain | medium | mitigate | SEC-3 recorded per candidate; both `market` and `seo` carry an `install_preconditions` entry requiring human verification of the tool/permission surface before install at Backlog 999.1. | closed |
| T-01-04 | Tampering | staleness drift — a recommendation acted on months later | medium | mitigate | Both candidates record `last_commit` (`2026-07-26` market, `2026-07-28` seo) and an explicit `install_preconditions` line requiring re-verification if >14 days elapse before install. | closed |
| T-01-05 | Tampering | `Scripts/regen-mcp-md.mjs` writing `MCP.md` from registry data | medium | mitigate | Script validates parsed registry shape and exits non-zero naming the offending entry before any write. Live-tested: stripped `category` from `etsy`, script exited 1 naming the field, `MCP.md` untouched. | closed |
| T-01-06 | Tampering | marker-based splice into `MCP.md` | low | mitigate | Script writes only between `<!-- mcp-registry:begin -->`/`<!-- mcp-registry:end -->` markers (confirmed present at MCP.md:9,27); hand-written prose sections cannot be clobbered. | closed |
| T-01-07 | Tampering | drift between `mcp-registry.yaml` and `MCP.md` | medium | mitigate | Regeneration is required to be byte-identical to committed `MCP.md`. Live-tested: re-ran generator against committed state, `diff -q` reported byte-identical. | closed |
| T-01-SC | Tampering | npm/pip/cargo installs (`js-yaml`) | medium | mitigate | Package Legitimacy Gate override to OK on record in `01-RESEARCH.md` (273M weekly downloads, `nodeca` org, 15-year history). Version pinned in `package.json`, locked in `package-lock.json`. `npm ls js-yaml` resolves cleanly to `js-yaml@5.2.2`. | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on (high) count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

No accepted risks.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-07-28 | 8 | 8 | 0 | Claude (gsd-secure-phase, L1 grep-depth, register authored at plan time — short-circuit per Step 3) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-07-28
