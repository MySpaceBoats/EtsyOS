# Phase 1: MCP Registry & Systematic Audit - Pattern Map

**Mapped:** 2026-07-28
**Files analyzed:** 3 (mcp-registry.yaml, MCP.md, optional regen script)
**Analogs found:** 2 / 3 (no analog for the new YAML file itself — none exists in repo; MCP.md and config.example.json give field-style analogs)

This is a **docs/config-only phase** — no application code ships. There is no existing `.yaml` file anywhere in the repo (verified via `find . -iname "*.yaml"` — zero results), so `mcp-registry.yaml` has no direct structural analog in this codebase. Its schema instead follows the officially-cited MCP `server.json` convention (see RESEARCH.md `## Architecture Patterns` — already fully specified, use verbatim as the template). The two things this codebase *does* provide as style analogs are (1) `MCP.md`'s existing hand-written table — the exact output shape the registry must be able to regenerate — and (2) `MCP/storage/config.example.json` — the terse, no-secrets JSON field style used elsewhere in this repo for config files, useful for the `compatibility`/`candidate` sub-object field-naming convention.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|--------------------|------|-----------|-----------------|----------------|
| `mcp-registry.yaml` (repo root) | config (data catalog) | batch (static, hand-authored, read by future tooling) | none in-repo (no existing YAML); externally: official MCP `server.json` schema (cited in RESEARCH.md) | no-analog (schema imported from research, not codebase) |
| `MCP.md` (modify) | config/doc (generated view) | transform (YAML → Markdown table) | `MCP.md` itself, prior version — same file, same table shape, now sourced from `mcp-registry.yaml` instead of hand-edited | exact (self-analog, format unchanged, source of truth changed) |
| `scripts/regen-mcp-md.mjs` (optional, discretionary) | utility (transform script) | transform (file I/O: read YAML, write Markdown) | `Routines/Health-Check/run.mjs` — the one existing standalone Node utility script in the repo (`.mjs`, no framework, reads/writes files, no test harness) | role-match (closest analog for "a small standalone Node script that isn't an MCP server") |
| `.planning/REQUIREMENTS.md` (modify, per D-03) | config/doc (requirements doc edit) | transform (narrow AUDIT-02 wording) | itself — no separate analog needed, this is a targeted text edit | n/a — direct edit, no pattern needed |

## Pattern Assignments

### `mcp-registry.yaml` (config, batch)

**No in-repo analog** — grounded instead in the RESEARCH.md-cited official schema. Use the exact structure already fully worked out in RESEARCH.md `## Architecture Patterns` → "Recommended `mcp-registry.yaml` Structure" (01-RESEARCH.md lines 163-284). That block is copy-paste-ready: `schema_version`, `categories[]` (the 6 required by AUDIT-01), and a `servers[]` array with per-entry fields `name`, `category`, `status`, `maturity`, `compatibility{}`, `decision`, `security_gate`, `candidate{}` (for evaluated-but-not-adopted entries), `justification`, `rejected_alternatives[]`.

**Field-naming style cross-check** — `MCP/storage/config.example.json` (full file, 5 lines):
```json
{
  "name": "storage",
  "enabled": true,
  "credentials_env": ["R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET"]
}
```
This establishes the repo's existing config-file convention: lowercase `snake_case` keys, a top-level `name` matching the folder/domain name, arrays of plain strings for related items (mirrors `rejected_alternatives[]` and `categories[]` shape in the new registry — keep this casing/style rather than inventing camelCase).

**Existing 15-domain list to seed `servers[]`** — `MCP.md` lines 6-22 (table rows) give the canonical list of all 15 domain names + one-line role descriptions to carry into each entry's `justification` seed text: `etsy`, `printify`, `higgsfield`, `market`, `seo`, `analytics`, `storage`, `quality`, `competitor`, `pricing`, `assets`, `knowledge`, `experiments`, `notifications`, `publishing`.

---

### `MCP.md` (doc, transform — regenerated table)

**Analog:** `MCP.md` itself (current version, full file, 39 lines)

**Header pattern to preserve** (lines 1-3):
```markdown
# MCP Servers — EtsyOS

15 serveurs MCP, un par domaine d'integration. Aucun agent ne parle a une API externe sans passer par son
serveur MCP dedie.
```
Add directly below this (per D-08): a one-line note stating the table is generated from `mcp-registry.yaml` and should not be hand-edited directly.

