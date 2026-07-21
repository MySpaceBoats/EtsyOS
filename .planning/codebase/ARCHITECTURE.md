<!-- refreshed: 2026-07-21 -->
# Architecture

**Analysis Date:** 2026-07-21

## System Overview

EtsyOS is a **four-layer, event-driven automation system** for end-to-end Etsy shop management. Claude Code acts as the orchestrator; GitHub Actions cron jobs trigger routines at scheduled intervals; routines invoke specialized agents; agents interface exclusively with MCP servers for all external operations.

```text
┌──────────────────────────────────────────────────────────────────────┐
│                       GitHub Actions (Cron)                          │
│                   (.github/workflows/*.yml)                          │
│            Hourly / Daily / Weekly scheduled triggers               │
└────────────────────────┬─────────────────────────────────────────────┘
                         │
┌────────────────────────┴─────────────────────────────────────────────┐
│                         Routine Layer                                 │
│                  `Routines/<Name>/README.md`                         │
│  (15 routines: Market-Scan, Publishing, Analytics, etc.)            │
│     Each idempotent, with logs and error recovery logic             │
└────────────────────────┬─────────────────────────────────────────────┘
                         │
┌────────────────────────┴─────────────────────────────────────────────┐
│                        Agent Layer                                    │
│      `Agents/<Agent>/{README.md, Prompts/, Memory/}`                 │
│  (13 specialized agents: Market, SEO, Design, Publishing, etc.)     │
│        Each owns its reasoning, decision-making, local state        │
└────────────────────────┬─────────────────────────────────────────────┘
                         │
┌────────────────────────┴─────────────────────────────────────────────┐
│                      MCP Server Layer                                 │
│    `MCP/<Domain>/{README.md, interface.md, config, tests}`          │
│  (15 servers: etsy, printify, market, seo, higgsfield, etc.)        │
│   ⚠️ Only layer permitted to call external APIs directly           │
└────────────────────────┬─────────────────────────────────────────────┘
                         │
┌────────────────────────┴─────────────────────────────────────────────┐
│              External Services & Persistence Layer                    │
│  Etsy API · Printify API · Higgsfield · Cloudflare R2 · Obsidian    │
└─────────────────────────────────────────────────────────────────────┘
```

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| **GitHub Actions** | Scheduled triggers, runner environment setup, secrets injection | `.github/workflows/*.yml` |
| **Routine** | Entry point for a scheduled workflow; coordinates agents, ensures idempotence, logs execution, handles retries | `Routines/<Routine>/README.md` |
| **Agent** | Specialized reasoning domain (market analysis, SEO optimization, publishing decisions); reads knowledge, calls MCPs, updates memory | `Agents/<Agent>/README.md` |
| **MCP Server** | Abstraction layer for one external domain (Etsy, Printify, image generation, storage, pricing, etc.); enforces auth, rate-limiting, error handling | `MCP/<Domain>/README.md` |
| **Knowledge Store** | Persistent, long-term memory shared by all agents; indexed by topic, accessible via the `knowledge` MCP | `Knowledge/` (via MCP) |
| **Obsidian Vault** | Human-readable documentation and visibility layer; never duplicates operational data; links only | `00-Dashboard` through `24-Archive` |

## Pattern Overview

**Overall:** Layered event-driven architecture with strict separation of concerns.

**Key Characteristics:**
- **Event-driven scheduling** — GitHub Actions cron triggers routines on fixed schedules; no internal job queue
- **Unidirectional dependencies** — GitHub Actions → Routines → Agents → MCPs → External APIs (no backflow through layers)
- **Strict MCP boundary** — Agents never call external APIs directly; all integration goes through MCP servers
- **Local agent memory** — Each agent has its own `Memory/` folder for state; shared state via `Knowledge/` MCP
- **Idempotent routines** — Re-running a routine after failure must not duplicate actions (publishing, asset creation, etc.)
- **Documented skeletons** — All agents, MCPs, routines have directory structure and README in place; implementation status tracked by ROADMAP.md

## Layers

