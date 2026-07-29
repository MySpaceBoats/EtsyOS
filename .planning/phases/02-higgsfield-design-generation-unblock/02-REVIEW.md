---
phase: 02-higgsfield-design-generation-unblock
reviewed: 2026-07-29T00:00:00Z
depth: standard
files_reviewed: 14
files_reviewed_list:
  - MCP/higgsfield/package.json
  - MCP/higgsfield/tsconfig.json
  - MCP/higgsfield/.env.example
  - MCP/higgsfield/src/higgsfieldClient.ts
  - MCP/higgsfield/src/server.ts
  - MCP/higgsfield/src/run.ts
  - MCP/higgsfield/tests/higgsfieldClient.test.ts
  - MCP/higgsfield/tests/smoke.test.ts
  - .mcp.json
  - MCP/higgsfield/README.md
  - MCP/higgsfield/interface.md
  - MCP/higgsfield/config.example.json
  - mcp-registry.yaml
  - MCP.md
findings:
  critical: 1
  warning: 2
  info: 2
  total: 5
status: issues_found
---

# Phase 02: Code Review Report

**Reviewed:** 2026-07-29T00:00:00Z
**Depth:** standard
**Files Reviewed:** 14
**Status:** issues_found

## Summary

Reviewed the in-house Higgsfield MCP stdio wrapper (`HiggsfieldClient`, `buildServer`, `run.ts`) plus
its supporting config/docs/registry files, across the 3 plans that built it and mid-session swapped
the default model from the unavailable "Flux" to `higgsfield-ai/popcorn/auto`.

