# Phase 1: MCP Registry & Systematic Audit - Research

**Researched:** 2026-07-28
**Domain:** MCP ecosystem discovery/cataloguing (docs-only phase — no code execution)
**Confidence:** MEDIUM

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Domain prioritization**
- D-01: Full audit now: `market`, `seo`, `assets`, `analytics` — these gate the market→collection→listing loop VISION.md prioritizes as the next milestone after this phase.
- D-02: Placeholder-only for now: `competitor`, `pricing`, `quality`, `knowledge`, `experiments`, `notifications`, `publishing`, `higgsfield`. Registry entry states "not yet audited — deferred, revisit when this domain is scheduled," not a rejection or a rushed decision.
- D-03 (requirement impact): This narrows REQUIREMENTS.md's `AUDIT-02` literal wording ("every one of the 12... has a written decision"). The planner/executor should treat AUDIT-02 as satisfied by: full decisions for the 4 critical domains + explicit "deferred, not yet audited" placeholder entries for the other 8 — not by rushing shallow decisions on all 12. REQUIREMENTS.md should be updated during planning to reflect this narrowed scope explicitly.

**Audit depth per domain**
- D-04: Time-boxed, best-candidate search per critical domain: check GitHub + MCP Registry + one general web search first; stop once 1-3 credible candidates are found (or confirm none exist). Only fall through to the remaining sources (Smithery, Glama, Awesome MCP, MCP Marketplace) if the first two don't surface a clear candidate or a clear "nothing exists" signal.

**Security hard-gate criteria**
- D-05: Concrete auto-reject checklist (any ONE of these triggers a hard reject, independent of maturity/community score):
  1. No OSS license
  2. No commits in 12+ months (abandoned)
  3. Requires filesystem/shell access broader than its stated domain
  4. Closed-source or obfuscated — no way to audit what network calls it makes
  5. Known unpatched CVE
- D-06: Anything not on this checklist is a scored factor (maturity/docs/tests/maintenance/community/performance/compatibility), not an auto-reject.

**Registry format & location**
- D-07: `mcp-registry.yaml` lives at the repo root (not `.planning/`) — operational artifact.
- D-08: `MCP.md`'s existing hand-written table becomes generated from `mcp-registry.yaml`, not a second manually-maintained source. Add a note at top of `MCP.md` stating it's derived from the registry.

### Claude's Discretion
- Exact YAML schema fields for `mcp-registry.yaml` (beyond what REQUIREMENTS.md `REG-01` and `AUDIT-02`/`AUDIT-03` already specify: maturity/compat/status metadata, per-domain decision + justification, rejected-alternatives list for fragmented domains).
- Whether `MCP.md`'s regeneration is a one-time manual sync during this phase or a small script.

### Deferred Ideas (OUT OF SCOPE)
- Full audit of the remaining 8 domains + higgsfield — explicitly deferred to whenever each domain is scheduled for building.
- MCP Manager UI, Adapter Layer, weekly maintenance automation — already captured as Backlog Phase 999.1-999.3 in ROADMAP.md.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| AUDIT-01 | Systematic audit of public MCPs (GitHub, MCP Registry, Smithery, Glama, Awesome MCP, MCP Marketplace) across 6 categories | GitHub + official MCP Registry (`registry.modelcontextprotocol.io`) covered every critical domain per D-04's time-box; found credible candidates on first two sources for 3 of 4 domains, confirming D-04's "stop early" heuristic works. See `## Domain Findings`. Category mapping proposal in `## Architecture Patterns`. |
| AUDIT-02 | Scoring model (maturity, docs, tests, maintenance, community, security, performance, compatibility) driving install/ignore/build-in-house, security as hard gate | D-05 checklist applied against every candidate found (see per-domain tables); one candidate (`image-worker-mcp`) hard-rejected under D-05 rule #2 (12+ months no commits) — concrete worked example for the planner's rubric. |
| AUDIT-03 | Challenge assumption that undeveloped domains default to proprietary — audit against OSS alternatives first | For `market`/`seo`, real OSS/hosted-free candidates exist and are recommended over building proprietary. For `assets`/`analytics`, the OSS search came up empty/unsuitable — build-in-house is justified by absence of evidence, not assumed by default. This satisfies AUDIT-03's "audit first" requirement even where the answer is still "build." |
| REG-01 | `mcp-registry.yaml` cataloguing every MCP used or evaluated, with maturity/compat/status metadata | Schema informed by the real `server.json` (official MCP Registry) and `smithery.yaml` conventions — see `## Standard Stack` and `## Code Examples`. |
</phase_requirements>

## Summary

This is a documentation/cataloguing phase, not a code-building phase — the only artifacts are `mcp-registry.yaml` (repo root) and a regenerated `MCP.md`. Research therefore focused on two things: (1) what real MCP candidates exist for the four next-milestone-critical domains (`market`, `seo`, `assets`, `analytics`), and (2) what schema conventions the actual MCP ecosystem (official MCP Registry, Smithery) uses, so `mcp-registry.yaml` isn't invented from scratch.

Findings differ sharply by domain. **`market`** and **`seo`** have real, Etsy-native candidates discoverable directly through the official MCP Registry search API (`registry.modelcontextprotocol.io`) — `com.selloracle/etsy-data` (Etsy niche/demand scores) and `io.github.comil27/etsy-tags-mcp` / `semihbugrasezer/seerxo` (Etsy tag/title/description generation) — validating D-04's "GitHub + MCP Registry + one web search" time-box as sufficient; none of these are large, all are single-digit-to-low-double-digit-star, hosted/remote or very recently published, so every one needs a `checkpoint:human-verify` before any install decision is executed, not a simple "adopt." **`assets`** and **`analytics`** turned up no suitable domain-native candidate: the closest asset-management match (`image-worker-mcp`) fails the D-05 hard security gate outright (no commits in over 12 months), and the closest analytics matches are either a SaaS product with no MCP at all (name collision: `mcpanalytics.ai`) or generic web/Shopify/GA4 analytics tools that don't fit Etsy's actual data surface. Etsy API v3 itself is documented as **not exposing daily views/visits/favorites** (only lifetime listing views) — a hard ceiling independent of which MCP is chosen, worth stating explicitly in the registry's `analytics` decision so expectations for any build-in-house work are set honestly.

