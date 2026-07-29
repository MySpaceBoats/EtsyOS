import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  HiggsfieldClient,
  HiggsfieldTimeoutError,
  HiggsfieldGenerationError,
  REQUEST_ID_RE,
} from "./higgsfieldClient.ts";

export function buildServer(client: HiggsfieldClient): McpServer {
  const mcp = new McpServer({ name: "@etsyos/higgsfield", version: "0.1.0" });

  mcp.registerTool(
    "generate_image",
    {
      description:
        "Generate a design image via Higgsfield Popcorn Auto (square 1:1, print-safe default). " +
        "Costs Higgsfield credits per call.",
      inputSchema: {
        prompt: z
          .string()
          .min(1)
          .describe("Already-finished prompt string — no prompt engineering happens here"),
        aspect_ratio: z
          .string()
          .default("1:1")
          .describe("Higgsfield aspect ratio string, e.g. '1:1'"),
      },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    async ({ prompt, aspect_ratio }) => {
      try {
        const result = await client.generateImage(prompt, aspect_ratio);
        return { content: [{ type: "text", text: JSON.stringify(result) }] };
      } catch (err) {
        if (err instanceof HiggsfieldTimeoutError || err instanceof HiggsfieldGenerationError) {
          return { content: [{ type: "text", text: err.message }], isError: true };
        }
        throw err;
      }
    }
  );

  mcp.registerTool(
    "get_generation_status",
    {
      description: "Check the status of a prior Higgsfield generation by request_id",
      inputSchema: {
        request_id: z.string().regex(REQUEST_ID_RE),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ request_id }) => {
      const data = await client.getStatus(request_id);
      return { content: [{ type: "text", text: JSON.stringify(data) }] };
    }
  );

  return mcp;
}
