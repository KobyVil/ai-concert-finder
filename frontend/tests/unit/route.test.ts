// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest"
import { POST } from "@/app/api/search/route"
import { searchWithClaudeCode } from "@/lib/claude-code-search"
import { SearchError } from "@/lib/search-prompt"

vi.mock("@/lib/claude-code-search", () => ({ searchWithClaudeCode: vi.fn() }))

const day = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10)
const body = { genre: ["Rock"], country: "Germany", city: "Berlin", start: day(10), end: day(40) }
const post = (value: string, type = "application/json") => POST(new Request("http://localhost/api/search", {
  method: "POST", headers: { "content-type": type }, body: value,
}))

afterEach(() => {
  vi.unstubAllEnvs()
  vi.mocked(searchWithClaudeCode).mockReset()
})

describe("POST /api/search", () => {
  it("refuses other content types, bad JSON and bad input", async () => {
    expect((await post(JSON.stringify(body), "text/plain")).status).toBe(415)
    expect((await post("{")).status).toBe(400)
    expect((await post(JSON.stringify({ ...body, genre: [] }))).status).toBe(400)
    expect(searchWithClaudeCode).not.toHaveBeenCalled()
  })

  it("returns sample events in mock mode", async () => {
    vi.stubEnv("CONCERT_MOCK", "1")
    const data = await (await post(JSON.stringify(body))).json()
    expect(data.mock).toBe(true)
    expect(searchWithClaudeCode).not.toHaveBeenCalled()
  })

  it("returns events from Claude Code", async () => {
    vi.stubEnv("CONCERT_MOCK", "")
    vi.mocked(searchWithClaudeCode).mockResolvedValue([])
    const response = await post(JSON.stringify(body))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ event: [], mock: false })
  })

  it.each([
    [new SearchError("Claude Code was not found."), "Claude Code was not found."],
    [new Error("secret detail"), "The search failed. Please try again."],
  ])("reports %o without leaking details", async (error, message) => {
    vi.stubEnv("CONCERT_MOCK", "")
    vi.spyOn(console, "error").mockImplementation(() => {})
    vi.mocked(searchWithClaudeCode).mockRejectedValue(error)
    const response = await post(JSON.stringify(body))
    expect(response.status).toBe(502)
    expect((await response.json()).error).toBe(message)
  })

  it("passes the browser's cancel signal to the search", async () => {
    vi.stubEnv("CONCERT_MOCK", "")
    vi.stubEnv("ANTHROPIC_API_KEY", "test-value")
    vi.mocked(searchWithClaudeCode).mockResolvedValue([])
    await post(JSON.stringify(body))
    expect(vi.mocked(searchWithClaudeCode).mock.calls[0][2]).toBeInstanceOf(AbortSignal)
  })

  it("does not report a cancelled search as a failure", async () => {
    vi.stubEnv("CONCERT_MOCK", "")
    vi.stubEnv("ANTHROPIC_API_KEY", "test-value")
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    const info = vi.spyOn(console, "info").mockImplementation(() => {})
    // Earlier tests spy on the same console, so drop their calls
    error.mockClear()
    const controller = new AbortController()
    vi.mocked(searchWithClaudeCode).mockImplementation(async () => {
      controller.abort()
      throw new Error("aborted")
    })
    const response = await POST(new Request("http://localhost/api/search", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
      signal: controller.signal,
    }))
    expect(response.status).toBe(499)
    expect(error).not.toHaveBeenCalled()
    expect(info).toHaveBeenCalledWith("[search] cancelled by the user")
  })
})
