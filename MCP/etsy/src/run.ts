/**
 * Refreshes the Etsy access token (PKCE refresh_token flow) then execs the vendored
 * etsy-mcp-2026-complete server (MCP/etsy/vendor/etsy-mcp-2026-complete) with it injected —
 * that server has no OAuth/refresh logic of its own, it just reads a static access token.
 *
 * The vendored server exposes full CRUD (create/update/delete alongside reads). Until a
 * Quality-Agent gate exists upstream of publishing, every call is routed through the shared
 * read-only proxy (MCP/shared/readonlyGate.ts), which blocks any tool the vendor didn't mark
 * `readOnlyHint: true` — set ALLOW_WRITES=true to lift that for a specific run.
 */
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { ensureFreshAccessToken } from "./ensureToken.ts";
import { runReadOnlyGate } from "../../shared/readonlyGate.ts";

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing ${name} — see MCP/etsy/.env.example`);
  return v;
}

const clientId = requireEnv("ETSY_CLIENT_ID");
const tokenCachePath = process.env.ETSY_TOKEN_CACHE_PATH ?? ".etsy-tokens.json";
const accessToken = await ensureFreshAccessToken(clientId, tokenCachePath);

const __dirname = dirname(fileURLToPath(import.meta.url));
const vendorEntry = join(__dirname, "..", "vendor", "etsy-mcp-2026-complete", "dist", "main.js");

runReadOnlyGate({
  command: "node",
  args: [vendorEntry],
  env: { ...process.env, ETSY_API_KEY: clientId, ETSY_ACCESS_TOKEN: accessToken },
  isAllowed: (_name, annotations) => annotations?.readOnlyHint === true,
});
