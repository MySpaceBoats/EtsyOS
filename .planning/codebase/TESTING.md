# Testing Patterns

**Analysis Date:** 2026-07-21

## Test Framework

**Runner:**
- Node.js built-in `node:test` module (no external test runner like Jest or Vitest)
- TypeScript support via `--experimental-strip-types` flag (available in Node 22.x+)
- Config: `tsconfig.json` for type checking; no Jest/Vitest config file

**Assertion Library:**
- Node.js built-in `node:assert/strict` module
- Strict mode enforces loose equality (`assert.equal()` uses `===` not `==`)

**Run Commands:**
```bash
# All tests (from MCP/etsy or MCP/printify root)
npm test

# Implementation detail: uses --experimental-strip-types to run .ts files directly
node --experimental-strip-types --test "tests/**/*.test.ts"

# Specific test file
node --experimental-strip-types --test "tests/auth.test.ts"
```

## Test File Organization

**Location:**
- `tests/` folder per MCP server (e.g., `MCP/etsy/tests/`, `MCP/printify/tests/`)
- Co-location: not with source code; separate `tests/` directory

**Naming:**
- Pattern: `<module>.test.ts` or `<module>.test.js`
- Examples: `auth.test.ts`, `tokenStore.test.ts`, `pkce.test.ts`, `smoke.test.js`
- One test file per source module (auth tests in `auth.test.ts`, not bundled)

**Structure:**
```
MCP/etsy/
├── src/
│   ├── auth.ts
│   ├── tokenStore.ts
│   └── pkce.ts
├── tests/
│   ├── auth.test.ts
│   ├── tokenStore.test.ts
│   └── pkce.test.ts
└── tsconfig.json
```

## Test Structure

**Suite Organization:**
```typescript
import { test } from "node:test";
import assert from "node:assert/strict";
import { functionToTest } from "../src/module.ts";

test("Module: method: scenario description", () => {
  // arrange
  const input = "test value";
  
  // act
  const result = functionToTest(input);
  
  // assert
  assert.equal(result, "expected output");
});
```

**Patterns:**
- No nested `describe()` blocks; use flat test structure with descriptive names
- Each test is independent; state not shared between tests
- Test name format: `"ClassName: methodName: scenario"` or `"functionName: scenario"`
- Examples:
  - `"userIdFromAccessToken: extracts the numeric prefix"`
  - `"userIdFromAccessToken: throws on malformed token"`
  - `"TokenStore: write then read round-trips"`
  - `"generatePkcePair: challenge is base64url(sha256(verifier))"`

**No Setup/Teardown Hooks:**
- setUp/tearDown logic placed inline within each test
- Temp files/directories created and cleaned up in the same test
- No `beforeEach()` or `afterEach()` hooks observed

## Mocking

**Framework:** None

**Pattern:**
- No external mocking library (Sinon, Jest mocks, etc.)
- Use Node.js built-in modules to create real test conditions
- Integration tests use real file I/O and subprocess spawning

**What to Mock:**
- Do not mock — use real implementations for maximum confidence
- Example: `TokenStore.read()` and `write()` use real files (with temp directory cleanup)
- Example: Etsy OAuth callback server test uses real `node:http` server, real `spawn()` process

**What NOT to Mock:**
- HTTP clients (fetch is built-in, use real calls to test endpoints)
- File systems (use real temp files)
- Subprocesses (use real `spawn()` for MCP server startup tests)

**Advantages:**
- Tests catch integration issues (serialization, file permissions, process communication)
- No mock maintenance burden
- Closer to how code actually runs

## Fixtures and Factories

**Test Data:**
```typescript
// In tokenStore.test.ts — create realistic test data
const tokens = { 
  access_token: "12345.abc", 
  refresh_token: "r-1", 
  expires_at: Date.now() + 3600_000 
};

// In pkce.test.ts — test known values
const { verifier, challenge } = generatePkcePair();
const expected = createHash("sha256")
  .update(verifier)
  .digest("base64")
  .replace(/\+/g, "-")
  .replace(/\//g, "_")
  .replace(/=+$/, "");
assert.equal(challenge, expected);
```

**Location:**
- Test data defined inline within test functions (not in separate factory files)
- No test utility library; each test is self-contained

**Temp Directory Pattern:**
```typescript
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("TokenStore: write then read round-trips", () => {
  const dir = mkdtempSync(join(tmpdir(), "etsyos-token-"));
  const path = join(dir, "tokens.json");
  const store = new TokenStore(path);
  
  // ... test ...
  
  rmSync(dir, { recursive: true, force: true });
});
```

## Coverage

**Requirements:** No explicit coverage target configured

**View Coverage:**
- Coverage not explicitly measured in observed code
- Could add with: `node --test --experimental-test-coverage` (Node 22+), but not configured

