import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const entry = join(__dirname, "fixtures", "gateEntry.mjs");

function startGate() {
  const child = spawn("node", ["--experimental-strip-types", entry], { stdio: ["pipe", "pipe", "inherit"] });
  let buffer = "";
  const pending: ((line: string) => void)[] = [];
  child.stdout.on("data", (d) => {
    buffer += d.toString();
    let idx: number;
    while ((idx = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 1);
      pending.shift()?.(line);
    }
  });
  function send(msg: unknown): Promise<any> {
    return new Promise((resolve) => {
      pending.push((line) => resolve(JSON.parse(line)));
      child.stdin.write(JSON.stringify(msg) + "\n");
    });
  }
  return { child, send };
}

test("readonlyGate: forwards a read-only tool call to the child", async () => {
  const { child, send } = startGate();
  await send({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} });
  const res = await send({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "read_thing" } });
  assert.equal(res.result.content[0].text, "called read_thing");
  child.kill();
});

test("readonlyGate: blocks a non-read-only tool call unless ALLOW_WRITES=true", async () => {
  const { child, send } = startGate();
  await send({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} });
  const res = await send({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "write_thing" } });
  assert.ok(!res.result);
  assert.match(res.error.message, /blocked by the read-only gate/);
  child.kill();
});

test("readonlyGate: blocks an unknown tool by default (fail closed)", async () => {
  const { child, send } = startGate();
  const res = await send({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "never_listed" } });
  assert.ok(!res.result);
  assert.match(res.error.message, /blocked by the read-only gate/);
  child.kill();
});