**GitHub Actions Trigger Layer:**
- Purpose: Scheduled cron entry points, environment setup, secrets injection
- Location: `.github/workflows/` (hourly.yml, daily.yml, weekly.yml, etc.)
- Contains: YAML workflow definitions with schedule triggers (cron syntax)
- Depends on: None
- Used by: Scheduler (implicit, via GitHub's runner)

**Routine Coordination Layer:**
- Purpose: Encapsulate a workflow step (e.g., "market scan"), coordinate agents, ensure idempotence, produce logs
- Location: `Routines/<Routine>/` (Market-Scan, Publishing, Analytics, etc.)
- Contains: README.md (trigger, frequency, dependencies), logs directory
- Depends on: Agents, MCPs, GitHub Actions workflows
- Used by: GitHub Actions (via claude-code invocation)

**Agent Reasoning Layer:**
- Purpose: Specialized domain logic (market analysis, SEO generation, design decisions); call MCPs as needed, store local state
- Location: `Agents/<Agent>/` (Market-Agent, SEO-Agent, Design-Agent, etc.)
- Contains: README.md (role, I/O contract), Prompts/ (prompt library), Memory/ (local state), config.yml (parameters)
- Depends on: MCP Servers, Knowledge MCP
- Used by: Routines

**MCP Abstraction Layer:**
- Purpose: Abstract one external domain (API, service, database); handle auth, rate-limiting, error cases
- Location: `MCP/<Domain>/` (etsy, printify, market, seo, higgsfield, storage, knowledge, etc.)
- Contains: README.md (role, auth method, tools), interface.md (contract), config.example.json, examples/, tests/, src/ (if custom), vendor/ (if vendored)
- Depends on: External services (Etsy API, Printify API, R2, etc.)
- Used by: Agents, other MCPs (if needed), Routines

**Persistence Layer:**
- Purpose: Long-term memory, configuration, operational logs
- Location: `Knowledge/` (via `knowledge` MCP), `/Storage` (via `storage` MCP for R2), `/Logs` (human-readable records)
- Contains: Topic-indexed knowledge files, asset binaries, execution logs
- Depends on: R2, Obsidian vault
- Used by: All agents via Knowledge-Agent

**Obsidian Vault (Human Visibility):**
- Purpose: Documentation, decision records, human-readable status dashboards
- Location: `00-Dashboard` through `24-Archive` (25 navigation folders)
- Contains: Architecture docs, agent descriptions, MCP specifications, product catalog, market analysis notes, learning records
- Depends on: None (read-only reference layer)
- Used by: Humans, knowledge management workflows

## Data Flow

### Primary Request Path

1. **Schedule trigger** (`00:00 UTC` for hourly.yml, cron in `.github/workflows/hourly.yml`)
   - GitHub Actions runner initializes with secrets from GitHub environment
2. **GitHub Actions invokes routine** (e.g., `Market-Scan` routine, `Routines/Market-Scan/README.md`)
   - Routine loads configuration, initializes logging
3. **Routine invokes agents** (e.g., `Agents/Market-Agent`, reads prompt from `Prompts/`)
   - Agent receives task specification and market context
4. **Agent calls MCPs** (e.g., `MCP/market`, `MCP/etsy`)
   - MCP server refreshes auth (if needed), marshals request to external API
5. **MCP calls external service** (Etsy API, Printify API, etc.)
   - Service returns data (listings, shop stats, catalog)
6. **MCP returns structured response** to agent
7. **Agent processes and stores result**
   - Writes to `Agents/Market-Agent/Memory/` (local state)
   - Writes to `Knowledge/` via `MCP/knowledge` (shared findings)
8. **Routine logs execution** to `/Logs/<Routine>/YYYY-MM-DD.md`
9. **Human visibility** — Knowledge records link into Obsidian vault dashboards

### Secondary Flow: Publishing

1. Routine `Publishing` invokes `Agents/Publishing-Agent`
2. Publishing-Agent reads product queue from `Knowledge/queue`
3. Calls `MCP/quality` to validate listing (copyright, policy compliance, image quality) — gate enforced here (Phase 4)
4. Calls `MCP/etsy` to create listing (read-only in Phase 1, CRUD in Phase 1 but write-guarded by prompt discipline)
5. Calls `MCP/printify` to create product variant
6. Calls `MCP/assets` to archive design files, generate mockups
7. Writes result (success/failure, IDs, links) to `Knowledge/published`
8. Returns summary to routine logger

### Learning & Optimization Flow

1. Routine `Weekly-Review` invokes `Agents/Learning-Agent`
2. Learning-Agent reads metrics from `MCP/analytics` (shop performance, listing conversion, revenue)
3. Analyzes patterns in `Knowledge/performance` (trends, failures, successes)
4. Updates `Knowledge/rules` with refined insights (e.g., "titles with X keywords convert 15% better")
5. Publishes findings to Obsidian vault (`13-Learning/` folder)
6. Agents consult `Knowledge/rules` in subsequent routines for decision guidance

**State Management:**
- Ephemeral: GitHub Actions runner instance (cleared after routine completes)
- Local: Each agent's `Memory/` folder (persistent within agent across runs)
- Shared: `Knowledge/` (persistent across all agents, accessible via `MCP/knowledge`)
- External: Etsy shop state (inventory, listings), Printify products, R2 assets
- Archived: `/Logs/<Routine>/` (human-readable, not used for decision-making)

## Key Abstractions

**Routine:**
- Purpose: Idempotent, loggable unit of scheduled work
- Example: `Routines/Market-Scan` encapsulates market analysis scheduled hourly
- Pattern: Check what has changed since last run → call agents → update knowledge → log result

**Agent:**
- Purpose: Domain-specific reasoning entity with memory and tool access
- Example: `Agents/Market-Agent` analyzes market data, identifies niches, calls `MCP/market`
- Pattern: Load context from local memory + knowledge → call MCPs → update memory → return result

**MCP Server:**
- Purpose: Stateless adapter for one external domain
- Example: `MCP/etsy` wraps OAuth2 PKCE flow + vendored etsy-mcp server + token refresh logic
- Pattern: Accept call from agent → ensure auth valid → call external API → return structured result

**Knowledge Base:**
- Purpose: Shared, indexed, queryable long-term memory for all agents
- Example: `Knowledge/market-niches` lists profitable categories discovered; `Knowledge/rules` stores learned heuristics
- Pattern: Accessible via `MCP/knowledge` read/write tools; topic-keyed markdown files

**Obsidian Navigation Layer:**
- Purpose: Human-readable documentation and situational awareness
- Example: `00-Dashboard/` shows current shop metrics, `04-Agents/` links agent descriptions, `07-Knowledge/` mirrors `Knowledge/`
- Pattern: Read-only wiki-links into operational data; never duplicates it

## Entry Points

**GitHub Actions Hourly Trigger:**
- Location: `.github/workflows/hourly.yml`
- Triggers: Market-Scan, Printify-Sync, Health-Check routines
- Invocation: `schedule: '0 * * * *'` (every hour)
- Responsibilities: Checkout repo, authenticate, invoke routine via Claude Code

**GitHub Actions Daily Trigger:**
- Location: `.github/workflows/daily.yml`
- Triggers: Competitor-Scan, Trend-Discovery, Product-Generation, SEO-Optimization, Mockup-Generation, Publishing, Analytics, Optimization, Backup
- Invocation: `schedule: '0 2 * * *'` (2:00 AM UTC)
- Responsibilities: Similar to hourly

**GitHub Actions Weekly Trigger:**
- Location: `.github/workflows/weekly.yml`
- Triggers: Weekly-Review, Learning, Cleanup routines
- Invocation: `schedule: '0 3 * * 0'` (3:00 AM UTC, Sundays)
- Responsibilities: Similar to hourly

**Manual Trigger (workflow_dispatch):**
- Location: All `.github/workflows/*.yml`
- Invocation: GitHub web UI or `gh workflow run` CLI
- Use case: Test a routine outside scheduled time, or urgent re-run after failure

## Architectural Constraints

- **No direct external API calls from agents** — All external integration must go through an MCP server. Enforced by code review; not technically prevented yet.
- **Secrets never in code** — All credentials stored in GitHub Actions secrets or environment, injected at runtime. See SECURITY.md.
- **Idempotent routines** — A routine re-run must not duplicate any action (publish listing, write knowledge, create asset). Enforced by protocol in routine README, not technically enforced.
- **Single orchestrator** — Claude Code (via GitHub Actions + MCP servers) is the sole orchestrator. No n8n, Zapier, Make, or other external job queue.
- **Unidirectional layering** — No layer may call a higher layer. Agents call MCPs (lower), routines call agents (lower), but MCPs never call agents, agents never call routines.
- **Stateless MCP servers** — Each MCP handles only one domain and performs no reasoning; all business logic lives in agents.

## Anti-Patterns

### Direct External API Calls from Agents

**What happens:** An agent imports `npm etsy-api` directly and calls Etsy endpoints, bypassing the `MCP/etsy` server.

**Why it's wrong:** Breaks layering contract; auth/token refresh logic duplicated; other agents can't reuse the connection; testing becomes harder.

**Do this instead:** Call `MCP/etsy` tool via the MCP protocol. If the tool doesn't exist, add it to `MCP/etsy/interface.md` and implement it there. File: `Agents/<Agent>/README.md` (contract) and agent prompt should specify MCP tool names, never raw API calls.

### Mixing Business Logic into Routines

**What happens:** A routine contains complex decision logic (e.g., "if market volatility > X, skip publication") instead of delegating to an agent.

**Why it's wrong:** Routines become hard to test; logic is scattered; difficult to reuse the same decision in another routine.

**Do this instead:** Delegate all reasoning to agents. Routine is just orchestration: invoke agents, log, handle errors. File: `Routines/<Routine>/README.md` (workflow sketch), `Agents/<Agent>/Prompts/` (actual logic).

### Writing Operational Data to Obsidian Vault

**What happens:** A routine writes its findings directly into `00-Dashboard/market-analysis.md` instead of updating `Knowledge/`.

**Why it's wrong:** Duplicates data; makes it unclear which copy is canonical; breaks automation (humans editing the vault interferes with agent decision-making).

**Do this instead:** Write to `Knowledge/` via `MCP/knowledge`. Obsidian vault should contain only wiki-links, syntheses, and human notes — never duplicated operational data. File: `Knowledge/<topic>.md` (canonical), `00-Dashboard/` (read-only reference with [[links]]).

### Stateful MCP Servers

**What happens:** An MCP server caches agent state or maintains session information across calls.

**Why it's wrong:** MCPs are called from ephemeral GitHub Actions runners; state doesn't persist; makes the system non-deterministic.

**Do this instead:** MCPs are stateless adapters. State lives in `Agents/<Agent>/Memory/` (local) or `Knowledge/` (shared). File: `MCP/<Domain>/README.md` should document what is not cached.

## Error Handling

**Strategy:** Fail early with detailed logging; retry at routine level (GitHub Actions can re-run); alert human if pattern emerges.

**Patterns:**
- **MCP errors** (auth failure, API rate-limit, timeout) — Caught by MCP server, returned as structured error to agent. Agent decides to retry or skip.
- **Agent reasoning errors** (malformed prompt, hallucination) — Logged with full context. Routine marks task failed; human reviews logs before retry.
- **Routine idempotence failure** (e.g., listing published twice) — Detected by `Quality-Agent` gate (Phase 4) or by humans reviewing logs. Routed to `/Logs/<Routine>/errors/`.
- **Persistent failures** (e.g., Printify API down for 24h) — Monitored by `Health-Check` routine; alerts via `MCP/notifications` (when implemented).

## Cross-Cutting Concerns

**Logging:** Every routine logs execution to `/Logs/<Routine>/YYYY-MM-DD.md` (human-readable); structured metadata in GitHub Actions job summary.

**Authentication:** Handled at MCP layer. Each MCP README documents auth method (OAuth2 PKCE for Etsy, personal token for Printify, env var for others).

**Rate-Limiting:** Handled at MCP layer. Each MCP respects external service rate limits; queues requests if necessary.

**Error Recovery:** Routines are re-runnable; idempotence enforced by checking `Knowledge/` state before taking action. Example: Before publishing a listing, check if it already exists.

---

*Architecture analysis: 2026-07-21*
