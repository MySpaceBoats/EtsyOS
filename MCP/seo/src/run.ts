import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { generateListingCopy } from "./seo.ts";

const server = new McpServer({ name: "@etsyos/seo", version: "0.1.0" });

server.registerTool(
  "generate_listing_copy",
  {
    description: "Generate Etsy-compliant listing copy from a Printify product description and category.",
    inputSchema: {
      productDescription: z.string().min(1).max(5000),
      category: z.string().min(1).max(120),
      keywords: z.array(z.string().min(1).max(80)).max(30).optional(),
      productTitle: z.string().max(200).optional(),
      tone: z.string().max(80).optional(),
    },
    annotations: { readOnlyHint: true, destructiveHint: false },
  },
  async (input) => {
    try {
      const result = await generateListingCopy(input);
      return { content: [{ type: "text", text: JSON.stringify(result) }] };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { content: [{ type: "text", text: message }], isError: true };
    }
  },
);

await server.connect(new StdioServerTransport());
