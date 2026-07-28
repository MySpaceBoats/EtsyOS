# Feature Research

**Domain:** Automated niche-to-draft-listing pipeline (print-on-demand, Etsy)
**Researched:** 2026-07-29
**Confidence:** MEDIUM — market (selloracle-mcp) and seo (seerxo) tool surfaces confirmed from repo READMEs (HIGH within that); higgsfield tool surface confirmed via secondary sources (official docs page returned 401, unauthenticated) (MEDIUM); Printify image/mockup handoff confirmed via existing TSavo/printify-mcp docs (HIGH)

> Supersedes the v1.0 ecosystem-wide MCP-coverage version of this file (2026-07-22, 6-category, ~50-service audit). That research fed the registry/audit milestone; this version answers v1.1's specific question — how do market/design/product/SEO/draft stages chain together — and is scoped to the four MCPs this milestone touches (`market`, `higgsfield`, `printify`, `seo`) plus the already-adopted `etsy`/`storage`.

## Feature Landscape

### Table Stakes (Users Expect These)

Features the loop is broken without — this is a 5-stage chain (niche input → market → higgsfield → Printify → seo → Etsy draft), and each stage is a hard dependency for the next.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Niche-score lookup (`get_niche_score` / `get_niche_report`) | The loop starts with a niche string ("minimalist wedding invitation") and needs a go/no-go signal before spending design-generation credits | LOW | `market` MCP call, single keyword in, Blue Ocean 0–100 score + demand/saturation/concentration/freshness signals + avg price + `dataAsOf` out. Deterministic single round-trip. |
| Design/mockup image generation from niche+product brief | The loop can't reach Printify without an actual image asset; this is the single most expensive/slowest stage | MEDIUM-HIGH | `higgsfield.generate_image` is async: submit prompt → poll `get_generation_status` → resolve output URL. Requires the workflow engine to handle polling/timeout, not a single request/response like market or seo. |
| Design asset staging before Printify upload | Higgsfield returns a hosted result URL or base64; Printify's `upload_image` needs one of exactly two shapes (public URL ≤ size limit, or base64 ≤10MB) | LOW-MEDIUM | This is the R2/`storage` MCP's job (already adopted) — persist the Higgsfield output to R2, then either pass the R2 public URL or re-fetch+base64 it into Printify. Skipping this step and passing Higgsfield's own URL directly is fragile (ephemeral hosting, auth-walled URLs). |
| Printify product creation from uploaded image | Printify needs an `image_id` (from its Media Library), not a raw URL/blob, to build print areas on a blueprint/variant | MEDIUM | Two-call sequence on the existing `printify` MCP: `upload_image` (URL or base64) → returns `image_id` → `create_product` referencing blueprint_id + print_provider_id + variants + print_areas[].placeholders[].images[].id = that `image_id`. This MCP already exists (CRUD complete) — the loop only adds the "designed-image-in" precondition, no new Printify capability. |
| SEO listing copy generation (`seerxo generate`) | Etsy listings without a compliant title/tags/description don't get indexed by Etsy search — this is the artifact the whole loop exists to produce | LOW | Single call: `product description \| category` in → SEO title (≤140 chars), exactly 13 tags (≤20 chars each, deduped, lowercase), hook-first description, attributes, A/B title variants out. Etsy's structural constraints (13 tags, 140-char title) are enforced by seerxo itself — the loop doesn't need to re-validate them, but should treat a `seerxo` response that returns fewer than 13 tags or is missing a title as a hard failure, not a partial success. |
| Etsy draft-listing creation | The loop's terminal artifact per this milestone's scope boundary (stops before publish) | LOW | Existing `etsy` MCP `etsy_listing_create` call, called with `state=draft` — title/tags/description from seerxo, and the Printify-created product/variant reference. This is the one stage with zero new MCP work; it's pure wiring of an already-CRUD-complete tool. |
| Niche → Printify blueprint/category mapping | `market`'s niche score and `seerxo`'s SEO copy are keyword/text-shaped; Printify needs a concrete blueprint_id + print_provider_id + variant list — nothing in the chain supplies this mapping automatically | MEDIUM | This is a gap between stages, not a tool capability — none of the four MCPs owns "which physical product blueprint does this niche map to." Needs either a fixed default blueprint per milestone (simplest) or a lookup table; do not assume `market` or `higgsfield` infers this. |
| End-to-end error/short-circuit handling per stage | A single MCP call failing partway (e.g., higgsfield job times out, or seerxo returns <13 tags) shouldn't silently produce a broken Etsy draft | MEDIUM | Each handoff is a hard sequential dependency (see Feature Dependencies below) — the workflow engine needs a stop-and-report behavior at each stage boundary, not just at the end. |

