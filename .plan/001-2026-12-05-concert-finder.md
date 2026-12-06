# 001 — AI concert and festival finder

Status: active
Owner: Yakov Vilenchik
Last updated: 2026-12-05

## Goal

A person picks music styles, a country, a city and a date range, presses search, and
gets a list of matching concerts and festivals found on the web, each with a link,
ticket availability and price.

## Scope

In scope:

- One landing page with the search form and the result list
- One server route that asks Claude to search the web
- A mock mode that returns fixed sample results, so the app and tests run without a key
- Project agent files adapted from the reference project (`AGENTS.md`, `CLAUDE.md`,
  `.claude/rules/`, `.doc/`, `.plan/`)

Out of scope for this version: accounts, saved searches, buying tickets, ticketing
APIs, a database, deployment.

### Approaches considered

| Approach | Trade-off | Decision |
|---|---|---|
| A. Claude with web search | One key and wide coverage; prices may be missing or stale | **Chosen** |
| B. A plus Ticketmaster API | Better ticket data in some places; second key and merging | Possible later |
| C. Search API plus scraping | Most control; most code and most fragile | Rejected |

### Design

Stack: Next.js (App Router), React, TypeScript, Tailwind CSS v4, Vitest, Playwright,
no trailing semicolons. Everything lives in `frontend/`, including the server route.

| Unit | Responsibility |
|---|---|
| `src/app/page.tsx` | Landing page: form, loading, error, empty and result states |
| `src/component/` | `search-form`, `event-list`, `event-card` |
| `src/lib/search-schema.ts` | Shape and validation of a search request and an event |
| `src/lib/claude-search.ts` | Builds the prompt, calls Claude, returns validated events |
| `src/app/api/search/route.ts` | Validates input, calls the search, maps errors to status codes |

Request: `{ genre: string[], country: string, city: string, start: date, end: date }`.
Rules: at least one genre; country from a list; city is free text, at most 80
characters; `start` is today or later; `end` is not before `start`; range at most
12 months.

Event: `name`, `type` (concert or festival), `genre`, `start`, `end`, `venue`, `city`,
`url`, `availability` (`available`, `limited`, `sold_out`, `unknown`), `price` (text with
currency, or null), `verified` (boolean).

AI plan:

1. Model `claude-sonnet-5-5` through `@anthropic-ai/sdk`, overridable by env variable.
2. Server-side web search tool (`web_search_20260209`) with a cap on searches per request.
3. Claude returns events through a strict `report_event` tool schema.
4. The server validates every event, drops those outside the date range, removes
   duplicates and sorts by date.
5. A link counts as `verified` only if it appeared in the web search results; others
   are shown with an "unconfirmed link" label.
6. Missing price or availability is shown as "check on site", never guessed.
7. Paused turns (`pause_turn`) are resumed, with a fixed limit and an overall timeout.

Security: the key stays on the server in `.env.local`; only `http` and `https` links
are rendered; web page text is treated as untrusted data and rendered as plain text.

### Changed 2026-12-05: this folder is the Claude Code version

At the user's request this copy searches only through Claude Code. The rest of this plan was
written for the API version; its API key, model client and API error details do not apply here.

## Assumptions

- "proces" in the request means prices.
- The app runs locally for one user.
- The user supplies their own Anthropic API key. Searches are billed to it.
- The "HTML based list" is the result list on the page.

## Open Questions

Decided: the model is `claude-sonnet-5-5`, and the reference "Hopa!" rule is not adopted.

1. Also offer a downloadable `.html` file of the results? Recommended: not in this version.
## Steps

1. Scaffold `frontend/` and add the adapted agent files.
2. Write the schema and validation with unit tests first.
3. Write the mock search and the API route with tests.
4. Build the landing page and result list with tests.
5. Add the Claude web search, with tests against a faked client.
6. Add the end-to-end test in mock mode and a `README.md` with setup steps.
7. Run one real search with the user's key and fix what it shows.

## Validation

- `npm run typecheck`, `npm run lint`, `npm test` and `npm run test:e2e` pass.
- Unit tests cover each input rule, date filtering, duplicate removal, link checking
  and each error status.
- E2E: fill the form, search in mock mode, see results with link, availability and price.
- Without a key and without mock mode, the page shows a clear setup message.
- One real search returns events inside the requested dates with working links.

## Risks

- Prices and availability may be absent or out of date on the web.
- A search can take a minute or more and costs money each time.
- The model may miss events or report a wrong detail; the link is the source to check.
- Combining web search with a strict result tool is checked in step 5; if the API
  rejects it, split into a search call and a formatting call.

## Rollout Order

Mock mode first, then the real search. Local only.

## Rollback

The project is a new, separate folder; removing it undoes everything. The reference
project is not modified.
