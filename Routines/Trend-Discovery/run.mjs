#!/usr/bin/env node
import { spawn } from "node:child_process";
import { resolve } from "node:path";
const repoRoot = resolve(import.meta.dirname, "../..");
const child = spawn("node", ["Routines/Market-Scan/run.mjs"], { cwd: repoRoot, stdio: "inherit", env: { ...process.env, NICHE_KEYWORDS: process.env.NICHE_KEYWORDS || process.env.TREND_KEYWORDS || "minimalist mug,abstract wall art,cozy sweater" } });
child.on("exit", (code) => { process.exitCode = code ?? 1; });