### Differentiators (Competitive Advantage)

Not required for the loop to function this milestone, but meaningfully improve output quality — defer unless trivial to add opportunistically.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| `find_blue_ocean` niche discovery (vs. single-keyword scoring) | Surfaces underserved niches proactively instead of requiring a human to already have a candidate keyword | LOW | Same `market` MCP, different tool — trivial to wire once `get_niche_score` works, but changes the loop's trigger from "human supplies niche" to "system proposes niches," which is a bigger workflow-design decision than this milestone's scope implies (niche input is still manual per PROJECT.md's stated loop). |
| Higgsfield `create_character` (Soul ID) for visual consistency across a product line | Keeps a recurring motif/character visually consistent across multiple designs in the same niche/collection | MEDIUM | Valuable once multiple products per niche are being generated (a "collection"), which is explicitly a later VISION.md loop stage, not this milestone's single niche→draft slice. |
| `seerxo analyze`/`optimize` on existing listings | Retrofits SEO improvements onto already-published listings | LOW | Useful for the *existing* Etsy shop's current listings, but out of this milestone's scope (only new draft creation is in scope, not existing-listing optimization). |
| `market get_top_shops` / `get_best_sellers` competitive context in the niche report | Gives the design-generation prompt richer grounding ("what's already winning in this niche") before calling higgsfield | LOW-MEDIUM | Cheap to add to the market-stage call and could measurably improve the higgsfield prompt's quality, but adds another response shape the workflow engine must parse — treat as a fast-follow, not core-path. |
| `market profit_calculator` for margin-aware niche filtering | Filters out niches that pass Blue Ocean scoring but are unprofitable after Etsy fees + Printify base cost | MEDIUM | Real value, but requires Printify base-cost data merged with Etsy fee data — a second cross-MCP join beyond this milestone's single-pass loop. Good v1.2 candidate. |

### Anti-Features (Commonly Requested, Often Problematic)

| Feature | Why Requested | Why Problematic | Alternative |
|---------|----------------|-------------------|-------------|
| Auto-publish the Etsy draft immediately after seo stage | "Why stop at draft, just ship it" | Explicitly out of scope this milestone (VISION.md loop stage 7+); no QA/review gate exists yet between generated-design and public listing — publishing unreviewed AI-generated print-on-demand designs risks copyright/trademark and Etsy policy violations | Stop at `state=draft`; QA/publish is a deliberately later milestone per PROJECT.md's Out of Scope |
| Re-scraping Etsy search results directly instead of using `market`/`seo` MCPs | "More control, no per-call credit cost" | Both selloracle-mcp and any Etsy-scraping approach carry Etsy ToS risk; the registry already rejected a Google-Trends-self-scraping candidate for exactly this reason (`purahmanian/google-trends-mcp`) | Use the audited, credit-metered `market`/`seo` MCPs as chosen in `mcp-registry.yaml` |
| Building a proprietary in-house design-generation service instead of using higgsfield | Avoids the still-unresolved headless-auth blocker | Resolving higgsfield's auth is explicitly in this milestone's scope; building a proprietary image-gen service duplicates 30+ models' worth of capability and violates the "prefer existing MCP" governing principle | Fix higgsfield's headless/service-account auth as scoped; don't route around it |
| Passing Higgsfield's raw generation URL straight to Printify's `upload_image` without staging through `storage`/R2 | Looks like it saves a hop | Higgsfield-hosted URLs are not guaranteed stable/public/long-lived, and large model outputs (e.g., high-res Flux) can exceed Printify's base64 inline-upload limits, causing silent upload failures | Always stage the generated asset in the already-adopted R2 `storage` MCP first, then hand Printify either the R2 public URL or a base64 read from R2 |
| Skipping the blueprint/category mapping step and letting Printify "guess" a default product type | Feels like one less config surface | Printify has no niche-inference feature; `create_product` requires an explicit blueprint_id/print_provider_id/variant list, and guessing wrong produces a product no customer can order (wrong sizing, wrong print area) | Define an explicit, even if hardcoded, niche→blueprint default for this milestone; treat "smart" blueprint selection as future work |

## Feature Dependencies

```
niche input (keyword string, human-supplied)
    └──requires──> market: get_niche_score / get_niche_report
                       └──feeds──> higgsfield: generate_image (prompt built from niche + product brief)
                                       └──requires──> higgsfield: get_generation_status (poll until resolved)
                                                          └──feeds──> storage (R2): persist generated asset
                                                                         └──requires──> printify: upload_image (URL or base64 of staged asset)
                                                                                            └──returns──> image_id
                                                                                                             └──requires──> printify: create_product
                                                                                                                                (blueprint_id + print_provider_id + variants + print_areas referencing image_id)
                                                                                                                                    └──feeds──> seo: seerxo generate
                                                                                                                                                   (product description | category in;
                                                                                                                                                    title/13 tags/description out)
                                                                                                                                                       └──feeds──> etsy: etsy_listing_create (state=draft)

niche → Printify blueprint/category mapping ──enhances──> printify: create_product
    (missing from all four MCPs; must be supplied by the workflow engine, not inferred)

market: find_blue_ocean ──enhances──> niche input
    (alternate entry point — proposes niches instead of requiring one; NOT this milestone's trigger)

seerxo: analyze / optimize ──conflicts with scope──> this milestone
    (operates on existing listings, not new-draft generation; explicitly deferred)
```

### Dependency Notes

- **higgsfield generation requires async polling, unlike market/seo:** `market` and `seerxo` are single-call request/response; `higgsfield.generate_image` returns a job reference that must be polled via `get_generation_status` until it resolves to a usable image URL. This is the one stage in the chain that isn't a simple synchronous MCP call — the Workflow Engine needs timeout/retry handling here specifically, not uniformly across all four MCPs.
- **Printify requires a staged, MCP-agnostic asset, not a live design-tool URL:** the R2 `storage` MCP (already adopted, "assets" domain deferred but storage itself is built) sits between higgsfield and Printify as a mandatory buffer, converting an ephemeral generation-service URL into a stable asset the `upload_image` tool can consume by URL or base64.
- **seo stage depends on Printify's product framing, not on market's niche score directly:** `seerxo generate`'s input is `product description | category` — this should be composed from the Printify product just created (blueprint/variant/category), optionally enriched with the market niche keyword, not fed the raw market MCP response.
- **The niche → blueprint/category mapping is a workflow-engine responsibility, not an MCP capability:** none of market, higgsfield, printify, or seo owns this translation. It must exist as explicit logic (even a hardcoded default per milestone) or the Printify `create_product` call has no valid blueprint_id to call with.
- **`find_blue_ocean` and `seerxo analyze/optimize` are both valid alternate entry points that conflict with this milestone's defined trigger (single human-supplied niche → new draft):** wiring them in would silently change the loop's shape from what PROJECT.md scoped. Track as v1.2+ candidates, not incidental additions during this milestone.

## MVP Definition

### Launch With (v1.1 — this milestone)

Minimum viable slice: one niche in, one Etsy draft out, using each MCP's single simplest tool per stage.

- [ ] `market.get_niche_score` (or `get_niche_report`) — single niche keyword scored before proceeding
- [ ] `higgsfield.generate_image` + `get_generation_status` polling — one image per product, no character/Soul-ID consistency
- [ ] R2 asset staging (existing `storage` MCP) — generated image persisted before Printify sees it
- [ ] `printify.upload_image` → `printify.create_product` — using a fixed/default blueprint per milestone (niche→blueprint mapping hardcoded, not dynamic)
- [ ] `seerxo generate` — title, 13 tags, description, hard-fail if seerxo returns anything short of the full compliant set
- [ ] `etsy_listing_create` with `state=draft` — terminal artifact, no publish

### Add After Validation (v1.2+)

- [ ] `market.find_blue_ocean` as an alternate/additional niche-discovery entry point — once the single-niche loop is proven end to end
- [ ] `market.get_top_shops`/`get_best_sellers` enrichment feeding the higgsfield prompt — once basic generation quality is validated as acceptable
- [ ] Dynamic niche→blueprint/category mapping (replacing the hardcoded v1.1 default) — once more than one product category is actually needed
- [ ] `market.profit_calculator` margin gate before design generation — once cost-per-generation is well understood

### Future Consideration (v2+ — later VISION.md loop stages, explicitly out of this milestone)

- [ ] QA/quality-control gate on generated designs before draft→publish (`quality` MCP, currently deferred/not-yet-audited)
- [ ] Publish automation (turning the draft into a live listing)
- [ ] Daily analytics tracking (`analytics` MCP, build-in-house per registry)
- [ ] Continuous learning loop feeding niche selection back from analytics
- [ ] `higgsfield.create_character` (Soul ID) for multi-product collection consistency
- [ ] `seerxo analyze`/`optimize` retrofits on already-published listings

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| `market.get_niche_score` niche gate | HIGH | LOW | P1 |
| `higgsfield.generate_image` + polling | HIGH | MEDIUM | P1 |
| R2 asset staging before Printify | HIGH | LOW | P1 |
| `printify.upload_image`/`create_product` wiring | HIGH | MEDIUM | P1 |
| Hardcoded niche→blueprint default | HIGH | LOW | P1 |
| `seerxo generate` listing copy | HIGH | LOW | P1 |
| `etsy_listing_create` draft | HIGH | LOW | P1 |
| Per-stage failure short-circuiting | MEDIUM | MEDIUM | P1 |
| `find_blue_ocean` niche discovery | MEDIUM | LOW | P2 |
| `get_top_shops`/`get_best_sellers` prompt enrichment | MEDIUM | LOW-MEDIUM | P2 |
| Dynamic blueprint mapping | MEDIUM | MEDIUM | P2 |
| `profit_calculator` margin gate | MEDIUM | MEDIUM | P2 |
| `create_character`/Soul ID consistency | LOW (this milestone) | MEDIUM | P3 |
| `seerxo analyze`/`optimize` on existing listings | LOW (this milestone) | LOW | P3 |
| QA/publish/analytics/learning stages | N/A — later milestones | HIGH | P3 |

**Priority key:**
- P1: Must have for this milestone's niche→draft loop
- P2: Should have, add once the P1 loop is validated end to end
- P3: Explicitly out of scope this milestone (later VISION.md loop stages or non-core enrichments)

## Pipeline Stage Handoff Contracts

Not a competitor comparison (each domain has one chosen candidate per `mcp-registry.yaml`) — this documents what actually crosses each MCP boundary, since that's the thing most likely to break during integration.

| Handoff | Producer → Consumer | What crosses the boundary | Failure mode to guard against |
|---------|---------------------|-----------------------------|-------------------------------|
| Niche input → market | Human → `market` MCP | A single keyword/phrase string (e.g. `"minimalist wedding invitation"`) | Multi-word phrases with typos/ambiguity produce low-confidence scores; no input validation exists upstream — the workflow engine should treat this as free text, not a controlled vocabulary |
| market → higgsfield | `market` MCP → `higgsfield` MCP | Niche score/report (Blue Ocean 0–100, demand/saturation/price signals) used to build a *text prompt* for image generation — not passed as structured data, higgsfield has no niche-aware input | Prompt-construction is 100% workflow-engine logic; a bad prompt produces an off-niche or generic image with no error signal from higgsfield itself |
| higgsfield → storage (R2) | `higgsfield` MCP → `storage` MCP (existing) | Generation job result (image URL after `get_generation_status` resolves, or base64) | Polling must have a timeout; a job that never resolves must not hang the loop indefinitely |
| storage (R2) → printify | `storage` MCP → `printify` MCP (existing) | A stable public URL (preferred) or base64 blob (≤10MB) of the staged asset | Large Flux/high-res outputs can exceed the 10MB base64 ceiling — prefer URL-based upload when the asset is large |
| printify → printify (internal) | `upload_image` → `create_product` | `image_id` returned by upload, referenced inside `print_areas[].placeholders[].images[].id` alongside blueprint_id/print_provider_id/variants | Missing/wrong blueprint_id or variant list produces a product with no valid print area — this is where the undefined niche→blueprint mapping bites hardest |
| printify → seo | `printify` MCP (existing) → `seerxo` (new) | Product description + category, composed by the workflow engine from the just-created Printify product (not raw market data) | seerxo's input format is `description \| category` — passing raw niche keyword instead of an actual product description under-informs the generator |
| seo → etsy draft | `seerxo` → `etsy` MCP (existing) | Title (≤140 chars), exactly 13 tags, description, attributes — mapped directly onto `etsy_listing_create` fields, `state=draft` | A `seerxo` response with fewer than 13 tags or a missing title must hard-fail the stage, not create a malformed/incomplete draft |

## Sources

- [SellOracle MCP (market candidate)](https://github.com/simonlin1212/selloracle-mcp) — tool list (`get_niche_score`, `get_niche_report`, `find_blue_ocean`, `search_keywords`, `get_best_sellers`, `get_top_shops`, `profit_calculator`, `ai_reply_writer`), input/output shapes, credit costs — HIGH confidence, primary source
- [Seerxo MCP (seo candidate)](https://github.com/semihbugrasezer/seerxo) — tool list (`generate`, `analyze`/`audit`, `optimize`, `keywords`), Etsy-compliance enforcement (140-char title, exactly 13 tags), auth model — HIGH confidence, primary source
- [Higgsfield MCP official page](https://higgsfield.ai/mcp) and secondary write-ups (jfikrat/higgsfield-mcp GitHub, FrankX, Loadout, TECHSY, MCP.Directory) — tool list (`generate_image`, `generate_video`, `create_character`, `get_generation_status`, `list_characters`), async job model — MEDIUM confidence; official docs endpoint (`mcp.higgsfield.ai/mcp`) returned HTTP 401 unauthenticated, so this is triangulated from secondary sources, not the primary spec
- [TSavo/printify-mcp README](https://github.com/TSavo/printify-mcp/blob/main/README.md) — `upload_image` (URL or base64, 10MB base64 ceiling), Media Library `image_id` flow into `create_product`/print areas — HIGH confidence, primary source, matches existing `.planning/codebase/INTEGRATIONS.md` entry for the already-adopted `printify` MCP
- `/Users/redasebbani/Documents/Obsidian/EtsyOS/mcp-registry.yaml` — existing project audit decisions for `market`, `seo`, `higgsfield`, `etsy`, `printify` (install preconditions, security gate verdicts, rejected alternatives) — primary internal source
- `/Users/redasebbani/Documents/Obsidian/EtsyOS/.planning/PROJECT.md` — milestone scope, VISION.md loop reference, out-of-scope boundary — primary internal source
- `/Users/redasebbani/Documents/Obsidian/EtsyOS/.planning/codebase/INTEGRATIONS.md` — existing etsy/printify/higgsfield auth and integration status — primary internal source

---
*Feature research for: Automated niche-to-draft-listing pipeline (print-on-demand, Etsy)*
*Researched: 2026-07-29*
