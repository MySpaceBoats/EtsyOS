import { test } from "node:test";
import assert from "node:assert/strict";
import { buildOffline, generateListingCopy, TAGS_REQUIRED, TAG_MAX, TITLE_MAX } from "../src/seo.ts";

test("offline listing copy respects Etsy title and tag budgets", async () => {
  const result = await generateListingCopy({
    productDescription: "A calm abstract mountain illustration for a ceramic mug.",
    category: "Mugs",
    keywords: ["mountain mug", "minimalist gift"],
    productTitle: "Minimal Mountain Mug",
  });
  assert.ok(result.title.length <= TITLE_MAX);
  assert.equal(result.tags.length, TAGS_REQUIRED);
  assert.ok(result.tags.every((value) => value.length <= TAG_MAX));
  assert.ok(result.description.length > 0);
});

test("offline generator rejects an empty product description", () => {
  assert.throws(() => buildOffline({ productDescription: "", category: "Mugs" }), /must not be empty/);
});
