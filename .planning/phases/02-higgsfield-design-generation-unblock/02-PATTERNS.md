# Phase 2: Higgsfield Design-Generation Unblock - Pattern Map

**Mapped:** 2026-07-29
**Files analyzed:** 13 (new/rewritten under `MCP/higgsfield/`) + 2 modified (`.mcp.json`, `mcp-registry.yaml`)
**Analogs found:** 13 / 13

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `MCP/higgsfield/package.json` | config | — | `MCP/storage/package.json` | exact |
| `MCP/higgsfield/tsconfig.json` | config | — | `MCP/storage/tsconfig.json` | exact |
| `MCP/higgsfield/.env.example` | config | — | `MCP/storage/.env.example` (unreadable this session — permission-denied; shape inferred from `r2ConfigFromEnv`'s 4 required vars, see below) | role-match |
| `MCP/higgsfield/config.example.json` | config | — | existing `MCP/higgsfield/config.example.json` (being rewritten in place) | exact (self) |
| `MCP/higgsfield/README.md` | doc | — | `MCP/storage/README.md` (not read this pass — not code; mirror its section headings per RESEARCH.md's structure list) | role-match |
| `MCP/higgsfield/interface.md` | doc | — | existing `MCP/higgsfield/interface.md` (being rewritten in place) | exact (self) |
| `MCP/higgsfield/src/run.ts` | controller (entry point) | request-response | `MCP/storage/src/run.ts` (structure) + `MCP/etsy/src/run.ts` (readonly-gate wiring decision) | exact + role-match |
| `MCP/higgsfield/src/higgsfieldClient.ts` | service | request-response + polling | `MCP/storage/src/r2Client.ts` (creds-from-env shape) + `MCP/etsy/src/ensureToken.ts` (ensure-valid-then-call shape) | role-match |
| `MCP/higgsfield/src/server.ts` | controller (MCP tool registration) | request-response | `MCP/storage/src/server.ts` | exact |
| `MCP/higgsfield/tests/higgsfieldClient.test.ts` | test | CRUD/unit | `MCP/storage/tests/r2Client.test.ts` | exact |
| `MCP/higgsfield/tests/smoke.test.ts` | test | request-response | `MCP/storage/tests/smoke.test.ts` | exact |
| `.mcp.json` (higgsfield entry, modified) | config | — | `.mcp.json` existing `etsy`/`printify`/`storage` entries (same file, different entry) | exact |
| `mcp-registry.yaml` (higgsfield entry, modified) | config/doc | — | `mcp-registry.yaml` `assets`/`analytics` entries (per RESEARCH.md Pattern 4, already fully specified there) | exact |

## Pattern Assignments

### `MCP/higgsfield/package.json` (config)

**Analog:** `MCP/storage/package.json` (full file, 21 lines)

```json
{
  "name": "@etsyos/mcp-higgsfield",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "description": "EtsyOS MCP server — Higgsfield image generation (in-house @higgsfield/client wrapper)",
  "scripts": {
    "start": "node --env-file-if-exists=.env --experimental-strip-types src/run.ts",
    "typecheck": "tsc -p . --noEmit",
    "test": "node --experimental-strip-types --test \"tests/**/*.test.ts\""
  },
  "dependencies": {
    "@higgsfield/client": "^0.2.1",
    "@modelcontextprotocol/sdk": "^1.0.0",
    "axios": "^1.6.5",
    "zod": "^3.24.1"
  },
  "devDependencies": {
    "typescript": "^5.7.3",
    "@types/node": "^22.10.5"
  }
}
```
Copy `scripts`/`type`/`private` verbatim from storage's shape — only `name`, `description`, and `dependencies` change. Note `axios` is a *new direct* dependency here (storage's SDK needs no separate HTTP client; higgsfield's hand-rolled status-check GET does — see RESEARCH.md "Standard Stack").

---

### `MCP/higgsfield/tsconfig.json` (config)

**Analog:** `MCP/storage/tsconfig.json` (full file, 17 lines) — **copy byte-identical**, no changes needed (same `NodeNext`/strict/`.ts`-extension-rewriting config applies to every MCP server in this repo).

---

### `MCP/higgsfield/.env.example` (config)

**Analog:** `MCP/storage/.env.example` (permission-denied on direct Read this session — file exists but the sandbox blocked access; infer shape from `r2ConfigFromEnv()`'s 4-var pattern in `MCP/storage/src/r2Client.ts` lines 17-29, which lists exactly the vars `# Missing X` errors reference).

Expected content mirroring that convention:
```
HF_API_KEY=
HF_API_SECRET=
```
(Two vars, one per line, no values, matching CONTEXT.md D-06's locked env var names and `r2ConfigFromEnv`'s `require_()` error-message convention: `Missing HF_API_KEY — see MCP/higgsfield/.env.example`.)

---

### `MCP/higgsfield/src/run.ts` (controller/entry point, request-response)

**Analog A (structure):** `MCP/storage/src/run.ts` (full file, 7 lines) — no auth/gate wrapping, pure bootstrap:
```typescript
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { R2Client, r2ConfigFromEnv } from "./r2Client.ts";
import { buildServer } from "./server.ts";

const client = new R2Client(r2ConfigFromEnv());
const mcp = buildServer(client);
await mcp.connect(new StdioServerTransport());
```

**Analog B (readonly-gate decision, if adopted per RESEARCH.md Open Question #1):** `MCP/etsy/src/run.ts` (full file, 29 lines) shows the pattern for wrapping a paid/consequential external-write MCP in `runReadOnlyGate`:
```typescript
import { runReadOnlyGate } from "../../shared/readonlyGate.ts";
// ...
runReadOnlyGate({
  command: "node",
  args: [vendorEntry],
  env: { ...process.env, /* injected creds */ },
  isAllowed: (_name, annotations) => annotations?.readOnlyHint === true,
});
```
`generate_image` is `readOnlyHint: false` (costs credits) and `get_generation_status` is `readOnlyHint: true` — if the gate is adopted, `isAllowed` can reuse the exact etsy predicate (`annotations?.readOnlyHint === true`) unmodified, since `server.ts`'s tool registration already sets these annotations correctly (see below). **This is an open architectural decision flagged in RESEARCH.md — not locked by CONTEXT.md.** If adopted, `run.ts` must spawn `buildServer()`'s stdio transport as a *child process* (like etsy/printify do, spawning a separate binary) rather than connecting in-process (like storage does) — the gate proxies a spawned child's stdio, so this file's structure would follow Analog B's process-spawn shape, not Analog A's in-process shape, when gating is chosen.

For Phase 2 without gating (simpler, matches storage's shape):
```typescript
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { HiggsfieldClient, higgsfieldCredsFromEnv } from "./higgsfieldClient.ts";
import { buildServer } from "./server.ts";

const client = new HiggsfieldClient(higgsfieldCredsFromEnv());
const mcp = buildServer(client);
await mcp.connect(new StdioServerTransport());
```

---

### `MCP/higgsfield/src/higgsfieldClient.ts` (service, request-response + polling)

**Analog A (creds-from-env shape):** `MCP/storage/src/r2Client.ts` lines 10-29:
```typescript
export interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
}

export function r2ConfigFromEnv(): R2Config {
  const require_ = (name: string): string => {
    const v = process.env[name];
    if (!v) throw new Error(`Missing ${name} — see MCP/storage/.env.example`);
    return v;
  };
  return {
    accountId: require_("R2_ACCOUNT_ID"),
    accessKeyId: require_("R2_ACCESS_KEY_ID"),
    secretAccessKey: require_("R2_SECRET_ACCESS_KEY"),
    bucket: require_("R2_BUCKET"),
  };
}
```
Directly copy this `require_()` closure pattern for `higgsfieldCredsFromEnv()` (RESEARCH.md already drafted this exact function in Pattern 1 — 2 vars instead of 4, same error-message convention: `Missing ${name} — see MCP/higgsfield/.env.example`).

**Analog B (class wrapping an external client, method-per-operation shape):** `MCP/storage/src/r2Client.ts` lines 31-72 — constructor takes config, builds the underlying SDK client once, exposes narrow async methods (`upload`/`download`/`delete`/`list`) that each wrap one SDK call with domain-specific error handling (`NoSuchKey → null`). For `HiggsfieldClient`, mirror this shape: constructor builds `createHiggsfieldClient()` + an `axios` instance for the hand-rolled status GET, exposes `generateImage(prompt, aspectRatio)` (implementing RESEARCH.md's `generateImageIdempotent` + `pollUntilDoneOrTimeout`, Code Examples §Pattern 2/3) and `getStatus(requestId)` (single GET, no loop).

**Analog C (ensure-valid-then-call auth shape, different auth type but same "guard before call" shape):** `MCP/etsy/src/ensureToken.ts` (full file, 32 lines):
```typescript
export async function ensureFreshAccessToken(clientId: string, tokenCachePath: string): Promise<string> {
  const store = new TokenStore(tokenCachePath);
  // ... check cache freshness, refresh if stale, persist rotated token
  if (cached.expires_at - EXPIRY_SKEW_MS > Date.now()) return cached.access_token;
  const refreshed = await refreshTokens(clientId, cached.refresh_token);
  store.write(refreshed);
  return refreshed.access_token;
}
```
Higgsfield's API-key auth needs no refresh (static creds, unlike Etsy's rotating OAuth token), so this pattern does **not** apply to auth itself. What *does* carry over structurally: the "check cache before doing the expensive/stateful thing" shape — directly analogous to D-05's idempotent-retry design (RESEARCH.md Pattern 3: check `inFlightJobs` cache for a prior `request_id` before POSTing a new generation, exactly like `ensureFreshAccessToken` checks the token cache before calling `refreshTokens`).

**Error handling pattern:** `MCP/storage/src/r2Client.ts` lines 53-61 (`download`'s `try/catch` narrowing on a specific SDK error class, returning a sentinel instead of rethrowing):
```typescript
async download(key: string): Promise<Uint8Array | null> {
  try {
    const res = await this.s3.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
    return await res.Body!.transformToByteArray();
  } catch (err) {
    if (err instanceof NoSuchKey) return null;
    throw err;
  }
}
```
Mirror this for `HiggsfieldTimeoutError` handling inside `server.ts`'s tool handler (catch the specific error class, return an `isError: true` MCP result; rethrow anything else) — see RESEARCH.md Code Examples §2 for the exact target shape, already drafted against this same narrowing convention.

---

### `MCP/higgsfield/src/server.ts` (controller, request-response)

**Analog:** `MCP/storage/src/server.ts` (full file, 66 lines) — `McpServer` + `registerTool` per operation, each tool: `description`, `inputSchema` (zod), `annotations` (`readOnlyHint`/`destructiveHint`), async handler that calls one client method and wraps the result in `{ content: [{ type: "text", text: ... }] }`.

```typescript
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { R2Client } from "./r2Client.ts";

export function buildServer(client: R2Client): McpServer {
  const mcp = new McpServer({ name: "@etsyos/storage", version: "0.1.0" });

  mcp.registerTool(
    "storage_upload",
    {
      description: "Upload an object to R2 storage (body must be base64-encoded)",
      inputSchema: { key: z.string().describe("Object key (path within the bucket)"), /* ... */ },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    async ({ key, body_base64, content_type }) => {
      await client.upload(key, Buffer.from(body_base64, "base64"), content_type);
      return { content: [{ type: "text", text: `Uploaded ${key}` }] };
    }
  );
  // ... storage_download (readOnlyHint: true), storage_delete (destructiveHint: true), storage_list

  return mcp;
}
```
Copy this exact registration shape for `generate_image` (`readOnlyHint: false`, costs credits) and `get_generation_status` (`readOnlyHint: true`, pure read) — RESEARCH.md Code Examples §2-3 already draft the concrete tool bodies against this same `buildServer(client)` signature convention; only wire them into this shape.

**Server name convention:** `new McpServer({ name: "@etsyos/storage", version: "0.1.0" })` → use `"@etsyos/higgsfield"` for consistency (also what `smoke.test.ts`'s assertion checks against — see below).

---

### `MCP/higgsfield/tests/higgsfieldClient.test.ts` (test, unit)

**Analog:** `MCP/storage/tests/r2Client.test.ts` (full file, 26 lines):
```typescript
import { test } from "node:test";
import assert from "node:assert/strict";
import { r2ConfigFromEnv } from "../src/r2Client.ts";

test("r2ConfigFromEnv: throws with a helpful message when a var is missing", () => {
  const saved = process.env.R2_ACCOUNT_ID;
  delete process.env.R2_ACCOUNT_ID;
  assert.throws(() => r2ConfigFromEnv(), /Missing R2_ACCOUNT_ID/);
  if (saved !== undefined) process.env.R2_ACCOUNT_ID = saved;
});

test("r2ConfigFromEnv: reads all four vars when present", () => {
  process.env.R2_ACCOUNT_ID = "acct";
  // ...
  const config = r2ConfigFromEnv();
  assert.deepEqual(config, { /* ... */ });
});
```
Copy this save/delete/restore-env-var pattern for `higgsfieldCredsFromEnv()` tests (2 vars: `HF_API_KEY`/`HF_API_SECRET`, per RESEARCH.md Wave 0 Gaps). Additionally needs two new test cases with no direct storage analog (storage has no polling/timeout concept) — implement per RESEARCH.md's "Phase Requirements → Test Map": (1) `pollUntilDoneOrTimeout` throws `HiggsfieldTimeoutError` after a simulated 60s cap using a mock HTTP client that never returns `completed`; (2) `generateImageIdempotent` reuses a cached `request_id`'s completed result and does not issue a second POST (assert mock call count) — both need an injectable/mockable `axios`-compatible client, not a live call (`node:test`'s built-in mocking or a hand-rolled fake object satisfying the `axios.get` shape).

---

### `MCP/higgsfield/tests/smoke.test.ts` (test, request-response)

**Analog:** `MCP/storage/tests/smoke.test.ts` (full file, 47 lines) — spawns `src/run.ts` as a child process with fake env vars, sends a raw JSON-RPC `initialize` request over stdin, asserts on `result.serverInfo.name` from stdout:
```typescript
const child = spawn("node", ["--experimental-strip-types", entry], {
  env: { ...process.env, R2_ACCOUNT_ID: "smoke-test", /* ... */ },
  stdio: ["pipe", "pipe", "pipe"],
});
// ... write initialize request, wait for '"serverInfo"' in stdout, parse last line, assert
assert.equal(parsed.result.serverInfo.name, "@etsyos/storage");
```
Copy verbatim, changing only the fake env vars (`HF_API_KEY: "smoke-test"`, `HF_API_SECRET: "smoke-test"`) and the final assertion (`"@etsyos/higgsfield"`).

---

### `.mcp.json` (higgsfield entry, config, modified in place)

**Analog:** the file's own existing `etsy`/`printify`/`storage` entries (same file, sibling entries) — pattern: `{"command": "npm", "args": ["--prefix", "MCP/<name>", "start"]}`, replacing the current `{"type": "http", "url": "https://mcp.higgsfield.ai/mcp"}` remote entry. This is stated directly in CONTEXT.md line 49 and RESEARCH.md's Architectural Responsibility Map — no separate excerpt needed beyond mirroring the sibling entries' exact shape already in the file.

---

### `mcp-registry.yaml` (higgsfield entry, config/doc, modified in place)

**Analog:** `assets`/`analytics` entries (per CONTEXT.md line 48, RESEARCH.md Pattern 4) — RESEARCH.md already contains the complete target YAML shape (RESEARCH.md lines 264-296), including all required fields (`status: evaluated`, `status_label`, `maturity`, `compatibility`, `decision: build_in_house`, `security_gate` with `verdict: not_applicable`, `justification`, `rejected_alternatives`), validated against `Scripts/regen-mcp-md.mjs`'s actual field-presence rules (RESEARCH.md line 297's validation note). No further excerpt needed here — copy RESEARCH.md's Pattern 4 block directly, filling in the D-07 live-test status placeholder once known.

---

## Shared Patterns

### Env-var credential loading with helpful throw
**Source:** `MCP/storage/src/r2Client.ts` lines 17-22 (`r2ConfigFromEnv`'s `require_()` closure)
**Apply to:** `MCP/higgsfield/src/higgsfieldClient.ts`'s `higgsfieldCredsFromEnv()`
```typescript
const require_ = (name: string): string => {
  const v = process.env[name];
  if (!v) throw new Error(`Missing ${name} — see MCP/higgsfield/.env.example`);
  return v;
};
```

### MCP tool registration shape (McpServer + zod inputSchema + annotations)
**Source:** `MCP/storage/src/server.ts` lines 8-23 (any one `registerTool` call)
**Apply to:** both `generate_image` and `get_generation_status` in `MCP/higgsfield/src/server.ts`
```typescript
mcp.registerTool(
  "<tool_name>",
  { description: "...", inputSchema: { /* zod fields */ }, annotations: { readOnlyHint: boolean, destructiveHint?: boolean } },
  async (params) => { /* call client method */ return { content: [{ type: "text", text: "..." }] }; }
);
```

### Node built-in test runner, no framework config
**Source:** `MCP/storage/package.json` line 10 (`"test": "node --experimental-strip-types --test \"tests/**/*.test.ts\""`)
**Apply to:** `MCP/higgsfield/package.json`'s `test` script — copy verbatim.

### Cache-check-before-expensive-call shape (idempotency / D-05)
**Source:** `MCP/etsy/src/ensureToken.ts` lines 18-26 (check cache freshness before calling `refreshTokens`)
**Apply to:** `MCP/higgsfield/src/higgsfieldClient.ts`'s `generateImageIdempotent` (RESEARCH.md Code Examples §Pattern 3) — check `inFlightJobs` cache for a prior `request_id`'s status before POSTing a new generation job, same "read cache → if stale/absent, do the expensive thing → write cache" control flow.

### Read-only gate wrapping for consequential/paid external MCPs (open decision)
**Source:** `MCP/etsy/src/run.ts` (full file) + `MCP/shared/readonlyGate.ts` (full file, 69 lines)
**Apply to:** `MCP/higgsfield/src/run.ts`, **only if** the planner/user resolves RESEARCH.md's Open Question #1 in favor of gating. `readonlyGate.ts`'s `isAllowed` predicate can reuse `annotations?.readOnlyHint === true` unmodified since `server.ts` sets this correctly per tool.

## No Analog Found

None — every file in scope has at least a role-match analog in `MCP/storage`, `MCP/etsy`, or `MCP/shared`.

## Metadata

**Analog search scope:** `MCP/storage/` (primary structural template), `MCP/etsy/src/` (ensureToken.ts, run.ts), `MCP/printify/src/run.ts`, `MCP/shared/readonlyGate.ts`, `.mcp.json`, `mcp-registry.yaml` (via RESEARCH.md's already-extracted excerpts)
**Files scanned:** 10 read directly this session + `mcp-registry.yaml`/`assets`/`analytics` entries and `MCP/storage/.env.example` content sourced from RESEARCH.md (direct Read blocked by sandbox permissions on `.env.example`)
**Pattern extraction date:** 2026-07-29
</content>
