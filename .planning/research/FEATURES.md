# Feature Research — MCP Ecosystem Coverage

**Domain:** EtsyOS MCP Layer — external integration audit across 6 categories (~50 named services)
**Researched:** 2026-07-22
**Confidence:** MEDIUM — broad-search pass (7 initial + 6 follow-up searches), cross-referenced against `awesome-mcp-servers` lists, Smithery, Glama, mcpservers.org, PulseMCP, Docker MCP registry, and vendor blogs. Individual repos were NOT cloned/inspected for star counts, commit recency, or test coverage — that verification is deferred to the Scoring Model phase (`.planning/PROJECT.md` Active requirement: "Scoring model per candidate MCP"). Status here reflects "does something real exist" not "which exact repo to install."

## Legend

- **Found** — mature/official or clearly production-grade MCP exists; strong candidate to install as-is.
- **Found but weak** — an MCP exists but is community-only, fragmented across multiple competing repos, read-only where write is needed, or otherwise carries a maturity/maintenance gap worth flagging before install.
- **Not found** — no real MCP surfaced in this search; candidate for in-house/proprietary build.

---

## 1. Market Research

| Service | Status | MCP / Repo | Notes |
|---|---|---|---|
| Exa | Found | `exa-labs/exa-mcp-server` | Official, vendor-maintained. Web search, code search, company research. |
| Tavily | Found | `tavily-ai/tavily-mcp` | Official, production-ready, also hosted remote (`mcp.tavily.com/mcp`). Search + extract + map + crawl. |
| Google Trends | Found | `trendsmcp/google-trends-mcp` (focused) or `trendsmcp/trends-mcp` (12+ sources incl. Trends, Reddit, TikTok, Amazon, Wikipedia, News, Steam, npm) | Community org (`trendsmcp`), not Google-official, but purpose-built and actively listed on mcpservers.org. Confirm last-commit recency during scoring — several near-duplicate repos exist (`cryptoken/GoogleTrendsMCP`, `jmanek/google-news-trends-mcp`) so pick one, don't install redundant overlapping servers. |
| Reddit | Found | Bundled in `trendsmcp/trends-mcp`; standalone Reddit MCP repos also exist on GitHub | No single dominant "official" Reddit MCP; the trends-mcp bundle is the strongest option since it also covers Trends/Pinterest in one connection (reduces MCP sprawl). |
| Pinterest | Found but weak | Bundled only — `trendsmcp` trend-pulse variant and `SociaVault` include Pinterest as one of many platforms | No dedicated, actively-maintained Pinterest-only MCP surfaced. Acceptable if using an aggregator; flag for re-check if Pinterest becomes a primary channel rather than a secondary trend signal. |
| Google Search | Found | `googlesearch_mcpserver` (mcp.so), plus covered inside `mcp-omnisearch` | Multiple community options; `mcp-omnisearch` (below) is the stronger pick since it unifies several engines. |
| Brave Search | Found | Brave Search MCP — one of the original reference servers distributed with/alongside `modelcontextprotocol/servers`; also standalone at mcp.directory | High maturity — reference-server lineage. No API key browser needed. |
| Firecrawl | Found | `firecrawl/firecrawl-mcp-server` (official) | Highest confidence in this entire audit — Firecrawl already has a full first-party skill suite installed in this Claude environment (scrape/crawl/search/map/monitor/deep-research/etc.), confirming production maturity independent of this search. |
| Generic crawler/SERP/news | Found | `spences10/mcp-omnisearch` (unifies Tavily/Brave/Kagi/Exa + Firecrawl extraction in one MCP) + `jmanek/google-news-trends-mcp` for news | Recommend `mcp-omnisearch` as the "fan-out research" layer the Research Hub requirement (PROJECT.md) explicitly calls for — one MCP, many backends, avoids installing 5 separate near-duplicate search MCPs. |
| Twitter/X | Found but weak | Hosted third-party aggregators only: SocialKit, ScrapeCreators, SociaVault, XPOZ | These are commercial hosted-API wrappers exposed as MCP, not standalone open-source projects you audit/self-host. Also carries ToS/scraping-legality risk for X specifically. Treat as "found" for functional coverage but weight security/ToS risk heavily in the scoring model. |
| TikTok | Found but weak | Same aggregators as Twitter/X (SocialKit, ScrapeCreators, SociaVault) | Same caveat — commercial hosted wrapper, not an independently auditable open-source repo. |
| Instagram | Found but weak | Same aggregators as Twitter/X and TikTok | Same caveat. Consider whether EtsyOS actually needs live IG/TikTok/X data for a print-on-demand Etsy shop, or whether Pinterest + Google Trends + Reddit already answer the market-research question at much lower risk/cost — see Anti-Features below. |

