import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreOffline } from "../src/market.ts";

test("scoreOffline returns a bounded deterministic niche score", () => {
  const first = scoreOffline({ keyword: "minimalist mountain mug", category: "Mugs" });
  const second = scoreOffline({ keyword: "minimalist mountain mug", category: "Mugs" });
  assert.deepEqual(first, second);
  assert.equal(first.source, "offline-heuristic");
  assert.ok(first.demand >= 0 && first.demand <= 100);
  assert.ok(first.competition >= 0 && first.competition <= 100);
  assert.ok(first.opportunity >= 0 && first.opportunity <= 100);
});

test("scoreOffline rejects an empty keyword", () => {
  assert.throws(() => scoreOffline({ keyword: "   " }), /must not be empty/);
});
