#!/usr/bin/env node
import { spawn } from "node:child_process";
import { resolve } from "node:path";

const repoRoot = resolve(import.meta.dirname, "../..");
const slug = process.env.PRODUCT_SLUG;
const args = slug ? ["run", "--slug", slug, "--dry-run"] : ["run-all", "--dry-run"];
const child = spawn("npm", ["--prefix", "Core/engine", "run", "pipeline", "--", ...args], { cwd: repoRoot, stdio: "inherit", env: process.env });
child.on("exit", (code) => { process.exitCode = code ?? 1; });
