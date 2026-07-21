# Codebase Structure

**Analysis Date:** 2026-07-21

## Directory Layout

```
EtsyOS/
├── Core/                          # Central configuration (EMPTY — phase 1 TBD)
│   └── README.md                  # Config central, etat global
├── Agents/                        # 13 specialized reasoning agents
│   ├── Market-Agent/              # Analyze market, identify niches
│   │   ├── README.md
│   │   ├── config.yml
│   │   ├── Memory/                # Agent-local persistent state
│   │   └── Prompts/               # Prompt library
│   ├── SEO-Agent/
│   ├── Publishing-Agent/
│   ├── Design-Agent/
│   ├── Analytics-Agent/
│   ├── Quality-Agent/
│   ├── Pricing-Agent/
│   ├── Trend-Agent/
│   ├── Experiment-Agent/
│   ├── Knowledge-Agent/
│   ├── Planning-Agent/
│   ├── Asset-Manager-Agent/
│   ├── Learning-Agent/
│   └── README.md                  # Agent contract overview
├── Routines/                      # 15 scheduled workflows
│   ├── Market-Scan/               # Hourly market analysis
│   │   └── README.md              # Trigger, frequency, dependencies
│   ├── Publishing/                # Daily listing publication
│   ├── Health-Check/              # Hourly system health
│   ├── Analytics/                 # Daily metrics collection
│   ├── Printify-Sync/             # Hourly Printify sync
│   ├── Competitor-Scan/           # Daily competitor analysis
│   ├── Trend-Discovery/           # Daily trend detection
│   ├── Product-Generation/        # Daily product generation
│   ├── SEO-Optimization/          # Daily SEO optimization
│   ├── Mockup-Generation/         # Daily mockup generation
│   ├── Optimization/              # Daily optimization
│   ├── Weekly-Review/             # Weekly review (Sunday)
│   ├── Learning/                  # Weekly learning synthesis
│   ├── Backup/                    # Daily backup
│   ├── Cleanup/                   # Weekly cleanup
│   └── README.md                  # Routine contract overview
├── MCP/                           # 15 MCP domain servers
│   ├── etsy/                      # Etsy API (Phase 1 — VENDORED)
│   │   ├── README.md              # OAuth2 PKCE wrapper, 50+ tools
│   │   ├── src/                   # Our auth/token logic
│   │   ├── scripts/               # authorize.ts (one-time OAuth)
│   │   ├── vendor/                # Submodule: etsy-mcp-2026-complete
│   │   ├── tests/                 # Token handling, auth tests
│   │   ├── .env.example           # Config template
│   │   └── package.json
│   ├── printify/                  # Printify API (Phase 1 — VENDORED)
│   │   ├── README.md              # npm @tsavo/printify-mcp wrapper
│   │   ├── tests/                 # Smoke tests
│   │   ├── .env.example
│   │   └── package.json
│   ├── higgsfield/                # Image + mockup generation (hosted MCP)
│   │   ├── README.md              # Auth headless TBD
│   │   ├── interface.md
│   │   └── config.example.json
│   ├── market/                    # Market analysis (SKELETON)
│   │   ├── README.md
│   │   ├── interface.md           # Contract stub
│   │   ├── config.example.json
│   │   ├── examples/
│   │   └── tests/
│   ├── seo/                       # SEO generation (SKELETON)
│   │   ├── README.md
│   │   ├── interface.md
│   │   ├── config.example.json
│   │   ├── examples/
│   │   ├── tests/
│   │   ├── Title-Generator/       # Subdomain examples
│   │   ├── Description-Generator/
│   │   ├── Tag-Generator/
│   │   └── (8 other subdomain specs)
│   ├── analytics/                 # Metrics aggregation (SKELETON)
│   ├── storage/                   # Cloudflare R2 client (SKELETON)
│   ├── quality/                   # Pre-publish validation gate (SKELETON)
│   ├── competitor/                # Competitor analysis (SKELETON)
│   ├── pricing/                   # Pricing strategy (SKELETON)
│   ├── assets/                    # Asset lifecycle (SKELETON)
│   ├── knowledge/                 # Knowledge base R/W (SKELETON)
│   ├── experiments/               # A/B testing framework (SKELETON)
│   ├── notifications/             # System alerts (SKELETON)
│   ├── publishing/                # Cross-platform orchestration (SKELETON)
│   └── README.md                  # MCP contract overview
├── Products/                      # Product categories
│   ├── POD/                       # Print-on-demand
│   ├── Digital/                   # Digital templates
│   ├── Journals/                  # Journal products
│   ├── Posters/                   # Poster designs
│   ├── Mugs/                      # Mug designs
│   ├── Shirts/                    # Shirt designs
│   ├── Wall-Art/                  # Wall art
│   ├── SVG/                       # SVG templates
│   ├── Notion/                    # Notion templates
│   ├── Canva/                     # Canva designs
│   ├── Templates/                 # Template catalogs
│   ├── Bundles/                   # Product bundles
│   └── README.md
├── Knowledge/                     # Persistent knowledge base (EMPTY — to be populated by knowledge MCP)
│   └── README.md                  # Shared memory, indexed by topic
├── Infrastructure/                # Cloud/deployment config (EMPTY)
│   └── README.md                  # Infrastructure setup (R2, GitHub Actions secrets)
├── Storage/                       # File storage interface (EMPTY — R2 management)
│   └── README.md                  # Cloudflare R2 access patterns
├── Logs/                          # Execution logs (auto-populated)
│   └── <Routine>/
│       ├── YYYY-MM-DD.md          # Routine execution log
│       └── errors/                # Error details
├── Scripts/                       # Utility scripts
├── Prompts/                       # Global prompt library (if any)
├── Templates/                     # Generic templates (if any)
├── Assets/                        # Static assets (images, docs)
├── Analytics/                     # Analytics dashboards (EMPTY)
├── .github/workflows/             # GitHub Actions triggers
│   ├── hourly.yml                 # Market-Scan, Printify-Sync, Health-Check
│   ├── daily.yml                  # All daily routines
│   ├── weekly.yml                 # Weekly routines
│   ├── tests.yml                  # Run all tests
│   ├── lint.yml                   # Linting (ESLint, Prettier)
│   ├── security.yml               # Security scanning
│   └── (others)
│
└── Obsidian Vault (Navigation & Documentation)
    ├── 00-Dashboard/              # Overview, KPIs, current status
    │   └── Templates/
    ├── 01-Architecture/           # System design docs
    │   └── Templates/
    ├── 02-Documentation/          # General docs
    ├── 03-Roadmap/                # Development roadmap
    ├── 04-Agents/                 # Agent descriptions & status
    ├── 05-MCP/                    # MCP specifications & status
    ├── 06-Routines/               # Routine workflows & status
    ├── 07-Knowledge/              # Findings, insights, learned rules
    ├── 08-Market/                 # Market analysis, trends, niches
    ├── 09-Products/               # Product catalog, strategies
    ├── 10-SEO/                    # SEO strategies, keywords, tags
    ├── 11-Design/                 # Design assets, mockup templates
    ├── 12-Analytics/              # Metrics, performance dashboards
    ├── 13-Learning/               # Learned patterns, optimization insights
    ├── 14-Experiments/            # A/B test results, hypotheses
    ├── 15-Reports/                # Generated reports, summaries
    ├── 16-Daily/                  # Daily logs, observations
    ├── 17-Decisions/              # Decision records, choices made
    ├── 18-Assets/                 # Design files, references
    ├── 19-Templates/              # Prompt templates, patterns
    ├── 20-SOP/                    # Standard operating procedures
    ├── 21-Ideas/                  # Ideas backlog, brainstorms
    ├── 22-Research/               # Research notes, references
    ├── 23-Journal/                # Journal entries, reflections
    ├── 24-Archive/                # Archived, completed projects
    │
    ├── Root documentation
    ├── README.md                  # Project overview
    ├── ARCHITECTURE.md            # This codebase map (architectural layer)
    ├── VISION.md                  # Long-term goals and strategy
    ├── ROADMAP.md                 # Phase breakdown, priorities
    ├── INSTALL.md                 # Setup and prerequisites
    ├── CONTRIBUTING.md            # Contribution guidelines
    ├── SECURITY.md                # Security policy
    ├── MCP.md                     # MCP server contracts
    ├── AGENTS.md                  # Agent contracts
    ├── ROUTINES.md                # Routine contracts
    ├── OBSIDIAN.md                # Vault usage guide
    ├── COMMANDS.md                # CLI commands
    ├── DEPLOYMENT.md              # Deployment procedures
    ├── FAQ.md                     # Frequently asked questions
    ├── CHANGELOG.md               # Version history
    └── THIRD_PARTY_NOTICES.md     # Vendored code attribution
```

