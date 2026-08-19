#!/usr/bin/env node
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { callMcp } from "../Niche-To-Draft/mcp.mjs";

const repoRoot = resolve(import.meta.dirname, "../..");
const keywords = (process.env.NICHE_KEYWORDS || process.argv.slice(2).join(",") || "minimalist mug,abstract wall art,cozy sweater")
  .split(",").map((item) => item.trim()).filter(Boolean).slice(0, 50);
const category = process.env.ETSY_CATEGORY || "general";
const scores = [];
for (const keyword of keywords) scores.push(await callMcp(repoRoot, "market", "get_niche_score", { keyword, category }));
scores.sort((a, b) => (b.opportunity ?? 0) - (a.opportunity ?? 0));
const dir = join(repoRoot, "Core/state/market");
await mkdir(dir, { recursive: true });
const output = { generatedAt: new Date().toISOString(), category, keywords, scores };
await writeFile(join(dir, "latest.json"), JSON.stringify(output, null, 2) + "\n");
console.log(JSON.stringify(output, null, 2));
