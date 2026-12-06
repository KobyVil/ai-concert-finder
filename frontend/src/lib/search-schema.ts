import { z } from "zod"
import { COUNTRY, GENRE } from "./option"

export const isoDate = z.iso.date()

const searchRequest = z.object({
  genre: z.array(z.enum(GENRE, "Unknown music style")).min(1, "Pick at least one music style"),
  country: z.enum(COUNTRY, "Pick a country from the list"),
  city: z.string().trim()
    .max(80, "City is too long")
    .regex(/^[\p{L}\p{M}\p{N} .,'’()-]*$/u, "City contains unsupported characters"),
  // A show or artist name. No line breaks or angle brackets: it goes into the search prompt
  title: z.string().trim()
    .max(80, "Show or artist name is too long")
    .regex(/^[^\p{C}<>]*$/u, "Show or artist name contains unsupported characters")
    .default(""),
  start: z.iso.date("Enter a valid start date"),
  end: z.iso.date("Enter a valid end date"),
})

export type SearchRequest = z.infer<typeof searchRequest>

export type Availability = "available" | "limited" | "sold_out" | "unknown"

export type MusicEvent = {
  name: string
  type: "concert" | "festival" | "show"
  genre: string
  start: string
  end: string
  venue: string
  city: string
  url: string
  wizardUrl: string | null
  availability: Availability
  price: string | null
  verified: boolean
}

type ParseResult = { ok: true; value: SearchRequest } | { ok: false; error: string }

const addYear = (date: string) => `${Number(date.slice(0, 4)) + 1}${date.slice(4)}`

export function parseSearchRequest(input: unknown, today: string): ParseResult {
  const parsed = searchRequest.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message }
  const { start, end } = parsed.data
  if (start < today) return { ok: false, error: "Start date cannot be in the past" }
  if (end < start) return { ok: false, error: "End date cannot be before the start date" }
  if (end > addYear(start)) return { ok: false, error: "Date range can be at most 12 months" }
  return { ok: true, value: parsed.data }
}
