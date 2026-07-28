#!/usr/bin/env node
// Regenerates MCP.md's server table from mcp-registry.yaml (repo root).
//
// mcp-registry.yaml is the single source of truth for MCP status per CONTEXT.md D-08.
// MCP.md's table used to be hand-maintained and drifted from the registry; this script
// regenerates only the table between two markers and leaves every hand-written prose
// section (Contrat commun, Vendored vs squelette, Statut) alone. It validates the
// registry's shape before writing anything, so a malformed or partially-edited registry
// fails loudly with the offending entry named, instead of silently producing a
// half-correct MCP.md.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { load } from "js-yaml";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const registryPath = join(repoRoot, "mcp-registry.yaml");
const mcpMdPath = join(repoRoot, "MCP.md");

const registry = load(readFileSync(registryPath, "utf8"));

const problems = [];
if (typeof registry !== "object" || registry === null) {
  problems.push("registry root is not an object");
} else {
  const categories = registry.categories;
  if (!Array.isArray(categories) || categories.length === 0) {
    problems.push("categories must be a non-empty array");
  }
  const servers = registry.servers;
  if (!Array.isArray(servers) || servers.length === 0) {
    problems.push("servers must be a non-empty array");
  } else {
    servers.forEach((entry, i) => {
      const label = entry?.name || `index ${i}`;
      const requiredFields = ["name", "category", "role_fr", "status", "status_label", "decision"];
      for (const field of requiredFields) {
        if (typeof entry?.[field] !== "string" || entry[field].length === 0) {
          problems.push(`${label}: missing or empty required field "${field}"`);
        }
      }
      if (Array.isArray(categories) && typeof entry?.category === "string" && !categories.includes(entry.category)) {
        problems.push(`${label}: category "${entry.category}" is not a member of top-level categories`);
      }
      if (entry?.status === "evaluated") {
        if (typeof entry?.justification !== "string" || entry.justification.length === 0) {
          problems.push(`${label}: status "evaluated" requires a non-empty justification`);
        }
        if (!entry?.security_gate || typeof entry.security_gate.verdict !== "string" || entry.security_gate.verdict.length === 0) {
          problems.push(`${label}: status "evaluated" requires security_gate.verdict`);
        }
      }
    });
  }
}

if (problems.length > 0) {
  for (const p of problems) console.error(p);
  process.exit(1);
}

const escapePipe = (s) => String(s).replace(/\|/g, "\\|");

const rows = registry.servers.map(
  (s) => `| \`${s.name}\` | ${escapePipe(s.role_fr)} | ${escapePipe(s.status_label)} |`,
);
const table = ["| Serveur | Role | Statut |", "|---|---|---|", ...rows].join("\n");

const mcpMd = readFileSync(mcpMdPath, "utf8");
const beginMarker = "<!-- mcp-registry:begin -->";
const endMarker = "<!-- mcp-registry:end -->";
const beginIdx = mcpMd.indexOf(beginMarker);
const endIdx = mcpMd.indexOf(endMarker);

if (beginIdx === -1) {
  console.error(`missing marker: ${beginMarker}`);
  process.exit(1);
}
if (endIdx === -1) {
  console.error(`missing marker: ${endMarker}`);
  process.exit(1);
}
if (endIdx < beginIdx) {
  console.error(`marker order is wrong: ${endMarker} precedes ${beginMarker}`);
  process.exit(1);
}

const before = mcpMd.slice(0, beginIdx + beginMarker.length);
const after = mcpMd.slice(endIdx);
const spliced = `${before}\n${table}\n${after}`;

if (spliced === mcpMd) {
  console.log(`MCP.md already up to date (${registry.servers.length} servers)`);
} else {
  writeFileSync(mcpMdPath, spliced);
  console.log(`MCP.md regenerated (${registry.servers.length} servers)`);
}
