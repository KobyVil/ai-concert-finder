# AI Concert Finder (Claude Code version)

Pick music styles, a place and dates; Claude Code searches the web and lists concerts and festivals
with links, ticket availability and prices. No API key: it uses your signed-in Claude Code account
and counts against its usage. For your own use on your own computer.

The API version is in the `ai-concert-finder` folder next to this one.

## Run

Install Claude Code and sign in (run `claude` once), then:

```bash
cd frontend
npm install
npm run dev
```

Open the address the command prints. A search takes about 30 seconds. Claude Code runs with web
search as its only tool, without your plugins, hooks or MCP servers.

## Settings (optional, `frontend/.env.local`)

| Name | Meaning |
|---|---|
| `CONCERT_MODEL` | Model, default `claude-sonnet-5-5` |
| `CONCERT_MOCK` | `1` returns sample results |

## Checks

```bash
npm run typecheck && npm run lint && npm test && npm run test:e2e
```
