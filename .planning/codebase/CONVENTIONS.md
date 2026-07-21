# Coding Conventions

**Analysis Date:** 2026-07-21

## Naming Patterns

**Files:**
- Source files: `camelCase.ts` (e.g., `tokenStore.ts`, `auth.ts`, `ensureToken.ts`)
- Test files: `*.test.ts` or `*.test.js` (e.g., `auth.test.ts`, `tokenStore.test.ts`)
- Scripts: lowercase kebab-case inside `scripts/` folder
- Example files: `calls.md` (descriptive markdown in `examples/`)

**Functions:**
- Public functions: camelCase (e.g., `exchangeCodeForTokens()`, `generatePkcePair()`, `userIdFromAccessToken()`)
- Private helper functions: camelCase with leading underscore avoided; typically in same file (e.g., `postToken()`, `base64url()`)
- Named exports for all public functions; private helpers not exported

**Variables:**
- Local variables: camelCase (e.g., `clientId`, `tokenCachePath`, `refreshed`)
- Module-level constants: CONSTANT_CASE (e.g., `TOKEN_URL`, `EXPIRY_SKEW_MS`, `PRINTIFY_API_KEY`)
- Avoid single-letter variables except in loops (`for (const [userId] of ...`)

**Types & Interfaces:**
- PascalCase for all types and interfaces (e.g., `TokenSet`, `ExchangeCodeParams`, `TokenStore`)
- Type-only imports marked with `type` keyword: `import type { TokenSet }`
- Interfaces used for parameter/return contracts; inline types for temporary data

**Classes:**
- PascalCase (e.g., `TokenStore`)
- Private fields use language-level private: `private path: string;` (no underscore prefix)
- Methods are always public or explicitly marked `private`

## Code Style

