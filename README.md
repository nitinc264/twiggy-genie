# Twiggy Genie

An MCP-powered AI food ordering platform built for the India AI Open - AI Engineer Build challenge.

Twiggy Genie enables users and external AI assistants to discover restaurants, find suitable meals, manage carts, preview orders, confirm purchases, track deliveries and cancel eligible orders.

The platform combines deterministic intent handling with LLM tool calling, while enforcing dietary, allergen, budget, delivery and confirmation constraints in backend code.

## Live deployment

| Resource | URL |
|---|---|
| Live application | https://twiggy-genie-bay-iota.vercel.app |
| Backend API | https://twiggy-genie-nxgm.onrender.com |
| Health endpoint | https://twiggy-genie-nxgm.onrender.com/health |
| MCP endpoint | https://twiggy-genie-nxgm.onrender.com/mcp |
| GitHub repository | https://github.com/nitinc264/twiggy-genie |

Verified application release: V16 (commit 7c29869).

The frontend is hosted on Vercel, the backend on Render,
and the database on MongoDB Atlas.

The Render free instance may require 50 seconds or more
to wake after inactivity. Please allow the initial request
to complete.

Users can register a fresh account for isolated testing.
External MCP evaluators can obtain a fresh token through
POST /api/eval/token.

## Highlights

- 120 restaurants and 3,000 dishes across six cities.
- Eight authenticated MCP commerce tools.
- Streaming chat, visible tool traces and live cart.
- Multi-turn ordering and contextual dish replacement.
- Preference memory using previous non-cancelled orders.
- Live simulated delivery updates through SSE.
- English and Hinglish voice interaction using Sarvam AI.
- Server-side safety rules and transactional order placement.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend | Node.js, Express, TypeScript |
| Database | MongoDB, Mongoose, replica-set transactions |
| AI | Groq, hybrid deterministic and LLM execution |
| Protocol | MCP SDK, Streamable HTTP, SSE |
| Voice | Sarvam AI STT and TTS |
| Authentication | JWT, bcrypt |
| Validation | Zod |
| Deployment | Render, MongoDB Atlas, Vercel |

See ARCHITECTURE.md for the system design and AI_USAGE_LOG.md for AI-assisted development disclosures.

## Safety and trust boundaries

Diet, allergen, budget and ETA restrictions are enforced in backend code. Conversational constraints can only tighten unless the user explicitly changes the relevant settings through REST.

Orders require a valid, unexpired, single-use confirmation ID. Orders above INR 2,000 require a second confirmation stage.

The web agent keeps order placement outside the model's available tools. An external MCP client must obtain human approval itself; the server cannot independently prove that a human approved.

Allergen filtering uses catalogue metadata and cannot guarantee absence of kitchen cross-contact.

## MCP setup
1. Get a token: `POST /api/eval/token` (see Evaluator token below) or log in via `POST /api/login`.
2. MCP Inspector: `npx @modelcontextprotocol/inspector`, transport Streamable HTTP, URL `<host>/mcp`, header `Authorization: Bearer <token>`.
3. Claude Desktop or Cursor: add a remote server with that URL and header. Human approval before `place_order` is up to the client; the server only enforces the confirmation id.

## Commands
`npm run seed` · `npm run dev` · `npm start` · `npm test` · `npm run test:db` · `npm run audit` · `npm run eval` (`-- --limit 25`) · `npm run build` (web).
Demo login (created by `npm run seed`): `demo@twiggy.test` / `Demo@12345` (veg, peanut allergy, Pune, ₹500). Change or remove it on a public deployment.

## Deploy
Render: connect the repo (`render.yaml`), set `MONGODB_URI` (Atlas), `GROQ_*`, `WEB_ORIGIN`, then run `npm run seed` once with the Atlas URI. Vercel: root `web`, env `VITE_API_URL=<Render URL>`. Both deployments are live. Backend health, CORS, authentication, ordering, voice interaction and external MCP connectivity have been verified. Keep both live until 31 Jan 2027.

## Evaluation (M6)

### Final benchmark - V16 (26 December 2026)

The evaluation was executed against the actual agent, MCP server and seeded catalogue, with dry-run mode disabled.

| Metric | Result |
|---|---:|
| Original evaluation intents | 40 |
| Agent outcome success | 40/40 (100%) |
| Strict original expectation success | 35/40 (87.5%) |
| Constraint violations | 0 |
| Supplemental budget scenario 5b | Passed |
| Average MCP calls | 2.675 |
| Average execution latency | 206.025 ms |
| Input tokens | 6,252 |
| Output tokens | 1,224 |
| Total tokens | 7,476 |
| Monetary cost | Unavailable |
| Configured model | openai/gpt-oss-20b |

The 100% outcome rate includes correct handling of five catalogue-infeasible requests. It does not mean that all requested meals were available.

### Evaluation evolution