**Primary recommendation:** Adopt the official MCP Registry's `server.json` field set (name, description, version, repository, packages/remotes, environmentVariables) as the base schema for each `mcp-registry.yaml` entry, extended with EtsyOS-specific fields (`domain`, `category`, `decision`, `justification`, `security_gate`, `rejected_alternatives`). For `market` and `seo`, recommend the Etsy-native candidates with `checkpoint:human-verify` gates (all are small/new). For `assets` and `analytics`, recommend build-in-house — extend the already-built `MCP/storage` (assets) and combine `etsy` + `printify` MCP data (analytics) — since no OSS candidate clears both "exists" and "fits" bars.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| MCP candidate discovery/audit | N/A — documentation | — | This phase produces no runtime code; output is a static YAML catalog + regenerated markdown. |
| Registry schema definition | MCP Layer (design-time artifact) | — | `mcp-registry.yaml` describes MCP-tier integrations; consumed later by Adapter Layer (Backlog 999.1), not by this phase. |
| Security hard-gate application | MCP Layer (design-time) | — | D-05 checklist is evaluated per-candidate during audit; it is a documentation judgment, not runtime enforcement (no code ships this phase). |
| Etsy niche/market data (if `market` MCP adopted) | MCP Layer | Business Services (consumes it) | A `market` MCP, once installed (Backlog 999.1), would sit alongside `etsy`/`printify` as an external-data adapter — never called directly by agents per `ADAPT-01` (deferred). |
| SEO tag/title generation (if `seo` MCP adopted) | MCP Layer | Business Services | Same tier as above; listing-creation business logic (Quality-Agent, Publishing) would call it through the future Adapter Layer, not this phase. |
| Generated-asset lifecycle (`assets`) | MCP Layer | Storage (R2) | Extends the already-built `MCP/storage` (R2 client) rather than introducing a second storage/DAM vendor — keeps one storage tier of truth. |
| Performance metrics aggregation (`analytics`) | MCP Layer | — | Would read from `etsy` + `printify` MCP tool outputs (both already MCP-tier); no separate data-fetch tier needed since data originates from already-adopted MCPs. |

## Domain Findings — Candidate MCPs

> D-04 time-box applied per domain: GitHub + official MCP Registry (`registry.modelcontextprotocol.io/v0/servers?search=...`) + one general web search, in that order; fell through to no further sources (Smithery/Glama/Awesome MCP/MCP Marketplace) for any of the four domains because each produced either a clear candidate set or a clear "nothing fits" signal within the first two sources.

### market — Etsy niche/trend/search analysis

| Candidate | Source | License | Repo age / last push | Stars | Auth model | D-05 verdict |
|-----------|--------|---------|----------------------|-------|------------|--------------|
| `com.selloracle/etsy-data` (`github.com/simonlin1212/selloracle-mcp`) | Official MCP Registry `[VERIFIED: MCP Registry API]` | MIT `[VERIFIED: GitHub API]` | created 2026-06-10, pushed 2026-07-26 `[VERIFIED: GitHub API]` | 3 `[VERIFIED: GitHub API]` | Remote (streamable-http), free-tier Bearer API key | Passes — OSS, active, source-auditable, no elevated FS/shell access, no known CVE |
| `ai.trendsmcp/*` family / `trendsmcp-ai/Trends-MCP` (GitHub) | GitHub + MCP Registry `[VERIFIED: GitHub API]` | MIT | created 2026-03-21, pushed 2026-07-27 | 34 | Remote, free-tier Bearer key (per-source sub-servers, e.g. `ai.trendsmcp/amazon`) | Passes — active, OSS client, calls documented `trendsmcp.ai` API only |
| `purahmanian/google-trends-mcp` (npm: `google-trends-mcp@0.1.1`) | WebSearch `[ASSUMED]`, npm confirmed `[VERIFIED: npm registry]` (existence only) | MIT | created 2026-06-05, pushed 2026-06-06 | 0 | Local stdio, no API key (scrapes Google Trends directly) | Passes D-05 checklist literally, but self-scraping Google Trends is a ToS/fragility risk (scored factor, not hard-reject) |
| `trendsmcp-ai/google-trends-mcp` (GitHub-only, distinct from the npm package above) | WebSearch `[ASSUMED]` | MIT | created 2026-03-22, pushed 2026-06-21 | 0 | — | Passes D-05, but superseded in practice by the same org's own `Trends-MCP` (which already includes Google Trends as one of 10+ sources) — redundant, not independently useful |

**Recommendation:** `com.selloracle/etsy-data` as primary candidate — it is the only Etsy-native niche/demand-score tool found (Blue Ocean scores, competition, best sellers), directly matching VISION.md's "Analyse marché" step. `trendsmcp-ai/Trends-MCP` is a credible secondary/complementary signal source (cross-market trend corroboration) if niche validation needs a second opinion. Both are small (single-digit to low-double-digit stars) and require a `checkpoint:human-verify` before any install decision — none should be silently adopted. `purahmanian/google-trends-mcp` and `trendsmcp-ai/google-trends-mcp` are the rejected alternatives for this fragmented domain (narrower scope, no additional capability over the two above, one has a self-scraping ToS risk).

**Fragmentation resolved per success criterion #4:** Google Trends access alone is fragmented across ≥3 repos found; `Trends-MCP` (multi-source, most starred, most active) is the single selection if generic trend data is wanted at all — but the Etsy-native `selloracle-mcp` is the actual primary recommendation for the `market` domain's core need.

### seo — keyword/title/tag generation

