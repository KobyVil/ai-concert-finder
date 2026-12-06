import { execFile } from "node:child_process"
import { tmpdir } from "node:os"
import { prepareEvent } from "./event-filter"
import {
  buildPrompt, DEFAULT_MODEL, eventSchema, MAX_SEARCH, SearchError, SYSTEM, TIMEOUT_MS,
} from "./search-prompt"
import type { MusicEvent, SearchRequest } from "./search-schema"

type Run = (args: string[], input: string, signal?: AbortSignal) => Promise<string>

// Without these, Claude Code signs in with the user's own account instead of billing an API key
export function buildEnv(source: Record<string, string | undefined>) {
  return Object.fromEntries(Object.entries(source).filter(([name]) =>
    name === "CLAUDE_CODE_OAUTH_TOKEN" || name === "CLAUDE_CONFIG_DIR" || !/^(ANTHROPIC_|CLAUDE)/.test(name),
  )) as NodeJS.ProcessEnv
}

const runClaude: Run = (args, input, signal) => new Promise((resolve, reject) => {
  const child = execFile("claude", args, {
    cwd: tmpdir(),
    env: buildEnv(process.env),
    timeout: TIMEOUT_MS,
    maxBuffer: 20 * 1024 * 1024,
    // Kills Claude Code when the search is cleared in the browser
    signal,
  }, (error, stdout, stderr) => {
    if (!error) return resolve(stdout)
    if (signal?.aborted) return reject(new SearchError("The search was cancelled."))
    if (error.code === "ENOENT") return reject(new SearchError("Claude Code was not found. Install it first."))
    if (error.killed) return reject(new SearchError("The search took too long. Narrow the search."))
    console.error("[search] claude exited", error.code, stderr.slice(0, 500))
    // A failed run can still print a result line that explains why
    if (stdout) return resolve(stdout)
    reject(new SearchError("Claude Code failed. Check the server log."))
  })
  // A process killed early closes its input before the prompt is written
  child.stdin?.on("error", () => {})
  child.stdin?.end(input)
})

type Line = {
  type?: string
  is_error?: boolean
  result?: string
  structured_output?: { event?: unknown }
  total_cost_usd?: number
  usage?: unknown
  message?: { content?: unknown }
}

const parseLine = (value: string): Line => {
  try {
    return JSON.parse(value) ?? {}
  } catch {
    return {}
  }
}

// Only tool results count: a link the model wrote itself proves nothing
const foundUrl = ({ type, message }: Line) => {
  if (type !== "user" || !Array.isArray(message?.content)) return []
  const text = JSON.stringify(message.content.filter(block => block?.type === "tool_result"))
  return text.match(/https?:\/\/[^\s"'\\<>)\]]+/g) ?? []
}

export async function searchWithClaudeCode(
  request: SearchRequest,
  run: Run = runClaude,
  signal?: AbortSignal,
): Promise<MusicEvent[]> {
  const args = [
    "--print",
    "--model", process.env.CONCERT_MODEL || DEFAULT_MODEL,
    // No user plugins, hooks, memory or MCP servers, and web search as the only tool
    "--safe-mode",
    "--strict-mcp-config",
    "--tools", "WebSearch",
    "--allowedTools", "WebSearch",
    "--permission-mode", "dontAsk",
    "--no-session-persistence",
    "--system-prompt", `${SYSTEM}\nSearch at most ${MAX_SEARCH} times, then return the events, with an empty list if nothing matches.`,
    "--json-schema", JSON.stringify(eventSchema),
    "--output-format", "stream-json",
    "--verbose",
  ]

  // The user's text goes through stdin, never the command line
  const line = (await run(args, buildPrompt(request), signal)).split("\n").map(parseLine)
  const done = line.find(item => item.type === "result")

  if (!done) throw new SearchError("Claude Code returned no result. Please try again.")
  console.info("[search] usage", JSON.stringify({ usage: done.usage, cost: done.total_cost_usd }))
  if (done.is_error) {
    console.error("[search] claude error", done.result)
    throw new SearchError("Claude Code could not search. Run `claude` in a terminal to check you are signed in.")
  }

  const list = done.structured_output?.event
  if (!Array.isArray(list)) throw new SearchError("The search finished without a result list. Please try again.")
  return prepareEvent(list, request, line.flatMap(foundUrl))
}
