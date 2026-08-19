import { spawn } from "node:child_process";
import { createInterface } from "node:readline";

export interface McpCallOptions {
  timeoutMs?: number;
}

export interface McpCallResult {
  server: string;
  tool: string;
  value: unknown;
}

export type McpInvoker = (
  serverName: string,
  tool: string,
  args: Record<string, unknown>,
  options?: McpCallOptions,
) => Promise<McpCallResult>;

const SERVER_DIRS: Record<string, string> = {
  etsy: "MCP/etsy",
  printify: "MCP/printify",
  storage: "MCP/storage",
  "image-generation": "MCP/image-generation",
  assets: "MCP/assets",
  higgsfield: "MCP/higgsfield",
  market: "MCP/market",
  seo: "MCP/seo",
};

function parseToolResult(message: any): unknown {
  if (message?.error) throw new Error(message.error.message ?? JSON.stringify(message.error));
  const content = message?.result?.content;
  const text = Array.isArray(content) ? content.find((item) => item?.type === "text")?.text : undefined;
  if (typeof text !== "string") return message?.result;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export async function callMcp(
  repoRoot: string,
  serverName: string,
  tool: string,
  args: Record<string, unknown>,
  options: McpCallOptions = {},
): Promise<McpCallResult> {
  const cwd = SERVER_DIRS[serverName];
  if (!cwd) throw new Error(`Unknown MCP server: ${serverName}`);
  const timeoutMs = options.timeoutMs ?? 30_000;
  const child = spawn("npm", ["--prefix", cwd, "start"], {
    cwd: repoRoot,
    env: process.env,
    stdio: ["pipe", "pipe", "pipe"],
  });
  const pending = new Map<number, (message: any) => void>();
  const errors: string[] = [];
  const stdout = createInterface({ input: child.stdout });
  child.stderr.on("data", (chunk) => errors.push(chunk.toString()));
  let nextId = 1;
  const waitFor = (id: number): Promise<any> => new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`${serverName} MCP timed out after ${timeoutMs}ms${errors.length ? `: ${errors.join(" ").trim()}` : ""}`));
    }, timeoutMs);
    pending.set(id, (message) => {
      clearTimeout(timer);
      resolve(message);
    });
  });
  const onLine = (line: string): void => {
    if (!line.trim()) return;
    try {
      const message = JSON.parse(line);
      if (typeof message.id === "number" && pending.has(message.id)) pending.get(message.id)!(message);
    } catch {
      // Ignore non-JSON diagnostics; conforming MCP servers keep stdout JSON-RPC clean.
    }
  };
  stdout.on("line", onLine);
  const send = (message: Record<string, unknown>): void => {
    child.stdin.write(`${JSON.stringify(message)}\n`);
  };
  const request = async (method: string, params: Record<string, unknown>): Promise<any> => {
    const id = nextId++;
    send({ jsonrpc: "2.0", id, method, params });
    return waitFor(id);
  };
  try {
    const init = await request("initialize", {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "etsyos-workflow-engine", version: "0.1.0" },
    });
    if (init.error) throw new Error(init.error.message ?? "MCP initialize failed");
    send({ jsonrpc: "2.0", method: "notifications/initialized", params: {} });
    const response = await request("tools/call", { name: tool, arguments: args });
    return { server: serverName, tool, value: parseToolResult(response) };
  } finally {
    stdout.close();
    child.kill();
  }
}
