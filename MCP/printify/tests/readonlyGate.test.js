import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const entry = join(__dirname, "..", "src", "run.ts");

function startGate() {
  const child = spawn("node", ["--experimental-strip-types", entry], {
    env: { ...process.env, PRINTIFY_API_KEY: "smoke-test-dummy-key" },
    stdio: ["pipe", "pipe", "inherit"],
  });
  let buffer = "";
  // ponytail: printify-mcp writes a plain-text startup banner to stdout before any JSON-RPC —
  // match responses by id, not line order, so that extra non-JSON line doesn't derail correlation.
  const pending = new Map();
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
  function send(msg) {
    return new Promise((resolve) => {
      pending.set(msg.id, resolve);
      child.stdin.write(JSON.stringify(msg) + "\n");
    });
  }
  return { child, send };
}

test("printify read-only gate: blocks create_product by default", async () => {
  const { child, send } = startGate();
  await send({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "test", version: "0" } },
  });
  const res = await send({
    jsonrpc: "2.0",
    id: 2,
    method: "tools/call",
    params: { name: "create_product", arguments: {} },
  });
  assert.ok(!res.result);
  assert.match(res.error.message, /blocked by the read-only gate/);
  child.kill();
});