**Formatting:**
- 2-space indentation (consistent across all `.ts` files observed)
- No trailing semicolons on imports/exports
- Single quotes for strings (not observed as enforced, use what's readable)
- Line length: no hard limit observed, but keep functions under 50 lines

**Linting:**
- No dedicated linter configured (no `.eslintrc`, `.prettierrc`, or `biome.json` at root)
- Use `npm run typecheck` to validate TypeScript: `tsc -p . --noEmit`
- Rely on TypeScript strict mode (`strict: true` in tsconfig.json) to enforce type safety

**TypeScript Settings:**
- `target: ES2022` — modern syntax, no transpilation to older runtimes
- `strict: true` — all strict type checks enabled
- `verbatimModuleSyntax: true` — enforce explicit `import type` for types
- `allowImportingTsExtensions: true` and `rewriteRelativeImportExtensions: true` — allow `.ts` in imports
- No declaration files emitted (`declaration: false`)
- `skipLibCheck: true` — speed up type checking by skipping node_modules type files

## Import Organization

**Order:**
1. Node built-in modules (with `node:` prefix): `import { readFileSync } from "node:fs"`
2. Type imports from own modules: `import type { TokenSet } from "./tokenStore.ts"`
3. Regular imports from own modules: `import { TokenStore } from "./tokenStore.ts"`
4. No third-party imports in observed code (minimalist dependency approach)

**Path Aliases:**
- No path aliases configured; always use relative imports
- Relative imports must include `.ts` extension (e.g., `"./auth.ts"`, `"../src/pkce.ts"`)

**Example:**
```typescript
import type { TokenSet } from "./tokenStore.ts";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { TokenStore } from "./tokenStore.ts";
```

## Error Handling

**Patterns:**
- Throw `Error` with descriptive context for all exceptional cases
- Include relevant data in error message (HTTP status, expected/actual values)
- Example: `throw new Error(`Etsy token request failed: ${res.status} ${await res.text()}`);`
- Return `null` for missing optional resources (e.g., `store.read()` returns `null` if file doesn't exist)
- Check required environment variables with `requireEnv()` helper, throw if missing

**Error Context:**
- Always include the "why" not just the "what" — e.g., not just `"Invalid token"` but `"Malformed Etsy access token: <value>"`
- HTTP errors include status code and response body
- Missing configuration includes the exact variable name and where to find it (e.g., `"Missing ETSY_CLIENT_ID — see MCP/etsy/.env.example"`)

**No Try-Catch Suppression:**
- Errors propagate to caller unless explicitly handled
- If a function calls async code that throws, propagate the error (e.g., `await exchangeCodeForTokens()` in `ensureToken.ts`)

## Logging

**Framework:** `console` (Node.js built-in)

**Patterns:**
- `console.log()` for normal output (e.g., authorization URL, token cache location, shop list)
- `console.error()` for error reporting (e.g., authorization failure)
- No structured logging library; plain text is sufficient for scripts
- In MCP servers, use stdio for MCP protocol messages (e.g., `child.stdout`, `child.stdin`)

**Recommendation:**
- Log at decision points: "Authorized", "Tokens cached at...", "Authorization failed"
- Log environment decisions: "Using token cache path:", "Waiting for redirect"
- Do not log secrets (no access tokens, refresh tokens, API keys in console output)

## Comments

**When to Comment:**
- Explain *why* a design choice exists (not what the code does)
- Document non-obvious PKCE or cryptography details
- Mark deliberate simplifications with `// ponytail: ...` prefix
- Explain known limitations (e.g., refresh token not persisted on ephemeral runners)

**JSDoc/TSDoc:**
- Used on all public functions and exported classes
- Include parameter types, return type, and a brief description
- Example:
```typescript
/** Returns a valid access token, refreshing (and persisting the rotated refresh_token) if needed. */
export async function ensureFreshAccessToken(clientId: string, tokenCachePath: string): Promise<string>
```

**Inline Comments:**
- Explain why a calculation or check exists: `const EXPIRY_SKEW_MS = 60_000;  // refresh 60s before actual expiry`
- Document state transitions: `// rotates on every refresh — caller must persist`

**Ponytail Comments:**
```typescript
// ponytail: local JSON file cache. Fine for local dev; GitHub Actions runners are ephemeral so
// production needs the refresh token persisted externally (e.g. rewritten to a GH secret via
// `gh secret set` at the end of each run, or stored in /Storage-R2). Not implemented yet.
```

## Function Design

**Size:**
- Keep functions under 50 lines
- Each function has a single responsibility
- Helper functions are not exported; keep public API small

**Parameters:**
- Use interfaces for multi-parameter functions: `export function exchangeCodeForTokens(params: ExchangeCodeParams)`
- Single parameters can be primitives: `function generatePkcePair(): { verifier: string; challenge: string }`
- Avoid optional parameters; instead use null/undefined returns or separate functions

**Return Values:**
- Return types always explicitly declared: `async function postToken(...): Promise<TokenSet>`
- Return `null` for missing optional resources (e.g., `store.read()` returns `TokenSet | null`)
- Return objects for multiple values (e.g., `{ verifier: string; challenge: string }`)
- Never return `undefined` — use `null` for absence of value

## Module Design

**Exports:**
- Each module exports 1-3 core functions or 1 class
- Use named exports (not default export): `export function auth() {}` not `export default { auth }`
- Type-only exports marked with `export type`

**Barrel Files:**
- No barrel files observed in current code
- If creating index files, re-export specific modules only: `export { TokenStore } from "./tokenStore.ts"`

**File Cohesion:**
- `tokenStore.ts` — TokenStore class + TokenSet interface
- `auth.ts` — Token exchange and refresh functions + ExchangeCodeParams interface
- `pkce.ts` — PKCE pair generation (pure utility)
- `ensureToken.ts` — Single public function orchestrating the token refresh flow
- `run.ts` — Entry point: orchestrates startup flow

## Conventions from CONTRIBUTING.md

**Git Commits:**
- One commit = one logical change
- Explicit message reflecting the intent (see git history for style)
- Example: `"Bump etsy-mcp-2026-complete to <ref>"` or `"Add token refresh with 60s expiry skew"`

**Documentation Before Code:**
- Every agent/MCP/routine documents its contract in README.md + interface.md before implementing logic
- README.md includes: role, setup, auth method, tests, status
- interface.md includes: transport protocol, tools/methods, error handling

**No Duplication:**
- Never copy documented content from elsewhere in the Vault
- Always link using `[[wiki-links]]` instead

**External Integration:**
- All external API calls go through dedicated MCP servers
- No direct API calls from agents or routines
- Vendored dependencies credited in THIRD_PARTY_NOTICES.md

**Folder Structure:**
- Respect the defined structure in ARCHITECTURE.md
- MCP servers: `MCP/<domain>/`
- Agents: `04-Agents/<Agent>/`
- Routines: `ROUTINES.md` + dedicated folders
- Knowledge: `Knowledge/`

---

*Conventions analysis: 2026-07-21*
