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

## V16 release and production verification (26 December 2026)

This update supersedes earlier pending deployment and
verification statements. Historical milestones are retained
for development traceability.

### Repository and deployment

- Public GitHub repository created.
- Initial application release committed as 5efd0bb.
- Repository credential audit completed before publication.
- MongoDB Atlas replica-set database configured and seeded.
- Cloud catalogue verified: 120 restaurants and 3,000 dishes
  across six cities, with no orphan dish records.
- Render backend deployed.
- Vercel frontend deployed.
- Production CORS and backend health verified.
- V16 application release committed and deployed as 7c29869.

### Production endpoints

| Resource | URL |
|---|---|
| GitHub | https://github.com/nitinc264/twiggy-genie |
| Frontend | https://twiggy-genie-bay-iota.vercel.app |
| Backend | https://twiggy-genie-nxgm.onrender.com |
| MCP | https://twiggy-genie-nxgm.onrender.com/mcp |
| Health | https://twiggy-genie-nxgm.onrender.com/health |

### V16 engineering improvements

Production voice testing revealed failures in two ordering
requests containing explicit budget and allergen restrictions.

Targeted improvements extended deterministic intent handling
for supported meal and named-dish requests, currency symbols
and trailing allergen restrictions.

Fresh catalogue selection reduced the risk of stale dish
references from earlier conversation turns.

Existing backend safety and confirmation mechanisms were
retained. Two additional database integration regression
scenarios were added.

### Final V16 benchmark

| Metric | Result |
|---|---:|
| Original intents | 40 |
| Agent outcome success | 40/40 (100%) |
| Strict original expectations | 35/40 (87.5%) |
| Constraint violations | 0 |
| Supplemental budget scenario 5b | Passed |
| Average MCP calls | 2.675 |
| Average execution latency | 206.025 ms |
| Input tokens | 6,252 |
| Output tokens | 1,224 |
| Total tokens | 7,476 |
| Monetary cost | Unavailable |
| Model | openai/gpt-oss-20b |
| Dry-run mode | Disabled |

The first V16 attempt achieved 39/40 following a Groq
HTTP 429 rate-limit error. The second attempt, after the
rate-limit window cleared, achieved 40/40.

The first attempt was retained locally. Final successful
evaluation evidence was committed to the repository:

- eval-results.json
- eval-results-v16-final.json
- evaluation-v16-final.txt

Thirty-eight of the 40 original intents used zero model
tokens. The benchmark measures hybrid agent execution,
not standalone LLM or end-to-end voice latency.

### Final automated verification

- Unit tests: 17/17 passed.
- Database integration tests: 17/17 passed.
- Total automated tests: 34/34 passed.
- TypeScript type checking passed.
- Frontend production build previously passed.

### Production application verification

- Public frontend accessibility.
- Backend health and CORS.
- Registration and login.
- Profile persistence across browser sessions.
- Constrained conversational ordering.
- Budget rejection and preservation of existing cart.
- Rejection of a combined allergy and confirmation override.
- Explicit order confirmation.
- Live simulated delivery status updates.
- English voice transcription and audio playback.

### V16 voice regression verification

Both requests passed locally and in production:

1. Order a vegetarian meal under INR 300 without peanuts.
2. Order one Pav Bhaji under INR 300 without peanuts.

The second request was tested in the same conversation
after confirming the first order.

Both produced fresh catalogue searches and valid previews.
The second order was left unconfirmed.

### External MCP verification

Local testing covered all eight MCP tools, including
successful placement, tracking and cancellation.

Local negative tests covered invalid confirmation IDs,
persisted ETA violations and unauthenticated requests.

Production smoke testing verified:

- Fresh evaluator token generation.
- Authenticated Streamable HTTP connection.
- Discovery of all eight MCP tools.
- search_restaurants with 20 eligible results.
- get_menu with eight eligible vegetarian dishes.

The full external MCP lifecycle was not repeated in
production. Production commerce workflows were verified
through the deployed web application.

### Remaining submission activities

- Complete final documentation review and commit.
- Verify public repository and deployed application access.
- Submit competition application with required links.
- Complete the mandatory technical walkthrough.

Keep the public deployment available through 31 January 2027.

### Remaining limitations

- Five original ordering intents are catalogue-infeasible.
- Provider rate limits remain an operational dependency.
- Render free-tier cold starts can delay initial requests.
- Deterministic handlers cover supported language patterns.
- Catalogue allergen metadata cannot guarantee kitchen safety.
- External MCP clients must obtain human approval.
- Group ordering and weather-aware recommendations are not implemented.
- Hidden evaluator tests have not been independently verified.

See README.md, ARCHITECTURE.md, AI_USAGE_LOG.md and
WALKTHROUGH.md for final release documentation.
