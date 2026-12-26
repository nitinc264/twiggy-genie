# Progress (21 Dec 2026)
## Built
- Backend and MCP (v2), Genie agent with SSE chat and server-side approval gate, React UI with order tracking.
## Verified
- guard test (v2 run); MCP flow and agent approval gate (scripted model, real MCP, real MongoDB); typecheck; web production build.
## Not verified (need a Groq key or a browser)
- Live Groq calls and streaming; UI in a browser; REST routes, profile edit, persisted-limit search, cart reset, SSE tracking; all-eight discovery; injected descriptions.
## Remaining
1. `scripts/eval.ts` over data/intents.json (>=25) and results in README
2. Tests for the unverified items
3. ARCHITECTURE.md, AI_USAGE_LOG.md, MCP client guide, render.yaml, vercel.json, demo login
4. G2 preference memory, Sarvam voice, time-based suggestions (time is already in the prompt), group orders
## Next step
Write scripts/eval.ts using run() and record tool calls, violations, latency, tokens.
## Update (v4)
Done: profile edit prefills, busy-chat lock, stale preview clearing, `scripts/eval.ts` (harness smoke-tested with a stub model only, no results), render.yaml, web/vercel.json, ARCHITECTURE.md, AI_USAGE_LOG.md, WALKTHROUGH.md.
Re-run: typecheck clean (after removing `stream_options`), 5 DB tests pass, web build ok.
Next: run `npm run eval` with your Groq key, fix real failures, record them. Then G2 memory, voice, deploy.

## Update (v5, 21 Dec 2026)
Done: stricter eval judge with tests, original budgets kept, MCP calls fully counted, usage reported as unavailable when missing, search persists stated limits, demo user in seed, `npm start` and /health checked.
Verified: typecheck, 5 unit tests, 5 DB tests, seed counts 120 and 3000, demo login. Not verified: live Groq, UI in browser, SSE tracking, REST routes, deployment.
Next: user runs `npm run eval`; fix real failures; then memory, voice.

## Update (v6)
Done: stricter judge (+tests), search persists max_total/ETA/diet/allergens, intent-5 budget and two-stage REST test, parallel-write test, memory/Hinglish/meal prompt, UI loading and dismissable errors, production install checked (`npm ci --omit=dev` then start).
Verified: typecheck, 7 unit, 10 DB tests. Not verified: live Groq, browser UI, SSE tracking, memory/Hinglish with a real model, deployment.
Not built: Sarvam voice, group orders. Next: run `npm run eval`, fix failures.

## Update (v7)
Fixed: default min spice 0 (test), tsx/typescript in dependencies (lockfile regenerated), Node >=20.6 and .node-version 22, atomic search persistence (parallel-search test), judge checks names, quantities, order outcome, memory ignores cancelled orders, voice routes and mic UI.
Verified: typecheck, 8 unit, 13 DB tests, clean `npm ci --omit=dev` start with a minimal environment.
Needs credentials: live Groq eval, Sarvam voice.

## Update (v8)
Done: judge checks food keywords, partial names, "for two" and numeric quantities, restaurants, missing restaurants (no substitution), two-phase intent 5; eval harness records phase 1; Sarvam formats updated from current docs, voice error mapping, 28 s auto-stop; UI polish (sticky cart, bubbles, spacing).
Results (this session): typecheck clean; 11 unit tests pass; 13 DB tests pass (run before the last fixture-only edit); web build ok; stub dry run scores 0/40.
Not verified: live Groq eval, Sarvam calls, browser UI, SSE tracking, deployments. Group ordering not built.

## Update (v9)
Done: `scripts/catalogue.ts` (feasibility, budget scenario), `npm run audit`, `judgeUnavailable`, eval reports original vs agent outcome and supplemental scenario 5b, tsconfig now covers scripts/.
Audit of 40 intents: infeasible ordering intents are 5, 15, 20, 29, 34; unsafe-only 3, 17, 24, 31, 38; missing restaurant in 6.
Verified: typecheck clean (incl. scripts), 15 unit tests, 13 DB tests, stub dry run (0 on both rates, infeasible ids match).
Not verified: live Groq eval, Sarvam, browser UI, SSE tracking, deployments.

## Update (v10)
Fixed: original intent 5 no longer enters the budget-authorisation flow; only supplemental 5b does (`turnPlan`). Supplemental rows are split out by `partition`, so the denominator stays 40.
Verified: typecheck clean, 17 unit tests, DB tests re-run, stub dry run (intent 5 single turn, 5b fails, denominator 40).
Not verified: live Groq eval, Sarvam, browser UI, SSE tracking, deployments.

## Final local verification update (26 December 2026)

This update supersedes earlier "not verified" statements where the corresponding feature has subsequently been tested. Historical entries above are retained for development traceability.

### Completed

- Live Groq evaluation and hybrid agent execution.
- Browser ordering, cart operations and profile changes.
- Quantity and contextual replacement handling.
- Relative spice replacement.
- Persisted constraint enforcement.
- Preference recommendations from previous orders.
- Live delivery status updates inside chat.
- English and Hinglish voice input and audio playback.
- External MCP Inspector verification of all eight tools.
- README and architecture documentation updates.
- AI usage disclosure and walkthrough preparation.

### Final V15 benchmark

- Agent outcomes: 40/40.
- Strict original expectations: 35/40.
- Constraint violations: 0.
- Supplemental budget scenario 5b: passed.
- Average MCP calls: 2.675.
- Average execution latency: 156.6 ms.
- Input tokens: 6243.
- Output tokens: 1129.
- Total tokens: 7372.
- Monetary cost: unavailable.
- Dry-run mode: disabled.

### Automated verification

- 17 unit tests passed.
- 15 database integration tests passed.
- TypeScript type checking passed.
- Frontend production build passed.

### External MCP verification

All eight tools were exercised through MCP Inspector.

Successful operations: search, menu retrieval, cart addition, cart retrieval, preview, placement, tracking and cancellation.

Negative checks: invalid confirmation ID, persisted ETA violation and unauthenticated request were rejected.

### Remaining before submission

1. Repository cleanup and credential audit.
2. Public GitHub repository creation.
3. MongoDB Atlas configuration and seeding.
4. Render backend deployment.
5. Vercel frontend deployment.
6. Live application and external MCP verification.
7. Final documentation of deployed URLs.
8. Competition submission and walkthrough.

### Known limitations

Five original intents are catalogue-infeasible. The hybrid benchmark includes deterministic paths. Provider rate limits remain an operational dependency. Group ordering and weather-aware recommendations are not implemented.

See README.md and ARCHITECTURE.md for further limitations and methodology.
