import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { runReadOnlyGate } from "../../readonlyGate.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));

runReadOnlyGate({
  command: "node",
  args: [join(__dirname, "fakeChild.mjs")],
  env: process.env,
  isAllowed: (_name, annotations) => annotations?.readOnlyHint === true,
});