| Candidate | Source | License | Repo age / last push | Stars | Auth model | D-05 verdict |
|-----------|--------|---------|----------------------|-------|------------|--------------|
| `semihbugrasezer/seerxo` (formerly `etsy-seo-mcp`; npm: `seerxo@1.13.0`) | GitHub + WebSearch `[ASSUMED name]`, npm `[VERIFIED: npm registry]` (existence) | MIT | created 2025-10-05, pushed 2026-07-28 (today) | 25 | Local, Claude Desktop tool | Passes — OSS, actively maintained (repo ~10mo old; recent npm re-publish under new name, not a new project) |
| `io.github.comil27/etsy-tags-mcp` (`github.com/comil27/etsy-tags-mcp`) | Official MCP Registry `[VERIFIED: MCP Registry API]` | MIT `[VERIFIED: GitHub API]` | created 2026-06-28, pushed 2026-06-28 (no updates since) | 1 | Remote (Cloudflare Worker, hosted), no key required | Passes D-05 literally (under 12mo), but single-commit/no-updates-since-creation is a maturity red flag (scored, not hard-reject) |
| `dataforseo/mcp-server-typescript` (npm: `dataforseo-mcp-server@2.9.11`) | WebSearch `[ASSUMED discovery]`, official vendor repo `[VERIFIED: GitHub API]` | Apache-2.0 | created 2025-04-10, pushed 2026-07-01 | 233 | Local stdio, requires paid DataForSEO account (pay-per-query) | Passes — official vendor, most mature by far, source-auditable |

**Recommendation:** `seerxo` as primary — it is Etsy-native and produces the actual listing artifact VISION.md's "Génération des listings Etsy" step needs (front-loaded SEO titles, descriptions, all 13 tags), not just raw keyword data. Flag `checkpoint:human-verify` (npm package legitimacy tool flags it `SUS` — see Package Legitimacy Audit — driven by a very recent npm re-publish under a new name; the underlying repo itself is ~10 months old and actively maintained, so this is not a fresh/anonymous project, but verify before install regardless). `dataforseo-mcp-server` is a strong complementary/secondary candidate if real search-volume data (vs. autocomplete-heuristic tags) becomes necessary — official vendor, most mature, but requires a paid account, which is a cost/architecture tradeoff for the planner to weigh, not a security concern. `etsy-tags-mcp` is the rejected alternative (narrower: tags only, single star, dormant since creation, no material capability the other two lack).

### assets — generated-image lifecycle management (Printify mockups)

| Candidate | Source | License | Repo age / last push | Stars | D-05 verdict |
|-----------|--------|---------|----------------------|-------|--------------|
| `BoomLinkAi/image-worker-mcp` (npm: `@boomlinkai/image-worker-mcp@0.0.6`) | WebSearch `[ASSUMED]`, npm `[VERIFIED: npm registry]` | MIT | created 2025-05-23, **pushed 2025-07-24** `[VERIFIED: GitHub API]` | 18 | **HARD REJECT — D-05 rule #2** (last commit 2025-07-24 = over 12 months before this research date, 2026-07-28; abandoned) |
| `cloudinary/asset-management-mcp` | Official MCP Registry search `[VERIFIED: MCP Registry search + GitHub API]` | MIT `[VERIFIED: GitHub API]` | created 2025-11-18, pushed 2026-07-26 | 0 | Passes D-05 (official vendor org, actively maintained, OSS client code) — but introduces a second paid asset/storage vendor alongside the already-adopted Cloudflare R2 (`MCP/storage`), a compatibility/architecture-fit concern (scored, not security) |
| `drolosoft/immich-photo-manager` | WebSearch `[ASSUMED]` | MIT | created 2026-03-22, pushed 2026-07-27 | 33 | Passes D-05, but wraps a full self-hosted Immich photo-library server — designed for personal photo libraries (geo-albums, dedup across a user's photos), not a programmatic generated-asset pipeline feeding Printify mockups. Wrong fit, not a security issue. |

**Recommendation:** No suitable domain-native candidate exists. `image-worker-mcp` — the closest conceptual match (resize/convert/optimize + upload to S3/R2, i.e. exactly the "process a generated mockup, then persist it" shape) — is disqualified outright by the D-05 hard gate (12+ months of inactivity), which is a genuinely useful worked example for the planner's rubric: **a real candidate can look like a good fit and still fail the security gate on staleness alone.** `cloudinary/asset-management-mcp` is mature and legitimate but duplicates the storage tier EtsyOS already committed to (R2/`MCP/storage`) — adding it would mean two asset-of-record systems, which VISION.md's anti-over-engineering stance argues against. `immich-photo-manager` is the wrong shape of tool entirely. **Registry decision: build-in-house**, scoped as an extension of the already-built `MCP/storage` (add tagging/versioning/lifecycle-state metadata on top of the existing R2 client) rather than a new MCP server from scratch — this satisfies AUDIT-03 ("audited against OSS first, found none suitable, therefore build") without over-engineering a brand-new server for what is mostly metadata bookkeeping on assets already in R2.

### analytics — performance metrics collection

| Candidate | Verdict |
|-----------|---------|
| `mcpanalytics.ai` / "MCP Analytics" (`ai.mcpanalytics/analytics` in the MCP Registry, and the separate mcpanalytics.ai website) | Registry lists an `ai.mcpanalytics/analytics` entry ("ML statistical analysis platform," "upload CSV or connect GA4/GSC") `[VERIFIED: MCP Registry API]` — this is a generic BI/stats tool, not Etsy/Printify-specific, and the `mcpanalytics.ai` website (found separately via WebSearch) is confirmed to be a **SaaS product with no MCP server at all** `[VERIFIED: WebFetch of mcpanalytics.ai/etsy-shop-analytics]` — a pure name collision between two unrelated things sharing "MCP Analytics" branding. Neither is a fit. |
| GA4 / Shopify / generic web-analytics MCPs (`com.mcparmory/google-analytics`, `com.profitpather/analytics`, `com.zenovay/analytics`, etc.) | All found via MCP Registry search `[VERIFIED: MCP Registry API]` — none apply: EtsyOS has no GA4 property, no Shopify store, no self-hosted website with a tracking pixel. Etsy hosts the shop page itself. |
| Etsy API v3 native stats | **Documented gap:** Etsy's own API discussion thread (`etsy/open-api#1386`, "Add shop statistics to the Etsy API") confirms the API **does not expose daily views/visits/orders** — only **lifetime views per listing** `[CITED: github.com/etsy/open-api discussions #1386, developers.etsy.com]`. This is a hard ceiling on what *any* analytics MCP (adopted or built) can report, independent of tooling choice. |

**Recommendation:** No OSS/hosted candidate exists that is Etsy- or Printify-shaped. **Registry decision: build-in-house**, and the justification text in `mcp-registry.yaml` should state the Etsy API v3 limitation explicitly (lifetime-views-only, no daily granularity) so the eventual build doesn't over-promise. A build-in-house `analytics` capability would aggregate: (a) lifetime listing views + transactions/receipts from the already-adopted `etsy` MCP, and (b) order/sales data from the already-adopted `printify` MCP — no new external MCP needed, since both source MCPs already exist.

## Standard Stack

### Core — registry schema convention

| Convention | Source | Purpose | Why Standard |
|------------|--------|---------|---------------|
| MCP Registry `server.json` field set (`name`, `description`, `title`, `version`, `repository`, `packages[]`, `remotes[]`, `_meta`) | `[CITED: github.com/modelcontextprotocol/registry/blob/main/docs/reference/server-json/generic-server-json.md]` | The schema the official MCP ecosystem itself uses to describe a server for discovery/publishing | Aligning `mcp-registry.yaml`'s per-entry shape with this convention means any future automation (Backlog 999.1's install pipeline, 999.2's Control Center) can map fields 1:1 instead of translating a bespoke schema later |
| Smithery `smithery.yaml` (`startCommand.type`, `configSchema`, `commandFunction`, `exampleConfig`) | `[CITED: smithery.ai/docs/build/project-config/smithery.yaml, github.com/adhikasp/mcp-reddit/blob/master/smithery.yaml]` | Alternative real-world registry-style config format, useful for how "how does this server start" is conventionally expressed (stdio vs http vs sse) | Cross-checks that `mcp-registry.yaml`'s transport/auth fields (needed either way for install decisions) match how the ecosystem already models this, not a one-off invention |

**No package installs are required by this phase itself** — `mcp-registry.yaml` is hand-authored YAML, and `MCP.md`'s regeneration can be done manually (Claude's Discretion, per CONTEXT.md). If the planner opts for a small regeneration script instead of manual sync:

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|---------------|
| `js-yaml` | 5.2.2 `[VERIFIED: npm registry]` | Parse `mcp-registry.yaml` in a Node script to regenerate `MCP.md`'s table | 273,878,091 weekly downloads, `nodeca` org, de facto standard YAML parser for Node — do not hand-roll a YAML parser (see Don't Hand-Roll) |

