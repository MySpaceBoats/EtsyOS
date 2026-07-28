import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";

const __dirname = dirname(fileURLToPath(import.meta.url));
const entry = join(__dirname, "..", "src", "run.ts");

function startGate(tokenCachePath: string) {
  const child = spawn("node", ["--experimental-strip-types", entry], {
    env: { ...process.env, ETSY_CLIENT_ID: "smoke-test-client-id", ETSY_TOKEN_CACHE_PATH: tokenCachePath },
    stdio: ["pipe", "pipe", "inherit"],
  });
  let buffer = "";
  const pending = new Map<unknown, (msg: any) => void>();
  child.stdout.on("data", (d) => {
    buffer += d.toString();
    let idx: number;
    while ((idx = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 1);
      let msg: any;
      try {
        msg = JSON.parse(line);
      } catch {
        continue;
      }
      if (msg?.id !== undefined && pending.has(msg.id)) {
        pending.get(msg.id)!(msg);
        pending.delete(msg.id);
      }
    }
  });
  function send(msg: { id: unknown; [k: string]: unknown }): Promise<any> {
    return new Promise((resolve) => {
      pending.set(msg.id, resolve);
      child.stdin.write(JSON.stringify(msg) + "\n");
    });
  }
  return { child, send };
}

function fakeTokenCache(): string {
  const dir = mkdtempSync(join(tmpdir(), "etsyos-gate-"));
  const path = join(dir, "tokens.json");
  writeFileSync(
    path,
    JSON.stringify({ access_token: "12345.fake", refresh_token: "fake-refresh", expires_at: Date.now() + 3600_000 })
  );
  return path;
}

test("etsy read-only gate: blocks etsy_listing_create by default", async () => {
  const tokenCachePath = fakeTokenCache();
  const { child, send } = startGate(tokenCachePath);
  await send({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} });
  const res = await send({
    jsonrpc: "2.0",
    id: 2,
    method: "tools/call",
    params: { name: "etsy_listing_create", arguments: {} },
  });
  assert.ok(!res.result);
  assert.match(res.error.message, /blocked by the read-only gate/);
  child.kill();
  rmSync(join(tokenCachePath, ".."), { recursive: true, force: true });
});

// Forwarding of readOnlyHint tools is covered network-free by MCP/shared/tests/readonlyGate.test.ts
// (fake child server) — an etsy-specific forward test would need to hit the live Etsy API.
