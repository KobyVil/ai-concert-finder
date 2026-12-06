import { searchWithClaudeCode } from "@/lib/claude-code-search"
import { searchMock } from "@/lib/mock-search"
import { SearchError } from "@/lib/search-prompt"
import { parseSearchRequest } from "@/lib/search-schema"

export const maxDuration = 300

const fail = (status: number, error: string) => Response.json({ error }, { status })

// Local calendar date, so "today" matches what the user sees on this machine
const localToday = () => new Date().toLocaleDateString("en-CA")

export async function POST(request: Request) {
  // Each search uses your account: refuse other content types so another website cannot trigger one
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return fail(415, "Send the search as JSON")
  }
  const input = await request.json().catch(() => null)
  const parsed = parseSearchRequest(input, localToday())
  if (!parsed.ok) return fail(400, parsed.error)

  if (process.env.CONCERT_MOCK === "1") {
    return Response.json({ event: searchMock(parsed.value), mock: true })
  }
  try {
    return Response.json({ event: await searchWithClaudeCode(parsed.value, undefined, request.signal), mock: false })
  } catch (error) {
    // Clear was pressed or the page closed: expected, and nobody is waiting for the answer
    if (request.signal.aborted) {
      console.info("[search] cancelled by the user")
      return new Response(null, { status: 499 })
    }
    console.error("[search] failed", error)
    if (error instanceof SearchError) return fail(502, error.message)
    return fail(502, "The search failed. Please try again.")
  }
}
