import { spawn } from "node:child_process";
import { createInterface } from "node:readline";

const dirs = {
  market: "MCP/market",
  seo: "MCP/seo",
  higgsfield: "MCP/higgsfield",
  storage: "MCP/storage",
  printify: "MCP/printify",
  etsy: "MCP/etsy",
};

export async function callMcp(repoRoot, serverName, tool, args, timeoutMs = 120000) {
  const cwd = dirs[serverName];
  if (!cwd) throw new Error(`Unknown MCP server: ${serverName}`);
  const child = spawn("npm", ["--prefix", cwd, "start"], { cwd: repoRoot, env: process.env, stdio: ["pipe", "pipe", "pipe"] });
  const lines = createInterface({ input: child.stdout });
  const stderr = [];
  child.stderr.on("data", (chunk) => stderr.push(chunk.toString()));
  let nextId = 1;
  const pending = new Map();
  const wait = (id) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`${serverName}.${tool} timed out after ${timeoutMs}ms${stderr.length ? `: ${stderr.join(" ").trim()}` : ""}`));
    }, timeoutMs);
    pending.set(id, (message) => { clearTimeout(timer); resolve(message); });
  });
  lines.on("line", (line) => {
    try {
      const message = JSON.parse(line);
      if (typeof message.id === "number" && pending.has(message.id)) pending.get(message.id)(message);
    } catch {
      // stdout diagnostics are ignored; MCP JSON-RPC responses are still handled.
    }
  });
  const send = (message) => child.stdin.write(`${JSON.stringify(message)}\n`);
  const request = async (method, params) => {
    const id = nextId++;
    send({ jsonrpc: "2.0", id, method, params });
    return wait(id);
  };
  try {
    const init = await request("initialize", {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "niche-to-draft", version: "0.1.0" },
    });
    if (init.error) throw new Error(init.error.message ?? "MCP initialize failed");
    send({ jsonrpc: "2.0", method: "notifications/initialized", params: {} });
    const response = await request("tools/call", { name: tool, arguments: args });
    if (response.error) throw new Error(response.error.message ?? JSON.stringify(response.error));
    const content = response.result?.content;
    const text = Array.isArray(content) ? content.find((item) => item?.type === "text")?.text : undefined;
    if (response.result?.isError) throw new Error(typeof text === "string" ? text : "MCP tool returned an error");
    if (typeof text !== "string") return response.result;
    try { return JSON.parse(text); } catch { return text; }
  } finally {
    lines.close();
    child.kill();
  }
}
