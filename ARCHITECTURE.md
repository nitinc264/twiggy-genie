# Twiggy Genie - System Architecture

## 1. Architecture overview

```mermaid
flowchart TD
    UI["React Web UI"]
    EXT["External MCP Client"]
    API["Express API - JWT / REST / SSE"]
    AGENT["Hybrid Agent"]
    RULES["Deterministic Intent Handlers"]
    LLM["Groq LLM Tool Loop"]
    MCP["Authenticated MCP Server - 8 Tools"]
    SHOP["Commerce and Safety Rules"]
    DB[("MongoDB Replica Set")]
    VOICE["Sarvam AI STT / TTS"]

    UI -->|Chat and REST| API
    API -->|Streaming events| UI
    API --> AGENT
    AGENT --> RULES
    AGENT --> LLM
    RULES --> MCP
    LLM --> MCP
    EXT -->|Streamable HTTP and Bearer Token| MCP
    MCP --> SHOP
    API -->|Commerce REST operations| SHOP
    SHOP --> DB
    AGENT -->|Chat and order history| DB
    API -->|Voice requests| VOICE
```

The application separates conversational intelligence from commerce enforcement. The model interprets requests, but backend code validates all cart mutations and order placement.

## 2. Technology and components

| Component | Responsibility |
|---|---|
| React / Vite | Chat, profile, cart, menu and order interface |
| Express API | Authentication, REST, chat SSE and voice endpoints |
| agent.ts | Intent handling, context, model orchestration and approval flow |
| MCP SDK | Authenticated commerce tool interface |
| shop.ts | Commerce operations and constraint enforcement |
| guard.ts | Dietary, allergen and delivery validation |
| db.ts | MongoDB schemas and indexes |
| Groq | LLM reasoning and tool calling |
| Sarvam AI | Speech recognition and speech synthesis |

## 3. Data model

```mermaid
erDiagram
    USER ||--o| CART : owns
    USER ||--o{ ORDER : places
    USER ||--o| CHAT : maintains
    RESTAURANT ||--o{ DISH : offers
    CART }o--o{ DISH : references
    ORDER }o--o{ DISH : snapshots
```

The diagram represents logical relationships. Cart and order items are embedded records rather than separate relational tables.

- User: authentication, diet, allergens, city, address and default budget.
- Restaurant: location, cuisine, availability and catalogue metadata.
- Dish: price, dietary classification, allergens, spice and preparation time.
- Cart: items, version, persisted constraints, approved budget and pending confirmation.
- Order: item snapshots, total, creation time, cancellation state and unique confirmationId.
- Chat: recent turns, pending confirmation and deferred conversational state.

MongoDB unique indexes protect user ownership relationships and prevent duplicate order creation through confirmation replay.

## 4. MCP interface

The /mcp endpoint uses authenticated Streamable HTTP.

| Tool | Purpose |
|---|---|
| search_restaurants | Discover eligible dishes |
| get_menu | Retrieve a restaurant menu |
| add_to_cart | Add, update, remove or replace items |
| view_cart | Retrieve persisted cart |
| preview_order | Generate an order confirmation |
| place_order | Validate confirmation and create order |
| track_order | Retrieve order status |
| cancel_order | Cancel eligible orders |

Tools use typed input and output schemas. The bearer token determines the user context.

The evaluator can create a fresh authenticated user through POST /api/eval/token.

All eight tools were exercised locally through MCP Inspector independently of the web frontend.

Production verification covered authenticated initialization,
discovery of all eight tools, search_restaurants and get_menu.
The remaining production commerce workflows were verified
through the deployed web application rather than repeating
every external Inspector call.

## 5. Hybrid conversational agent

The agent uses deterministic handlers for supported ordering and conversational patterns, with Groq tool calling for requests requiring more flexible interpretation.

Deterministic paths handle supported quantity changes, replacement requests, clarification, preference recommendations and other recognised patterns.

V16 extends deterministic handling for supported vegetarian
meal requests and named-dish requests containing explicit
budget and allergen restrictions, including speech transcripts
containing the rupee symbol.

These paths perform fresh catalogue searches, apply the
current profile and requested restrictions, and select only
eligible returned dish IDs. This reduces the risk of reusing
stale dish selections from previous conversation turns.

Both execution paths use the same authenticated MCP commerce operations.

The hybrid design reduces unnecessary model calls and makes supported operations more predictable. Unrecognised language patterns may still require the model.

## 6. Constraint enforcement

The backend independently validates:

- User ownership and authentication.
- Restaurant availability and city.
- Dietary restrictions.
- Listed allergens.
- Budget and quantity.
- Delivery ETA.
- Cart and confirmation consistency.

Conversational constraints can only tighten. Budget increases require explicit user-authorised REST operations and are not exposed as MCP tools.

Search results and cart mutations apply persisted restrictions. Menu browsing applies saved dietary and allergen restrictions but does not enforce every conversational limit.

Restaurant descriptions are not returned by commerce tools, preventing injected description text from entering the model through those results.

## 7. Order confirmation protocol

```mermaid
sequenceDiagram
    participant U as User
    participant A as Agent or MCP Client
    participant M as MCP Server
    participant D as MongoDB

    U->>A: Request meal
    A->>M: Search and add to cart
    M->>D: Validate and persist cart
    A->>M: preview_order
    M->>D: Store confirmation
    M-->>A: Preview and confirmation ID
    A-->>U: Show total and request approval
    U->>A: Explicit approval
    A->>M: place_order
    M->>D: Validate confirmation and cart
    alt Total above INR 2000 and first stage
        M-->>A: Second confirmation ID
        A-->>U: Request additional approval
        U->>A: Confirm again
        A->>M: place_order with new ID
    end
    M->>D: Transaction - create order and clear cart
    M-->>A: Order ID and status
    A-->>U: Order placed
```