**Version verification:** `npm view js-yaml version` → `5.2.2` confirmed live 2026-07-28. Node v22.22.2 is available locally `[VERIFIED: node --version]`; no system `yq` is installed `[VERIFIED: which yq → not found]`.

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Node script + `js-yaml` for `MCP.md` regeneration | Manual one-time edit | Manual is zero-dependency and fine for a single regen event now, but re-drifts the moment the registry is edited again without also editing `MCP.md` by hand — D-08's whole point is to prevent exactly that. A ~30-line script is cheap insurance; still the planner's call per CONTEXT.md discretion. |
| Bespoke `mcp-registry.yaml` schema | Direct copy of official `server.json` schema (JSON, not YAML) | JSON schema is the "more official" choice, but D-07 already locked YAML at repo root for human-editability during manual audit review — translate the same field *names* into YAML rather than switching format. |

## Package Legitimacy Audit

> This audit covers packages *discussed as candidates in this research*, not packages this phase installs (this phase installs nothing). The planner should re-run this gate at Backlog Phase 999.1 (actual install time) since package state will have moved on by then.

| Package | Registry | Age (repo) | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-------------|-----------|--------------|---------|-------------|
| `google-trends-mcp` (purahmanian) | npm | ~2mo | 56/wk | `github.com/purahmanian/google-trends-mcp` | `[SUS]` (low-downloads) | Rejected alternative for `market` (see Domain Findings) — not recommended regardless |
| `trends-mcp` | npm | — | — | does not exist as a published npm package | `[SLOP]` (does-not-exist) | REMOVED — `Trends-MCP` is consumed as a hosted remote MCP (Bearer-key API), not an npm install; do not attempt `npm install trends-mcp` |
| `seerxo` (etsy-seo-mcp) | npm | ~10mo | — | `github.com/semihbugrasezer/seerxo` | `[SUS]` (too-new — flags the npm *publish* date, not repo age) | Flagged — planner must add `checkpoint:human-verify` before install; repo itself is not new, only this npm name/publish is |
| `dataforseo-mcp-server` | npm | ~15mo | 5,285/wk | `github.com/dataforseo/mcp-server-typescript` (official vendor org) | `[SUS]` (too-new — same heuristic limitation as above) | Flagged per protocol — planner must add `checkpoint:human-verify`; note in registry that this is the official vendor package despite the flag |
| `@boomlinkai/image-worker-mcp` | npm | ~14mo | 29/wk | `github.com/BoomLinkAi/image-worker-mcp` | `[SUS]` (low-downloads) **+ independently HARD-REJECTED by this phase's own D-05 rule #2** (no commits since 2025-07-24, 12+ months) | REMOVED — do not recommend under any circumstance; kept in the table only as the worked "found a good-shaped tool, still fails security gate" example |
| `js-yaml` | npm | ~15yr | 273,878,091/wk | `github.com/nodeca/js-yaml` | `[SUS]` (too-new — heuristic flags most-recent-*version*-publish date, not package age) | **Override to OK** — 273M weekly downloads and a 15-year-old, extremely well-known maintainer org are overwhelming legitimacy signals the age-of-latest-patch heuristic doesn't capture; no `checkpoint:human-verify` needed if the planner chooses to script `MCP.md` regeneration |

**Packages removed due to `[SLOP]` verdict:** `trends-mcp` (not a real npm package name — the real project is a hosted remote MCP).
**Packages flagged as suspicious `[SUS]` (require `checkpoint:human-verify` before any install):** `seerxo`, `dataforseo-mcp-server`, `google-trends-mcp` (purahmanian), `@boomlinkai/image-worker-mcp` (though the latter is separately hard-rejected regardless — the checkpoint is moot for it).

