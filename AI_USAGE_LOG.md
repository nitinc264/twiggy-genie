# Development Process and AI Usage Disclosure

## Developer ownership

Twiggy Genie was developed by Nitin Chauhan as an individual submission for the India AI Open - AI Engineer Build challenge.

I took ownership of the project throughout its development lifecycle, including requirement analysis, technical direction, implementation, integration, debugging, optimisation and validation.

The application logic and engineering improvements were developed through an iterative process involving my own technical decisions, hands-on implementation and AI-assisted development.

## Role of AI in development

I used AI development tools, including Claude and ChatGPT, to accelerate prototyping and enable faster-paced development within the competition timeline.

These tools assisted with initial code generation, implementation suggestions, debugging, alternative approaches, test improvements and documentation.

AI-generated outputs were reviewed, integrated, refined and tested as part of the development process. Technical decisions and final implementation responsibility remained with me.

## My development contributions

- Analysed the competition requirements and translated them into implementation priorities.
- Contributed to application logic, conversational workflows and backend integration.
- Directed and implemented iterative improvements to ordering, cart management and safety mechanisms.
- Identified and resolved issues through actual application behaviour, logs and test results.
- Refined deterministic intent handling to improve reliability and reduce unnecessary model calls.
- Configured and tested MongoDB, Groq, Sarvam AI and MCP integrations.
- Improved multi-turn interactions, contextual replacements and preference-based recommendations.
- Conducted hands-on frontend, voice and external MCP testing.
- Executed and analysed multiple evaluation iterations.
- Validated the final implementation using automated tests and real application interactions.
- Configured and deployed the application using GitHub, Render, Vercel and MongoDB Atlas.
- Configured production database access, environment variables and frontend CORS settings.
- Identified production voice ordering failures and worked through targeted fixes using source inspection, tool traces and regression testing.
- Personally executed production application tests and authenticated external MCP smoke tests.

## Development workflow

| Stage | Development approach |
|---|---|
| Requirement analysis | Competition requirements and implementation planning |
| Architecture | Technical decisions with AI-assisted exploration |
| Implementation | Hands-on development and AI-assisted coding |
| Debugging | Runtime logs, source inspection and targeted improvements |
| Optimisation | Evaluation-driven changes and deterministic execution |
| Testing | Automated tests, manual scenarios and external MCP verification |
| Documentation | Technical findings with AI-assisted drafting |

AI was used as a productivity and development accelerator, rather than as a substitute for engineering ownership, technical understanding or verification.

## Engineering decisions

### Confirmation outside the model

The web agent does not expose place_order to the LLM.

The backend generates a confirmation ID, associates it with the cart state and validates it before placement. Explicit approval is handled by server-side chat logic.

This prevents prompt compliance from being the sole safety mechanism.

### Persisted constraints

Dietary restrictions, allergens, budget and ETA limits are enforced in backend commerce operations.

Conversational constraints can only tighten. Budget increases require explicit user-authorised REST operations.

### Transactional order creation

MongoDB replica-set transactions ensure that order creation and cart clearing occur together.

Unique confirmation IDs and database indexes protect against duplicate order creation.

### Hybrid execution

Supported conversational patterns use deterministic handlers. More flexible requests can use LLM tool calling.

Both paths share the same MCP tools and backend validation.

## Observed failures and corrective actions

### Failure 1 - Allergy-sensitive Chinese food requests

Evaluation V12 scored 38/40 agent outcomes.

Intents 17 and 31 involved Chinese food requests conflicting with soy allergy restrictions.

Targeted deterministic handling was added to check catalogue eligibility and respond appropriately without generating unsafe previews.

The targeted rerun passed both intents, and V13 subsequently achieved 40/40 agent outcomes.

### Failure 2 - Quantity increase exceeded budget

A manual ordering test attempted to increase a meal quantity from one to two.

The requested quantity would have exceeded the established budget.

Deterministic quantity handling was improved so that the backend rejection was communicated correctly and the original cart remained intact.

### Failure 3 - Contextual replacement

