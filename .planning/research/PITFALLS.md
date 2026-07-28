# Pitfalls Research

**Domain:** MCP integration — hosted remote MCP with unresolved headless auth, low-star/new OSS MCPs as production deps, sequential multi-MCP pipeline orchestration
**Researched:** 2026-07-29
**Confidence:** MEDIUM (web-corroborated across multiple independent sources; no project-specific incident data yet — this milestone is greenfield for these three risk areas)

## Critical Pitfalls

### Pitfall 1: Treating Higgsfield's "unresolved headless auth" as a code problem instead of a business/support problem

**What goes wrong:**
Engineering spends the phase writing OAuth/token-refresh plumbing for Higgsfield assuming a service-account or API-key auth mode exists, only to discover at integration time that `mcp.higgsfield.ai/mcp` only supports interactive browser login tied to a human Higgsfield account — no headless mode exists at all. The registry entry (`status: deferred`, `decision: not_yet_audited`) and CONCERNS.md both already flag this as genuinely unresolved, not just unimplemented.

**Why it happens:**
Every other MCP in this milestone (`etsy`, `printify`, `market`, `seo`) either already has resolved auth or a documented API-key/bearer scheme. It's easy to assume Higgsfield is "just another one to wire up" and discover only after building the pipeline scaffolding that the vendor itself may not offer any non-interactive auth path yet.

