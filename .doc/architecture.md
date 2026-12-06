# Architecture

Browser form → `POST /api/search` → validation (`search-schema`) → Claude with web search
(`claude-code-search`, which runs `claude --print`) or sample data (`mock-search`) → cleanup (`event-filter`) → result list.

No database and no accounts. Intended for local use: the route has no authentication or
rate limit, so do not deploy it publicly as is.