*Note on the package-legitimacy heuristic:* the "too-new" signal in this tool measures the most recent npm *publish* timestamp, not repository age. Three packages above (`seerxo`, `dataforseo-mcp-server`, `js-yaml`) were flagged `[SUS]`/"too-new" purely because of a recent version bump on an otherwise mature, actively-maintained project — cross-checked against GitHub repo `created_at` in each case. The planner should treat "too-new" as "verify the underlying repo's actual age via GitHub before trusting the flag at face value," not as an automatic disqualifier.

## Architecture Patterns

### Recommended `mcp-registry.yaml` Structure

```yaml
# mcp-registry.yaml — repo root, D-07
schema_version: 1
categories:                      # AUDIT-01's 6 required categories
  - market_research
  - product_platforms
  - assets
  - development
  - analytics
  - productivity

servers:
  - name: etsy                   # matches MCP/etsy folder
    category: product_platforms
    status: adopted              # adopted | candidate | rejected | deferred
    maturity: production         # production | beta | experimental | unmaintained
    compatibility:
      claude_code: true
      workflow_engine: false      # not yet wired (Backlog 999.1)
      cloudflare: false
    decision: install
    justification: >
      Already vendored and validated (Phase 1 pre-existing). Not re-audited per
      PROJECT.md "prefer existing MCP" principle and CONTEXT.md canonical refs.
    rejected_alternatives: []

  - name: market
    category: market_research
    status: candidate
    decision: install             # install | ignore | build-in-house | deferred
    security_gate: pass           # pass | fail — D-05 checklist, independent of maturity score
    candidate:
      registry_name: com.selloracle/etsy-data
      repository: https://github.com/simonlin1212/selloracle-mcp
      license: MIT
      last_commit: "2026-07-26"
      stars: 3
      transport: streamable-http
      auth: bearer-api-key-free-tier
    justification: >
      Only Etsy-native niche/demand-score MCP found (Blue Ocean scores, competition,
      best sellers). Small community (3 stars) — requires checkpoint:human-verify
      before install, not a blind adopt.
    rejected_alternatives:
      - name: purahmanian/google-trends-mcp
        reason: generic (not Etsy-specific), self-scrapes Google Trends (ToS risk), 0 stars
      - name: trendsmcp-ai/google-trends-mcp
        reason: superseded by the same org's own multi-source Trends-MCP; redundant

  - name: assets
    category: assets
    status: evaluated
    decision: build-in-house
    security_gate: n/a            # no candidate cleared evaluation to reach gate stage
    justification: >
      No domain-native OSS candidate found. Closest shape (image-worker-mcp)
      hard-rejected under D-05 rule #2 (no commits 12+ months). Cloudinary's
      asset-management-mcp is mature but duplicates the already-adopted R2 storage
      tier. Recommend extending MCP/storage with tagging/versioning metadata instead
      of a new server.
    rejected_alternatives:
      - name: BoomLinkAi/image-worker-mcp
        reason: "HARD REJECT — D-05 rule #2: no commits since 2025-07-24 (12+ months)"
      - name: cloudinary/asset-management-mcp
        reason: mature and OSS, but introduces a second paid asset/storage vendor
          alongside the already-committed Cloudflare R2 tier
      - name: drolosoft/immich-photo-manager
        reason: wraps a personal photo-library server; wrong shape for a
          generated-asset pipeline feeding Printify mockups

  - name: seo
    category: market_research      # or its own tag — see Open Questions
    ...

  - name: analytics
    category: analytics
    status: evaluated
    decision: build-in-house
    justification: >
      No Etsy/Printify-shaped analytics MCP exists. Etsy API v3 itself does not
      expose daily views/visits (only lifetime listing views — see
      etsy/open-api#1386). Build will aggregate existing etsy + printify MCP data;
      set expectations accordingly, do not over-promise daily traffic analytics.

  # --- Deferred domains (D-02) — placeholder entries, not full audits ---
  - name: competitor
    category: market_research
    status: deferred
    decision: not_yet_audited
    justification: "Deferred per VISION.md governance gate — revisit when scheduled."
  - name: pricing
    category: market_research
    status: deferred
    decision: not_yet_audited
  - name: quality
    category: development
    status: deferred
    decision: not_yet_audited
  - name: knowledge
    category: productivity
    status: deferred
    decision: not_yet_audited
  - name: experiments
    category: development
    status: deferred
    decision: not_yet_audited
  - name: notifications
    category: productivity
    status: deferred
    decision: not_yet_audited
  - name: publishing
    category: product_platforms
    status: deferred
    decision: not_yet_audited
  - name: higgsfield
    category: product_platforms
    status: deferred
    decision: not_yet_audited
    justification: "Identified (Phase 3 in original ROADMAP), headless-auth unresolved — pre-existing blocker, out of this milestone's scope per CONTEXT.md."
```

