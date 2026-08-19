import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { scoreNiche } from "./market.ts";

const server = new McpServer({ name: "@etsyos/market", version: "0.1.0" });

server.registerTool(
  "get_niche_score",
  {
    description: "Score a human-supplied Etsy niche by demand, competition and opportunity.",
    inputSchema: {
      keyword: z.string().min(1).max(120),
      category: z.string().max(80).optional(),
      season: z.string().max(40).optional(),
    },
    annotations: { readOnlyHint: true, destructiveHint: false },
  },
  async (input) => {
    try {
      const result = await scoreNiche(input);
      return { content: [{ type: "text", text: JSON.stringify(result) }] };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { content: [{ type: "text", text: message }], isError: true };
    }
  },
);

await server.connect(new StdioServerTransport());