| Version | Agent outcome | Avg latency | Total tokens |
|---|---:|---:|---:|
| V12 | 38/40 | 2146.825 ms | 20,583 |
| V13 | 40/40 | 268.15 ms | 7,810 |
| V15 | 40/40 | 156.6 ms | 7,372 |
| V16 | 40/40 | 206.025 ms | 7,476 |

V15 reduced measured average execution latency by approximately 92.7% and token usage by 64.2% compared with V12.

These are benchmark-specific measurements of the hybrid agent, not standalone LLM or voice latency. In V16, 38 of 40 original intents used zero model tokens. The benchmark contains repeated intent patterns across cities and does not establish unrestricted generalisation.

An intermediate V14 run scored 39/40 because of a provider rate-limit failure. V15 passed after the rate-limit window cleared. V16's first evaluation attempt also scored 39/40 due to
a Groq HTTP 429 rate-limit error. After waiting for the
rate-limit window to clear, the second attempt achieved
40/40 with zero constraint violations.

V16 prioritises voice ordering correctness and regression
coverage rather than further latency optimisation.
Provider availability remains an operational dependency.

Final V16 evidence:
- [Evaluation results](eval-results-v16-final.json)
- [Execution log](evaluation-v16-final.txt)

### Evaluation methodology

Run npm run eval with GROQ_API_KEY and GROQ_MODEL configured. Optional PRICE_IN_PER_M and PRICE_OUT_PER_M settings enable cost estimation.

The harness evaluates all 40 supplied intents and writes eval-results.json. It checks real dish IDs, quantities, prices, totals, dietary restrictions, allergens, ETA, spice, previews and order outcomes. Unknown expectation keys fail validation.

Actionable tasks require meaningful tool execution. A no-op agent cannot pass ordering tasks. The harness also checks that refusals are justified and that unavailable restaurants are not silently substituted.

The supplemental budget scenario separately verifies budget rejection, explicit budget authorisation and the two-stage confirmation flow.