## Directory Purposes

**Core/:**
- Purpose: Central configuration, global state initialization, points of entry for Claude Code at routine start
- Contains: Configuration stubs, initialization logic (not yet implemented — Phase 1 placeholder)
- Key files: `README.md`

**Agents/:**
- Purpose: Specialized reasoning entities with domain-specific logic
- Contains: 13 agent directories (Market, SEO, Publishing, etc.), each with README, config.yml, Prompts/, Memory/
- Key files: `Agents/<Agent>/README.md` (contract), `Agents/<Agent>/Prompts/` (prompt library), `Agents/<Agent>/Memory/` (local state), `Agents/README.md` (overview)

**Routines/:**
- Purpose: Scheduled workflows that coordinate agents and MCPs
- Contains: 15 routine directories (Market-Scan, Publishing, Analytics, etc.), each with README and log directory
- Key files: `Routines/<Routine>/README.md` (trigger, frequency, dependencies, error recovery), `Routines/README.md` (overview)

**MCP/:**
- Purpose: Abstraction layer for external integrations
- Contains: 15 MCP servers (etsy, printify, market, seo, etc.), each with README, interface.md, config template, examples, tests
- Key files: `MCP/<Domain>/README.md` (role, auth, tools, status), `MCP/<Domain>/interface.md` (tool contract), `MCP/<Domain>/config.example.json` (configuration template), `MCP/<Domain>/src/` (implementation, if custom), `MCP/<Domain>/vendor/` (if vendored), `MCP/<Domain>/tests/` (smoke tests)
- Status: **etsy** and **printify** are Phase 1 complete (vendored); others are skeleton only