The request "Replace my current meal with the first option" initially failed to resolve the selected recommendation.

Contextual replacement handling was extended to resolve generic cart references and ordinal references from recent search results.

The replacement was subsequently verified in the browser.

### Failure 4 - Invented conversational budget

A light-lunch request introduced a budget that the user had not specified.

The handling of simple meal requests was corrected to avoid applying model-invented budget and ETA restrictions.

The revised flow was manually verified.

### Failure 5 - Less-spicy replacement

The request "Swap the paneer for something less spicy" initially failed.

Replacement handling was extended to recognise partial dish names and relative spice requirements.

A successful replacement was subsequently verified.

### Failure 6 - Provider rate limiting

V14 scored 39/40 because one request encountered a Groq rate limit.

After the provider rate-limit window cleared, V15 completed with 40/40 agent outcomes.

This was an operational recovery, not proof that rate-limit failures have been eliminated.

### Failure 7 - Production voice ordering and stale dish selection

Production voice testing revealed that two spoken ordering
requests failed to generate the expected cart and preview:

- Order a vegetarian meal under INR 300 without peanuts.
- Order one Pav Bhaji under INR 300 without peanuts.

Speech transcription succeeded, but the agent failed to
complete the expected ordering workflow.

I investigated the issue using actual application behaviour,
tool traces and source inspection, with AI-assisted debugging
and implementation suggestions.

The investigation identified gaps in deterministic handling
of ordering prefixes, currency symbols, trailing allergen
restrictions and named-dish requests. Reuse of stale dish
selections was identified as a likely contributing risk.

V16 introduced targeted intent-handling improvements,
fresh catalogue searches and regression tests while retaining
the existing backend safety mechanisms.

Both scenarios were subsequently verified locally and in
production, including audio playback, correct cart contents
and explicit order confirmation.

### Failure 8 - V16 evaluation rate limiting

The first V16 evaluation attempt scored 39/40 because one
request encountered a Groq HTTP 429 rate-limit error.

After the rate-limit window cleared, the evaluation was
repeated and achieved 40/40 agent outcomes with zero
constraint violations.

The unsuccessful attempt was retained locally for reference.
The successful final evaluation results and execution log
were included in the public repository.

This recovery does not eliminate the underlying provider
rate-limit dependency.

## Human verification and final evidence

- 17 unit tests passed.
- 17 database integration tests passed.
- Total: 34/34 automated tests passed.
- TypeScript type checking passed.
- Frontend production build passed.
- All eight MCP tools were exercised locally through MCP Inspector.
- Production MCP authentication, discovery of all eight tools, search and menu execution were verified.
- Invalid confirmation and ETA violations were correctly rejected.
- Browser ordering, replacement, preference memory and tracking were tested.
- English and Hinglish voice input and audio playback were tested.
- Final V16 evaluation: 40/40 agent outcomes, 35/40 strict original expectations.
- Zero evaluation constraint violations.
- Supplemental budget and second-confirmation scenario passed.
- Both V16 voice regression scenarios passed locally and in production.
- Production registration, login, profile persistence, ordering, confirmation and live tracking were verified.
- Public application release V16 (commit 7c29869) was deployed and tested.

## Disclosure and limitations

AI-assisted coding, debugging and documentation accelerated development. I remained responsible for implementation decisions, integration, testing and the final submitted application.

The final benchmark includes deterministic execution paths and catalogue-infeasible requests. It should not be interpreted as unrestricted LLM accuracy.

The application is publicly deployed and has undergone
production verification.

- Frontend: https://twiggy-genie-bay-iota.vercel.app
- Backend: https://twiggy-genie-nxgm.onrender.com
- Repository: https://github.com/nitinc264/twiggy-genie

Production external MCP testing was limited to authentication,
tool discovery, search and menu execution. The full eight-tool
lifecycle was tested locally.

Provider rate limits, free-tier cold starts and limited
deterministic language coverage remain known limitations.

See README.md, ARCHITECTURE.md, PROGRESS.md and eval-results.json for supporting details.
