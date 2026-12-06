import type { MusicEvent, SearchRequest } from "./search-schema"

export function searchMock({ genre, country, city, title, start, end }: SearchRequest): MusicEvent[] {
  const place = city || country
  const base = { genre: genre[0], city: place, verified: false, wizardUrl: null }
  return [
    {
      ...base, name: `Sample ${title || genre[0]} Night`, type: "concert", start, end: start, venue: "Sample Hall",
      url: "https://example.com/concert", availability: "available", price: "from 35 EUR",
    },
    {
      ...base, name: `Sample ${place} Festival`, type: "festival", start: end, end, venue: "Sample Park",
      url: "https://example.com/festival", availability: "unknown", price: null,
    },
  ]
}
