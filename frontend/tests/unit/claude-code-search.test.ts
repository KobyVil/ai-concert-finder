// @vitest-environment node
import { describe, expect, it, vi } from "vitest"
import { buildEnv, searchWithClaudeCode } from "@/lib/claude-code-search"
import { SearchError } from "@/lib/search-prompt"
import type { SearchRequest } from "@/lib/search-schema"

const request: SearchRequest = { genre: ["Rock"], country: "Germany", city: "Berlin", title: "", start: "2027-01-01", end: "2027-01-31" }
const raw = {
  name: "Show", type: "concert", genre: "Rock", start: "2027-01-10", end: "2027-01-10",
  venue: "Hall", city: "Berlin", url: "https://example.com/show", availability: "limited", price: null, wizardUrl: null,
}
const lines = (...value: object[]) => value.map(item => JSON.stringify(item)).join("\n")
const found = {
  type: "user",
  message: { content: [{ type: "tool_result", content: `Links: [{"title":"Show","url":"${raw.url}"}]` }] },
}
const result = { type: "result", subtype: "success", is_error: false, structured_output: { event: [raw] } }

describe("searchWithClaudeCode", () => {
  it("returns verified events using only web search", async () => {
    const run = vi.fn(async () => lines(found, result))
    expect(await searchWithClaudeCode(request, run)).toEqual([{ ...raw, verified: true }])
    const [args, prompt] = run.mock.calls[0] as unknown as [string[], string]
    expect(args[args.indexOf("--tools") + 1]).toBe("WebSearch")
    expect(args).toContain("--safe-mode")
    expect(args).toContain("--strict-mcp-config")
    expect(args.join(" ")).not.toContain("Berlin")
    expect(prompt).toContain("Berlin")
  })

  it("does not trust links the model only wrote itself", async () => {
    const said = { type: "assistant", message: { content: [{ type: "text", text: raw.url }] } }
    const [event] = await searchWithClaudeCode(request, async () => lines(said, result))
    expect(event.verified).toBe(false)
  })

  it.each([
    ["an error result", lines({ type: "result", subtype: "success", is_error: true, result: "Not logged in" })],
    ["no result", lines(found)],
    ["a result without events", lines({ type: "result", is_error: false })],
    ["garbage", "not json"],
  ])("fails clearly on %s", async (_, output) => {
    await expect(searchWithClaudeCode(request, async () => output)).rejects.toBeInstanceOf(SearchError)
  })

  it("keeps API credentials away from Claude Code", () => {
    const env = buildEnv({
      PATH: "/bin", ANTHROPIC_API_KEY: "a", ANTHROPIC_AUTH_TOKEN: "b", CLAUDECODE: "1", CLAUDE_CODE_OAUTH_TOKEN: "c",
    })
    expect(env).toEqual({ PATH: "/bin", CLAUDE_CODE_OAUTH_TOKEN: "c" })
  })

  it("hands the caller's cancel signal to the process runner", async () => {
    const run = vi.fn(async () => lines(result))
    const { signal } = new AbortController()
    await searchWithClaudeCode(request, run, signal)
    expect((run.mock.calls[0] as unknown[])[2]).toBe(signal)
  })

  it("asks only for the named show or artist", async () => {
    const run = vi.fn(async () => lines(result))
    await searchWithClaudeCode({ ...request, title: "Chicago" }, run)
    expect((run.mock.calls[0] as unknown as string[])[1]).toContain('Show or artist name: "Chicago"')
  })
})
