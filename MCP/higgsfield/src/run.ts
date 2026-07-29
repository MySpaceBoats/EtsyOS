// Deliberately NOT wrapped in MCP/shared/readonlyGate.ts (unlike MCP/etsy and MCP/printify).
// generate_image is genuinely consequential — it spends Higgsfield credits — but
// ROADMAP.md Phase 2 success criterion 1 requires generate_image to return an image
// with only HF_API_KEY/HF_API_SECRET present in the environment. The gate would
// additionally require ALLOW_WRITES=true, contradicting that criterion. The
// readOnlyHint: false annotation on generate_image (see server.ts) is retained so
// the gate can be added later, with a criterion change, without touching tool code.
// Runaway paid-API spend is instead bounded by the 60s poll cap (D-04) and the
// check-before-kickoff idempotency guard (D-05) — see threat T-02-04.
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { HiggsfieldClient, higgsfieldCredsFromEnv } from "./higgsfieldClient.ts";
import { buildServer } from "./server.ts";

const client = new HiggsfieldClient(higgsfieldCredsFromEnv());
const mcp = buildServer(client);
await mcp.connect(new StdioServerTransport());
