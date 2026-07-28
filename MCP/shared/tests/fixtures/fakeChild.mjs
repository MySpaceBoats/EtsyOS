import { createInterface } from "node:readline";

createInterface({ input: process.stdin }).on("line", (line) => {
  if (!line.trim()) return;
  const msg = JSON.parse(line);
  let result;
  if (msg.method === "tools/list") {
    result = {
      tools: [
        { name: "read_thing", annotations: { readOnlyHint: true } },
        { name: "write_thing", annotations: {} },
      ],
    };
  } else if (msg.method === "tools/call") {
    result = { content: [{ type: "text", text: `called ${msg.params.name}` }] };
  } else {
    result = {};
  }
  process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: msg.id, result }) + "\n");
});
