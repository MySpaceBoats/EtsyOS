import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { R2Client } from "./r2Client.ts";

export function buildServer(client: R2Client): McpServer {
  const mcp = new McpServer({ name: "@etsyos/storage", version: "0.1.0" });

  mcp.registerTool(
    "storage_upload",
    {
      description: "Upload an object to R2 storage (body must be base64-encoded)",
      inputSchema: {
        key: z.string().describe("Object key (path within the bucket)"),
        body_base64: z.string().describe("Base64-encoded object contents"),
        content_type: z.string().optional(),
      },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    async ({ key, body_base64, content_type }) => {
      await client.upload(key, Buffer.from(body_base64, "base64"), content_type);
      return { content: [{ type: "text", text: `Uploaded ${key}` }] };
    }
  );

  mcp.registerTool(
    "storage_download",
    {
      description: "Download an object from R2 storage (returns base64-encoded contents, or null if missing)",
      inputSchema: { key: z.string().describe("Object key") },
      annotations: { readOnlyHint: true },
    },
    async ({ key }) => {
      const bytes = await client.download(key);
      const text = bytes ? Buffer.from(bytes).toString("base64") : "null";
      return { content: [{ type: "text", text }] };
    }
  );

  mcp.registerTool(
    "storage_delete",
    {
      description: "Delete an object from R2 storage",
      inputSchema: { key: z.string().describe("Object key") },
      annotations: { readOnlyHint: false, destructiveHint: true },
    },
    async ({ key }) => {
      await client.delete(key);
      return { content: [{ type: "text", text: `Deleted ${key}` }] };
    }
  );

  mcp.registerTool(
    "storage_list",
    {
      description: "List object keys in R2 storage, optionally filtered by prefix",
      inputSchema: { prefix: z.string().optional().describe("Key prefix filter") },
      annotations: { readOnlyHint: true },
    },
    async ({ prefix }) => {
      const keys = await client.list(prefix);
      return { content: [{ type: "text", text: JSON.stringify(keys, null, 2) }] };
    }
  );

  return mcp;
}