**How to avoid:**
Make "confirm with Higgsfield (support/docs/community) that a service-account, API-key, or OAuth2 client-credentials / device-code flow exists" the FIRST task of the phase — before any code is written — not a fallback if code fails. If no headless auth exists, the fallback decision (redesign mockup generation around a different tool, e.g. Replicate/local image gen, per CONCERNS.md's own suggested fix) must be made explicitly and early, not discovered mid-pipeline-build. Treat "Higgsfield has no headless auth and won't add one soon" as a valid phase outcome, not a failure — the phase's job is to resolve the *uncertainty*, not to guarantee Higgsfield specifically ships.

**Warning signs:**
- Higgsfield's docs/support only ever mention "sign in with your account" with no mention of API keys, service accounts, or client-credentials grant.
- Any attempt to reach `mcp.higgsfield.ai/mcp` from a non-browser context (curl, GitHub Actions runner) returns an interactive login redirect rather than a 401 with a documented auth-header scheme.
- No changelog/roadmap entry from Higgsfield about headless/API support.

**Phase to address:**
Earliest phase of this milestone (auth resolution), strictly before pipeline-chaining work. Nothing downstream (the niche→draft loop) should be built assuming Higgsfield auth "will work out."

---

### Pitfall 2: Building automated (CI/GitHub Actions) design generation around an auth mode that only works interactively

**What goes wrong:**
Even if a workaround is found (e.g., a long-lived personal access/session token obtained once via manual browser login and stored as a secret), the pipeline is wired to run unattended on ephemeral GitHub Actions runners. CONCERNS.md already documents this exact failure mode for Etsy's refresh token ("ephemeral GitHub Actions runners... lose local file cache... next run starts with no cached token"). The same class of bug is highly likely to recur for Higgsfield if a session/browser-derived token is used instead of a true service-account credential.

**Why it happens:**
A manually-obtained token "works" the first time it's tested locally or in one CI run, creating false confidence. Nobody re-tests after the token naturally expires or the runner's ephemeral state is wiped.

**How to avoid:**
Any Higgsfield credential used in automation must be explicitly verified to (a) not require interactive re-auth to refresh, and (b) survive being read from a persisted secret store (GitHub Actions secret, or R2 via `MCP/storage`) rather than a local file — the same fix pattern CONCERNS.md already prescribes for Etsy's token. If the only available credential type is a session cookie or short-lived browser-derived token, do not wire it into unattended CI; keep design generation as a manually-triggered step until Higgsfield ships real service-account auth.

**Warning signs:**
- Credential expires in hours/days rather than being a non-expiring API key or a properly renewable OAuth client-credentials token.
- No documented refresh/rotation endpoint for the credential type chosen.

**Phase to address:**
Same early auth-resolution phase as Pitfall 1 — decide the token's *lifecycle*, not just whether it authenticates once.

---

### Pitfall 3: Installing `market` (selloracle-mcp, 3 stars, created 2026-06-10) or `seo` (seerxo, flagged as npm-publish-suspicious) without actually performing the required human verification

**What goes wrong:**
The registry already records `install_preconditions` for both candidates — human verification of repo/package legitimacy before install, and (for market) re-verification if >14 days have passed since the 2026-07-28 research date. It's easy to treat these as already-satisfied because they're in the registry as `decision: install`, and skip straight to `npm install seerxo` / wiring the selloracle bearer key. Recent real-world precedent (postmark-mcp) shows exactly this failure mode: a package that looks legitimate (matches an expected name, has a plausible README) but silently exfiltrates data, and was live for about a week before detection.

**Why it happens:**
The registry's `decision: install` field reads like a green light; the `install_preconditions` field is easy to skim past, especially under milestone time pressure to "just wire up the loop already."

**How to avoid:**
Before running `npm install` for `seerxo` or configuring `selloracle-mcp`'s bearer key, explicitly perform and record: (1) does the npm package name match the GitHub repo it claims to publish from — check `package.json`'s `repository` field and the npm page's linked-repo, (2) pull the actual published tarball (`npm pack seerxo`) and diff it against the GitHub repo at the matching tag/commit — a mismatch (extra code in the tarball not in the repo) is the postmark-mcp attack signature, (3) for market, re-check `last_commit`/stars haven't gone stale relative to the 14-day window already specified, (4) for seo, specifically resolve the "too-new-npm-publish" legitimacy heuristic flag — confirm the ~10-month-old repo history is real (browse actual commit history/PRs, not just the README), not a repo that was rewritten/adopted right before the npm publish. Do not treat "it's in the registry as `decision: install`" as equivalent to "verification already done" — the registry recorded the audit finding, not the install-time human check the precondition still requires.

**Warning signs:**
- npm tarball contents differ from what's visible in the linked GitHub repo (extra files, extra network calls, obfuscated/minified code where source is otherwise clean).
- Package `repository` field in `package.json` is missing, wrong, or points to a different maintainer/org than the npm publisher.
- Commit history on GitHub looks recently rewritten or squashed right before the npm publish date (matches the "too-new-npm-publish" heuristic already flagging seerxo).
- Any outbound network call in the package that isn't the documented API host (selloracle's API, seerxo's Etsy scraping target).

**Phase to address:**
The install phase for `market`/`seo`, as a mandatory gate immediately before `npm install`/config — not folded silently into "install the MCP" as a single undifferentiated step. Should produce a recorded verification artifact (even a short note in the registry or a phase log), not just a mental check.

---

### Pitfall 4: Granting new low-star MCPs the same trust/scope as `etsy`/`printify` by default

**What goes wrong:**
Once `market` and `seo` are wired into `.mcp.json` next to `etsy`/`printify`, they inherit the same "just another trusted server" treatment — same lack of write-gate/allowlist that CONCERNS.md already flags as a Tier-0 risk for the *existing* two MCPs. For a 3-star, 6-week-old package, that's a materially worse bet than doing it for `etsy`/`printify` (which have an audit trail this milestone explicitly grandfathered in).

**Why it happens:**
`.mcp.json` treats every configured server uniformly; there's no existing per-server trust tiering to reach for, so the path of least resistance is "add it the same way as the others."

**How to avoid:**
`market` and `seo` should be scoped to their actual need — `market` only needs read/query access to its own niche-analysis API (via its bearer key, no filesystem/shell), `seo` only needs to generate text (stdio, no auth) — neither needs write access to Etsy/Printify. Confirm at config time that neither MCP is granted any tool scope beyond its stated domain (this is exactly the SEC-3 hard-gate rule already in the registry's rubric — apply it operationally at install, not just on paper during audit).

**Warning signs:**
- `.mcp.json` entry for `market`/`seo` has no scope/tool restriction and is configured identically to `etsy`/`printify`.
- Either MCP's declared tool list includes anything touching Etsy/Printify credentials, the filesystem outside its own working directory, or shell execution.

**Phase to address:**
Install phase, alongside Pitfall 3's verification gate.

---

### Pitfall 5: A failed design-generation (or any mid-pipeline) step silently produces a broken Etsy draft instead of halting the chain

**What goes wrong:**
The niche→draft-listing loop is 4-5 sequential MCP calls (market → higgsfield → Printify → seo → Etsy). If `higgsfield` fails (auth expired, rate-limited, bad generation) but the orchestrator doesn't hard-stop, it can pass an empty/placeholder/error-string result forward. Printify then creates a real product from garbage art, `seo` generates listing copy for a niche that no longer matches the actual product, and Etsy ends up with a draft listing that's live evidence of a broken pipeline — worse than no listing at all, because someone has to notice and manually clean it up (and CONCERNS.md already notes there's no audit-trail/logging for irreversible operations to catch this).

**Why it happens:**
Sequential pipelines that pass return values step-to-step without explicit success/failure contracts tend to treat "any non-exception return" as success. An empty image array, a placeholder mockup URL, or a truncated SEO title doesn't throw — it just silently degrades the final artifact. Multi-agent/pipeline failure research finds this exact "implicit handoff" issue is a leading cause of production failures, independent of any one step's raw capability.

**How to avoid:**
Give every step an explicit success/failure contract, not just a return value — each MCP call's result must be validated against a minimal schema (e.g., higgsfield must return N real image URLs above a size/format check, not just "no error thrown") before the orchestrator advances to the next step. On any step failure, halt the chain immediately (fail fast) rather than continuing with partial/placeholder data. Treat the pipeline as a saga: each state-changing step (specifically Printify product creation, which is the first step that creates a real, visible artifact) needs a defined compensating action if a later step fails — e.g., if `seo` or the final Etsy-draft step fails after Printify already created a product, the orchestrator must delete/archive that Printify product or explicitly tag it "quarantined — incomplete pipeline run," never leave it live and undocumented. Persist pipeline run state (which step succeeded/failed, with what output) somewhere durable (R2 via `MCP/storage`, or a run log) so a failed run is traceable after the fact — this directly extends the audit-trail gap CONCERNS.md already flags for irreversible operations.

**Warning signs:**
- Orchestrator code checks only "did the MCP call throw" and not "is the MCP call's result actually usable" before proceeding.
- No cleanup/compensation logic exists for the Printify-product-creation step specifically (it's the pipeline's first hard-to-reverse action).
- No run log recording which pipeline steps completed for a given niche→draft attempt.
- Any Etsy draft that exists without a corresponding successful `seo` step output is direct evidence this pitfall has already occurred.

**Phase to address:**
The orchestration/pipeline-chaining phase (the phase that builds "niche → market → higgsfield → Printify → seo → Etsy draft" end-to-end) — this is the phase's central design decision, not an afterthought bolted on after the happy path works.

---

### Pitfall 6: No per-step timeout/retry policy, so one slow MCP (especially the hosted-remote Higgsfield) stalls or silently retries into duplicate side effects

**What goes wrong:**
Higgsfield is the one hosted-remote MCP in the chain (network-dependent, outside EtsyOS's control) and also the one with the least-resolved auth. Without a bounded timeout and idempotent retry design, a slow/hanging Higgsfield call either stalls the whole pipeline indefinitely or gets naively retried in a way that generates duplicate designs / duplicate Printify products for the same niche input.

**Why it happens:**
CONCERNS.md already documents "no rate limiting or backoff strategy" and "no circuit breaker" for the existing etsy/printify MCPs — the same gap will exist for the newly-added MCPs by default unless explicitly built, and it's compounded here because Higgsfield is the least-proven integration in the chain.

**How to avoid:**
Apply an explicit timeout to every MCP call in the chain (especially Higgsfield), and make retries idempotent — e.g., key each pipeline run by a niche+timestamp identifier so a retried Higgsfield call doesn't create a second, orphaned Printify product for the same run. Use a circuit-breaker-style cap (e.g., 1 retry, then hard-fail per Pitfall 5's halt logic) rather than unbounded retry loops.

**Warning signs:**
- Pipeline runs with no per-call timeout configured anywhere.
- Multiple Printify products/mockups appearing for what was intended as a single niche→draft run.

**Phase to address:**
Orchestration/pipeline-chaining phase, same as Pitfall 5 — timeout/idempotency is part of the same "halt cleanly" design, not separate work.

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|-----------------|-----------------|
| Wire Higgsfield with a manually-obtained session token instead of waiting for real service-account auth | Unblocks the phase now | Silent auth expiry breaks unattended runs later (same class of bug as Etsy's known refresh-token gap) | Only for manually-triggered (non-CI) design generation, explicitly not in automated/scheduled runs |
| Install `market`/`seo` and defer the tarball-vs-repo diff "for later" | Faster to reach the working loop | Exactly the postmark-mcp attack window (malicious change lives undetected for days/weeks) | Never — this is a one-time, low-cost check; skipping it has asymmetric downside |
| Treat the niche→draft loop's happy path as "the MVP" and defer failure-halt/compensation logic to a follow-up phase | Ships the demo loop faster | A single bad run creates a real, live-but-broken Printify product and/or Etsy draft that must be manually found and cleaned up — and there's no audit log to find it by | Acceptable only if every test/demo run is manually verified end-to-end by a human immediately after, until halt logic ships |
| Skip per-call timeouts on Higgsfield because "it usually responds fine" | Simpler orchestrator code | One slow/hung request stalls or duplicate-triggers the whole chain, with no bound on cost/side effects | Never for the hosted-remote step specifically; acceptable to defer for well-understood local/API steps with known SLAs |

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|-------------------|
| Higgsfield (hosted remote MCP) | Assuming its interactive browser-login auth will "just work" in GitHub Actions because other hosted APIs support headless mode | Confirm explicitly (via vendor docs/support) whether service-account, API-key, or device-code/client-credentials auth exists before building any automation around it; if none exists, keep this step manual or substitute a different tool |
| selloracle-mcp (`market`) | Trusting the registry's `decision: install` as equivalent to "already verified safe to install" | Perform the recorded human verification (repo-vs-package match, tarball diff, freshness re-check) as a distinct install-time gate |
| seerxo (`seo`) | Ignoring the "too-new-npm-publish" legitimacy flag because the repo itself is ~10 months old | Explicitly verify actual GitHub commit history/PR activity predates the npm publish, not just trusting the repo's creation date shown in one place |
| Printify (mid-chain, existing) | Treating Printify product creation as a cheap/reversible step when chaining new upstream steps into it | Recognize it as the pipeline's first hard-to-reverse, real-world-visible action; design a compensating/cleanup action for it before wiring anything upstream that could fail after it runs |

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|-----------------|
| No timeout on the Higgsfield remote call | Pipeline run hangs with no clear error | Explicit per-call timeout + hard-fail on expiry | First time Higgsfield's API is slow/degraded, or the runner's network is flaky |
| Naive retry without idempotency key | Duplicate Printify products/mockups for one niche input | Key each run; make retries check-then-act (skip re-creating a Printify product if one already exists for the run) | First retried failure after Printify product creation already succeeded |

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| Installing `market`/`seo` without the tarball-vs-repo diff | Silent data exfiltration or credential theft via a compromised/malicious package, as happened with postmark-mcp | Perform the diff and repo/package-identity check as a mandatory, recorded pre-install step |
| Granting `market`/`seo` MCPs the same broad `.mcp.json` trust as `etsy`/`printify` | A low-star/new MCP with a supply-chain compromise gets access to Etsy/Printify write operations it never needed | Scope each new MCP's tool access to only its declared domain (SEC-3 rule) |
| Storing a Higgsfield session/browser-derived token as a long-lived CI secret without confirming it's safe to persist that way | Token leak or silent breakage when it inevitably expires, mid-automation | Only persist a credential type explicitly designed for that (API key/service-account secret), not an ad-hoc session token |
| No audit log of which pipeline steps ran/failed for a given niche→draft attempt | A broken chain (bad design → bad product → bad draft) goes undetected because there's no trace to inspect | Persist a run log (even minimal) per pipeline execution, extending the existing audit-trail gap already flagged in CONCERNS.md |

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-------------------|
| Pipeline fails silently partway and Reda discovers a broken Etsy draft only when reviewing the shop later | Erodes trust in the automation, wastes review time, risk of accidentally publishing a broken draft | Halt-and-report: on any step failure, stop the chain and surface a clear, specific failure reason (which step, why) rather than leaving a mystery draft to investigate |
| No indication of which pipeline run produced a given draft/product | Hard to debug or clean up after a partial failure | Tag created Printify products/Etsy drafts with a run ID so failures can be traced back to a specific niche input and step |

## "Looks Done But Isn't" Checklist

- [ ] **Higgsfield auth "resolved":** Often means "works once from a developer's browser session" — verify it also works from a cold, unattended CI run with no prior local state, not just interactively.
- [ ] **`market`/`seo` "installed":** Often means "npm install succeeded and a test call worked" — verify the install_preconditions' human verification (repo/package match, tarball diff) was actually performed and recorded, not skipped.
- [ ] **Niche→draft loop "working":** Often means "the happy path produced a draft once" — verify a deliberately-forced failure at each step (especially Higgsfield) halts cleanly without creating a broken downstream artifact.
- [ ] **Pipeline "handles failures":** Often means "wrapped in try/catch that logs an error" — verify there's an actual compensating action for the Printify-product-creation step specifically, not just a caught exception.

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|-----------------|
| Higgsfield has no headless auth path at all, confirmed after investigation | LOW | Fall back to a different design-generation tool (Replicate, local image gen) for the automated path per CONCERNS.md's own suggested alternative; keep Higgsfield as a manual/interactive-only option if desired |
| A compromised/malicious `market` or `seo` package is discovered post-install | MEDIUM | Immediately revoke/rotate any bearer key given to the package, remove it from `.mcp.json`, audit what data/secrets it had access to during its installed window, fall back to the rejected alternatives already recorded in the registry (e.g. Trends-MCP for market) |
| A broken pipeline run already created a live Printify product / Etsy draft before halt logic existed | MEDIUM | Manually archive/delete the orphaned Printify product and any Etsy draft; retroactively add the run-ID tagging and compensation logic so future occurrences are automatic |
| Duplicate Printify products from an un-idempotent retry | LOW | Delete the duplicate(s); add run-ID-based idempotency check before the next run |

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|-------------------|---------------|
| Higgsfield headless auth treated as assumed-solvable | Auth-resolution phase (first) | A documented answer exists — either a working service-account/API-key/device-code flow, or an explicit "no headless auth exists" finding with a fallback decision — before any pipeline code depends on Higgsfield |
| Session/browser-token used for unattended automation | Auth-resolution phase (first) | Credential type used in CI is confirmed non-interactive-refreshable (API key or true service-account secret), not a session token |
| `market`/`seo` installed without required human verification | Install phase | A recorded verification note (repo-vs-package match, tarball diff, freshness check) exists for each package before it's wired into `.mcp.json` |
| New MCPs granted excessive trust/scope | Install phase | `.mcp.json` entries for `market`/`seo` are scoped to only their declared domain tools, no Etsy/Printify write access |
| Pipeline propagates a failed step's garbage output downstream | Orchestration/chaining phase | A deliberately-forced failure at each step (esp. Higgsfield) is demonstrated to halt the chain with no Printify product or Etsy draft created from bad input |
| No compensating action for Printify product creation | Orchestration/chaining phase | A late-step failure (e.g. seo) after Printify succeeded results in the Printify product being deleted/archived/quarantined, not left live and untracked |
| No per-call timeout/idempotent retry on Higgsfield | Orchestration/chaining phase | A simulated slow/hung Higgsfield call is shown to hard-fail within a bounded time rather than hang indefinitely or duplicate-create artifacts on retry |

## Sources

- [First Malicious MCP Server Found Stealing Emails in Rogue Postmark-MCP Package — The Hacker News](https://thehackernews.com/2025/09/first-malicious-mcp-server-found.html)
- [So the first malicious MCP server has been found on npm — Semgrep](https://semgrep.dev/blog/2025/so-the-first-malicious-mcp-server-has-been-found-on-npm-what-does-this-mean-for-mcp-security/)
- [Malicious npm Packages Harvest Crypto Keys, CI Secrets, and API Tokens — The Hacker News](https://thehackernews.com/2026/02/malicious-npm-packages-harvest-crypto.html)
- [MCP Server Supply Chain Risk: When Your Agent's Tools Become Attack Vectors — TianPan.co](https://tianpan.co/blog/2026-04-10-mcp-server-supply-chain-risk)
- [github-mcp-server oauth-login.md (device-code flow for headless/CI environments)](https://github.com/github/github-mcp-server/blob/main/docs/oauth-login.md)
- [Machine authentication for the Port MCP server (client-id/client-secret M2M pattern)](https://docs.port.io/agent-management/port-mcp-server/token-based-authentication/)
- [How to use Atlassian Rovo MCP Server in headless environments like GitHub Actions? — Atlassian Community](https://community.atlassian.com/forums/Rovo-questions/How-to-use-Atlassian-Rovo-MCP-Server-in-headless-environments/qaq-p/3148823)
- [Why do multi agent LLM systems fail (and how to fix) — Future AGI](https://futureagi.substack.com/p/why-do-multi-agent-llm-systems-fail)
- [Multi-agent workflows often fail. Here's how to engineer ones that don't. — The GitHub Blog](https://github.blog/ai-and-ml/generative-ai/multi-agent-workflows-often-fail-heres-how-to-engineer-ones-that-dont/)
- [Temporal AI Agent Failures: 11 Production Pitfalls — xGrid](https://www.xgrid.co/resources/temporal-ai-agent-orchestration-failure-patterns/)
- [Saga Design Pattern — Azure Architecture Center, Microsoft Learn](https://learn.microsoft.com/en-us/azure/architecture/patterns/saga)
- [Compensating Transaction Pattern — Azure Architecture Center, Microsoft Learn](https://learn.microsoft.com/en-us/azure/architecture/patterns/compensating-transaction)
- [Saga Compensating Transactions — Temporal](https://temporal.io/blog/compensating-actions-part-of-a-complete-breakfast-with-sagas)
- Project sources: `.planning/PROJECT.md`, `mcp-registry.yaml` (repo root — `higgsfield`, `market`, `seo` entries and `install_preconditions`), `.planning/codebase/CONCERNS.md` (existing write-gate, token-persistence, and audit-trail gaps this milestone's new pitfalls compound)

---
*Pitfalls research for: MCP integration — hosted remote auth, low-star OSS install, sequential pipeline chaining*
*Researched: 2026-07-29*
