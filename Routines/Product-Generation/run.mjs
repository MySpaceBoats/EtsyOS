#!/usr/bin/env node
import { spawn } from "node:child_process";
import { resolve } from "node:path";

const repoRoot = resolve(import.meta.dirname, "../..");
const args = process.argv.slice(2);
const child = spawn("npm", ["--prefix", "Core/engine", "run", "pipeline", "--", "run-all", "--dry-run", ...args], { cwd: repoRoot, stdio: "inherit", env: process.env });
child.on("exit", (code) => { process.exitCode = code ?? 1; });