## 2. Product Platforms

| Service | Status | MCP / Repo | Notes |
|---|---|---|---|
| Printify | Found | `@tsavo/printify-mcp` (npm) | **Already validated/existing** in EtsyOS (Phase 1, smoke-tested). No action needed. |
| Etsy | Found | Vendored `etsy-mcp-2026-complete` submodule (50+ tools); independently confirmed to exist in the wild as `DynamicEndpoints/etsy-mcp` on Smithery/Glama | **Already validated/existing** in EtsyOS. Confirms this wasn't a one-off — Etsy MCP is a real ecosystem category, not just EtsyOS's own fork. |
| Shopify | Found | 5 official Shopify MCP servers: Storefront, Dev, Catalog, Customer Account, Checkout (preview) | Vendor-official, high maturity. Only relevant if/when EtsyOS expands beyond Etsy+Printify to a Shopify storefront — not needed for current scope. |
| Amazon | Found (Ads) / Found but weak (Selling Partner) | Amazon Ads MCP — 50+ tools, official open beta. Amazon SP-API (general seller ops) — fragmented across several community repos (`jay-trivedi/amazon_sp_mcp`, `mattcoatsworth/AmazonSeller-mcp-server`, `Deltologic/datadoe-mcp` hosted) | No single dominant SP-API MCP yet; pick one during scoring if Amazon becomes a sales channel. Not currently in EtsyOS scope (Etsy/Printify only). |
| eBay | Found | Official eBay MCP server, reported ~325 tools | High maturity claimed by vendor. Not currently in EtsyOS scope. |
| WooCommerce | Found | Native/official WooCommerce MCP (per vendor sources) | Good maturity signal for a future multi-channel phase. Not currently in EtsyOS scope. |
| Etsy Ads | **Not found** | No dedicated Etsy Ads MCP surfaced | Verify first whether the vendored `etsy-mcp-2026-complete` submodule already exposes Etsy Ads endpoints among its "50+ tools" (check `MCP/etsy/interface.md`) before building anything. If it doesn't: candidate for a **thin proprietary wrapper**, LOW complexity — Etsy's Ads API surface is small (campaigns, budgets, stats), and it would live as an extension of the already-validated `etsy` MCP rather than a new server. |

## 3. Assets

| Service | Status | MCP / Repo | Notes |
|---|---|---|---|
| Cloudflare R2 | Found | `cloudflare/mcp` (official) — covers Workers, KV, **R2**, D1, Pages, DNS, Firewall, Load Balancers, Stream, Images, AI Gateway, Vectorize, Access, Gateway | High maturity, official. **Directly supersedes the ROADMAP.md Phase 1 "build MCP `storage` (client R2)" item** — no need to build a proprietary storage MCP; install the official Cloudflare MCP instead. |
| Google Drive | Found but weak | Bundled inside broader "Google Workspace MCP" community projects (Gmail/Calendar-first, Drive support secondary/unconfirmed as dedicated) | No standalone official Drive-only MCP with strong maturity signal surfaced. Low priority for EtsyOS's core loop (asset storage is R2, not Drive) — only relevant if Reda wants Drive as a personal asset backup. |
| Dropbox | Found | Confirmed genuinely official, vendor-hosted MCP server | High maturity (official). Not currently needed for EtsyOS core loop. |
| Canva | Found | Confirmed genuinely official, vendor-hosted MCP server | High maturity (official). Relevant if design/mockup work moves into Canva rather than Higgsfield. |
| Figma | Found | Official Figma MCP, hosted at `mcp.figma.com/mcp`, documented in Figma's own Developer Docs and Help Center | High maturity, official. Directly relevant to Phase 3 (`Design-Agent`, `assets` domain) if design source-of-truth ever moves to Figma. |
| Unsplash | Found | `hellokaton/unsplash-mcp-server`, `drumnation/unsplash-smart-mcp-server` | Community, single-purpose, decent maturity (multiple independent maintained repos = healthy category). |
| Pexels | Found | Bundled with Unsplash in `ahmaddioxide/image-resolver-mcp` ("fetches real photos from Pexels & Unsplash") | Community, functional, narrow scope — appropriate for stock-photo needs (not primary asset pipeline, which is Higgsfield-generated mockups). |