**Coverage Philosophy:**
- Test critical paths: authentication, token refresh, error cases
- Example coverage in current code:
  - `auth.ts`: exchangeCodeForTokens, refreshTokens, userIdFromAccessToken (3/3 functions)
  - `tokenStore.ts`: read/write round-trip (2/2 methods)
  - `pkce.ts`: PKCE pair generation and determinism (2/2 scenarios)

**Gaps:**
- Error cases on HTTP failures: tested for token requests, not extensively for all endpoints
- File permission errors: not tested (rely on runtime discovery)
- Refresh token rotation: tested implicitly in round-trip

## Test Types

**Unit Tests:**
```typescript
test("userIdFromAccessToken: extracts the numeric prefix", () => {
  assert.equal(userIdFromAccessToken("12345678.abcXYZ-opaquePart"), "12345678");
});

test("userIdFromAccessToken: throws on malformed token", () => {
  assert.throws(() => userIdFromAccessToken(""));
});
```
- Scope: single function or small module
- No external API calls
- Test one scenario per test function

**Integration Tests:**
```typescript
test("TokenStore: write then read round-trips", () => {
  const dir = mkdtempSync(join(tmpdir(), "etsyos-token-"));
  const path = join(dir, "tokens.json");
  const store = new TokenStore(path);
  
  assert.equal(store.read(), null);  // missing file
  
  const tokens = { /* ... */ };
  store.write(tokens);
  assert.deepEqual(store.read(), tokens);  // round-trip
  
  rmSync(dir, { recursive: true, force: true });
});
```
- Scope: multi-component interaction (class + file I/O)
- Real file system usage
- Verify entire flow end-to-end

**Smoke Tests (MCP Servers):**
```typescript
test("printify-mcp: responds to the MCP initialize handshake", async () => {
  const child = spawn(bin, [], {
    env: { ...process.env, PRINTIFY_API_KEY: "smoke-test-dummy-key" },
    stdio: ["pipe", "pipe", "pipe"],
  });

  const response = await new Promise((resolve, reject) => {
    // wait for server to respond to initialize
    let out = "";
    const timer = setTimeout(() => reject(new Error("timed out")), 5000);
    child.stdout.on("data", (d) => {
      out += d.toString();
      if (out.includes('"serverInfo"')) {
        clearTimeout(timer);
        resolve(out);
      }
    });
    child.on("error", reject);
    child.stdin.write(JSON.stringify({ /* MCP initialize request */ }) + "\n");
  });

  child.kill();
  const parsed = JSON.parse(response.trim().split("\n").pop());
  assert.equal(parsed.result.serverInfo.name, "Printify-MCP");
});
```
- Scope: subprocess communication (MCP server startup and protocol handshake)
- Spawns real child process
- Tests MCP protocol compliance
- Includes timeout to catch hung processes

**No E2E Tests Observed:**
- No tests calling live Etsy or Printify APIs
- Auth tests use real OAuth flow (manual one-time step; `npm run authorize`)
- Tests cover the wrapper logic, not the vendored servers

## Common Patterns

**Async Testing:**
```typescript
test("refreshTokens: calls token endpoint with correct parameters", async () => {
  // Note: returns a Promise; test function is async
  const result = await refreshTokens("client-123", "refresh-token-xyz");
  assert(result.access_token);
});

// For awaiting with timeout (MCP tests):
const response = await new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error("timed out")), 5000);
  // ... async operation ...
  clearTimeout(timer);
  resolve(value);
});
```

**Error Testing:**
```typescript
test("userIdFromAccessToken: throws on malformed token", () => {
  assert.throws(() => userIdFromAccessToken(""));
  // or with specific error message:
  assert.throws(
    () => userIdFromAccessToken("no-dot"),
    /Malformed Etsy access token/
  );
});
```

**Property Testing:**
```typescript
test("generatePkcePair: two calls produce different verifiers", () => {
  const a = generatePkcePair();
  const b = generatePkcePair();
  assert.notEqual(a.verifier, b.verifier);
});
```

**Subprocess Testing:**
```typescript
const child = spawn(bin, [], {
  env: { ...process.env, PRINTIFY_API_KEY: "dummy-key" },
  stdio: ["pipe", "pipe", "pipe"],
});

// Send JSON-RPC 2.0 message to stdin
child.stdin.write(JSON.stringify({ method: "initialize", /* ... */ }) + "\n");

// Listen to stdout for response
child.stdout.on("data", (d) => {
  // parse response
});

// Clean up
child.kill();
```

## Test Scope Recommendations

**For New MCP Servers:**
1. Unit tests for auth logic (token exchange, refresh, expiry check)
2. Unit tests for data parsing and validation (Zod schemas if used)
3. Integration test for config loading and initialization
4. Smoke test for MCP protocol handshake
5. Error tests for network failures (timeout, 5xx responses)

**For Existing MCP Servers:**
- Test only the wrapper/orchestration layer, not the vendored server itself
- Vendors are responsible for their own test coverage
- Wrapper tests: auth refresh, token caching, environment variable handling

---

*Testing analysis: 2026-07-21*
