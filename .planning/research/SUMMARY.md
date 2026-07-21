# Project Research Summary

**Project:** EtsyOS — MCP Ecosystem milestone
**Domain:** MCP (Model Context Protocol) registry, adapter/supervision layer, and multi-MCP orchestration for an existing Etsy/Printify print-on-demand automation platform
**Researched:** 2026-07-22
**Confidence:** MEDIUM-HIGH

## Executive Summary

This milestone is infrastructure, not a new product: EtsyOS already runs two production MCPs (`etsy`, `printify`) validated against the "prefer mature open-source over proprietary" principle, and this work generalizes that principle across ~50 candidate integrations in 6 categories (Market Research, Product Platforms, Assets, Development, Analytics, Productivity). The single most important research finding is that the existing `ROADMAP.md` scaffolds 12 domains as proprietary MCP builds, but the feature audit shows only **2 of those 12 (`pricing`, `quality`) are genuinely proprietary** — the rest (`storage`, `market`, `competitor`, `seo`, `analytics`, `assets`, `knowledge`, `experiments`, `notifications`, `publishing`) are substantially or fully covered by existing, often official, MCP servers (Cloudflare for R2/storage outright cancels a planned proprietary build). The roadmap should therefore center on **audit → adapter layer → install pipeline → orchestration → control surface**, not on building 12 domain MCPs from scratch.

The recommended technical approach is deliberately unglamorous and matched to EtsyOS's actual runtime: no persistent host exists (GitHub Actions ephemeral runners + Cloudflare), so the MCP Manager is a thin invoked library (`Core/mcp/`) rather than a gateway daemon, MCP processes are supervised with `child_process`/`execa` per-run rather than pm2/Kubernetes, and the registry/status split (git-tracked `mcp-registry.yaml` for identity/decisions vs. a disposable SQLite-in-R2 store for live health/latency) avoids both git-diff noise and a new hosted database. The Adapter Layer (ports-and-adapters, one typed interface per MCP domain) is the architectural fulcrum: it is the only place import of `MCP/<domain>` is allowed, and it is where every fleet-wide safety control (write-gate, credential scoping, telemetry) must live.

