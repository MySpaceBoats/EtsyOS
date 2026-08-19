#!/usr/bin/env node
import { randomUUID } from "node:crypto";
import { mkdir, appendFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { callMcp } from "./mcp.mjs";

const repoRoot = resolve(import.meta.dirname, "../..");
const niche = process.argv.find((arg) => arg.startsWith("--niche="))?.slice("--niche=".length) || process.env.NICHE_KEYWORD;
const dryRun = process.argv.includes("--dry-run") || process.env.DRY_RUN === "true";
const runId = `n2d_${new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14)}_${randomUUID().slice(0, 8)}`;
const logDir = join(repoRoot, "Core/state/runs");
const logPath = join(logDir, `${runId}.ndjson`);
let printifyProductId = null;

function requireValue(value, name) {
  if (!value) throw new Error(`Missing ${name}`);
  return value;
}
function object(value, label) {
  if (!value || typeof value !== "object") throw new Error(`${label} returned a non-object`);
  return value;
}
function idFrom(value, keys, label) {
  const item = object(value, label);
  for (const key of keys) if (item[key] !== undefined && item[key] !== null && String(item[key])) return String(item[key]);
  throw new Error(`${label} returned no identifier`);
}
async function log(step, status, output = null, error = null) {
  await mkdir(logDir, { recursive: true });
  await appendFile(logPath, JSON.stringify({ runId, at: new Date().toISOString(), step, status, output, error }) + "\n");
  console.log(`[${status}] ${step}${error ? ` — ${error}` : ""}`);
}
async function fail(step, error) {
  await log(step, "failed", null, error instanceof Error ? error.message : String(error));
  if (printifyProductId && !dryRun) {
    try {
      await callMcp(repoRoot, "printify", "delete_product", { productId: printifyProductId });
      await log("printify-compensation", "completed", { printifyProductId });
    } catch (compensationError) {
      await log("printify-compensation", "failed", { printifyProductId }, compensationError);
    }
  }
  throw error instanceof Error ? error : new Error(String(error));
}

async function main() {
  requireValue(niche?.trim(), "NICHE_KEYWORD or --niche=<keyword>");
  if (!dryRun && process.env.ALLOW_WRITES !== "true") {
    throw new Error("Live niche-to-draft requires ALLOW_WRITES=true; use --dry-run for a safe execution.");
  }
  await log("run", "started", { niche, dryRun });

  let market;
  try {
    market = object(await callMcp(repoRoot, "market", "get_niche_score", { keyword: niche }), "market");
    if (![market.demand, market.competition, market.opportunity].every((value) => Number.isFinite(value))) throw new Error("invalid market score");
    await log("market", "completed", market);
  } catch (error) { return fail("market", error); }

  let designUrl = null;
  try {
    if (dryRun) {
      await log("design", "simulated", { prompt: `Print-ready design for ${niche}`, artifact: `planned/${runId}/design.png` });
    } else {
      const design = object(await callMcp(repoRoot, "higgsfield", "generate_image", { prompt: `Print-ready Etsy design for the ${niche} niche. No text, no logos, no watermark.`, aspect_ratio: "1:1" }, 180000), "higgsfield");
      designUrl = requireValue(design.url, "higgsfield.url");
      await log("design", "completed", { url: designUrl, request_id: design.request_id });
    }
  } catch (error) { return fail("design", error); }

  let stagedUrl = null;
  try {
    if (dryRun) {
      await log("storage", "simulated", { key: `products/${runId}/design.png` });
    } else {
      const response = await fetch(designUrl);
      if (!response.ok) throw new Error(`downloaded design returned HTTP ${response.status}`);
      const contentType = response.headers.get("content-type") || "image/png";
      const contentBase64 = Buffer.from(await response.arrayBuffer()).toString("base64");
      const key = `products/${runId}/design.png`;
      await callMcp(repoRoot, "storage", "upload", { key, contentBase64, contentType });
      stagedUrl = await callMcp(repoRoot, "storage", "publicUrl", { key });
      stagedUrl = typeof stagedUrl === "string" ? stagedUrl : object(stagedUrl, "storage.publicUrl").url;
      await log("storage", "completed", { key, url: stagedUrl });
    }
  } catch (error) { return fail("storage", error); }

  try {
    if (dryRun) {
      await log("printify", "simulated", { blueprint: process.env.PRINTIFY_BLUEPRINT_ID || "configured-at-runtime" });
    } else {
      const uploaded = await callMcp(repoRoot, "printify", "upload_image", { fileName: `${runId}.png`, url: stagedUrl });
      const imageId = idFrom(uploaded, ["id", "imageId", "image_id"], "printify.upload_image");
      const created = await callMcp(repoRoot, "printify", "create_product", {
        title: `${niche} collection`,
        description: `Print-on-demand product for the ${niche} niche.`,
        blueprintId: Number(requireValue(process.env.PRINTIFY_BLUEPRINT_ID, "PRINTIFY_BLUEPRINT_ID")),
        printProviderId: Number(requireValue(process.env.PRINTIFY_PROVIDER_ID, "PRINTIFY_PROVIDER_ID")),
        variants: [{ variantId: Number(requireValue(process.env.PRINTIFY_VARIANT_ID, "PRINTIFY_VARIANT_ID")), price: Number(process.env.PRINTIFY_PRICE_CENTS || 2499), isEnabled: true }],
        printAreas: { front: { position: "front", imageId } },
      });
      printifyProductId = idFrom(created, ["id", "productId", "product_id"], "printify.create_product");
      await log("printify", "completed", { printifyProductId });
    }
  } catch (error) { return fail("printify", error); }

  let seo;
  try {
    seo = object(await callMcp(repoRoot, "seo", "generate_listing_copy", {
      productDescription: `Print-on-demand product for the ${niche} niche.`,
      category: process.env.ETSY_CATEGORY || "Mugs",
      keywords: [niche],
      productTitle: `${niche} collection`,
    }), "seo");
    if (typeof seo.title !== "string" || seo.title.length > 140 || !Array.isArray(seo.tags) || seo.tags.length !== 13 || seo.tags.some((tag) => typeof tag !== "string" || tag.length > 20)) throw new Error("SEO output is not Etsy-compliant");
    await log("seo", "completed", seo);
  } catch (error) { return fail("seo", error); }

  try {
    if (dryRun) {
      await log("etsy-draft", "simulated", { title: seo.title, state: "draft" });
    } else {
      const listing = await callMcp(repoRoot, "etsy", "etsy_listing_create", {
        shop_id: requireValue(process.env.ETSY_SHOP_ID, "ETSY_SHOP_ID"),
        quantity: 1,
        title: seo.title,
        description: seo.description,
        price: Number(process.env.ETSY_PRICE || 24.99),
        who_made: "someone_else",
        when_made: "2020_2024",
        taxonomy_id: Number(requireValue(process.env.ETSY_TAXONOMY_ID, "ETSY_TAXONOMY_ID")),
        tags: seo.tags,
        listing_type: "physical",
        should_auto_renew: false,
      });
      const etsyListingId = idFrom(listing, ["listing_id", "listingId", "id"], "etsy_listing_create");
      await log("etsy-draft", "completed", { etsyListingId, state: "draft", printifyProductId });
    }
  } catch (error) { return fail("etsy-draft", error); }

  await log("run", "completed", { runId, printifyProductId, dryRun });
  await writeFile(join(logDir, `${runId}.json`), JSON.stringify({ runId, niche, dryRun, market, seo, printifyProductId }, null, 2) + "\n");
  console.log(JSON.stringify({ runId, niche, dryRun, printifyProductId, logPath }, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