## 4. Development

| Service | Status | MCP / Repo | Notes |
|---|---|---|---|
| GitHub | Found | `github/github-mcp-server` — GitHub's own official MCP server | High maturity, official. |
| GitLab | Found | GitLab MCP Server (community, mirrors GitHub MCP capability set) | Only relevant if EtsyOS ever moves off GitHub; not current scope. |
| Docker | Found | `docker/mcp-registry` (official curated catalog — signed, SBOM'd, sandboxed containers) + `docker/hub-mcp` (Docker Hub specifically) | High maturity, official. Directly useful for the "Automated install pipeline" requirement in PROJECT.md — Docker's own registry already does provenance/signing/SBOM, EtsyOS's MCP Manager can build on top rather than reinventing trust verification. |
| Cloudflare | Found | `cloudflare/mcp` (same official server as R2 above — also covers Workers/KV/D1/Pages/DNS/Firewall) | High maturity, official. One install covers both the Assets-category R2 need and general Cloudflare platform management. |
| Supabase | Found | Official `@supabase/mcp-server` (supabase.com/features/mcp-server) — DB, auth, storage | High maturity, official. Community self-hosted variant exists (`HenkDz/selfhosted-supabase-mcp`) if EtsyOS ever self-hosts Supabase instead of using the managed cloud. |
| PostgreSQL | Found | Official PostgreSQL MCP — one of the original `modelcontextprotocol` reference servers (query, schema explore, table relationships) | High maturity, reference-server lineage. |
| SQLite | Found | Official `@modelcontextprotocol/server-sqlite` reference server | High maturity, reference-server lineage. |
| Filesystem | Found | Official filesystem reference server (`modelcontextprotocol/servers`), plus Go alternative `mark3labs/mcp-filesystem-server` | High maturity, one of the original Anthropic reference implementations. |
| Terminal | Found | `wonderwhy-er/DesktopCommanderMCP` — terminal control, file search, diff-based editing | Popular, actively used community project. **Security flag**: arbitrary shell exec is Tier-0 risk per this project's own security posture (see PROJECT.md constraints) — must be sandboxed/allowlisted, never exposed to a business agent directly per the "MCPs communicate only with the Workflow Engine" rule. |

## 5. Analytics

| Service | Status | MCP / Repo | Notes |
|---|---|---|---|
| Google Analytics | Found but weak | Multiple community GA4 MCP servers exist but are described as **strictly read-only**; no confirmed official Google-vendor GA4 MCP | Functional for reporting/dashboards, not for configuration. Fine for EtsyOS's `analytics` domain (read metrics), which is all it needs. |
| Search Console | Found | At least 7 independent community repos surfaced (`surendranb`, `garethcull`, `crunchtools`, `ncosentino`, `metehan777`, `saurabhsharma2u`, `ahonn`, `Shin-sibainu`) | Healthy category (many maintainers) but fragmented — no single dominant winner identified in this pass. Scoring phase should pick one by stars/last-commit rather than build proprietary; **directly relevant to the ROADMAP's `seo` domain** (keyword/impression data). |
| Microsoft Clarity | Found | Official Microsoft Clarity MCP server (announced on Clarity's own blog) | High maturity, official. |
| PostHog | Found | Official PostHog MCP, hosted at `mcp.posthog.com/mcp` — 27 tools across 7 categories: analytics, feature flags, **experiments**, error tracking, session recordings | High maturity, official. **Notable cross-cutting finding**: PostHog's own MCP already includes an experiments/A-B-testing toolset — if EtsyOS adopts PostHog as its analytics backbone, the ROADMAP's proprietary `experiments` MCP domain may be largely redundant (see Roadmap Implications below). |
| Plausible | **Not found** | Search explicitly confirms: "No official MCP, and the community options are limited" | Genuine gap. If Plausible is chosen (common privacy-friendly GA alternative for solo operators), candidate for **in-house build, LOW-MEDIUM complexity** — Plausible's stats API is small and well-documented; a thin read-only wrapper is a reasonable scope. |
| Mixpanel | Found | Mixpanel MCP server exists — event queries, funnel drop-off, retention (read-focused) | Found, decent maturity, vendor-adjacent per cross-references from Amplitude's own comparison article. |
| Amplitude | Found | Amplitude MCP — 24 tools, OAuth 2.0, described as the most comprehensive in this category (AI Agents output, cohort intelligence, session replay context) | High maturity, appears vendor-backed. |

## 6. Productivity

| Service | Status | MCP / Repo | Notes |
|---|---|---|---|
| Notion | Found | Notion's official MCP server — search, page creation, DB reads, content updates | High maturity, official. Relevant to the ROADMAP's `knowledge` domain if Reda wants a Notion-based knowledge layer instead of/alongside Obsidian. |
| Obsidian | Found but weak | No official Obsidian MCP server confirmed; community-maintained vault connector only (search/update markdown files) | Community-only but functional, and directly relevant since this very Vault (`~/Documents/Obsidian/EtsyOS`) is an Obsidian vault — worth evaluating for the `knowledge` domain given the project already lives in Obsidian. |
| Slack | Found | Official Slack MCP — read channel history, search messages, post updates | High maturity, official. Good fit for the ROADMAP's `notifications` domain (delivery channel). |
| Discord | Found but weak | Community-only Discord MCP servers (e.g. `v-3/discordmcp`) — functional (send/read messages), no official Discord-vendor MCP confirmed | Found but weak; still usable as a `notifications` delivery channel if Reda prefers Discord over Slack. |
| Gmail | Found | Community `j3k0/mcp-google-workspace` and other Gmail MCP servers — context-aware Gmail interaction with OAuth read/write; broader "Google Workspace MCP" per-product family also covers Gmail | Multiple credible, actively-referenced options — stronger than a single fragile repo, so marked Found (not weak) despite no single official Google Gmail-only MCP. |
| Google Calendar | Found | Same Google Workspace MCP ecosystem (`mcp-google-calendar`, `j3k0/mcp-google-workspace`) — read/create events | Found, community, functional. |
| Linear | Found | Official `@linear/mcp-server` | High maturity, official. |
| Jira | Found | Atlassian's official remote MCP server — OAuth-backed, production-ready, covers Jira **and** Confluence | High maturity, official — strongest single result in the entire Productivity category. |

---

## Roadmap Implications (cross-referenced against ROADMAP.md's 12 proprietary skeleton domains)

The ROADMAP currently scaffolds `market`, `seo`, `analytics`, `storage`, `quality`, `competitor`, `pricing`, `assets`, `knowledge`, `experiments`, `notifications`, `publishing` as to-be-built proprietary MCPs. Against this research:

| Domain | Verdict | Why |
|---|---|---|
| `storage` | **Replace with official Cloudflare MCP** | `cloudflare/mcp` already covers R2 natively — building a proprietary R2 client duplicates an existing official server. Highest-confidence "cancel this build" finding in the audit. |
| `market` | **Reduce to orchestration, not a data MCP** | Google Trends, Reddit, Pinterest(weak), Exa/Tavily/Brave/Firecrawl already cover the data-gathering surface. `market` becomes the Research Hub's fan-out/fusion/dedup logic (already an Active requirement in PROJECT.md), not a from-scratch integration. |
| `competitor` | **Reduce to orchestration** | Firecrawl (competitor shop/listing scraping) + the already-validated `etsy`/`printify` MCPs cover the raw data; `competitor` becomes analysis/scoring logic on top, not a new external integration. |
| `seo` | **Partially covered** | Search Console MCP (fragmented but real) covers keyword/impression data. Title/tag/description *generation* is an LLM prompting task, not an external integration — stays in-house but is business logic, not an MCP-shaped problem. |
| `analytics` | **Mostly covered** | GA4(weak)/PostHog/Amplitude/Mixpanel/Clarity/Search Console are all real MCPs. Proprietary `analytics` domain reduces to a cross-source aggregation/dashboard layer. |
| `assets` | **Mostly covered** | Figma/Canva/Unsplash/Pexels/R2 all have real MCPs. Proprietary `assets` domain reduces to lifecycle/versioning logic linking generated assets to listings — genuinely proprietary but thin. |
| `knowledge` | **Partially covered** | Notion (official, high maturity) and Obsidian (weak but directly relevant — this Vault *is* Obsidian) both exist. If `knowledge` is a document store, prefer one of these over building one. If it's really an internal pattern/learning DB, Supabase/PostgreSQL MCP (both official, both Found) is the right persistence layer either way — not a new proprietary MCP. |
| `experiments` | **Possibly redundant** | PostHog's official MCP already ships an experiments/A-B-testing tool category. If PostHog is adopted for `analytics`, `experiments` may not need its own MCP at all — flag for the scoring phase to decide together. |
| `notifications` | **Reduce to a thin dispatcher** | Slack (official) / Discord (weak) / Gmail (found) are real delivery-channel MCPs. `notifications` becomes a LOW-complexity proprietary dispatcher that routes to these channels, not a from-scratch integration per channel. |
| `publishing` | **Genuinely proprietary, but thin** | No MCP exists for "orchestrate Etsy+Printify publish sequencing" — this is EtsyOS's own business logic. LOW-MEDIUM complexity since the heavy lifting (actual API calls) is already done by the validated `etsy`/`printify` MCPs; `publishing` just sequences/gates those calls. |
| `pricing` | **Confirmed genuinely proprietary** | Pricing strategy/calculation is not an external service at all — no service in the named ~50 maps to it. Correctly stays in-house; not part of this MCP audit's scope. HIGH complexity is inherent to the business logic itself (multi-factor pricing model), unrelated to MCP availability. |
| `quality` | **Confirmed genuinely proprietary** | No MCP exists for Etsy-policy/copyright/duplicate-image detection — no named external service maps to this. Correctly stays in-house. MEDIUM-HIGH complexity (image similarity hashing, policy rule engine) — flag for deeper research before Phase 4 planning. |

**Net effect**: of the 12 domains ROADMAP.md scaffolded as proprietary builds, only `pricing` and `quality` are confirmed to have zero applicable external MCP (genuinely proprietary by nature, not by gap). `storage` should be cancelled outright in favor of the official Cloudflare MCP. The remaining 9 domains (`market`, `seo`, `analytics`, `assets`, `knowledge`, `experiments`, `notifications`, `publishing`, `competitor`) are substantially or partially covered by existing MCPs and should shrink from "build an MCP" to "install existing MCP(s) + build a thin orchestration/business-logic layer above the Adapter Layer" — consistent with the milestone's core "never build a proprietary MCP when a mature open-source one exists" principle.

## Anti-Features (scope-creep risks surfaced by this audit)

| Risk | Why it looks appealing | Why problematic | Alternative |
|---|---|---|---|
| Installing a dedicated MCP per social platform (Twitter/X, TikTok, Instagram) | "More data sources = better market research" | All three resolve to commercial hosted-API wrappers with real ToS/scraping-legality exposure, and duplicate signal already available (cheaper, lower-risk) via Google Trends + Reddit + Pinterest | Start with Trends/Reddit/Pinterest/Exa/Tavily/Firecrawl; add a social-scraping aggregator only if a specific gap is proven, and route it through the security-review gate (license/ToS/permissions) before install. |
| Building a proprietary `storage` MCP for R2 (as ROADMAP.md currently plans) | Already scaffolded, "just finish what's started" | Directly duplicates the official, actively-maintained `cloudflare/mcp` — pure wasted effort and an unnecessary maintenance burden going forward | Install `cloudflare/mcp`, retire the `storage` skeleton. |
| Treating `experiments` as an automatic proprietary build | It's on the roadmap, ordering suggests it's needed | PostHog's official MCP already ships experiments/A-B tooling as part of its 27-tool surface — building a parallel one risks two disconnected sources of truth for the same concept | Decide PostHog-vs-proprietary once, not per-feature; if PostHog is chosen for analytics, reuse its experiments tools. |

## Sources

- [modelcontextprotocol/servers (official reference servers)](https://github.com/modelcontextprotocol/servers)
- [wong2/awesome-mcp-servers](https://github.com/wong2/awesome-mcp-servers)
- [Smithery.ai server registry](https://smithery.ai/servers)
- [Glama MCP directory](https://glama.ai/mcp/servers)
- [mcpservers.org](https://mcpservers.org/)
- [PulseMCP server directory](https://www.pulsemcp.com/servers)
- [Docker official MCP registry](https://github.com/docker/mcp-registry)
- [github/github-mcp-server](https://github.com/github/github-mcp-server)
- [tavily-ai/tavily-mcp](https://github.com/tavily-ai/tavily-mcp)
- [exa-labs/exa-mcp-server](https://github.com/exa-labs/exa-mcp-server)
- [firecrawl/firecrawl-mcp-server](https://github.com/firecrawl/firecrawl-mcp-server)
- [spences10/mcp-omnisearch](https://github.com/spences10/mcp-omnisearch)
- [trendsmcp/trends-mcp](https://github.com/trendsmcp/trends-mcp) / [trendsmcp/google-trends-mcp](https://github.com/trendsmcp/google-trends-mcp)
- [cloudflare/mcp](https://github.com/cloudflare/mcp)
- [Supabase MCP Server](https://supabase.com/features/mcp-server)
- [Figma Developer Docs — Figma MCP server](https://developers.figma.com/docs/figma-mcp-server/)
- [Microsoft Clarity blog — Clarity MCP server](https://clarity.microsoft.com/blog/introducing-the-microsoft-clarity-mcp-server-a-smarter-way-to-fetch-analytics-with-ai/)
- [PostHog MCP](https://www.pulsemcp.com/servers?q=posthog) (mcp.posthog.com/mcp)
- [Amplitude — Best MCP servers for product analytics comparison](https://amplitude.com/compare/best-mcp-servers-for-product-analytics)
- [Lodd — Every analytics tool with an MCP, compared](https://lodd.dev/blog/analytics-mcp-comparison)
- [Atlassian official Jira/Confluence remote MCP](https://www.tinyfish.ai/blog/best-mcp-servers-for-claude-code)
- [ChatForest — Best E-Commerce MCP Servers in 2026](https://chatforest.com/guides/best-ecommerce-mcp-servers/)
- [ChatForest — MCP and Fashion/Retail Technology](https://chatforest.com/guides/mcp-fashion-retail-technology/)
- Etsy MCP already validated in EtsyOS: `DynamicEndpoints/etsy-mcp` (Smithery/Glama) confirms independent ecosystem existence
- Amazon Selling Partner API MCP fragmentation: `jay-trivedi/amazon_sp_mcp`, `mattcoatsworth/AmazonSeller-mcp-server`, `Deltologic/datadoe-mcp`
- Google Search Console MCP fragmentation: `surendranb`, `garethcull`, `crunchtools`, `ncosentino`, `metehan777`, `saurabhsharma2u`, `ahonn`, `Shin-sibainu` (all on GitHub)

---
*Feature research for: EtsyOS MCP Ecosystem — Features dimension*
*Researched: 2026-07-22*