Credential handling is sound: `higgsfieldCredsFromEnv()` only reads `HF_API_KEY`/`HF_API_SECRET`,
neither is ever passed to `console.*`, and I traced the MCP SDK's tool-call error path
(`node_modules/@modelcontextprotocol/sdk/dist/cjs/server/mcp.js`, `executeToolHandler`'s catch) —
every thrown error, including raw `AxiosError`s from the Higgsfield HTTP client, is reduced to
`error.message` before it ever reaches the client transport, so the `Authorization: Key <key>:<secret>`
header embedded in `axios.create({ headers: ... })` cannot leak through an uncaught exception. That
part of the T-02-01/T-02-05 threat model holds up under this static trace.

The 60s poll timeout, `request_id` charset validation (blocks path-traversal-shaped ids like
`../path-traversal`), and the queued/in_progress resume-instead-of-double-kickoff path are all
implemented as described and covered by tests.

However, the idempotency cache key in `HiggsfieldClient.hashKey()` has a delimiter-collision bug
(CR-01) that can cause two genuinely different `(prompt, aspect_ratio)` requests to be treated as
the same job and silently return the wrong generated image — this is a correctness bug serious
enough to block. The Flux→Popcorn Auto rename also left the machine-readable registry (and its
generated `MCP.md` table row) out of sync with the code and README (WR-01), and the request-id
charset regex is hand-duplicated in two files instead of shared from one source (WR-02).

## Critical Issues

### CR-01: `hashKey()` uses an unescaped delimiter, allowing distinct (prompt, aspect_ratio) pairs to collide and return the wrong image

**File:** `MCP/higgsfield/src/higgsfieldClient.ts:152-154`
**Issue:**

```ts
private hashKey(prompt: string, aspectRatio: string): string {
  return createHash("sha256").update(`${prompt}::${aspectRatio}`).digest("hex");
}
```

`prompt` is free-form text ("no prompt engineering happens here" — `interface.md`), and `"::"` is a
plausible substring inside a real prompt (weighting syntax like `"cinematic::1.2, retro::0.8"` is
common Stable-Diffusion-style prompt syntax, and nothing in `server.ts`'s zod schema or here forbids
it). Because the delimiter is not escaped or length-prefixed, two different calls can produce the
identical hash and therefore the identical cache key in both `this.jobs` and `this.inFlight`:

```
hashKey("a::b", "c")   = sha256("a::b::c")
hashKey("a", "b::c")   = sha256("a::b::c")   // same digest, different logical request
```

Concretely: `generateImage("a::b", "c")` followed by `generateImage("a", "b::c")` will make the
second call resolve to the *first* call's cached `request_id`/`url` — a generation request for a
different prompt+aspect_ratio silently returns someone else's image, with no error surfaced. This
also defeats the "check-before-kickoff idempotency guard (D-05)" described in `run.ts`'s header
comment, which assumes the cache key uniquely identifies the (prompt, aspect_ratio) pair.

**Fix:** Hash the two fields independently (or length-prefix them) so no combination of prompt text
can produce a colliding key, e.g.:

```ts
private hashKey(prompt: string, aspectRatio: string): string {
  const h = createHash("sha256");
  h.update(Buffer.from(String(prompt.length)));
  h.update(prompt);
  h.update(Buffer.from(String(aspectRatio.length)));
  h.update(aspectRatio);
  return h.digest("hex");
}
```

or simply hash a `JSON.stringify([prompt, aspectRatio])` (JSON string escaping makes the two fields
unambiguous even if `prompt` contains arbitrary characters).

## Warnings

### WR-01: Rename to Popcorn Auto did not propagate to `mcp-registry.yaml` / generated `MCP.md`

**File:** `mcp-registry.yaml:101`, `MCP.md:14`
**Issue:** `higgsfieldClient.ts`, `README.md`, and `interface.md` were all updated to describe the
Popcorn Auto default and document why Flux was dropped. The registry entry's `role_fr` field and the
`MCP.md` table row generated from it were not:

```yaml
# mcp-registry.yaml:101
role_fr: "Generation d'images (Flux) — wrapper in-house autour de @higgsfield/client."
```

```
# MCP.md:14
| `higgsfield` | Generation d'images (Flux) — wrapper in-house autour de @higgsfield/client. | ... |
```

This is the file `MCP.md`'s own header calls "source of truth" ("editer le registre puis relancer le
script"), and the same registry entry's `justification` block a few lines below still says
"role_fr: Generation d'images (Flux)" while everything else in that same justification paragraph is
current (mentions `HF_API_KEY`/`HF_API_SECRET`, no Flux mention there). A reader trusting the
registry table over the prose gets a stale model name.

**Fix:** Update `mcp-registry.yaml:101`'s `role_fr` to reference Popcorn Auto (or drop the
model-name detail entirely and just say "Image generation — in-house `@higgsfield/client`
wrapper."), then regenerate `MCP.md` via `Scripts/regen-mcp-md.mjs` per the file's own instructions.

### WR-02: Request-id charset regex duplicated verbatim in two files instead of shared

**File:** `MCP/higgsfield/src/server.ts:48`, `MCP/higgsfield/src/higgsfieldClient.ts:80`
**Issue:** The same literal `/^[A-Za-z0-9_-]{1,64}$/` is hand-copied in both the zod input schema for
`get_generation_status` and the `REQUEST_ID_RE` constant used by `assertRequestId()`. `REQUEST_ID_RE`
is not exported, so nothing enforces these two stay identical. A future edit to one (e.g. widening
the charset, or the length cap) without updating the other creates a silent split-brain: the tool
boundary would accept an id the client-side guard then rejects (or vice versa), producing confusing
errors instead of a single point of truth for this validation rule.

**Fix:** Export `REQUEST_ID_RE` from `higgsfieldClient.ts` and import it in `server.ts`'s schema:

```ts
// higgsfieldClient.ts
export const REQUEST_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

// server.ts
import { REQUEST_ID_RE } from "./higgsfieldClient.ts";
...
request_id: z.string().regex(REQUEST_ID_RE),
```

## Info

### IN-01: `aspect_ratio` has no format validation at the tool boundary

**File:** `MCP/higgsfield/src/server.ts:23-26`
**Issue:** `aspect_ratio: z.string().default("1:1")` accepts any non-empty-or-empty string (zod
`z.string()` alone permits `""`) and passes it straight through to `client.generateImage()` and then
to the Higgsfield kickoff call. There's no `regex(/^\d+:\d+$/)` or enum constraint, so malformed
values only fail (if at all) on the remote API side rather than at the MCP input boundary.
**Fix:** Constrain the schema, e.g. `z.string().regex(/^\d+:\d+$/).default("1:1")`.

### IN-02: "1:1" default duplicated between `server.ts` and `higgsfieldClient.ts`, one copy effectively dead

**File:** `MCP/higgsfield/src/higgsfieldClient.ts:158`, `MCP/higgsfield/src/server.ts:25`
**Issue:** `DEFAULT_ASPECT_RATIO = "1:1"` backs `generateImage`'s own default parameter
(`aspectRatio: string = DEFAULT_ASPECT_RATIO`), but the only production caller (`server.ts`'s
`generate_image` handler) always supplies a value because the zod schema's own independent
`.default("1:1")` guarantees `aspect_ratio` is never `undefined` by the time it's passed in. The
client-side default is therefore only exercised by tests calling `generateImage(prompt)` directly,
not by the real MCP path — two sources of truth for the same literal, one of them unreachable in
production.
**Fix:** Either import `DEFAULT_ASPECT_RATIO` into `server.ts`'s zod schema default, or drop the
default parameter value from `generateImage` and require callers to always pass `aspect_ratio`
explicitly, with the schema as the single default source.

---

_Reviewed: 2026-07-29T00:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