The preview stores a unique ID, expiry, total and confirmation stage against the cart version.

Confirmation IDs expire after five minutes. Cart mutations invalidate the existing confirmation.

Order placement checks the ID, expiry, cart version and recomputed total. The order creation and cart clearing occur in a MongoDB transaction.

A unique confirmationId index prevents replay from creating a second order.

The web agent does not expose place_order to the model. Server-side chat handling invokes it only after explicit approval.

External MCP clients are responsible for obtaining human approval. The server can validate a confirmation ID but cannot independently establish that a human approved it.

## 8. Preference memory

Previous non-cancelled orders provide restaurant and dish preference signals.

For supported history-based recommendation requests, the agent searches the current catalogue again using the user's dietary, allergen and budget restrictions before recommending dishes.

Historical prices and availability are not assumed to remain valid.

The implementation uses recent order history rather than a separate vector database or trained recommendation model.

## 9. Streaming and live order tracking

The frontend receives chat text, tool calls, tool results and preview events through SSE.

After successful placement, the order-events endpoint streams status changes to the frontend, which displays delivery updates inside the conversation.

```mermaid
stateDiagram-v2
    [*] --> PLACED
    PLACED --> ACCEPTED
    ACCEPTED --> PREPARING
    PREPARING --> OUT_FOR_DELIVERY
    OUT_FOR_DELIVERY --> DELIVERED
    PLACED --> CANCELLED
    ACCEPTED --> CANCELLED
    DELIVERED --> [*]
    CANCELLED --> [*]
```

The simulator derives order status from creation time. This avoids a separate background worker and allows status calculation after server restarts.

## 10. Voice interaction

```mermaid
flowchart LR
    MIC["Microphone"] --> STT["Sarvam STT"]
    STT --> TEXT["Transcript"]
    TEXT --> AGENT["Normal chat pipeline"]
    AGENT --> REPLY["Assistant reply"]
    REPLY --> TTS["Sarvam TTS"]
    TTS --> AUDIO["Audio playback"]
```

Voice uses the same chat and commerce pipeline as typed requests. It does not bypass confirmation or safety rules.

English and Hinglish speech input and audio playback were manually verified locally.

V16 resolved two previously failing voice ordering scenarios:

- A vegetarian meal under INR 300 without peanuts.
- One Pav Bhaji under INR 300 without peanuts.

Both scenarios passed locally and in production, including
fresh catalogue searches, correct budget and allergen
constraints, order previews and audio playback.

The second scenario was exercised in the same conversation
after the first order was confirmed. The second order was
not placed automatically.

## 11. Deployment design

- Vercel: frontend hosting.
- Render: Express API, MCP endpoint and AI integrations.
- MongoDB Atlas: replica-set database.
- Environment variables: provider credentials and signing secrets.

The public deployment is live and was verified against
application release V16 (commit 7c29869).

| Component | Production endpoint |
|---|---|
| Vercel frontend | https://twiggy-genie-bay-iota.vercel.app |
| Render backend | https://twiggy-genie-nxgm.onrender.com |
| MCP server | https://twiggy-genie-nxgm.onrender.com/mcp |
| Health check | https://twiggy-genie-nxgm.onrender.com/health |
| MongoDB Atlas | AWS Mumbai replica-set cluster |

The frontend communicates with the backend over HTTPS.
CORS is configured for the deployed frontend origin.
MongoDB Atlas access is restricted to authorised database
users and configured network access ranges.

Production verification included health checks, CORS,
registration, login, profile persistence, conversational
ordering, confirmation, safety checks, live delivery events,
voice interaction and external MCP smoke testing.

Credentials are configured through deployment environment
variables and are not included in the public repository.

## 12. Engineering trade-offs and limitations

- A cart contains items from one restaurant.
- Deterministic handlers improve efficiency for supported patterns but do not cover every possible phrasing.
- LLM execution depends on provider availability and rate limits.
- Render free-tier cold starts may delay initial requests by 50 seconds or more.
- V16 improves supported voice transcript handling but does not guarantee coverage of every spoken phrasing.
- Recent search history is used for contextual ordinal references.
- Chat concurrency protection is in memory and assumes a single backend instance.
- Each chat request establishes a new MCP connection.
- Menu browsing does not apply every conversational constraint.
- Allergen checks depend on catalogue metadata, not physical kitchen conditions.
- Delivery and ordering are simulated.
- Group ordering and weather-aware recommendations are not implemented.

## 13. Validation evidence

- Final V16 evaluation: 40/40 agent outcomes, 35/40 strict original expectations.
- Zero evaluation constraint violations.
- Supplemental budget and second-confirmation scenario passed.
- 17 unit tests and 17 database integration tests passed (34/34 total).
- Eight MCP tools externally exercised locally; production authentication, discovery, search and menu smoke tests passed.
- Frontend production build passed.
- Voice, preference memory and live tracking manually verified.
- Both V16 voice regression scenarios passed locally and in production.
- Production authentication, ordering and delivery tracking verified.
- Average V16 evaluation latency: 206.025 ms.
- Total V16 evaluation tokens: 7,476.

The first V16 evaluation attempt scored 39/40 following a
Groq HTTP 429 rate-limit error. A subsequent run after the
rate-limit window cleared achieved 40/40.

The benchmark measures hybrid agent execution, not
standalone LLM inference or end-to-end speech latency.

See README.md and eval-results.json for benchmark methodology and detailed results.