**Products/:**
- Purpose: Product category definitions and strategies
- Contains: POD, Digital, Journals, Posters, etc. — each a strategic category
- Key files: `Products/<Category>/README.md` (strategy, best practices), product templates, design specs

**Knowledge/:**
- Purpose: Persistent long-term memory shared by all agents
- Contains: Markdown files indexed by topic (market-niches, pricing-rules, learned-heuristics, etc.)
- Access: Via `MCP/knowledge` read/write tools (not directly; agents use the MCP)
- Key files: Topic-indexed markdown files (populated at runtime by agents via knowledge MCP)

**Infrastructure/:**
- Purpose: Cloud and deployment configuration
- Contains: Infrastructure-as-code, GitHub Actions secret management, R2 bucket setup
- Key files: Setup guides, terraform/CloudFormation specs (if any)

**Storage/:**
- Purpose: File storage interface (Cloudflare R2)
- Contains: R2 bucket paths, access patterns, cleanup rules
- Access: Via `MCP/storage` client
- Key files: Storage configuration, bucket structure docs

**Logs/:**
- Purpose: Human-readable execution logs
- Contains: One directory per routine, YYYY-MM-DD.md logs inside
- Format: Markdown with timestamp, status, errors, next steps
- Key files: `Logs/<Routine>/YYYY-MM-DD.md` (execution log)

**.github/workflows/:**
- Purpose: GitHub Actions scheduler entry points
- Contains: YAML workflow definitions (hourly, daily, weekly, manual)
- Key files: `hourly.yml` (cron: 0 * * * *), `daily.yml` (cron: 0 2 * * *), `weekly.yml` (cron: 0 3 * * 0), others for testing/security

**Obsidian Navigation (00-Dashboard through 24-Archive):**
- Purpose: Human-readable documentation layer for visibility and decision support
- Never duplicates operational data — links only
- Each folder: `README.md` (folder purpose), optional `Templates/` (note templates)
- Key folders:
  - `00-Dashboard/` — KPIs, status summaries, current metrics
  - `01-Architecture/` — System design, diagrams, technical decisions
  - `04-Agents/` — Agent descriptions, evolution, status
  - `05-MCP/` — MCP specifications, interface details
  - `07-Knowledge/` — Findings, learned rules (mirrored from Knowledge/ MCP)
  - `08-Market/` — Market analysis, niche opportunities
  - `09-Products/` — Product strategy, catalog
  - `13-Learning/` — Insights from Learning-Agent
  - `17-Decisions/` — Decision records, rationales

## Key File Locations

**Entry Points:**
- `.github/workflows/hourly.yml` — Triggers hourly routines (Market-Scan, Printify-Sync, Health-Check)
- `.github/workflows/daily.yml` — Triggers daily routines
- `.github/workflows/weekly.yml` — Triggers weekly routines (Sunday 3:00 AM UTC)
- `Routines/<Routine>/README.md` — Routine entry point document (trigger, frequency, dependencies)

**Configuration:**
- `MCP/<Domain>/config.example.json` — MCP configuration template (secrets not included)
- `Agents/<Agent>/config.yml` — Agent parameters (if exists)
- `Core/` — Global configuration (to be implemented)

**Core Logic:**
- `Agents/<Agent>/Prompts/` — Prompt library for agent reasoning
- `MCP/<Domain>/README.md` — Domain integration logic and tool list
- `MCP/etsy/src/` — Custom OAuth2 PKCE wrapper (Phase 1 implemented)
- `MCP/printify/` — Thin wrapper around `@tsavo/printify-mcp` npm package