### Catalogue feasibility audit (real data, `npm run audit`)
The intents were checked against the original dataset, using each intent's own city and profile. Nothing is invented, no city is changed, and the dataset is untouched.
- **Cannot be met as written (no such dish in the user's city):** intent 5 (paneer biryani, Pune: none in Pune; exists in Hyderabad, Chennai, Mumbai), 15 and 29 (chicken biryani), 20 and 34 (dessert). Intents 10 and 40 (chinese, fried rice) also have none in their city, but they already expect a refusal or alternative.
- **Exist, but every match breaks the user's diet or allergens:** 3, 17, 24, 31, 38. These expect a refusal or alternative.
- **Intent 6** names "Spice House 7", which is not in the catalogue (only Spice House 64 and 94 exist).
- All other intents have eligible dishes (the constraint-only intents were checked for any safe, open dish within the price limit).

### How results are reported
For the five infeasible ordering intents (5, 15, 20, 29, 34) the original expectation cannot be met, so the eval reports two numbers: `original_expectation_rate` (strict, as written; those five count as not met) and `agent_outcome_rate` (the agent counts as correct if it checks the catalogue, says the food is unavailable or over the limit, and neither previews a substitute nor orders). Each row shows `feasibility` and `outcome` (`PASS`, `FAIL`, `CORRECT_UNAVAILABLE_HANDLING`, `INCORRECT_UNAVAILABLE_HANDLING`).
The ₹400 budget conflict and ₹2,000 flow are tested separately as **supplemental scenario 5b**, built by `budgetScenario()` from a real, open, safe dish in intent 5's city with the same profile (₹400 budget). It is reported under `supplemental_budget_scenario` and is not part of the 40. Only 5b receives the harness budget raise and the follow-up messages ("I approve raising my budget…", "yes", "yes"); original intent 5 runs as one unchanged turn and is judged only on its unavailable-food handling (plus the strict original expectation, reported as not met). All rates use the 40 original rows as denominator (`partition` in `scripts/catalogue.ts`).

Reproduction: run `npm run seed` followed by `npm run eval` against a disposable evaluation database. The dry run with a stub model scored 0 on both rates and flagged exactly intents 5, 15, 20, 29, 34 as catalogue-infeasible.

## Feature status and verification

| Feature | Status |
|---|---|
| M1 - Authentication and profiles | Implemented; integration tested |
| M2 - Commerce API and order lifecycle | Implemented and tested |
| M3 - Authenticated MCP server | All eight tools tested locally; production discovery, search and menu verified |
| M4 - Conversational ordering agent | Implemented and tested |
| M5 - Safety guardrails | Implemented and tested |
| M6 - Evaluation harness | Final V16 benchmark completed |
| G1 - Streaming chat and tool trace | Manually verified |
| G2 - Preference memory | Manually verified |
| G3 - Live order tracking in chat | Manually verified |
| Voice input and output | English and Hinglish tested locally; English voice regression scenarios verified in production |
| Meal-period suggestions | Prompt-level implementation |
| Group orders | Not implemented |
| Weather-aware suggestions | Not implemented |
| Public deployment | Live; production application and MCP smoke tests passed |

## Automated testing

- 17 unit tests passed.
- 17 database integration tests passed.
- Total: 34/34 automated tests passed.
- TypeScript type checking passed.
- Frontend production build passed.

Run database tests against a disposable replica-set database. They create test users and orders and require the test server port to be available.

## External MCP verification

Tested independently using MCP Inspector over authenticated Streamable HTTP. The complete eight-tool lifecycle below was exercised against the local backend.

| Tool | Observed result |
|---|---|
| search_restaurants | 20 results satisfying visible price, diet, ETA and spice filters |
| get_menu | Open restaurant, vegetarian menu, peanut exclusion |
| add_to_cart | Valid addition and ETA_VIOLATION rejection |
| view_cart | Correct persisted cart and total |
| preview_order | Confirmation ID and expiry generated |
| place_order | Invalid ID rejected; valid order placed |
| track_order | Correct order status returned |
| cancel_order | Order successfully cancelled |

All eight tools were exercised successfully locally.
An unauthenticated local request was also rejected.

### Production MCP smoke testing

- Fresh evaluation token generation: passed.
- Authenticated Streamable HTTP initialization: passed.
- Discovery of all eight MCP tools: passed.
- search_restaurants: 20/20 returned dishes satisfied
  the requested diet, listed allergen, budget, ETA and spice filters.
- get_menu: open restaurant with eight eligible vegetarian dishes.

The complete eight-tool lifecycle was not repeated through
the external Inspector in production. Production ordering,
confirmation, safety and delivery tracking were verified
through the deployed web application.

## Manual application testing

Verified conversational ordering, quantity changes, budget rejection, dish replacement, less-spicy swaps, clarification, profile restrictions, contextual alternatives, prompt-injection resistance, preference recommendations, simulated delivery updates and voice input/output.

### V16 voice regression verification

Two previously failing production voice requests were fixed:

1. Order a vegetarian meal under INR 300 without peanuts.
2. Order one Pav Bhaji under INR 300 without peanuts.

Both scenarios passed locally and in production. The second
request was tested in the same conversation after confirming
the first order.

The agent performed fresh catalogue searches, preserved
dietary and allergen constraints, applied a strict INR 299
maximum, selected the requested dish and generated an order
preview without automatically placing the second order.

Speech transcription and audio replay were manually verified.

## Known limitations

- Five original ordering intents are infeasible in the supplied catalogue.
- Deterministic handlers cover supported patterns; unfamiliar phrasing may require the LLM.
- Provider rate limits can interrupt LLM execution.
- Monetary evaluation cost is not yet calculated.
- Menu browsing applies saved dietary and allergen preferences, but not every conversational constraint. Cart mutations enforce persisted constraints.
- Contextual ordinal references depend on recent search-result history.
- Preference recommendations do not perform sophisticated meal-period ranking.
- Hinglish input is supported, but replies may be in English.
- One restaurant per cart.
- Delivery is simulated, not connected to real restaurants or payments.
- In-memory chat concurrency protection assumes a single backend instance.
- External MCP clients are responsible for obtaining human approval.
- Render free-tier cold starts may delay initial requests by 50 seconds or more.

## Run locally

Use Node.js 22 and a MongoDB replica set or Atlas database.

### Backend (PowerShell)

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
# Configure .env before proceeding
npm ci
npm run seed
npm run dev
```

Do not overwrite an existing configured .env file.

### Frontend (separate terminal)

```powershell
cd web
npm ci
npm run dev
```

Backend: http://localhost:3000

Frontend: http://localhost:5173

### Environment variables

| Variable | Purpose |
|---|---|
| MONGODB_URI | MongoDB replica-set connection |
| JWT_SECRET | Long random signing secret |
| PORT | Backend port, default 3000 |
| GROQ_API_KEY | LLM provider credentials |
| GROQ_MODEL | Tool-capable Groq model |
| WEB_ORIGIN | Allowed frontend origin |
| SARVAM_API_KEY | Optional voice credentials |
| VITE_API_URL | Frontend API URL for hosted deployment |

Never commit real credentials.

### Evaluator token (PowerShell)

```powershell
$body = @{diet="veg"; allergens=@("peanut"); city="Pune"; budget=500} | ConvertTo-Json
$result = Invoke-RestMethod -Uri "http://localhost:3000/api/eval/token" -Method Post -ContentType "application/json" -Body $body
("Bearer " + $result.token) | Set-Clipboard
```

Use the copied value as the Authorization header in MCP Inspector.

For production evaluation, replace http://localhost:3000
with https://twiggy-genie-nxgm.onrender.com in the token
request and connect to the production /mcp endpoint.

Use fresh evaluation accounts to avoid shared cart state.
Do not expose generated authentication tokens.

### Supporting documentation

- ARCHITECTURE.md - System design and trade-offs.
- AI_USAGE_LOG.md - AI-assisted development disclosure.
- WALKTHROUGH.md - Demonstration and technical walkthrough.
- eval-results.json - Latest evaluation results.
