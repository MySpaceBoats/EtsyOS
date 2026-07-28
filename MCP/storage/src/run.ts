import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { R2Client, r2ConfigFromEnv } from "./r2Client.ts";
import { buildServer } from "./server.ts";

const client = new R2Client(r2ConfigFromEnv());
const mcp = buildServer(client);
await mcp.connect(new StdioServerTransport());
