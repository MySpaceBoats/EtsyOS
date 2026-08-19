// Steps 9–11: quality-assurance, validation (human gate), publishing (hard
// gate). These three steps are the safety boundary of EtsyOS: NOTHING can be
// published without passing QA checks AND an explicit human approval recorded
// in the fiche by the Web console. The engine cannot bypass them — publishing
// re-verifies both conditions itself, and dry-run never leaves the machine.

import type { WorkflowStep } from "../engine.ts";
import type { QaCheck, SectionMeta } from "../product-object.ts";
import { listingRelPath, readListingStatus, writeDraftListing } from "../listing-bridge.ts";
import { TRADEMARK_BLOCKLIST } from "./catalog.ts";

function meta(t0: number, source: SectionMeta["source"] = "offline-heuristic"): SectionMeta {
  return { source, generatedAt: new Date().toISOString(), durationMs: Date.now() - t0 };
}

export const qualityAssurance: WorkflowStep = {
  id: "quality-assurance",
  title: "Quality Assurance",
  async run(product, ctx) {
    const t0 = Date.now();
    const { seo, images, mockups, market } = product;
    if (!seo || !images) throw new Error("quality-assurance requires seo + images output");

    const text = `${seo.title} ${seo.description} ${seo.tags.join(" ")}`.toLowerCase();
    const hits = TRADEMARK_BLOCKLIST.filter((t) => text.includes(t));

    const others = (await ctx.state.listProducts()).filter((p) => p.id !== product.id);
    const dupTitle = others.find((p) => p.seo?.title === seo.title || p.title === product.title);

    const design = images.assets.find((a) => a.kind === "design");

    const checks: QaCheck[] = [
      { id: "tags-budget", label: "Tags ≤ 13 (limite Etsy)", passed: seo.tags.length <= 13, detail: `${seo.tags.length}/13 tags` },
      { id: "tag-length", label: "Tags ≤ 20 caractères", passed: seo.tags.every((tg) => tg.length <= 20), detail: seo.tags.filter((tg) => tg.length > 20).join(", ") || "ok" },
      { id: "title-length", label: "Titre ≤ 140 caractères", passed: seo.title.length <= 140, detail: `${seo.title.length}/140` },
      { id: "has-design", label: "Au moins un design", passed: images.assets.length > 0, detail: `${images.assets.length} asset(s)` },
      { id: "has-mockups", label: "Au moins un mockup", passed: (mockups?.assets.length ?? 0) > 0, detail: `${mockups?.assets.length ?? 0} mockup(s)` },
      { id: "resolution", label: "Design ≥ 2000px (print-ready)", passed: !!design && design.width >= 2000 && design.height >= 2000, detail: design ? `${design.width}x${design.height}` : "aucun design" },
      { id: "copyright", label: "Aucune marque protégée (copyright / politique Etsy)", passed: hits.length === 0, detail: hits.length ? `Termes bloqués: ${hits.join(", ")}` : "aucun terme bloqué" },
      { id: "duplicates", label: "Pas de doublon de titre", passed: !dupTitle, detail: dupTitle ? `Doublon avec ${dupTitle.id}` : "unique" },
      { id: "price", label: "Prix > 0", passed: (market?.priceMedian ?? 0) > 0, detail: `${market?.priceMedian ?? 0}€` },
    ];

    const passed = checks.every((c) => c.passed);
    product.qa = { meta: meta(t0), passed, checks };
    ctx.log(`QA ${passed ? "PASSED" : "FAILED"} — ${checks.filter((c) => c.passed).length}/${checks.length} checks ok`);
    return { result: { passed, checks: checks.length, failed: checks.filter((c) => !c.passed).map((c) => c.id) } };
  },
};

// Human validation gate. The engine only READS the fiche status written by the
// Web console. No fiche / not yet decided → the workflow PAUSES and resumes
// after the human clicks. Approved → continue. Rejected/Archived → continue
// with approved:false (publishing will refuse).
export const validation: WorkflowStep = {
  id: "validation",
  title: "Validation humaine",
  async run(product, ctx) {
    const t0 = Date.now();
    let relPath = product.listingPath ?? listingRelPath(product.category, product.slug);
    let status = await readListingStatus(ctx.repoRoot, relPath);

    if (status === null) {
      // Pipeline-born product: write the Draft fiche so it shows up in the
      // validation console, then wait for the human.
      relPath = await writeDraftListing(ctx.repoRoot, product);
      product.listingPath = relPath;
      status = "Draft";
      ctx.log(`Draft fiche written at ${relPath} — awaiting human validation`);
    } else {
      product.listingPath = relPath;
      ctx.log(`Fiche status: ${status}`);
    }

    if (status === "Approved" || status === "PublishRequested" || status === "Published") {
      product.validation = { meta: meta(t0, "human"), fiche_status: status, approved: true, decidedBy: "console" };
      return { result: { fiche_status: status, approved: true } };
    }
    if (status === "Rejected" || status === "Archived") {
      product.validation = { meta: meta(t0, "human"), fiche_status: status, approved: false, decidedBy: "console" };
      return { result: { fiche_status: status, approved: false } };
    }
    // Draft / OnHold / anything else → wait for the human decision.
    return {
      result: { fiche_status: status, approved: false },
      pause: `En attente de validation humaine (fiche ${relPath}, statut ${status})`,
    };
  },
};

