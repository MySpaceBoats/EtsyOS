/**
 * Execs the vendored @tsavo/printify-mcp binary (no auth wrapping needed — Printify uses a static
 * PAT, unlike Etsy's rotating OAuth tokens). The vendored server has no read-only mode and carries
 * no MCP annotations, so the gate here falls back to a name-prefix allowlist ("get_" or "list_").
 */
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { runReadOnlyGate } from "../../shared/readonlyGate.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));
const bin = join(__dirname, "..", "node_modules", ".bin", "printify-mcp");

runReadOnlyGate({
  command: bin,
  args: [],
  env: process.env,
  isAllowed: (name) => /^(get|list)_/.test(name),
});
