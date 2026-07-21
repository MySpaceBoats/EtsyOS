# Stack Research

**Domain:** MCP (Model Context Protocol) registry + manager + multi-MCP orchestration layer, bolted onto an existing Node/TypeScript + GitHub Actions (ephemeral runners) + Cloudflare R2 platform
**Researched:** 2026-07-22
**Confidence:** MEDIUM-HIGH (official MCP org sources = HIGH; vendor/aggregator blog posts = MEDIUM; architecture-fit judgment calls for EtsyOS specifically = flagged inline)

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| `@modelcontextprotocol/sdk` (TypeScript) | `^1.29.0` (v1.x — pin exact, do not float `^` in production lockfile) | Official client/server SDK — the Adapter Layer talks to every MCP (etsy, printify, higgsfield, and future ones) through this, never a hand-rolled JSON-RPC client | Official, spec-compliant, already the implicit dependency of every MCP server EtsyOS vendors/npm-installs. A v2 SDK (2026-07-28 MCP spec) enters beta around the same date as this research — stay on v1.x for this milestone; v1 gets security fixes for ≥6 months after v2 ships, so there is no urgency to jump. **HIGH confidence** (official GitHub releases). |
| MCP Registry `server.json` schema (from `modelcontextprotocol/registry`) | API v0.1 (frozen, stable, no breaking changes since Oct 2025) | Schema to model `mcp-registry.yaml` on — fields: name, description, repository, version, `packages[]` (registry_type: npm/pypi/docker/nuget + identifier + version), `remotes[]` (url + transport) | Don't invent a bespoke registry schema. The official registry (backed by Anthropic, GitHub, PulseMCP, Microsoft) already solved "how do you describe an MCP server + where its code lives + how to run it" and the API has been frozen and stable since Oct 2025 — copying its shape means EtsyOS's internal registry could, if ever useful, be diffed against or even published to the public registry with minimal transformation. **HIGH confidence.** |
| Node.js MCP process supervisor: **plain `child_process` + a small custom supervisor**, not pm2/Kubernetes | Node 20+ (already implied by `--experimental-strip-types`) | Spawns each local (npm/stdio) MCP server per workflow run, tracks PID/exit code/stderr, restarts on crash within the run | EtsyOS's Workflow Engine is fundamentally ephemeral (GitHub Actions runners, no long-lived host) — heavyweight always-on supervisors (pm2 daemon, Kubernetes-based MCP Gateway) assume a persistent process host that doesn't exist yet in this architecture. Building a ~150-line supervisor wrapping `child_process.spawn` + the SDK's stdio transport is simpler and matches the ladder ("stdlib does it? use it"). **MEDIUM confidence** (architecture-fit judgment, not an external standard). |
| `mcp-proxy` (npm, `punkpeye/mcp-proxy`) | latest (check npm at implementation time) | Optional: wraps a stdio MCP server as streamable-HTTP/SSE — only needed if the Research Hub or Control Center needs to reach an MCP over HTTP instead of spawning a local stdio process per call | TypeScript, lightweight, single purpose (stdio→HTTP bridge), no database/deployment overhead — the right size for "front several local MCPs with one HTTP surface" without adopting a full gateway platform. **MEDIUM confidence** (small OSS project, verify maintenance activity before depending on it for anything Tier 0). |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `execa` | `^9.x` | Cleaner child-process spawning/streaming than raw `child_process` (typed, promise-based, better stderr capture) | If the custom MCP supervisor above needs anything beyond trivial spawn/kill — avoids reinventing process-lifecycle edge cases |
| `@opentelemetry/api` + `@opentelemetry/sdk-node` | `^1.x` / `^0.55+` | Instrument every MCP tool call (latency, error rate, call volume) using the OpenTelemetry GenAI semantic conventions for agent/tool spans | Adapter Layer instrumentation for the MCP Manager's "latency/health/logs" requirement — vendor-neutral, so switching the eventual sink (see below) never requires re-instrumenting |
| `zod` | `^3.x` (already MCP-SDK-adjacent — most MCP servers use it for tool schemas) | Validate `mcp-registry.yaml` entries and the config passed to each adapter at load time | Registry/config loading — catches a malformed registry entry before a routine tries to spawn a broken MCP mid-run |
| `js-yaml` | `^4.x` | Parse/write `mcp-registry.yaml` | The registry is explicitly specified as YAML in PROJECT.md — this is the standard Node YAML parser, no reason to deviate |
| `@octokit/rest` | `^21.x` | Query GitHub (stars, last commit, release cadence, open issues) as scoring signals for the maturity/maintenance axis of the MCP scoring model | Weekly auto-update routine and initial audit — GitHub API is the only reliable source for "is this MCP still maintained" across npm-published and git-submodule-vendored candidates alike |
| `osv-scanner` (Google, Go binary) or `npm audit` | latest | Dependency vulnerability scanning per candidate/installed MCP, feeding the security score and the "Security pass" report requirement | `npm audit` is already available (zero new dependency) for npm-installed MCPs; `osv-scanner` additionally covers git-submodule-vendored code (like `etsy-mcp-2026-complete`) where `npm audit` alone won't see the full dependency tree if it's a separate package |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| Official MCP Registry API (`registry.modelcontextprotocol.io`) | Primary source of truth for canonical MCP metadata during the audit | Queryable REST API, frozen/stable since Oct 2025 (~9,650+ latest-server records as of mid-2026). Use as the first-pass discovery source, not a scrape target. |
| Glama (`glama.ai/mcp`) | Secondary discovery + best filtering (by category, by transport, by auth) | Positions itself as a metaregistry aggregating the official registry plus more (~22,000+ servers). Good for the 6-category audit sweep (Market Research, Product Platforms, Assets, Development, Analytics, Productivity) because of its filter UI — but it is a third-party aggregator, not an API of record; treat its data as a discovery lead, verify against the server's own repo before scoring. |
| PulseMCP | Popularity/usage signal (estimated weekly visits per server) | Useful as one scoring input (community adoption) alongside GitHub stars — not a replacement for the official registry or a repo-level maintenance check |
| Awesome MCP Servers list (GitHub, community-curated) | Cross-check / sanity list, catches well-known servers that may be under-indexed in the newer registries | Free, no API — read directly, low priority relative to the two above |
| Smithery (CLI: `npx @smithery/cli`) | Convenience installer for some servers; **do not** depend on Smithery-hosted remote endpoints for anything Tier 0/production | Smithery's own hosted-remote-server option introduces a third-party runtime dependency EtsyOS doesn't control — fine for local dev/testing a candidate MCP quickly, wrong choice for the actual install pipeline this milestone builds (which should install directly from npm/PyPI/git per the official registry's `packages[]` pointer, same pattern already used for `etsy`/`printify`) |
| mcp.so | Tertiary discovery only (largest raw count, ~20,000+, least curated) | Use only if the two primary sources above miss a category; expect noisier, less-verified listings |
| Docker MCP Catalog / Toolkit (Docker Desktop feature) | Reference for containerized MCP servers, and inspiration for the Adapter Layer's Docker-based install path | 200+ curated, containerized MCP servers with built-in sandboxing. **Important architecture caveat**: Docker MCP Toolkit is designed around a persistent Docker Desktop host — EtsyOS's production surface is ephemeral GitHub Actions runners with no persistent host today. Recommendation: use the Catalog as a *source of vetted Docker images* (pin by digest, run via `docker run` inside the GH Actions job when a candidate MCP ships Docker-only), not as a dependency on Docker Desktop's UI/dashboard layer. |

## Installation

```bash
# Adapter Layer core
npm install @modelcontextprotocol/sdk@1.29.0 execa zod js-yaml

# Observability (OpenTelemetry, GenAI semantic conventions)
npm install @opentelemetry/api @opentelemetry/sdk-node @opentelemetry/exporter-trace-otlp-http

# Scoring model inputs (audit tooling, dev-only)
npm install -D @octokit/rest

# Optional: only if the Research Hub needs an HTTP-facing aggregation point
# instead of spawning stdio processes directly (see "Alternatives Considered")
npm install mcp-proxy

# Security scanning (dependency vulns) — dev/CI only
npm install -D osv-scanner   # or rely on `npm audit` (already built in)
```

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|--------------------------|
| Model `mcp-registry.yaml` on the official MCP Registry `server.json` schema | Design a fully custom registry schema from scratch | Never for this milestone — PROJECT.md's own principle ("never build proprietary when mature exists") applies to the registry *format* too, not just the servers it lists |
| Thin custom supervisor over `child_process`/`execa`, scoped to per-run process lifecycle | pm2 (process manager), Docker Compose + MCPHub dashboard, Microsoft MCP Gateway (Kubernetes) | If/when EtsyOS's Workflow Engine moves off pure GitHub Actions cron to a persistent host (Cloudflare Containers/Workers, a small VPS, etc. — see PROJECT.md constraint on Cloudflare compatibility). At that point MCPHub ("Docker Compose + Dashboard for MCP servers") is worth revisiting since it would give a dashboard partially overlapping the Control Center's MCP Center for free — evaluate whether that overlap is worth taking on a second UI or whether Control Center should stay the single pane of glass. |
| Direct npm/git/Docker install per the official registry's `packages[]` pointer | Smithery-hosted remote MCP servers | Fast local prototyping of a *candidate* MCP during the audit phase, never for the final installed/production set — hosted-remote introduces an availability/auth dependency on a third party EtsyOS doesn't control, similar in kind to the Higgsfield remote-MCP risk already flagged in CONCERNS.md |
| Official MCP Registry + Glama + PulseMCP as primary/secondary/tertiary discovery | Exhaustive scrape of every directory (mcp.so, MCP Marketplace, every "awesome-mcp" fork) | Only if the audit genuinely can't find a candidate for a required category via the top 3 sources — going further has diminishing returns given ~9,650+ registry entries already |
| OpenTelemetry GenAI semantic conventions, exported to whatever sink is cheapest right now (console/JSON → `Logs/` convention already used in the repo) | Full Prometheus + Grafana stack, or a paid platform (Datadog LLM Observability, Grafana Cloud) | Once there's a persistent host to scrape from, or once MCP call volume/incident frequency justifies dashboards over log files — premature today given GitHub Actions runners can't be scraped by Prometheus between runs |
| `mcp-proxy` (punkpeye) as a lightweight stdio→HTTP bridge, used only if needed | ContextForge (IBM) — full registry+gateway+virtual-server platform | If EtsyOS's MCP layer ever needs to compose/aggregate MCP + A2A agents + REST/gRPC behind one endpoint with policy enforcement at platform scale — currently overkill: it's a persistent Python service with its own DB, a much larger operational surface than a 3-server (soon ~5-8 server) fleet needs |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|--------------|
| Building a proprietary MCP discovery scraper against directory websites (Smithery/Glama/mcp.so HTML) | The official registry and Glama both expose queryable APIs; scraping HTML is fragile, against most of these sites' ToS, and duplicates work already done by the "metaregistry" concept | Official Registry API first, Glama API second — both are designed to be queried programmatically |
| Microsoft MCP Gateway (Kubernetes-native reverse proxy/control plane) for this milestone | Assumes a Kubernetes cluster; EtsyOS has no cluster, no persistent compute — adopting it now means standing up infrastructure this project doesn't otherwise need, purely to run 3-8 MCP servers | Thin custom Adapter Layer + supervisor (see Core Technologies); revisit only if EtsyOS becomes a genuinely long-running, multi-tenant service |
| pm2 as a permanent architectural dependency | Solves a problem (long-lived process supervision, restart policies, log rotation) that doesn't exist yet on ephemeral GitHub Actions runners — adds a daemon model that has to be reasoned about even though nothing stays running between workflow invocations | Per-run `execa`-based spawn/track/kill inside the Adapter Layer; reconsider pm2 only alongside a move to persistent hosting |
| Auto-generating MCP client code from OpenAPI specs / building a custom RPC layer instead of using `@modelcontextprotocol/sdk` | MCP already *is* the standardized RPC layer here — going around the SDK to hand-roll JSON-RPC framing reinvents a solved, versioned protocol and breaks compatibility with every third-party MCP server EtsyOS installs | `@modelcontextprotocol/sdk` client APIs, used uniformly by the Adapter Layer for every MCP (local stdio, npm, git-submodule-vendored, remote HTTP alike) |
| Treating Smithery/mcp.so hosted-remote as equivalent in trust/availability to a self-hosted npm/git-installed MCP | No control over uptime, auth continuity, or version pinning for a third party's hosted runtime — same risk class already identified for Higgsfield in CONCERNS.md | Prefer self-hosted (npm-installed, git-vendored, or self-run Docker image) wherever a mature package/repo exists; reserve "remote hosted MCP" as a last resort per-candidate, flagged clearly in the registry's `remotes[]`/status field |
| `.mcpb` (MCP Bundle / Desktop Extension) packaging for this milestone | `.mcpb` is built for one-click install into desktop apps (Claude Desktop, MCP for Windows) — EtsyOS's install pipeline targets GitHub Actions/CI and a web Control Center, not a desktop app installer flow. Adopting it now solves a distribution problem EtsyOS doesn't have. | Standard npm package / git submodule / Docker image, matching the pattern `etsy` and `printify` already use; revisit `.mcpb` only if Control Center ever needs to hand a bundle to a human operator's local Claude Desktop |

## Stack Patterns by Variant

**If the candidate MCP ships as an npm package (majority case, like `printify`):**
- Install with an **exact** pinned version in `package.json` (no `^`/`~`), commit `package-lock.json`, run `npm ci` in CI/GitHub Actions.
- Because npm is already the project's package manager and this is exactly the `printify` pattern already validated — no new tooling needed, just discipline (exact pins) that the audit/weekly-update routine can programmatically bump and re-test rather than silently float.

**If the candidate MCP has no npm package and must be vendored as a git submodule (like `etsy-mcp-2026-complete`):**
- Pin the submodule to a specific commit SHA (not a branch), document provenance/license in `THIRD_PARTY_NOTICES.md` (existing convention), track dirty-submodule state as a Tier-appropriate CONCERNS.md item (already flagged for `etsy-mcp-2026-complete`).
- Because this is already the established, working pattern for `etsy` — extend it rather than introducing a second vendoring mechanism.

**If the candidate MCP is Docker-only (no npm/PyPI package, ships as an image):**
- Pin by image digest (`image@sha256:...`), not a mutable tag; run via `docker run` as a step inside the relevant GitHub Actions job (ephemeral, matches the runner model) rather than assuming a long-lived Docker host.
- Because GitHub-hosted runners already have Docker available out of the box — this avoids introducing Docker Desktop/Compose as a new persistent-host dependency while still letting EtsyOS use Docker MCP Catalog-listed servers.

**If the candidate MCP is remote/hosted only (like `higgsfield`):**
- No version pinning possible from EtsyOS's side — the registry entry must instead record the endpoint URL, auth mechanism, and an explicit "no version control, availability risk" flag so the scoring model penalizes it appropriately and the security report calls it out by name.
- Because this is a fundamentally different risk class than a package/image EtsyOS controls the version of — the registry schema needs a field for this (mirrors the official registry's `remotes[]` array), not just an ad hoc note.

**If/when EtsyOS's Workflow Engine moves off pure GitHub Actions cron to a persistent host:**
- Reconsider `mcp-proxy`/MCPHub-style aggregation and OpenTelemetry export to a real dashboard (Grafana Cloud free tier or self-hosted SigNoz) instead of file-based logs.
- Because persistent-host assumptions (long-lived processes to supervise, metrics to scrape) only become true at that point — building for them now is premature per the ladder's YAGNI step.

## Version Compatibility

| Package A | Compatible With | Notes |
|-----------|------------------|-------|
| `@modelcontextprotocol/sdk@1.29.0` | Node.js 18+ (project already effectively on 20+ via `--experimental-strip-types`) | v1.x SDK remains the production-supported line through at least ~2026-Q4 given the 6-month post-v2-release support window; do not jump to v2 mid-milestone unless a specific v2-only feature is required |
| `etsy-mcp-2026-complete` (vendored submodule) / `@tsavo/printify-mcp@^0.1.1` | `@modelcontextprotocol/sdk` (whatever version each vendors internally) | Existing, already validated — no change needed; the new Adapter Layer wraps these as MCP *clients* via the SDK, it does not need their internal SDK versions to match its own as long as both speak the same wire protocol version |
| `mcp-proxy` (punkpeye) | MCP servers using stdio transport specifically | Confirm before adopting: this package explicitly targets stdio→HTTP/SSE bridging; if a candidate MCP is already remote-HTTP (like `higgsfield`), no proxy is needed at all |
| Docker MCP Catalog images | GitHub Actions `ubuntu-latest` runners (Docker pre-installed) | Verify each candidate image's declared platform (`linux/amd64` vs `arm64`) matches the runner architecture before pinning a digest |

## Sources

- [modelcontextprotocol/registry (GitHub)](https://github.com/modelcontextprotocol/registry) — official registry service, schema, API freeze status — HIGH confidence
- [Introducing the MCP Registry (MCP blog, 2025-09-08)](https://blog.modelcontextprotocol.io/posts/2025-09-08-mcp-registry-preview/) — launch, backers (Anthropic/GitHub/PulseMCP/Microsoft) — HIGH confidence
- [The MCP Registry — modelcontextprotocol.io/registry/about](https://modelcontextprotocol.io/registry/about) — official docs — HIGH confidence
- [registry.modelcontextprotocol.io](https://registry.modelcontextprotocol.io/) — live API endpoint — HIGH confidence
- [modelcontextprotocol/typescript-sdk (GitHub releases)](https://github.com/modelcontextprotocol/typescript-sdk/releases) — SDK version/v2 beta timeline — HIGH confidence
- [@modelcontextprotocol/sdk — npm](https://www.npmjs.com/package/@modelcontextprotocol/sdk) — current published version — HIGH confidence
- [modelcontextprotocol/mcpb (GitHub)](https://github.com/modelcontextprotocol/mcpb) / [Adopting the MCP Bundle format (.mcpb) — MCP blog](https://blog.modelcontextprotocol.io/posts/2025-11-20-adopting-mcpb/) — bundle format, scope (desktop install) — HIGH confidence
- [Best Open Source MCP Gateways in 2026 — getmaxim.ai](https://www.getmaxim.ai/articles/best-open-source-mcp-gateways-in-2026/) — gateway landscape survey — MEDIUM confidence (vendor content, cross-checked against multiple sources below)
- [Best Open Source MCP Gateways 2026 — lunar.dev](https://www.lunar.dev/post/the-best-open-source-mcp-gateways-in-2026) — corroborates ContextForge/Pomerium/Open Edison/MCPHub landscape — MEDIUM confidence
- [e2b-dev/awesome-mcp-gateways (GitHub)](https://github.com/e2b-dev/awesome-mcp-gateways) — community-curated gateway list — MEDIUM confidence
- [Docker MCP Toolkit — docker.com](https://www.docker.com/blog/mcp-toolkit-mcp-servers-that-just-work/) and [Docker MCP Catalog and Toolkit — docs.docker.com](https://docs.docker.com/ai/mcp-catalog-and-toolkit/) — official Docker docs — HIGH confidence
- [Best MCP Registries in 2026 — truefoundry.com](https://www.truefoundry.com/blog/best-mcp-registries) — directory catalog-size comparison — MEDIUM confidence
- [Compare MCP Platforms — mcpize.com](https://mcpize.com/alternatives) — Smithery/Glama/mcp.so/Apify comparison — MEDIUM confidence
- [MCP Server Observability in Production — niteagent.com](https://niteagent.com/blog/2026-06-10-mcp-server-observability-guide/) and [MCP Observability with OpenTelemetry — signoz.io](https://signoz.io/blog/mcp-observability-with-otel/) — OTel GenAI conventions for MCP spans — MEDIUM confidence
- [punkpeye/mcp-proxy (GitHub)](https://github.com/punkpeye/mcp-proxy) / [mcp-proxy — npm](https://www.npmjs.com/package/mcp-proxy) — stdio→HTTP/SSE bridge — MEDIUM confidence (small OSS project, verify maintenance before Tier 0 use)
- EtsyOS internal: `.planning/PROJECT.md`, `MCP.md`, `.planning/codebase/STACK.md`, `.planning/codebase/INTEGRATIONS.md`, `.mcp.json` — existing architecture/constraints, ground truth for fit judgments above

---
*Stack research for: MCP registry + manager + orchestration layer (EtsyOS)*
*Researched: 2026-07-22*