**Category mapping note (Claude's Discretion territory, flag for planner confirmation):** REQUIREMENTS.md's `AUDIT-01` specifies 6 categories (Market Research, Product Platforms, Assets, Development, Analytics, Productivity) that do not map 1:1 onto the 15 existing `MCP/*` domain folders. The mapping above (`quality`/`experiments` → `development`; `knowledge`/`notifications` → `productivity`; `competitor`/`pricing` → `market_research`) is `[ASSUMED]` — a reasonable first pass, not verified against any prior decision doc. Flag this for explicit confirmation during planning or the next `/gsd-discuss-phase` pass; it satisfies success criterion #1 ("lists every MCP... across all 6 categories") either way, but the specific assignment is a judgment call.

### Anti-Patterns to Avoid
- **Treating "exists on GitHub" as "passes the security gate":** `image-worker-mcp` is a clean, sensible-looking, MIT-licensed tool that still fails D-05 outright on staleness. Existence and license are necessary, not sufficient.
- **Conflating a SaaS product's marketing name with an actual MCP:** `mcpanalytics.ai` is not an MCP server despite matching search terms closely; always verify a candidate is installable/callable as an MCP before scoring it (checked via WebFetch of the actual page in this research).
- **Scoring "too new" npm-publish-date flags at face value:** cross-check GitHub `created_at`/`pushed_at` before disqualifying on the package-legitimacy tool's "too-new" signal alone (see Package Legitimacy Audit note).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| YAML parsing (if `MCP.md` regeneration is scripted) | A custom YAML tokenizer/parser | `js-yaml` | YAML has enough edge cases (anchors, multi-line strings, flow style) that a hand-rolled parser will silently mis-parse something in `mcp-registry.yaml` eventually; `js-yaml` is the ecosystem-standard, 273M-weekly-download solution |
| Etsy shop performance/traffic analytics | A scraper or reverse-engineered access to Etsy's internal Shop Manager stats | The documented, supported Etsy API v3 surface only (lifetime listing views, receipts/transactions) | Etsy's API intentionally does not expose daily stats; scraping the seller dashboard to work around that is a Terms-of-Service risk and directly contradicts VISION.md's "never invent/scrape unverified data" principle |

**Key insight:** In this phase specifically, the temptation isn't to over-build code (there's no code) — it's to over-claim registry decisions. The main "don't hand-roll" risk here is inventing a schema or a security rubric from scratch instead of grounding both in the real ecosystem conventions (`server.json`) and in D-05's explicit checklist.

## Common Pitfalls

### Pitfall 1: Same package name across ecosystems/orgs pointing to different projects
**What goes wrong:** The npm package `google-trends-mcp@0.1.1` resolves to `github.com/purahmanian/google-trends-mcp`, a *different* project from the GitHub-only `trendsmcp-ai/google-trends-mcp` repo found via web search — same apparent name, unrelated maintainers, different maturity.
**Why it happens:** Multiple independent authors build near-identical MCP wrappers around the same public data source (Google Trends) and pick similar names.
**How to avoid:** Always cross-check `npm view <pkg> repository.url` against the GitHub repo you found via search before writing a registry entry — do not assume "same name" means "same project."
**Warning signs:** A WebSearch result's GitHub URL and the npm package's `repository.url` don't match.

### Pitfall 2: Name collision between a SaaS product and an actual MCP server
**What goes wrong:** "MCP Analytics" (`mcpanalytics.ai`) sounds exactly like what you're searching for and ranks highly, but is a CSV-upload SaaS dashboard with zero relationship to the Model Context Protocol — while a *different*, genuinely-MCP entry (`ai.mcpanalytics/analytics` in the official registry) happens to share the branding.
**Why it happens:** "MCP" as a three-letter acronym collides with unrelated product names/abbreviations in general web search.
**How to avoid:** For any candidate found via general WebSearch (not the official MCP Registry or a GitHub MCP server repo directly), verify it actually exposes an MCP server (stdio/http/sse transport, tool definitions) before treating it as a candidate — WebFetch the site or check for a `server.json`/`smithery.yaml`/MCP SDK dependency.
**Warning signs:** No transport/protocol mentioned anywhere in the product's own docs; "upload a CSV" or "connect your dashboard" language instead of "install this MCP server."

### Pitfall 3: Assuming an API surface has data it doesn't
**What goes wrong:** Planning an `analytics` MCP (built or adopted) that promises daily views/visits/conversion-funnel data, only to discover Etsy's API v3 has never exposed that (only lifetime listing views).
**Why it happens:** The Etsy *seller dashboard* (Shop Manager, human-facing) shows daily stats; it's easy to assume the API mirrors the dashboard.
**How to avoid:** Check the actual documented endpoint list (`developers.etsy.com/documentation/`) and community discussion threads (`etsy/open-api` GitHub Discussions) for known gaps before scoping what an analytics capability can deliver.
**Warning signs:** A candidate MCP's own docs describe features ("daily traffic report") that don't correspond to any documented Etsy API v3 endpoint.

## Code Examples

### Official MCP Registry `server.json` minimal shape (for schema grounding)
```json
// Source: https://github.com/modelcontextprotocol/registry/blob/main/docs/reference/server-json/generic-server-json.md
{
  "$schema": "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json",
  "name": "io.example/my-server",
  "description": "Example MCP server",
  "version": "1.0.0",
  "packages": [
    {
      "registryType": "npm",
      "identifier": "@example/my-server",
      "version": "1.0.0",
      "transport": { "type": "stdio" }
    }
  ]
}
```

### Smithery `smithery.yaml` minimal shape (real-world example)
```yaml
# Source: https://github.com/adhikasp/mcp-reddit/blob/master/smithery.yaml
startCommand:
  type: stdio
  configSchema:
    type: object
    required: []
    properties: {}
  commandFunction: |-
    config => ({command: 'mcp-reddit', args: []})
```

### Querying the official MCP Registry search API directly (used throughout this research)
```bash
# Source: registry.modelcontextprotocol.io (public, unauthenticated)
curl -s "https://registry.modelcontextprotocol.io/v0/servers?search=etsy"
curl -s "https://registry.modelcontextprotocol.io/v0/servers?search=analytics"
```
This is the fastest, most authoritative first stop for D-04's time-box — faster and more precise than general web search for "does an MCP exist for X," and should be the planner's/executor's first move for any future domain audit (including the 8 deferred domains, when scheduled).

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|---------------|--------|
| Assume a domain needs a proprietary build by default | Query `registry.modelcontextprotocol.io/v0/servers?search=<domain>` first — the registry now indexes hundreds of community + vendor servers per keyword | Registry has matured enough by 2026-07 that direct keyword search surfaces Etsy-specific tools (`selloracle-mcp`, `etsy-tags-mcp`) that would not have existed a year prior | AUDIT-03's "challenge the proprietary-by-default assumption" is now answerable with real search, not speculation |