The dominant risk category is security at fleet scale, not any single technology choice. Presence in an MCP registry/marketplace is not a vetting signal (a real 2025 incident — a popular Postmark MCP silently BCC'ing every email after a routine-looking update — is the cautionary case), so the scoring model must hard-gate security as its own dimension (not averaged with popularity), tool-description hashing/diffing must be built into the install pipeline from day one, and credentials must be least-privilege and centrally brokered through the Adapter Layer rather than reused across MCP categories. A second, EtsyOS-specific risk is repeating known footguns at 10-20x scale: the existing dirty git-submodule state and lack of a write-gate on `etsy`/`printify` (already flagged in `CONCERNS.md`) will reproduce across dozens of new installs unless a single documented vendoring/credential/write-gate policy is adopted before the first new MCP is installed.

## Key Findings

### Recommended Stack

Core dependency is `@modelcontextprotocol/sdk` (TypeScript, pin `1.29.0` exact, stay on v1.x through this milestone — v2 is only entering beta). Model the internal `mcp-registry.yaml` directly on the official MCP Registry's frozen `server.json` schema rather than inventing a bespoke format. Process supervision is a small custom wrapper over `child_process`/`execa` (no pm2/Kubernetes — there is no persistent host to justify it). Supporting libraries: `zod` + `js-yaml` for registry parsing/validation, `@opentelemetry/api`/`sdk-node` (GenAI semantic conventions) for per-call telemetry, `@octokit/rest` for maintenance/maturity scoring signals, and `npm audit`/`osv-scanner` for dependency vulnerability scanning per candidate MCP.

**Core technologies:**
- `@modelcontextprotocol/sdk` — uniform client for every MCP (local stdio, npm, git-vendored, remote HTTP) — official, spec-compliant, avoids hand-rolled JSON-RPC
- Official MCP Registry `server.json` schema — shape for `mcp-registry.yaml` — frozen/stable since Oct 2025, avoids a proprietary registry format
- Thin custom supervisor (`child_process`/`execa`) — matches the ephemeral-runner reality; heavyweight gateways (Microsoft MCP Gateway, MCPHub) assume a persistent host EtsyOS doesn't have
- `@opentelemetry/api`/`sdk-node` — vendor-neutral instrumentation for the MCP Manager's latency/health/logs requirement

### Expected Features

Feature research audited ~50 named services across 6 categories against real MCP availability. Net finding: of ROADMAP.md's 12 proprietary domain skeletons, only `pricing` and `quality` have zero applicable external MCP — everything else should shrink from "build" to "install existing + thin orchestration layer."

**Must have (table stakes):**
- `mcp-registry.yaml` populated per the official schema, with maturity/compat/status metadata
- Scoring model with security as a hard-gated (not averaged) dimension
- Automated install pipeline covering install/config/tests/docs/monitoring/versioning
- Adapter Layer enforcing "no business module calls an MCP directly"

**Should have (competitive/differentiating for this project):**
- Research Hub fan-out across Trends/Pinterest/Reddit/Exa/Firecrawl/Etsy/Printify with fusion/dedup/scoring
- Control Center "MCP Center" as single pane of glass (list/status/latency/logs/actions)
- Weekly auto-update routine that re-scores security on every version bump, not just diffing version numbers

**Defer / cancel outright:**
- Proprietary `storage` MCP — cancel, use official `cloudflare/mcp` (already covers R2)
- Dedicated per-social-platform MCPs (Twitter/X, TikTok, Instagram) — commercial hosted wrappers with real ToS/legality risk; Trends+Reddit+Pinterest+Exa/Tavily/Firecrawl already cover the market-research signal at lower risk
- Building `experiments` as an automatic proprietary domain — PostHog's official MCP already ships an experiments/A-B toolset; decide PostHog-vs-proprietary once, not per-feature

### Architecture Approach

The milestone retrofits 4 new components into EtsyOS's existing 4-layer chain (`GitHub Actions → Routines → Agents → MCP/<Domain> → External services`) without inventing a new topology. A new **Adapter Layer** (`Adapters/<domain>/`, sibling to `MCP/`) becomes the only code path an Agent may use to reach an MCP — ports-and-adapters/hexagonal pattern, one typed interface per domain, owning write-gate enforcement, retries, and telemetry emission. The **MCP Manager** (`Core/mcp/` + two routines) is an invoked library, not a daemon — it reads `mcp-registry.yaml` at the start of each routine and writes to a disposable SQLite-in-R2 status store, since GitHub Actions runners have no persistent host to supervise across calls. The **Research Hub** is modeled as an Agent (not a 5th layer) doing bounded scatter-gather (`Promise.allSettled` fan-out with per-adapter timeout) across ~7 adapters, normalizing/deduping/scoring results into `Knowledge/`. The **Control Center "MCP Center"** extends the existing Obsidian `05-MCP/` folder as a read-only projection of registry + status store — never a second source of truth.

**Major components:**
1. **Adapter Layer** (`Adapters/<domain>/`) — sole choke point between Agents and MCPs; write-gate, retry/backoff, telemetry
2. **MCP Manager** (`Core/mcp/`) — registry loader, adapter factory, health-check invocation, install/update lifecycle — invoked-library, not a gateway daemon
3. **Research Hub** (`Agents/Research-Hub-Agent/`) — bounded parallel fan-out, normalize/dedupe/score, writes to `Knowledge/`
4. **Control Center "MCP Center"** (`05-MCP/` extended) — read-only human-facing dashboard over registry (static) + status store (live)

The registry/status split is architecturally load-bearing: `mcp-registry.yaml` (git-tracked, human-reviewed via PR — identity/category/auth/maturity/decision) is deliberately separate from a disposable SQLite status store (health/latency/last-used, synced through R2) to avoid git-diff noise from every routine run and write races across concurrent ephemeral runners.

### Critical Pitfalls

1. **Tool poisoning / "line jumping"** — malicious tool descriptions read as authoritative LLM context before any tool is even called. Avoid: hash and diff tool schemas on every scheduled check, mandatory human review on drift, never auto-merge unreviewed-MCP output into agent context.
2. **Auto-update "rug pull"** — registry/marketplace presence is not vetting (real 2025 Postmark MCP incident: silent update BCC'd every email). Avoid: weekly update routine must re-run the full security scoring dimension on every version bump, not just diff version numbers.
3. **Registry-trust fallacy baked into the scoring model** — popularity/maturity scores can substitute for actual security review under time pressure across 30-50 candidates. Avoid: make security its own hard-gated dimension (pass/fail), never averaged with community/maturity signals.
4. **Secrets sprawl across dozens of MCP configs** — credential-per-MCP scales linearly with no central broker, repeating the existing `MCP/etsy/src/auth.ts` log-leak footgun at scale. Avoid: route all credential resolution through the Adapter Layer/MCP Manager; mandatory revocation on uninstall.
5. **Context-window/rate-limit overload at fleet scale** — connecting all 30-50 MCPs to every agent by default depletes context (observed breakage from ~3-20 servers) and causes shared-API rate-limit collisions invisible to any single MCP's own retry logic. Avoid: on-demand per-routine MCP loading in the Adapter Layer, plus a fleet-wide rate-limit coordinator scoped per upstream vendor.

## Implications for Roadmap

Based on research, suggested phase structure:

### Phase 1: MCP Registry & Systematic Audit
**Rationale:** Everything downstream (scoring, install, adapter, orchestration) depends on knowing what candidates exist and what they're worth — this must come first and is mostly a research/documentation activity, low technical risk.
**Delivers:** `mcp-registry.yaml` (official-schema-modeled) populated across all 6 categories with maturity/compat metadata; per-candidate scoring including a **hard-gated** security dimension; documented accept/reject/build-in-house decision with justification for every candidate (not just finalists).
**Addresses:** FEATURES.md's category-by-category audit findings; the "cancel `storage`, install `cloudflare/mcp`" and "9 of 12 domains shrink to orchestration" findings.
**Avoids:** Pitfall 3 (registry-trust fallacy) — build the hard-gate into the rubric from the start, not retrofitted after the first batch of installs.

### Phase 2: Adapter Layer & Credential Brokering
**Rationale:** The architectural fulcrum — must exist before any new MCP is wired to an Agent, and before the existing `etsy`/`printify` retrofit (import-path swap only, no MCP rewrite) can happen safely.
**Delivers:** `Adapters/<domain>/` ports-and-adapters scaffold for `etsy`/`printify` (retrofit) plus a documented pattern for new domains; centralized least-privilege credential brokering; sanitized error logging as a fleet-wide default (fixes the CONCERNS.md log-leak pattern project-wide, not per-MCP).
**Uses:** `@modelcontextprotocol/sdk`, `zod`, `execa`.
**Implements:** Adapter Layer component from ARCHITECTURE.md.

### Phase 3: MCP Manager & Automated Install Pipeline
**Rationale:** Once candidates are scored (Phase 1) and the adapter contract exists (Phase 2), installation can be automated and supervised — this is where the vendoring-method decision rule (npm exact-pin vs. submodule vs. Docker) and tool-description hashing must be baked in, not bolted on later.
**Delivers:** `Core/mcp/` registry loader + status-store + health-check + adapter-factory; install pipeline with tool-description hash baseline, headless-auth gating, exact-pin/CI dirty-submodule checks; weekly auto-update routine that re-scores security on every version bump (propose-only, never auto-apply).
**Uses:** SQLite-in-R2 status store, OpenTelemetry instrumentation, `@octokit/rest`, `osv-scanner`/`npm audit`.
**Implements:** MCP Manager component; addresses Pitfalls 1, 2, 6, 7 (tool poisoning, rug pull, submodule footgun, headless-auth).

### Phase 4: Research Hub Orchestration
**Rationale:** Depends on Phase 1 (which market-research MCPs were retained) and Phase 2 (adapters must exist per domain before fan-out can call them) — sequenced after the foundation is supervised and safe.
**Delivers:** Bounded scatter-gather fan-out (`Promise.allSettled`, ~7 adapters, per-call timeout) with normalize/dedupe/weighted-score reduce step, writing to `Knowledge/` via `MCP/knowledge`; on-demand per-routine adapter loading (not blanket connection) and per-upstream-vendor rate-limit isolation.
**Delivers:** Trend-discovery-class fan-out queries functional end-to-end.
**Avoids:** Pitfall 8 (context/rate-limit overload) — must be designed in, since Research Hub's parallel-fan-out design is exactly where fleet-scale strain first appears.

### Phase 5: Control Center "MCP Center" & Final Reporting
**Rationale:** Last, since it's a read-only projection of state produced by Phases 1-4 (registry + status store) — building it earlier would have nothing real to render.
**Delivers:** `05-MCP/Dashboard.md` extension with list/version/status/latency/errors/logs and install/uninstall/update/restart/test/disable actions routed back through MCP Manager; synthetic functional health checks (not just connectivity) distinguished from connectivity status; final report (installed/recommended-not-installed/rejected-with-justification/in-house/coverage matrix/evolution plan).
**Avoids:** Pitfall 9 (health-check false positives causing alert fatigue) and the UX pitfall of a uniform "green dashboard" masking real failures.

### Phase Ordering Rationale

- Audit (Phase 1) must precede install (Phase 3) because the scoring model's security hard-gate is the thing that prevents the registry-trust fallacy — sequencing it first is a security requirement, not just convenience.
- Adapter Layer (Phase 2) must precede both the install pipeline (Phase 3) and Research Hub (Phase 4) because it's the mandatory choke point — no MCP call is safe to wire in before its adapter exists (Anti-Pattern 1 in ARCHITECTURE.md).
- Control Center (Phase 5) is last because it only ever reads what the other four phases produce; building it earlier risks it becoming (or being tempted to become) a second source of truth.
- This ordering directly avoids Pitfalls 1-2 (poisoning/rug-pull, addressed by building hashing/re-scoring into Phases 1 and 3 from day one) and Pitfall 6 (vendoring inconsistency, addressed by a single documented decision rule in Phase 3 before the first of 30-50 new MCPs is installed).

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 1 (Audit):** Category fragmentation (e.g., Search Console has 8 competing repos, Amazon SP-API has 3) needs a deeper per-candidate comparison pass before scoring — current research identified candidates but did not clone/inspect repos.
- **Phase 3 (Install Pipeline):** Headless-auth verification per candidate MCP (device-code/service-account support) is not confirmable from documentation alone for several vendors — requires direct vendor contact or hands-on testing, flagged explicitly in PITFALLS.md Pitfall 7.
- **Phase 4 (Research Hub):** Fleet-wide rate-limit coordination design needs validation against actual upstream API quotas once specific MCPs are selected in Phase 1 — the correct backoff/circuit-breaker shape depends on which vendors are shared across MCPs.

Phases with standard patterns (skip research-phase):
- **Phase 2 (Adapter Layer):** Ports-and-adapters/hexagonal pattern is well-documented and already partially proven by the existing `etsy`/`printify` MCPs — the retrofit is mechanical.
- **Phase 5 (Control Center):** Read-only dashboard-over-two-stores pattern is already established elsewhere in the vault (e.g., `07-Knowledge/` mirror convention) — no new pattern needed.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | MEDIUM-HIGH | Official MCP SDK/registry sources are HIGH confidence; gateway/observability landscape claims are MEDIUM (vendor blogs, cross-checked across 2+ sources); architecture-fit judgment calls (e.g., custom supervisor vs. pm2) are explicitly flagged as judgment, not external standard |
| Features | MEDIUM | Broad-search pass across 13 total searches, cross-referenced against 6+ directories; individual repos were NOT cloned/inspected for stars/commits/tests — that verification is explicitly deferred to the Phase 1 scoring model |
| Architecture | MEDIUM-HIGH | Existing-codebase facts (current 4-layer chain, `.mcp.json`, existing MCPs) verified by direct file read = HIGH; external pattern claims (gateway landscape, scatter-gather pattern) are MEDIUM, web-sourced and cross-checked across 2+ independent sources |
| Pitfalls | MEDIUM-HIGH | Corroborated across OWASP MCP Top 10, Anthropic engineering blog, Trail of Bits, Datadog, Microsoft, Checkmarx, ReversingLabs/Securelist, and multiple 2025-2026 papers; EtsyOS-specific application is this research's synthesis, not independently re-verified against the codebase beyond what CONCERNS.md already documents |

**Overall confidence:** MEDIUM-HIGH

### Gaps to Address

- **Repo-level verification for scoring:** No candidate MCP repo was cloned/inspected for actual star count, commit recency, or test coverage — Phase 1's scoring model must do this directly, not rely on this research's discovery-pass findings alone.
- **Headless-auth confirmation per vendor:** Several candidate MCPs (especially consumer-SaaS-wrapping ones in Market Research/Assets) have undocumented auth models — Phase 3 must treat this as a required audit step (contact vendor / hands-on test) before any MCP is wired into a scheduled routine.
- **`.mcp.json` reconciliation:** PROJECT.md itself flags this as an open question — whether the existing 3-server `.mcp.json` wiring is migrated into or reconciled with the new Adapter Layer/MCP Manager is not yet decided; must be resolved explicitly in Phase 2, not left as a parallel legacy path (see PITFALLS.md's "Looks Done But Isn't" checklist item on this exact point).
- **Fragmented categories needing a tie-breaker:** Search Console (8 repos), Amazon SP-API (3 repos), Google Trends (3+ near-duplicate repos) have no single dominant winner identified — Phase 1 scoring must pick one per category rather than installing redundant overlapping servers.
- **`mcp-proxy`/small-OSS-project maintenance risk:** Flagged as MEDIUM confidence in STACK.md specifically because it's a small project — verify active maintenance before depending on it for anything Tier 0, only if the HTTP-bridging use case actually materializes.

## Sources

### Primary (HIGH confidence)
- modelcontextprotocol/registry (GitHub) — official registry service/schema
- modelcontextprotocol.io/registry/about and registry.modelcontextprotocol.io — official docs and live API
- modelcontextprotocol/typescript-sdk releases — SDK versioning
- OWASP MCP Top 10 and MCP Security Cheat Sheet
- Trail of Bits — Jumping the line (tool poisoning)
- ReversingLabs — MCP rug-pull attack
- Docker MCP Catalog and Toolkit — docs.docker.com
- Existing EtsyOS docs (direct file read): `.planning/PROJECT.md`, `ARCHITECTURE.md`, `.planning/codebase/ARCHITECTURE.md`, `.planning/codebase/STRUCTURE.md`, `AGENTS.md`, `ROUTINES.md`, `.planning/codebase/CONCERNS.md`, `.mcp.json`

### Secondary (MEDIUM confidence)
- Best Open Source MCP Gateways 2026 — getmaxim.ai / lunar.dev — gateway landscape survey
- MCP Server Observability — signoz.io / niteagent.com — OTel GenAI conventions
- Amplitude — analytics MCP comparison
- ChatForest — Best E-Commerce MCP Servers 2026
- Build5Nines — Multi-Agent Orchestration Design Patterns
- Eclipse Source / Lunar.dev — MCP context overload

### Tertiary (LOW confidence)
- Individual community repo claims (e.g., specific tool counts for eBay/Amazon Ads MCPs) — vendor self-reported, not independently verified; treat as discovery leads for Phase 1 scoring, not final facts

---
*Research completed: 2026-07-22*
*Ready for roadmap: yes*