**Table pattern to preserve verbatim** (lines 6-22) — 3-column Markdown table `Serveur | Role | Statut`, one row per domain, backtick-quoted server name in col 1, French prose in col 2, phase/status label in col 3. Row example:
```markdown
| `market` | Analyse de marche Etsy — niches, volumes de recherche, opportunites. | Squelette |
```
When regenerating, map registry fields to table columns: `name` -> col 1, `justification` (trimmed to one line) or a short static description -> col 2, `status`/`decision` -> col 3 (e.g. `candidate: com.selloracle/etsy-data — checkpoint:human-verify` for `market`, `deferred — not yet audited` for placeholder domains).

**Footer sections to preserve as-is** (lines 24-38): `## Contrat commun`, `## Vendored vs squelette`, `## Statut` — static prose, not generated; keep unchanged below the regenerated table.

---

### `scripts/regen-mcp-md.mjs` (optional utility, transform) — only if planner chooses the scripted route over manual sync

**Analog:** `Routines/Health-Check/run.mjs` (the only standalone Node `.mjs` utility script in the repo)

**Header/purpose-comment pattern** (lines 1-9):
```javascript
#!/usr/bin/env node
// Health-Check routine: spawns each MCP server exactly as .mcp.json does, completes the MCP
// `initialize` handshake, and (for storage) makes one cheap read-only call to prove R2
// connectivity — not just that credentials are present.
//
// A server whose required env vars aren't set is reported SKIPPED, not FAIL: this repo doesn't
// have real secrets configured yet (see INSTALL.md), and health-check shouldn't block CI on a
// step the owner hasn't reached. Only a server whose credentials ARE present but which still
// fails the handshake counts as FAIL (and fails the job).
```
Copy this style: shebang line, then a multi-line top comment explaining *why* the script exists and what its degraded/edge-case behavior is (mirrors D-08's own "why regenerate" framing) — not just a one-line description.

**Import/path-resolution pattern** (lines 10-15):
```javascript
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
```
Reuse this exact `repoRoot` resolution idiom (`node:url` + `node:path`, no external path-resolution lib) for locating `mcp-registry.yaml` and `MCP.md` relative to the script — this repo already has this convention for locating files relative to script location without a bundler.

**Config-as-data-array pattern** (lines 17-26): a flat `targets`/`servers` array of plain objects (`{ name, cwd, requiredEnv }`) drives the script's loop — same shape recommendation for iterating `mcp-registry.yaml`'s `servers[]` entries when generating each `MCP.md` row.

**Dependency note:** if this script is built, it is the only place in the repo that would need `js-yaml` (RESEARCH.md confirms it is not yet a dependency anywhere — `grep across MCP/*/package.json` found none). No root `package.json` exists yet either (`ls package.json` at repo root returns nothing) — if the script route is chosen, a minimal root `package.json` with just `{ "dependencies": { "js-yaml": "^5.2.2" } }` would need to be introduced, since there is currently no place to declare a root-level Node dependency. Flag this as a small scope addition to whichever plan builds the script.

---

## Shared Patterns

### Doc-header "generated from X, do not hand-edit" note (D-08)
**Source:** no existing example in this repo (novel pattern for this codebase) — model on the `Routines/Health-Check/run.mjs` header-comment style (explain the *why*, not just state a fact).
**Apply to:** `MCP.md` (top of file, below the H1 and existing intro paragraph).
Suggested text: `> Ce tableau est genere depuis mcp-registry.yaml — ne pas editer directement les lignes du tableau ci-dessous.`

### snake_case config field naming
**Source:** `MCP/storage/config.example.json` (`credentials_env`, not `credentialsEnv`)
**Apply to:** `mcp-registry.yaml` — all field names (`security_gate`, `rejected_alternatives`, `registry_name`, `last_commit`), matching the existing JSON config convention rather than camelCase.

### Node script `repoRoot` resolution idiom
**Source:** `Routines/Health-Check/run.mjs` lines 10-15
**Apply to:** `scripts/regen-mcp-md.mjs`, if built — no external path libs, pure `node:url`/`node:path`.

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `mcp-registry.yaml` | config | batch | No YAML file of any kind exists in this repo yet — schema must come from RESEARCH.md's cited external convention (official MCP `server.json`), not from a codebase analog. Use RESEARCH.md `## Architecture Patterns` structure verbatim as the template. |

## Metadata

**Analog search scope:** repo root, `MCP/*`, `Routines/Health-Check/`, `.planning/`
**Files scanned:** `MCP.md`, `MCP/storage/config.example.json`, `MCP/storage/README.md` (not needed further), `Routines/Health-Check/run.mjs`, root directory listing (no `package.json`, no `*.yaml`)
**Pattern extraction date:** 2026-07-28
</content>
</invoke>
