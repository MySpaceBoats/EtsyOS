---
status: issues_found
files_reviewed: 5
findings:
  critical: 0
  warning: 3
  info: 3
  total: 6
---

# Code Review — Phase 1: MCP Registry & Systematic Audit

Depth: standard. Scope: `mcp-registry.yaml`, `package.json`, `package-lock.json`, `Scripts/regen-mcp-md.mjs`, `MCP.md`. Docs/config-only phase — no application runtime code.

## Checklist coverage (the 4 asks)

1. **`Scripts/regen-mcp-md.mjs`**
   - Path traversal: **clean.** All paths derive from `import.meta.url` (the script's own location) joined with two hardcoded filenames (`mcp-registry.yaml`, `MCP.md`). No CLI args, env vars, or registry data ever feed into a file path. No traversal vector exists.
   - Unsafe/exec-capable YAML loading: **clean.** Confirmed both by evidence and by design: `js-yaml@5.2.2` is installed (verified in `node_modules`, matches `package-lock.json`, integrity hash decodes to a valid 64-byte sha512, published by the real js-yaml maintainer per the npm registry, currently the `latest` dist-tag). Per js-yaml's own changelog, `load()` has been safe-by-default since v4.0.0 (unsafe tags like `!!js/function`/`!!js/regexp` were moved out to a separate `js-yaml-js-types` package) and v5.0.0 keeps `load()` on `CORE_SCHEMA` — no code-exec-capable path is reachable through this import.
   - Error handling on malformed registry: **issue found — see WR-1.** Empirically tested both failure modes in an isolated sandbox (unmodified copy of the script, real `node_modules`, no repo files touched): a syntactically malformed YAML file throws an uncaught `YAMLException` with a raw Node stack trace exposing js-yaml internals; a structurally-valid-but-incomplete registry (missing a required field) is handled exactly as the header comment promises, printing a clean `"<entry>: missing or empty required field \"<field>\""` and exiting 1.
   - Idempotence: **clean, empirically verified.** Ran `node Scripts/regen-mcp-md.mjs` twice against the real repo. Both runs printed `MCP.md already up to date (15 servers)`; `git diff --stat MCP.md` was empty after each run. No drift, no spurious writes.

2. **`mcp-registry.yaml`**
   - Well-formed YAML, no duplicate keys: **clean.** Manually walked every one of the 15 server entries' key sets (full 556-line file was read in its entirety) — no repeated key at any mapping level. All date-like scalars (`created`, `last_commit`) are consistently quoted, which correctly avoids js-yaml's YAML-1.1 timestamp auto-parsing (an easy, common mistake that was avoided everywhere in this file).
   - Data-modeling issues across entries: **issues found — see WR-2, WR-3, IN-2.**

3. **`package.json` / `package-lock.json`**: **clean.** `js-yaml: "^5.2.2"` is a real, current version (verified against the npm registry: matches `dist-tags.latest`, maintained by the legitimate js-yaml maintainer). Both lockfile entries (`js-yaml`, `argparse`) resolve to `https://registry.npmjs.org/...` (no third-party/private registry redirection), carry correctly-formatted sha512 integrity hashes (decoded to exactly 64 bytes each), declare accurate licenses (MIT / Python-2.0), and have no `install`/`postinstall` lifecycle scripts. Minimal dependency surface (2 packages total). Nothing suspicious.

4. **`MCP.md`**: **clean.** No leftover placeholder text (no TODO/TBD/Lorem ipsum). Table is well-formed (consistent 3-column pipe count on every row; no unescaped `|` in any source data). Row count (15) is internally consistent with both the intro sentence ("15 serveurs MCP") and the arithmetic in the "Statut" section (15 − 3 built = 12 remaining; 4 audited + 8 deferred = 12, matching `mcp-registry.yaml`'s own header comment). Byte-identical to the script's regenerated output (see idempotence check above). Minor style note only — see IN-3.

## Critical

None found.

## Warnings

### WR-1
- **File:** `Scripts/regen-mcp-md.mjs:20` (also applies to the read at line 69)
- **Description:** `const registry = load(readFileSync(registryPath, "utf8"));` has no `try/catch`. A genuine YAML syntax error (bad indentation, unterminated quoted scalar, etc.) causes an uncaught `YAMLException` that Node prints as a full internal stack trace (confirmed by reproduction: internal `js-yaml/dist/js-yaml.mjs` paths and parser function names like `readFlowScalarBreak`/`parseNode` leak into the output). This contradicts the script's own header comment, which promises the registry "fails loudly with the offending entry named" for any malformed or partially-edited registry — that promise is only actually kept for the structurally-valid-but-incomplete case (handled by the custom `problems` validation), not for YAML syntax errors. The same gap applies to `readFileSync(mcpMdPath, "utf8")` at line 69 if `MCP.md` is missing/unreadable (ENOENT, also uncaught).
- **Suggested fix:** Wrap the initial read+parse (and the later `MCP.md` read) in `try/catch`, and on failure print a single-line message in the same style as the rest of the script (e.g. `` console.error(`mcp-registry.yaml parse error: ${err.message}`); process.exit(1); ``) instead of letting the exception propagate raw.

### WR-2
- **File:** `mcp-registry.yaml:503` and `:550` (compare to the object-shaped `score` at `:358-366` and `:431-439`)
- **Description:** The `score` field's type is inconsistent across `evaluated` entries: for `market` and `seo` it's an object of numeric factor scores plus `mean`; for `assets` (line 503) and `analytics` (line 550) it's a plain string (`"not_applicable — no candidate reached scoring; ..."`). Any future consumer that reasonably assumes the "primary" shape (e.g. `entry.score.mean`) will get `undefined`/throw for the two build-in-house entries. `Scripts/regen-mcp-md.mjs`'s validator never inspects `score` at all, so nothing currently guards against this drifting further.
- **Suggested fix:** Normalize to one shape everywhere — e.g. `score: null` (or omit the key) for not-yet-scored entries, plus a separate string field (e.g. `score_note`) carrying the explanation, so `score` is always either an object or absent/null, never a string.

### WR-3
- **File:** `mcp-registry.yaml:544`
- **Description:** The second `rejected_alternatives` entry under `analytics` bundles three distinct candidate names into one comma-joined `name` string (`"com.mcparmory/google-analytics, com.profitpather/analytics, com.zenovay/analytics"`) instead of three separate array entries. Every other `rejected_alternatives` entry in the file (9 of them) uses one `name` per array item. The bundling is self-documented in the `reason` text ("listed together as one entry"), so it's deliberate, but it still breaks the implicit one-candidate-per-array-item contract: counting "how many alternatives were evaluated for analytics" from array length undercounts (2 array items, 4 actual candidates).
- **Suggested fix:** Split into three separate `rejected_alternatives` entries (they can share near-identical `reason` text) so array length stays a meaningful count.

## Info

### IN-1
- **File:** `Scripts/regen-mcp-md.mjs:62,65`
- **Description:** `escapePipe()` is applied to `role_fr` and `status_label` when building each table row, but not to `s.name` (used unescaped inside `` `\`${s.name}\`` ``). Every current `name` value is a short slug with no `|` or backtick, so this doesn't manifest today, and the validator's `requiredFields` check only requires a non-empty string — nothing would stop a future entry with a `|` or backtick in its name from silently breaking the generated table.
- **Suggested fix:** Either escape `s.name` the same way, or add a slug-pattern check (e.g. `/^[a-z0-9_-]+$/`) to the `problems` validation.

### IN-2
- **File:** `mcp-registry.yaml:342-357`
- **Description:** Sibling `rejected_alternatives` entries under `market` omit `repository`/`last_commit` inconsistently: `trendsmcp-ai/Trends-MCP` (line 331) has both, `purahmanian/google-trends-mcp` (line 342) has `repository` but no `last_commit`, and `trendsmcp-ai/google-trends-mcp` (line 351) has neither. Not consumed by any current tooling (the generator never reads `rejected_alternatives`), so this is a documentation-completeness nit rather than a functional issue.
- **Suggested fix:** Fill in the missing fields where known, or drop them consistently across all three sibling entries if genuinely not applicable.

### IN-3
- **File:** `mcp-registry.yaml` (throughout, e.g. lines 103, 147, 191) and `MCP.md` (throughout, e.g. line 6)
- **Description:** French prose in both files consistently omits accents (e.g. "Non audite — differe" instead of "Non audité — différé"; "Controle qualite" instead of "Contrôle qualité"; "genere depuis" instead of "généré depuis"). This is uniform across every entry with no mojibake artifacts, and the files are confirmed proper UTF-8 — so this reads as a deliberate authoring convention rather than an encoding bug, but flagging in case it's unintentional.
- **Suggested fix:** None required if deliberate; otherwise a find/replace pass to restore accents.
