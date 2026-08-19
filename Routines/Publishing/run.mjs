#!/usr/bin/env node
import { spawn } from "node:child_process";
import { resolve } from "node:path";

const repoRoot = resolve(import.meta.dirname, "../..");
const niche = process.env.NICHE_KEYWORD || process.argv.find((arg) => arg.startsWith("--niche="));
if (!niche) {
  console.error("NICHE_KEYWORD or --niche=<keyword> is required");
  process.exit(2);
}
const child = spawn("node", ["Routines/Niche-To-Draft/run.mjs", niche.startsWith("--niche=") ? niche : `--niche=${niche}`, ...(process.env.ALLOW_WRITES === "true" ? [] : ["--dry-run"])], { cwd: repoRoot, stdio: "inherit", env: process.env });
child.on("exit", (code) => { process.exitCode = code ?? 1; });