**Testing:**
- `MCP/<Domain>/tests/` — Domain-specific tests (smoke tests for Phase 1 MCPs)
- `.github/workflows/tests.yml` — Test runner on every commit

**Persistence:**
- `Agents/<Agent>/Memory/` — Agent-local persistent state (markdown or JSON)
- `Knowledge/` — Shared knowledge base (read via MCP, written by agents)
- `Logs/<Routine>/` — Execution logs (human-readable, one file per day)

## Naming Conventions

**Files:**
- `README.md` — Component purpose, contract, status (every significant directory has one)
- `config.example.json` or `.env.example` — Configuration template (never committed with secrets)
- `interface.md` — MCP tool contract (input/output schemas, examples)
- `YYYY-MM-DD.md` — Log files (execution logs, daily journals)

**Directories:**
- `<Agent-Name>/` — Title case with hyphen (Market-Agent, SEO-Agent, Publishing-Agent)
- `<Routine-Name>/` — Title case with hyphen (Market-Scan, Product-Generation, Weekly-Review)
- `<MCP-Domain>/` — Lowercase, single word (etsy, printify, market, seo, analytics)
- `Memory/`, `Prompts/`, `examples/`, `tests/` — Lowercase, exact match (convention across agents and MCPs)
- `<Number>-<Category>/` — Zero-padded (00-Dashboard, 01-Architecture, etc.) for Obsidian nav folders

**Code artifacts:**
- `*.ts` — TypeScript source (used in etsy MCP custom code, tests)
- `*.js` — JavaScript (node scripts, npm packages)
- `*.yml` — YAML config (GitHub Actions workflows, agent config)
- `*.json` — JSON config (MCP config templates, package.json)
- `*.md` — Markdown (all documentation, logs, knowledge)

## Where to Add New Code

**New Agent:**
1. Create `Agents/<Agent-Name>/` directory
2. Add `README.md` (contract: role, inputs, outputs, status)
3. Create `Prompts/` subdirectory (start with one prompt template)
4. Create `Memory/` subdirectory (template: empty)
5. Create `config.yml` (if parameters needed)
6. Update `Agents/README.md` (add to agent list)
7. Update `ROADMAP.md` (set phase, priority)

**New Routine:**
1. Create `Routines/<Routine-Name>/` directory
2. Add `README.md` (trigger frequency, agent/MCP dependencies, error recovery)
3. Create `.github/workflows/<trigger>.yml` (or extend existing one like daily.yml)
4. Add placeholder job in the workflow
5. Create `Logs/` subdirectory (for runtime logs)
6. Update `Routines/README.md` (add to routine list)
7. Update `ROADMAP.md` (set phase)

**New MCP:**
1. Create `MCP/<Domain>/` directory
2. Add `README.md` (role, auth method, tool list, status)
3. Add `interface.md` (tool contracts with input/output schemas)
4. Create `config.example.json` (configuration template, no secrets)
5. Create `examples/` and `tests/` subdirectories (with examples and smoke tests)
6. If implementing custom logic: create `src/` (TypeScript) or `lib/` (JavaScript)
7. If vendoring: create `vendor/` submodule (git submodule add ...)
8. Add `package.json` if Node-based
9. Update `MCP/README.md` (add to MCP list)
10. Update `MCP.md` at root (add server description)

**New Obsidian Vault Section:**
1. Choose a numbering slot (00-24, or add if running out)
2. Create `<Number>-<Category>/` directory
3. Add `README.md` (folder purpose)
4. Create `Templates/` subdirectory (if reusable notes)
5. Populate with wiki-links to operational data (never duplicate)

## Special Directories

**`.obsidian/`:**
- Purpose: Obsidian vault configuration (themes, plugins, editor settings)
- Generated: Yes (by Obsidian UI)
- Committed: Yes (includes plugin config, but not auth tokens)

**.github/workflows/:**
- Purpose: GitHub Actions triggers
- Generated: No (hand-written YAML)
- Committed: Yes
- Pattern: One file per trigger frequency (hourly.yml, daily.yml, weekly.yml, etc.) or feature (tests.yml, security.yml, lint.yml)

**node_modules/:**
- Purpose: npm dependencies
- Generated: Yes (`npm install`)
- Committed: No (.gitignored)

**Logs/:**
- Purpose: Execution logs
- Generated: Yes (at runtime by routines)
- Committed: No (.gitignored — logs are ephemeral)

**MCP/<Domain>/vendor/:**
- Purpose: Vendored third-party MCP servers (git submodules)
- Generated: Yes (via `git submodule update --init`)
- Committed: Yes (as submodule refs in .gitmodules)
- Examples: `MCP/etsy/vendor/etsy-mcp-2026-complete/`

---

*Structure analysis: 2026-07-21*
