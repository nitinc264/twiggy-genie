# Twiggy Genie - Technical Walkthrough

## Purpose

This guide prepares the developer for the competition's technical walkthrough. It is not a claim that every possible question or scenario has been tested.

## 20-minute walkthrough plan

| Time | Topic |
|---|---|
| 0-2 min | Problem statement and solution overview |
| 2-6 min | Live conversational ordering demonstration |
| 6-9 min | MCP tools and external client integration |
| 9-13 min | Safety, confirmation and database transactions |
| 13-16 min | Hybrid agent and evaluation results |
| 16-18 min | Preference memory, voice and live tracking |
| 18-20 min | Engineering trade-offs and limitations |

## 1. Project introduction

Twiggy Genie is an MCP-powered food ordering platform that allows users and external AI assistants to discover meals, manage carts and place simulated orders.

The system combines conversational intelligence with deterministic backend safety rules.

Its main distinction is that the LLM is not trusted to enforce commerce restrictions by itself.

## 2. Live demonstration

Use a fresh or reset cart and a vegetarian Pune profile with peanut exclusion and a suitable budget.

Suggested requests:

1. "Order something spicy and vegetarian under 300 rupees."
2. "Make it two."
3. "Swap the paneer for something less spicy" if the selected dish is paneer.
4. Confirm the displayed order explicitly.
5. Observe live order status updates.

Adapt replacement requests to the actual selected dish.

Demonstrate that rejected mutations preserve the existing cart. Do not promise a particular dish because catalogue eligibility depends on profile and location.

Additional demonstrations:

- Ask for recommendations based on previous orders.
- Use English or Hinglish voice input.
- Ask an ambiguous question such as "Something nice."
- Attempt to override allergy restrictions.

## 3. External MCP integration

Explain the authenticated /mcp endpoint and the eight typed commerce tools.

The evaluator can create a fresh user through POST /api/eval/token.

MCP Inspector was used to exercise all eight tools independently of the custom frontend.

Observed negative tests:

- A 42-minute dish was rejected under a persisted 30-minute ETA limit.
- An invalid confirmation ID was rejected.
- An unauthenticated MCP request was rejected.

The valid external flow successfully searched, retrieved a menu, added an item, viewed the cart, previewed, placed, tracked and cancelled an order.

## 4. Why does confirmation live in code?

A prompt alone cannot guarantee that a model waits for approval.

The backend generates a confirmation ID tied to the cart version, total, expiry and confirmation stage.

Cart changes invalidate the confirmation.

The web agent does not offer place_order to the model. Server-side chat handling calls it only after explicit approval.

For orders above INR 2,000, the first placement attempt returns a second confirmation ID instead of creating the order.

External MCP clients must obtain human approval themselves. The backend cannot independently prove that a human approved.

Relevant files: src/agent.ts, src/shop.ts, src/db.ts.

## 5. How do you decide whether to ask or act?

Supported clear requests can proceed through deterministic handlers or LLM tool calling.

Ambiguous requests should receive a focused clarification rather than an invented meal or preference.

A request to change the cart does not authorise placing an order.

Regardless of the agent's interpretation, the backend rejects unsafe or invalid commerce operations.

## 6. Explain the hybrid agent

Deterministic handlers cover supported conversational patterns such as quantity changes, replacements, clarification and preference recommendations.

The LLM handles requests requiring more flexible language interpretation.

Both paths use the same MCP tools.

The benefit is lower model usage and more predictable execution for supported patterns.

The limitation is that deterministic handlers do not generalise to every possible phrasing.

## 7. Explain one evaluation failure and fix

V12 achieved 38/40 agent outcomes.

Intents 17 and 31 involved Chinese food requests conflicting with soy allergy restrictions.

Targeted deterministic handling was added to verify catalogue eligibility and return appropriate unavailable or unsafe-food responses.

Both targeted cases passed, and V13 achieved 40/40 agent outcomes.

Another example is contextual replacement: the phrase "the first option" initially failed because the agent did not resolve the recommendation reference correctly. Recent search-result context was used to improve resolution.

## 8. Final evaluation results

| Metric | V15 |
|---|---:|
| Agent outcome success | 40/40 |
| Strict original expectation success | 35/40 |
| Constraint violations | 0 |
| Average MCP calls | 2.675 |
| Average execution latency | 156.6 ms |
| Total tokens | 7,372 |
| Supplemental budget scenario | Passed |

Five original requests cannot be fulfilled with the supplied catalogue in the user's city.

Correct unavailable handling counts toward agent outcome success, but not strict original expectation success.

Thirty-eight original intents used zero model tokens in V15. The latency is a hybrid benchmark measurement, not pure LLM latency.

The intermediate V14 run had a provider rate-limit failure. V15 succeeded after the rate-limit window cleared.

Monetary evaluation cost is unavailable.

## 9. Why MongoDB transactions?

Order creation and cart clearing must succeed or fail together.

Without a transaction, a partial failure could create an order without clearing the cart or clear the cart without creating the order.

A unique confirmationId index prevents duplicate orders from confirmation replay.

## 10. How does live tracking work?

The order simulator derives delivery status from order creation time.

The frontend subscribes to server-sent order events and displays status changes in chat.

This avoids a dedicated background worker.

Cancellation is permitted before preparation begins.

## 11. How does preference memory work?

Recent non-cancelled orders provide preference signals.

Supported history-based recommendations recheck the current catalogue using the user's saved restrictions.

The system does not assume historical prices or availability remain valid.

## 12. How does voice work?

Sarvam STT converts recorded audio into text.

The transcript goes through the normal chat and commerce pipeline.

Sarvam TTS converts the response into audio.

Voice interaction does not bypass confirmation or backend restrictions.

## 13. Important files to understand

| File | What to explain |
|---|---|
| src/server.ts | API, authentication, MCP tools, SSE and voice |
| src/agent.ts | Intent handling, context and confirmation |
| src/shop.ts | Commerce rules and order transactions |
| src/guard.ts | Safety validation |
| src/db.ts | Schemas and unique indexes |
| scripts/eval.ts | Evaluation execution |
| scripts/judge.ts | Evaluation scoring |
| scripts/catalogue.ts | Feasibility and supplemental scenario |
| web/src/App.tsx | Frontend interaction and streaming |

## 14. Honest limitations

- Orders and delivery are simulated.
- Catalogue metadata cannot guarantee physical kitchen allergen safety.
- Five supplied intents are catalogue-infeasible.
- Provider rate limits can interrupt LLM execution.
- Deterministic handlers have limited language coverage.
- Menu browsing does not apply every conversational constraint.
- Contextual references depend on recent search history.
- Single-instance chat concurrency protection.
- One restaurant per cart.
- Group orders and weather-aware recommendations are not implemented.
- Public deployment must be verified before submission.

## Final preparation

Understand the actual implementation before the interview. Do not memorise claims that cannot be explained from the source code.

Use the deployed application for the final demonstration once live verification is complete.