function resultObject(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object") return value as Record<string, unknown>;
  throw new Error("MCP returned a non-object result");
}

function firstString(value: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const candidate = value[key];
    if (typeof candidate === "string" && candidate.length > 0) return candidate;
    if (typeof candidate === "number") return String(candidate);
  }
  return null;
}

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing ${name}; live publishing is not configured`);
  return value;
}

export const publishing: WorkflowStep = {
  id: "publishing",
  title: "Publishing",
  async run(product, ctx) {
    const t0 = Date.now();
    const blocked = (reason: string) => {
      product.publication = {
        meta: meta(t0),
        published: false,
        simulated: ctx.dryRun,
        printifyProductId: null,
        etsyListingId: null,
        blockedReason: reason,
      };
      ctx.log(`Publication BLOCKED: ${reason}`);
      return { result: { published: false, blockedReason: reason } };
    };

    // Hard gate — re-verified here regardless of what upstream steps say.
    if (!product.qa?.passed) return blocked("Contrôles QA non passés — publication interdite.");
    if (!product.validation?.approved) return blocked("Validation humaine absente ou refusée — publication interdite.");

    if (ctx.dryRun) {
      product.publication = {
        meta: meta(t0),
        published: false,
        simulated: true,
        printifyProductId: null,
        etsyListingId: null,
        blockedReason: null,
      };
      ctx.log("Dry-run: publication simulée — aurait créé le produit Printify puis le listing Etsy (draft) via les MCP.");
      return { result: { published: false, simulated: true, note: "dry-run — aucun appel Printify/Etsy" } };
    }

    if (!ctx.liveProviders) return blocked("Chemin de publication réel non activé dans la routine contrôlée — relancer avec --live-providers.");
    if (process.env.ALLOW_WRITES !== "true") return blocked("Écritures MCP bloquées — ALLOW_WRITES=true est requis pour cette exécution contrôlée.");
    if (!product.seo || !product.market) return blocked("Données SEO ou marché absentes — publication impossible.");

    let printifyProductId: string | null = null;
    try {
      const design = product.images?.assets.find((asset) => asset.kind === "design" && !asset.simulated);
      if (!design) throw new Error("Aucun design réel disponible pour Printify");
      const imageUrl = design.key.startsWith("http")
        ? design.key
        : `${requiredEnv("R2_PUBLIC_URL_BASE").replace(/\/$/, "")}/${design.key}`;
      const uploaded = resultObject((await ctx.mcp("printify", "upload_image", { fileName: `${product.slug}.png`, url: imageUrl })).value);
      const imageId = firstString(uploaded, ["id", "imageId", "image_id"]);
      if (!imageId) throw new Error("Printify upload_image returned no image id");

      const created = resultObject((await ctx.mcp("printify", "create_product", {
        title: product.seo.title,
        description: product.seo.description,
        blueprintId: Number(requiredEnv("PRINTIFY_BLUEPRINT_ID")),
        printProviderId: Number(requiredEnv("PRINTIFY_PROVIDER_ID")),
        variants: [{ variantId: Number(requiredEnv("PRINTIFY_VARIANT_ID")), price: Math.round(product.market!.priceMedian * 100), isEnabled: true }],
        printAreas: { front: { position: "front", imageId } },
      })).value);
      printifyProductId = firstString(created, ["id", "productId", "product_id"]);
      if (!printifyProductId) throw new Error("Printify create_product returned no product id");

      const etsy = resultObject((await ctx.mcp("etsy", "etsy_listing_create", {
        shop_id: requiredEnv("ETSY_SHOP_ID"),
        quantity: 1,
        title: product.seo.title,
        description: product.seo.description,
        price: product.market!.priceMedian,
        who_made: "someone_else",
        when_made: "2020_2024",
        taxonomy_id: Number(requiredEnv("ETSY_TAXONOMY_ID")),
        tags: product.seo.tags,
        materials: ["ceramic", "print-on-demand"],
        skus: [product.slug.toUpperCase().replace(/-/g, "").slice(0, 12)],
        listing_type: "physical",
        should_auto_renew: false,
      })).value);
      const etsyListingId = firstString(etsy, ["listing_id", "listingId", "id"]);
      if (!etsyListingId) throw new Error("Etsy listing create returned no listing id");
      product.publication = {
        meta: meta(t0, "mcp-etsy"),
        published: false,
        simulated: false,
        printifyProductId,
        etsyListingId,
        blockedReason: null,
      };
      ctx.log(`Created Printify product ${printifyProductId} and Etsy listing draft ${etsyListingId}`);
      return { result: { published: false, simulated: false, printifyProductId, etsyListingId, state: "draft" } };
    } catch (error) {
      if (printifyProductId) {
        try {
          await ctx.mcp("printify", "delete_product", { productId: printifyProductId });
          ctx.log(`Compensation: deleted Printify product ${printifyProductId}`);
        } catch (compensationError) {
          ctx.log(`COMPENSATION_FAILED for Printify product ${printifyProductId}: ${compensationError instanceof Error ? compensationError.message : String(compensationError)}`);
        }
      }
      return blocked(`Publication live échouée: ${error instanceof Error ? error.message : String(error)}`);
    }
  },
};