**Deprecated/outdated:**
- Treating "check Awesome MCP lists first" as the default discovery path: for domains with an official-registry presence, the registry's own search API is faster and more precise; Awesome-list scanning should be the fallback (per D-04), not the first stop.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Mapping of the 8 deferred domains (`competitor`, `pricing`, `quality`, `knowledge`, `experiments`, `notifications`, `publishing`, `higgsfield`) to AUDIT-01's 6 categories (`market_research`, `product_platforms`, `assets`, `development`, `analytics`, `productivity`) | Architecture Patterns — category mapping note | If wrong, some placeholder entries sit under the "wrong" category tag; low risk since these are unaudited placeholders anyway (D-02), easy to re-tag later, but should be confirmed before the registry is treated as final |
| A2 | `semihbugrasezer/seerxo`'s recent npm re-publish reflects a rename of an existing ~10-month-old project rather than a fresh/different project reusing an old repo's git history | Domain Findings — seo | If wrong (i.e., it actually is a very new project despite the repo's `created_at`), the maturity assessment is too generous — mitigated by the `checkpoint:human-verify` gate already recommended regardless |
| A3 | The recommended primary candidates for `market` and `seo` (`selloracle-mcp`, `seerxo`) are stable enough to build a decision on despite very low star counts (3 and 25 respectively) | Domain Findings | If either project is abandoned shortly after this research, the registry's "install" decision would need revisiting at Backlog Phase 999.1 (actual install time) — mitigated by requiring `checkpoint:human-verify` before install, not immediately after registry-writing |

**If this table is empty:** N/A — see entries above; all three assumptions here are judgment calls on freshly-discovered, low-adoption tools, which is expected for time-boxed audits (D-04) of a fast-moving, low-maturity domain (Etsy-specific MCP tooling is itself very new as of 2026).

## Open Questions

1. **Does the 6-category taxonomy from AUDIT-01 need its own field distinct from the existing 15 `MCP/*` domain names, or should categories simply be inferred from domain name?**
   - What we know: REQUIREMENTS.md names 6 categories that don't map cleanly 1:1 onto the 15 domain folders (e.g., no domain folder is obviously "Development").
   - What's unclear: Whether `quality`/`experiments` truly belong under "Development" or should be their own thing, and whether this categorization was ever discussed with the user outside of the requirement's literal wording.
   - Recommendation: Planner adopts the mapping proposed in `## Architecture Patterns` as a starting point; flag as a discuss-phase follow-up if the user wants a different taxonomy.

2. **Should `seo`'s registry `category` be `market_research` or its own category, given AUDIT-01 doesn't list "SEO" as one of the 6?**
   - What we know: SEO tooling (keyword/tag generation) is adjacent to but distinct from market/niche research.
   - What's unclear: No explicit guidance in REQUIREMENTS.md or CONTEXT.md.
   - Recommendation: File `seo` under `market_research` (both are pre-listing research activities) unless the planner has a reason to split further; low-stakes, easy to change since this is a YAML field, not a structural decision.

3. **Is a checkpoint:human-verify task in scope for THIS phase, or only relevant once Backlog Phase 999.1 actually installs something?**
   - What we know: This phase produces decisions/justifications in `mcp-registry.yaml`, not installs.
   - What's unclear: Whether the planner should still insert a literal `checkpoint:human-verify` task in this phase's plan (e.g., "human confirms the `market`/`seo` candidate picks before the registry is considered final") or defer that checkpoint entirely to install time.
   - Recommendation: Given D-05/D-06's framing ("registry records a decision," not "registry installs a decision"), the safer reading is that human verification of the *registry entries themselves* (i.e., a human reviews `mcp-registry.yaml` before this phase is marked done) satisfies the checkpoint intent for this phase; a *second* checkpoint at actual install time (Backlog 999.1) remains necessary regardless. Flag both to the planner explicitly.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|--------------|-----------|---------|----------|
| Node.js | Optional `MCP.md` regeneration script | ✓ | v22.22.2 `[VERIFIED: node --version]` | — |
| `js-yaml` (npm) | Optional `MCP.md` regeneration script | ✗ (not yet installed anywhere in repo) `[VERIFIED: grep across MCP/*/package.json]` | 5.2.2 latest on npm | Manual one-time `MCP.md` edit (no dependency needed) — Claude's Discretion per CONTEXT.md |
| `yq` (system YAML CLI) | Not required — no shell-script validation planned | ✗ `[VERIFIED: which yq → not found]` | — | Use `js-yaml` in a Node script instead, or skip automated YAML validation entirely for this docs-only phase |
| Network access to `registry.modelcontextprotocol.io` | Research only (already completed this session) | ✓ `[VERIFIED: curl calls in this research]` | — | — |

**Missing dependencies with no fallback:** None — this phase has no hard external dependency; it produces static files.
**Missing dependencies with fallback:** `js-yaml` (fallback: manual `MCP.md` sync) and `yq` (fallback: no automated lint, or use `js-yaml`) — both non-blocking given the discretion CONTEXT.md already grants the planner.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | None — this phase produces static YAML/Markdown, not application code |
| Config file | none — see Wave 0 |
| Quick run command | `node -e "require('js-yaml').load(require('fs').readFileSync('mcp-registry.yaml','utf8'))"` (parses without throwing) — only relevant if the planner adds `js-yaml` |
| Full suite command | Same as quick run — no broader suite applies to a docs-only phase |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|--------------|
| REG-01 | `mcp-registry.yaml` parses as valid YAML and contains an entry for every one of the 15 `MCP/*` domains + higgsfield | smoke | `node -e "const y=require('js-yaml').load(require('fs').readFileSync('mcp-registry.yaml','utf8')); const names=y.servers.map(s=>s.name); ['etsy','printify','higgsfield','market','seo','analytics','storage','quality','competitor','pricing','assets','knowledge','experiments','notifications','publishing'].forEach(n=>{if(!names.includes(n)) throw new Error('missing '+n)})"` | ❌ Wave 0 — no such check exists yet |
| AUDIT-02 | Every `market`/`seo`/`assets`/`analytics` entry has both a `decision` and non-empty `justification` field | smoke | Same script extended with a per-entry field-presence assertion | ❌ Wave 0 |
| D-08 | `MCP.md`'s table content matches `mcp-registry.yaml` (no second hand-maintained source drifts) | manual-only (or scripted diff, if regeneration is scripted) | Manual: diff by eye during phase review. Scripted (if chosen): re-run the regeneration script and `git diff --exit-code MCP.md` | ❌ Wave 0 (either the script or the manual review step) |

### Sampling Rate
- **Per task commit:** Run the YAML-parses smoke check (if scripted) after `mcp-registry.yaml` is edited.
- **Per wave merge:** Re-run the full smoke check + `MCP.md` sync check.
- **Phase gate:** Both checks green (or manual review complete) before `/gsd-verify-work`.

### Wave 0 Gaps
- [ ] No existing YAML-validity check for `mcp-registry.yaml` — trivial to add if `js-yaml` is installed; otherwise a manual read-through substitutes.
- [ ] No existing diff check between `mcp-registry.yaml` and `MCP.md` — manual review substitutes if regeneration stays manual (Claude's Discretion).

*(These are novel-artifact gaps, not gaps in pre-existing test infrastructure — this phase creates the file the checks would validate.)*

## Security Domain

> `security_enforcement: true` in `.planning/config.json`, ASVS level 1. This phase ships no runtime code and no auth/session/access-control surface — the security-relevant deliverable of this phase *is* the D-05 hard-gate itself, applied as a documentation judgment against each candidate MCP. Standard ASVS categories (V2 Auth, V3 Session, V4 Access Control) do not apply to a YAML-authoring phase; the closest-fitting category is supply-chain/dependency vetting.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-------------------|
| V2 Authentication | No | This phase writes no auth code |
| V3 Session Management | No | N/A |
| V4 Access Control | No | N/A |
| V5 Input Validation | Only if `MCP.md` regeneration is scripted | Validate `mcp-registry.yaml` parses to expected shape before generating `MCP.md` (see Validation Architecture) — do not trust the YAML blindly if a script consumes it |
| V6 Cryptography | No | N/A |
| (supply-chain vetting — not a numbered ASVS category, but the operative control here) | Yes | D-05's 5-point checklist (license, staleness, FS/shell scope, auditability, CVEs) applied per candidate — this phase's actual security control |

### Known Threat Patterns for this domain

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|----------------------|
| Recommending a stale/abandoned MCP as "install" (supply-chain risk: unpatched deps, no maintainer to fix a future CVE) | Tampering / Elevation of Privilege (indirect, via unmaintained transitive deps) | D-05 rule #2 (12+ months no commits = hard reject) — demonstrated concretely against `image-worker-mcp` in this research |
| Recommending a closed-source/obfuscated remote MCP whose network calls can't be audited (e.g., a hosted server with no public repo) | Information Disclosure / Spoofing | D-05 rule #4 — every candidate recommended in this research has a public GitHub repository; none is a black-box remote-only service |
| A candidate requiring filesystem/shell access broader than its stated domain (common in "do anything" style MCP wrappers) | Elevation of Privilege | D-05 rule #3 — not triggered by any candidate found this session, but the planner/executor should still spot-check each candidate's actual tool/permission surface before install (Backlog 999.1), not just its README description |

## Sources

### Primary (HIGH confidence — verified via tool call this session)
- GitHub REST API (`gh api repos/...`) — repo license, creation date, last-push date, star count, archived/fork status for every candidate cited: `simonlin1212/selloracle-mcp`, `comil27/etsy-tags-mcp`, `semihbugrasezer/seerxo`, `dataforseo/mcp-server-typescript`, `BoomLinkAi/image-worker-mcp`, `cloudinary/asset-management-mcp`, `drolosoft/immich-photo-manager`, `trendsmcp-ai/Trends-MCP`, `trendsmcp-ai/google-trends-mcp`, `purahmanian/google-trends-mcp`, `oliverames/imagerelay-mcp-server`
- Official MCP Registry search API (`registry.modelcontextprotocol.io/v0/servers?search=...`) — queried directly for `etsy`, `trends`, `seo`, `keyword`, `amazon`, `asset`, `analytics`
- `npm view <pkg> version` / `npm view <pkg> repository.url` — confirmed package existence and cross-checked repo linkage for `google-trends-mcp`, `seerxo`, `dataforseo-mcp-server`, `@boomlinkai/image-worker-mcp`, `js-yaml`
- `gsd-tools query package-legitimacy check` — SUS/SLOP/OK verdicts for all npm packages discussed

### Secondary (MEDIUM confidence — official docs / cited)
- `github.com/modelcontextprotocol/registry` — `server.json` schema reference doc
- `smithery.ai/docs/build/project-config/smithery.yaml` + real-world example (`github.com/adhikasp/mcp-reddit`)
- `developers.etsy.com/documentation/` + `github.com/etsy/open-api` Discussion #1386 — confirms Etsy API v3's lack of daily stats/views endpoints
- WebFetch of `mcpanalytics.ai/etsy-shop-analytics` — confirmed this is a SaaS product, not an MCP server

### Tertiary (LOW confidence — WebSearch only, flagged `[ASSUMED]` where package/project names are involved)
- General WebSearch results surfacing candidate names before GitHub/npm cross-verification (see Package Legitimacy Audit and Domain Findings `[ASSUMED]` tags)

## Metadata

**Confidence breakdown:**
- Standard stack (registry schema conventions): HIGH — grounded in the actual official `server.json` spec and a real `smithery.yaml` example, both fetched directly
- Domain findings (market/seo/assets/analytics candidates): MEDIUM — every candidate's existence/license/activity was tool-verified (GitHub API, npm), but the ecosystem itself is very new/low-adoption (single-digit to low-double-digit stars across the board), so "this is the right pick" is a time-boxed judgment call, not a settled consensus
- Pitfalls: HIGH — each pitfall in this doc was directly encountered and resolved during this research session (name collisions, stale-repo false-positive, API-gap discovery), not theoretical

**Research date:** 2026-07-28
**Valid until:** ~14 days — this domain (Etsy-adjacent MCP tooling) is moving fast (several candidates were created/updated within the last 4-8 weeks); re-verify candidate activity before executing an actual install decision at Backlog Phase 999.1 if that phase starts more than 2 weeks after this research.
