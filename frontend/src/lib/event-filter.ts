import { z } from "zod"
import { isoDate, type MusicEvent } from "./search-schema"

const text = z.string().trim().min(1).max(200)

const rawEvent = z.object({
  name: text,
  type: z.enum(["concert", "festival", "show"]),
  genre: text,
  start: isoDate,
  end: isoDate,
  venue: z.string().trim().max(200),
  city: text,
  url: z.url({ protocol: /^https?$/ }),
  wizardUrl: z.url({ protocol: /^https?$/, hostname: /^(www\.)?musicfestivalwizard\.com$/ }).nullable().catch(null),
  availability: z.enum(["available", "limited", "sold_out", "unknown"]).catch("unknown"),
  price: z.string().trim().max(100).nullable().catch(null),
})

const normalizeUrl = (value: string) => {
  try {
    const url = new URL(value)
    return `${url.hostname.replace(/^www\./, "")}${url.pathname.replace(/\/+$/, "")}${url.search}`
  } catch {
    return value
  }
}

export function prepareEvent(
  list: unknown[],
  range: { start: string; end: string },
  seenUrl: string[],
): MusicEvent[] {
  const seen = new Set(seenUrl.map(normalizeUrl))
  const unique = new Map<string, MusicEvent>()

  for (const item of list) {
    const parsed = rawEvent.safeParse(item)
    if (!parsed.success) continue
    const event = parsed.data
    if (event.end < event.start || event.end < range.start || event.start > range.end) continue
    const key = [event.name, event.city, event.start].join("|").toLowerCase().replace(/\s+/g, " ")
    if (unique.has(key)) continue
    // A second link is only worth showing if the search really returned it
    const wizardUrl = event.wizardUrl && seen.has(normalizeUrl(event.wizardUrl)) ? event.wizardUrl : null
    unique.set(key, { ...event, wizardUrl, price: event.price || null, verified: seen.has(normalizeUrl(event.url)) })
  }

  return [...unique.values()].sort((a, b) => a.start.localeCompare(b.start))
}
