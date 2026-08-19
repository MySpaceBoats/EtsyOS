#!/usr/bin/env node
// Health-Check routine: spawns each MCP server exactly as .mcp.json does, completes the MCP
// `initialize` handshake, and (for storage) makes one cheap read-only call to prove R2
// connectivity — not just that credentials are present.
//
// A server whose required env vars aren't set is reported SKIPPED, not FAIL: this repo doesn't
// have real secrets configured yet (see INSTALL.md), and health-check shouldn't block CI on a
// step the owner hasn't reached. Only a server whose credentials ARE present but which still
// fails the handshake counts as FAIL (and fails the job).
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const TIMEOUT_MS = 10_000;

const targets = [
  { name: "etsy", cwd: "MCP/etsy", requiredEnv: ["ETSY_CLIENT_ID"] },
  { name: "printify", cwd: "MCP/printify", requiredEnv: ["PRINTIFY_API_KEY"] },
  {
    name: "storage",
    cwd: "MCP/storage",
    requiredEnv: ["R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET"],
    extraCall: { name: "list", arguments: {} },
  },
  {
    name: "market",
    cwd: "MCP/market",
    requiredEnv: [],
    extraCall: { name: "get_niche_score", arguments: { keyword: "health-check", category: "general" } },
  },
  {
    name: "seo",
    cwd: "MCP/seo",
    requiredEnv: [],
    extraCall: { name: "generate_listing_copy", arguments: { productDescription: "health-check product", category: "general" } },
  },
  {
    name: "higgsfield",
    cwd: "MCP/higgsfield",
    requiredEnv: ["HF_API_KEY", "HF_API_SECRET"],
  },
];

function rpc(child, pending, getStderr, msg) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timed out waiting for response to ${msg.method}`)), TIMEOUT_MS);
    const onExit = (code) => {
      clearTimeout(timer);
      reject(new Error(`process exited (code ${code}) before responding to ${msg.method}: ${getStderr().trim()}`));
    };
    child.once("exit", onExit);
    pending.set(msg.id, (m) => {
      clearTimeout(timer);
      child.removeListener("exit", onExit);
      resolve(m);
    });
    child.stdin.write(JSON.stringify(msg) + "\n");
  });
}

async function checkOne(target) {
  const child = spawn("npm", ["--prefix", target.cwd, "start"], {
    cwd: repoRoot,
    env: process.env,
    stdio: ["pipe", "pipe", "pipe"],
  });
  const pending = new Map();
  let buffer = "";
  let stderr = "";
  child.stderr.on("data", (d) => (stderr += d.toString()));
  child.stdout.on("data", (d) => {
    buffer += d.toString();
    let idx;
    while ((idx = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 1);
      let msg;
      try {
        msg = JSON.parse(line);
      } catch {
        continue;
      }
      if (msg?.id !== undefined && pending.has(msg.id)) {
        pending.get(msg.id)(msg);
        pending.delete(msg.id);
      }
    }
  });

  try {
    const init = await rpc(child, pending, () => stderr, {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "health-check", version: "0" } },
    });
    if (init.error) throw new Error(`initialize failed: ${init.error.message}`);

    if (target.extraCall) {
      const res = await rpc(child, pending, () => stderr, {
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: target.extraCall,
      });
      if (res.error) throw new Error(`${target.extraCall.name} failed: ${res.error.message}`);
    }
  } finally {
    child.kill();
  }
}

const results = [];
for (const target of targets) {
  const missing = target.requiredEnv.filter((v) => !process.env[v]);
  if (missing.length > 0) {
    results.push({ name: target.name, status: "SKIPPED", detail: `missing env: ${missing.join(", ")}` });
    continue;
  }
  try {
    await checkOne(target);
    results.push({ name: target.name, status: "OK" });
  } catch (err) {
    results.push({ name: target.name, status: "FAIL", detail: err instanceof Error ? err.message : String(err) });
  }
}

console.log("\nHealth-Check results:");
for (const r of results) {
  console.log(`  ${r.status.padEnd(8)} ${r.name}${r.detail ? `  — ${r.detail}` : ""}`);
}

if (process.env.GITHUB_STEP_SUMMARY) {
  const rows = results.map((r) => `| ${r.name} | ${r.status} | ${r.detail ?? ""} |`).join("\n");
  const summary = `## Health-Check\n\n| Server | Status | Detail |\n|---|---|---|\n${rows}\n`;
  await import("node:fs").then((fs) => fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary));
}

const failed = results.some((r) => r.status === "FAIL");
process.exit(failed ? 1 : 0);
