# Architecture Research

**Domain:** MCP ecosystem layer for an existing multi-agent Etsy/Printify automation platform (EtsyOS)
**Researched:** 2026-07-21
**Confidence:** MEDIUM-HIGH (existing-codebase facts: HIGH, verified by direct file read; external pattern claims: MEDIUM, web-sourced and cross-checked across 2+ independent sources)

This is not a greenfield design. EtsyOS already has 4 real layers (`GitHub Actions → Routines → Agents → MCP/<Domain> → External services`) with `MCP/etsy` and `MCP/printify` implemented, 12 MCP domains as empty skeletons, and a `.mcp.json` wiring 3 servers directly by name. This research places the milestone's 4 new components — **Adapter Layer**, **MCP Manager**, **Research Hub**, **Control Center "MCP Center"** — into that existing structure without inventing a new topology.

## Standard Architecture

### System Overview

```
┌──────────────────────────────────────────────────────────────────────────┐
│  GitHub Actions (cron)                                                    │
└───────────────────────────────┬────────────────────────────────────────-─┘
                                 │
┌────────────────────────────────┴──────────────────────────────────────────┐
│  Routines/  (Workflow Engine — existing, unchanged)                       │
│  Market-Scan · Trend-Discovery · Publishing · Weekly-Review · ...         │
│  + NEW: Routines/MCP-Audit (weekly)   + extend: Routines/Health-Check     │
└────────────────────────────────┬──────────────────────────────────────────┘
                                 │  (Routine → Agent, unchanged)
┌────────────────────────────────┴──────────────────────────────────────────┐
│  Agents/  (Business Services — existing, unchanged)                       │
│  Market-Agent · Trend-Agent · SEO-Agent · Publishing-Agent · ...          │
│  + NEW: Agents/Research-Hub-Agent  (or shared lib called by Trend-Agent,  │
│    Market-Agent, Competitor-Agent — see Research Hub section)             │
└────────────────────────────────┬──────────────────────────────────────────┘
                                 │  ★ NEW seam — was Agent → MCP directly
┌────────────────────────────────┴──────────────────────────────────────────┐
│  Adapters/<domain>/  (NEW — Adapter Layer, ports-and-adapters)            │
│  Adapters/etsy · Adapters/printify · Adapters/market · Adapters/trends ..│
│  Typed interface per domain; only file allowed to import MCP/<domain>    │
│  Enforces: write-gate/allowlist, retry/backoff, telemetry to MCP Manager  │
└────────────────────────────────┬──────────────────────────────────────────┘
                                 │
┌────────────────────────────────┴──────────────────────────────────────────┐
│  MCP/<Domain>/  (existing — unchanged: etsy, printify, higgsfield, +12)   │
│  Only layer permitted to call external APIs directly                     │
└────────────────────────────────┬──────────────────────────────────────────┘
                                 │
┌────────────────────────────────┴──────────────────────────────────────────┐
│  External Services: Etsy · Printify · Higgsfield · Google Trends ·        │
│  Pinterest · Reddit · Exa · Firecrawl · R2 · ...                         │
└─────────────────────────────────────────────────────────────────────────-─┘

Cross-cutting (reads/writes the Adapter Layer's telemetry, not MCP/ directly):

┌─────────────────────────────┐        ┌─────────────────────────────────┐
│  Core/mcp/  (NEW)           │◄──────►│  mcp-status store (NEW)          │
│  - registry loader          │        │  health · latency · last-used ·  │
│  - adapter factory          │        │  version · error-count           │
│  - health-check invocation  │        │  (SQLite file, R2-synced)        │
│  = "MCP Manager" core logic │        └───────────────┬───────────────-──┘
└──────────────┬──────────────┘                        │
               │ reads (git, static)          reads (dashboard, live)
               ▼                                        ▼
      mcp-registry.yaml (NEW)              Obsidian 05-MCP/ "MCP Center" (NEW)
      identity·category·auth·maturity      list/status/latency/logs/actions
      ·compat·decision·install-method      (never becomes source of truth)
```

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|----------------|------------------------|
| **Adapter Layer** (`Adapters/<domain>/`) | One typed interface per MCP domain; the *only* code path an Agent may use to reach an MCP; owns write-gate/allowlist enforcement, retries/backoff, per-call telemetry emission | Ports-and-adapters (hexagonal) pattern; one `index.ts` exporting a narrow interface (e.g. `EtsyPort.listListing()`), internally calling the MCP client — never re-exports the raw MCP client |
| **MCP Manager** (`Core/mcp/` + `Routines/MCP-Audit`, `Routines/Health-Check` extended) | Lifecycle supervision: install, version pin, health check, restart-on-failure, latency capture, log capture, propose-updates | Not a persistent daemon (EtsyOS has no long-running host) — a library invoked at the start of every routine (reads registry, checks last-known health) plus two routines: hourly health-check writer, weekly audit/update proposer |
| **Research Hub** (`Agents/Research-Hub-Agent/` or shared lib) | Fan a single research query out across N adapters in parallel, normalize, dedupe, score, merge, persist to `Knowledge/` | Scatter-gather / map-reduce over a bounded worker set (~7 adapters); `Promise.allSettled`-style fan-out with per-adapter timeout, not a queue/event bus (traffic volume doesn't justify one) |
| **Control Center "MCP Center"** (Obsidian `05-MCP/` enhanced) | Human-facing read/control surface: list, version, status, latency, errors, logs, install/uninstall/update/restart/test/disable actions | Reads `mcp-registry.yaml` (static) + mcp-status store (live) via a generated status page/Dataview-equivalent; write actions (install/restart) go through MCP Manager, never edit the registry or status store directly |
| `mcp-registry.yaml` (NEW, git-tracked) | Static, human-reviewed source of truth for *what exists* and *why* | One entry per MCP: name, category, transport (stdio/http), auth method, maturity/scoring fields, decision (installed/rejected/in-house), install method, Claude Code/Workflow Engine/Cloudflare/Docker/GH-Actions compat flags |
| mcp-status store (NEW, not git-tracked) | Live, mutable, queryable operational state | SQLite file (or equivalent), written by MCP Manager after every MCP invocation; downloaded/uploaded to R2 at routine start/end since GH Actions runners are ephemeral |

## Recommended Project Structure

```
EtsyOS/
├── Core/
│   └── mcp/                       # NEW — MCP Manager core logic
│       ├── registry.ts            # loads + validates mcp-registry.yaml
│       ├── status-store.ts        # read/write mcp-status (SQLite, R2-synced)
│       ├── health-check.ts        # per-MCP health probe, called by routines
│       └── adapter-factory.ts     # resolves an Adapters/<domain> instance by name
├── Adapters/                      # NEW — Adapter Layer (one per MCP domain)
│   ├── etsy/index.ts              # EtsyPort — wraps MCP/etsy, enforces write-gate
│   ├── printify/index.ts          # PrintifyPort — wraps MCP/printify
│   ├── market/index.ts            # MarketPort — wraps MCP/market (once installed)
│   ├── trends/index.ts            # TrendsPort — wraps a chosen Google-Trends MCP
│   ├── pinterest/index.ts
│   ├── reddit/index.ts
│   ├── exa/index.ts
│   ├── firecrawl/index.ts
│   └── README.md                  # contract: interface per domain, no MCP import elsewhere
├── Agents/
│   └── Research-Hub-Agent/        # NEW — fan-out/merge/dedupe/score orchestrator
│       ├── README.md
│       ├── config.yml             # target adapters per query type, timeouts, weights
│       └── Memory/                # last-run merged results, dedupe cache
├── MCP/                           # existing — unchanged (etsy, printify, +13)
├── Routines/
│   ├── Health-Check/              # existing, hourly — EXTEND to call Core/mcp/health-check
│   └── MCP-Audit/                 # NEW, weekly — version/deprecation scan, proposes registry diff (never auto-applies)
├── mcp-registry.yaml               # NEW, root — static source of truth (git-tracked)
└── 05-MCP/                        # existing Obsidian folder — EXTEND into "MCP Center"
    ├── Dashboard.md                # NEW — reads registry + status store, one row per MCP
    └── <Domain>.md                 # existing per-domain spec pages, now link to live status
```

### Structure Rationale

- **`Adapters/` as a new top-level sibling of `MCP/`, not nested inside it:** keeps the existing `MCP/<Domain>/` contract (README, interface.md, tests) untouched — this milestone must not force a rewrite of the two already-shipped MCPs. Agents change their import target from `MCP/etsy` to `Adapters/etsy`; `MCP/etsy` itself is untouched.
- **`Core/mcp/` for the Manager's core logic:** `Core/` is already documented as "central configuration, global state, entry points read by Claude Code at routine start" and is currently an empty Phase-1 placeholder — this is exactly the Manager's job (every routine needs to know MCP health/config before calling an Agent). No new top-level directory needed for this part.
- **No persistent MCP Manager daemon:** EtsyOS's only compute is ephemeral GitHub Actions runners plus Cloudflare (per stack docs) — there is no long-running host to supervise child processes across calls. Health checks and restarts happen *per routine invocation*, not continuously.
- **Research Hub as an Agent, not a new layer:** it still only talks to Adapters, never to MCP or external services directly — it is business logic (query fan-out strategy, scoring weights) exactly like every other agent, just one that legitimately needs to call several adapters instead of one. Modeling it as a peer of `Trend-Agent`/`Market-Agent` (rather than inventing a 5th architectural layer) keeps the "Routine → Agent → Adapter → MCP" chain unidirectional and unbroken.
- **Control Center lives in the existing `05-MCP/` Obsidian folder, not a new dashboard system:** the project's own anti-pattern list already forbids writing operational data into the vault — `05-MCP/Dashboard.md` must be a read-only projection of the registry + status store, never edited by hand, exactly like the existing `07-Knowledge/` mirror pattern.

## Architectural Patterns

### Pattern 1: Adapter Layer as Ports-and-Adapters (Hexagonal)

**What:** Each `Adapters/<domain>/` exports a narrow, hand-written TypeScript interface (a "port") that names only the operations an Agent actually needs (e.g. `EtsyPort.getListing()`, `EtsyPort.createDraftListing()`), and implements it by calling the underlying `MCP/<domain>` client internally. Agents depend on the port interface, never on the MCP client type.

**When to use:** Always, for every MCP domain EtsyOS uses — this is the concrete mechanism satisfying the milestone's non-negotiable constraint ("no business component calls an MCP directly").

**Trade-offs:** Adds one file of boilerplate per domain; in return gives (a) a single choke point to enforce the Tier-0 write-gate/allowlist flagged in `CONCERNS.md` before `Quality-Agent` exists, (b) a natural mocking seam for the currently-nonexistent Agent unit tests, (c) insulation from upstream MCP tool renames (e.g. if `@tsavo/printify-mcp` changes a tool signature, only `Adapters/printify` needs updating).

**Example:**
```typescript
// Adapters/etsy/index.ts
import { callMcpTool } from "../../MCP/etsy/src/client";
import { recordMcpCall } from "../../Core/mcp/status-store";

export interface EtsyPort {
  getListing(id: string): Promise<Listing>;
  createDraftListing(input: DraftListingInput): Promise<Listing>; // write — gated
}

const WRITE_TOOLS_ALLOWED = process.env.ETSY_WRITE_GATE === "open";

export const etsyAdapter: EtsyPort = {
  async getListing(id) {
    const start = Date.now();
    const result = await callMcpTool("get_listing", { id });
    recordMcpCall("etsy", "get_listing", Date.now() - start, "ok");
    return result;
  },
  async createDraftListing(input) {
    if (!WRITE_TOOLS_ALLOWED) throw new Error("etsy write-gate closed");
    return callMcpTool("create_draft_listing", input);
  },
};
```

### Pattern 2: MCP Manager as invoked-library, not gateway daemon

**What:** Existing open-source options in this space (Microsoft `mcp-gateway`, `lasso-security/mcp-gateway`, `fiberplane/mcp-gateway`, `agentic-community/mcp-gateway-registry`) all assume a persistent host process — a reverse proxy in front of MCP servers running in Kubernetes or Docker Compose, with a control plane and a database. EtsyOS's runtime is ephemeral GitHub Actions runners with no persistent process. Adopting one of these as-is would require running infrastructure the project doesn't have (and doesn't need at single-operator, cron-driven scale).

**When to use:** Build the Manager bespoke as a library (`Core/mcp/`) invoked at the top of each routine, not a standing service. Re-evaluate adopting a real gateway (fiberplane's traffic-capture/health-monitoring model is the closest fit) *only if* EtsyOS later moves to the persistent-worker model already flagged as a future scaling path in `CONCERNS.md` (Cloudflare Durable Objects replacing cron).

**Trade-offs:** Bespoke means less battle-tested code, but it is right-sized: no Kubernetes/Docker Compose dependency, no new always-on cost, and it composes with the existing "routine reads Core/ at start" convention instead of fighting it. Borrow the *schema* ideas from these OSS projects (registry entry shape, health/latency fields) without adopting their runtime.

### Pattern 3: Research Hub as bounded scatter-gather, not event-driven

**What:** A Research Hub query (e.g. "trend discovery for niche X") fans out to a fixed, small set of adapters (Trends, Pinterest, Reddit, Exa, Firecrawl, Etsy, Printify — ~7), each wrapped in a timeout and try/catch so one failing source degrades the result set rather than failing the whole query (`Promise.allSettled` semantics). The reduce step normalizes every adapter's heterogeneous output into one schema (`{source, term, url, score, raw}`), fuzzy-dedupes on normalized term/URL, applies a weighted score (source-trust weight × recency × cross-source corroboration bonus), and writes the merged result to `Knowledge/` via `MCP/knowledge` — never directly to the Obsidian vault.

**When to use:** This is the standard "concurrent orchestration" / scatter-gather / map-reduce pattern for multi-source research fan-out. At EtsyOS's scale (~7 sources, single operator, no need for horizontal scale-out) a worker pool or event bus is unjustified overhead; a bounded `Promise.allSettled` fan-out inside one Agent invocation is sufficient and simpler to debug/log.

**Trade-offs:** Simpler and cheaper than a queue-based architecture, but does not survive a routine-level crash mid-fan-out (acceptable given routines are already required to be idempotent/re-runnable — a failed Research Hub run is just re-run by the next scheduled trigger). If adapter count grows into the dozens or query volume grows past single-operator scale, revisit with a real worker pool.

**Example:**
```typescript
// Agents/Research-Hub-Agent/index.ts
const ADAPTERS = { trends, pinterest, reddit, exa, firecrawl, etsy, printify };

async function researchQuery(query: ResearchQuery) {
  const settled = await Promise.allSettled(
    Object.entries(ADAPTERS).map(([name, adapter]) =>
      withTimeout(adapter.search(query), 8000).then(r => ({ name, r }))
    )
  );
  const raw = settled.filter(s => s.status === "fulfilled").map(s => s.value);
  const normalized = raw.flatMap(({ name, r }) => normalize(name, r));
  const deduped = dedupeByNormalizedTerm(normalized);
  return scoreAndRank(deduped); // weighted: source trust, recency, corroboration
}
```

## Data Flow

### Research Hub query flow (new)

```
Routine (e.g. Trend-Discovery, daily)
    ↓
Research-Hub-Agent.researchQuery({ topic })
    ↓ (parallel fan-out, bounded set, per-call timeout)
Adapters/trends  Adapters/pinterest  Adapters/reddit  Adapters/exa  Adapters/firecrawl  Adapters/etsy  Adapters/printify
    ↓ each call also emits telemetry →  Core/mcp/status-store (latency, ok/error, timestamp)
    ↓ (reduce: normalize → dedupe → weighted score/rank)
Knowledge/trend-<topic>.md   (canonical, written via MCP/knowledge)
    ↓
05-MCP/Dashboard.md + 07-Knowledge/ (wiki-links only, no duplication)
```

### MCP Manager / registry flow (new)

```
mcp-registry.yaml (git, static)  ──read──►  Core/mcp/registry.ts
                                                    ↓ used by
                                        Adapters/<domain> (config, compat flags)
                                        Routines/Health-Check (which MCPs to probe)
                                                    ↓ writes
                                        mcp-status store (SQLite, R2-synced)
                                                    ↑ read
                                        05-MCP/Dashboard.md (Control Center "MCP Center")
                                                    ↑ human-triggered actions
                                        install/restart/update → Routines/MCP-Audit
                                                    ↓ proposes (never auto-applies)
                                        PR diff against mcp-registry.yaml
```

### Key Data Flows

1. **Every existing Agent→MCP call is retargeted through an Adapter**, with zero change to `MCP/<domain>` itself — this is the only breaking change to existing code, and it is mechanical (import path swap), not a rewrite.
2. **Registry (static) and status (live) are deliberately two different stores** flowing into the same dashboard: the registry answers "what MCPs exist and why," the status store answers "are they healthy right now" — conflating them into one git-tracked file would create commit noise from every routine run and race conditions across concurrent ephemeral runners writing the same file.

## Registry Source of Truth: `mcp-registry.yaml` vs a queryable store

**Both, with a clean split — not either/or.**

- **`mcp-registry.yaml` (git-tracked) is correct for:** identity, category, auth method, maturity/scoring inputs, install method, compatibility flags (Claude Code/Workflow Engine/Cloudflare/Docker/GH Actions), and the install/reject/build-in-house decision. This data changes rarely, must be human-reviewed (PR diff), and must satisfy the milestone's "propose, never silently apply" constraint — a git-tracked file with PR review is the natural mechanism for that, not a database write.
- **A queryable store (SQLite file, R2-synced) is correct for:** health status, last-check timestamp, last latency, last-used timestamp, rolling error count, currently-detected version. This data changes on every routine run, is disposable/rebuildable (a stale status row is not a data-loss event), and the Control Center needs to query/filter/sort it — exactly the SQLite-as-queryable-cache pattern seen across current MCP tooling (domain files stay canonical; the database is a disposable index rebuilt from them).
- **Why not Postgres/a hosted DB:** EtsyOS has no persistent server component today (cron + ephemeral runners + R2 for binaries) — introducing a hosted database is new operational surface area for a single-operator project at this scale. SQLite-in-R2 (download at routine start, append/update, upload at routine end) reuses the storage mechanism the project already plans to build (`MCP/storage`, currently a skeleton) instead of adding a new dependency. Revisit Postgres/D1 only if the Control Center becomes a live, always-on Cloudflare Worker rather than a routine-generated dashboard.

## Scaling Considerations

| Scale | Architecture Adjustments |
|-------|--------------------------|
| Single operator, ≤15 MCPs, cron-driven (current) | Bespoke MCP Manager library + SQLite-in-R2 status store + `Promise.allSettled` fan-out in Research Hub. No queue, no gateway daemon, no hosted DB. |
| Multiple concurrent routines / dozens of MCPs | Add a distributed lock around the R2-synced SQLite file (already flagged in `CONCERNS.md` as a general concurrency gap); consider migrating status store to Cloudflare D1 for concurrent-write safety. |
| Move off cron to an always-on worker (Durable Objects, per existing scaling note in `CONCERNS.md`) | Re-evaluate adopting a real MCP gateway (fiberplane-style: reverse proxy + health monitoring + REST/UI) fronting all MCP traffic instead of the per-routine Manager library. |

### Scaling Priorities

1. **First bottleneck:** concurrent routines racing to write the same status-store file in R2 — mitigate with the same lease/lock mechanism already recommended in `CONCERNS.md` for shared Etsy/Printify state, applied to the status store too.
2. **Second bottleneck:** Research Hub adapter count growing past what a single bounded fan-out can comfortably time-box — mitigate by grouping adapters into priority tiers (must-answer vs best-effort) with tier-specific timeouts, before reaching for a worker pool/queue.

## Anti-Patterns

### Anti-Pattern 1: Agents importing `MCP/<domain>` directly "just this once"

**What people do:** A new Agent or the Research Hub reaches into `MCP/etsy/src/client` directly because the Adapter for that domain doesn't exist yet, "temporarily."

**Why it's wrong:** Recreates exactly the problem this milestone exists to close — bypasses the write-gate enforcement point, breaks the single choke point for telemetry the MCP Manager depends on, and makes the eventual retrofit harder because now two call sites need fixing.

**Do this instead:** No Agent (including Research-Hub-Agent) merges without its target domain having an `Adapters/<domain>/` entry, even a minimal pass-through one. Adapter-Layer coverage is a build-order gate, not a nice-to-have (see Suggested Build Order below).

### Anti-Pattern 2: Treating `mcp-registry.yaml` as the live status source

**What people do:** Add `last_health_check`, `latency_ms`, `status` fields directly into `mcp-registry.yaml` because it's already there and it's simpler than standing up a second store.

**Why it's wrong:** Every routine run would produce a git diff/commit on operational noise, ephemeral runners racing to update the same file will silently clobber each other's writes, and it conflates "why we chose this MCP" (rarely changes, needs review) with "is it healthy right now" (changes constantly, disposable).

**Do this instead:** Keep the split described above — registry for identity/decision, separate queryable store for live status — and have the Control Center dashboard join the two only at render time.

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| Etsy / Printify (existing) | `Adapters/etsy`, `Adapters/printify` wrap the already-shipped `MCP/etsy`, `MCP/printify` | Retrofit only — no change to the MCP servers themselves; write-gate enforcement moves into the adapter |
| Google Trends / Pinterest / Reddit / Exa / Firecrawl (new, per Research Hub) | Each gets an audited-and-scored MCP (per this milestone's install pipeline), then a matching `Adapters/<domain>/` before Research Hub can call it | Research Hub must degrade gracefully if any one of these is not yet installed — treat as optional adapters, not required ones |
| Higgsfield (existing, hosted/remote MCP) | `Adapters/higgsfield` wraps the remote HTTP MCP already wired in `.mcp.json` | Headless-auth blocker (tracked in `CONCERNS.md`) is out of scope for this milestone per PROJECT.md, but the Adapter Layer is where a future auth-method swap would land |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| Routine ↔ Agent | Existing, unchanged — direct in-process call from routine orchestration to agent entry point | No change required |
| Agent ↔ Adapter | NEW — Agent imports a typed port interface from `Adapters/<domain>` | This is the seam the milestone's "strict layering" constraint is actually about |
| Adapter ↔ MCP | Existing MCP client/tool-call mechanism, now only reachable from inside `Adapters/<domain>` | `MCP/<domain>` code is otherwise untouched |
| Core/mcp (Manager) ↔ Adapters | Adapters call `recordMcpCall()` after every invocation; Manager's health-check reads registry to know what to probe | One-directional: Adapters push telemetry, Manager never calls into an Adapter's business logic |
| Control Center (05-MCP/) ↔ registry/status-store | Read-only render of both stores; write actions (install/restart/disable) go back through Manager routines, never edit the stores directly | Mirrors the existing project-wide rule that the Obsidian vault never becomes a source of truth |

## Sources

- [Microsoft `mcp-gateway`](https://github.com/microsoft/mcp-gateway) — Kubernetes-oriented reverse proxy + control plane for MCP lifecycle; reference for what to *not* adopt wholesale given EtsyOS's ephemeral-runner runtime
- [`lasso-security/mcp-gateway`](https://github.com/lasso-security/mcp-gateway) — plugin-based gateway reading a `mcp.json`-style config, closest existing pattern to EtsyOS's `.mcp.json`
- [`fiberplane/mcp-gateway`](https://github.com/fiberplane/mcp-gateway) — traffic capture, real-time health monitoring, REST/web UI control; closest reference for the Control Center "MCP Center" feature set if EtsyOS later moves to an always-on worker
- [`agentic-community/mcp-gateway-registry`](https://github.com/agentic-community/mcp-gateway-registry) — enterprise registry + governed access pattern; reference for `mcp-registry.yaml` schema fields (auth, discovery, audit)
- [`e2b-dev/awesome-mcp-gateways`](https://github.com/e2b-dev/awesome-mcp-gateways) — survey list confirming the gateway landscape is dominated by persistent-host/Kubernetes-oriented designs
- [Build5Nines — Multi-Agent Orchestration Design Patterns](https://build5nines.com/6-multi-agent-orchestration-design-patterns-every-developer-should-know/) — concurrent/scatter-gather/map-reduce pattern description used for the Research Hub design
- [Zylos Research — AI Agent Fork-Merge Patterns](https://zylos.ai/research/2026-03-10-ai-agent-fork-merge-patterns) — structure-first merge + dedupe strategy referenced for the Research Hub's reduce step
- [dev.to — The MCP Pattern: SQLite as the AI-Queryable Cache](https://dev.to/queelius/the-mcp-pattern-sqlite-as-the-ai-queryable-cache-34g6) — domain-files-canonical / SQLite-disposable-cache pattern applied to the registry-vs-status-store split
- Existing EtsyOS docs (read directly, HIGH confidence): `.planning/PROJECT.md`, `ARCHITECTURE.md`, `.planning/codebase/ARCHITECTURE.md`, `.planning/codebase/STRUCTURE.md`, `AGENTS.md`, `ROUTINES.md`, `.planning/codebase/CONCERNS.md`, `.mcp.json`

---
*Architecture research for: EtsyOS MCP Manager / Adapter Layer / Research Hub / Control Center milestone*
*Researched: 2026-07-21*
