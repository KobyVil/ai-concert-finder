import { ExternalLink } from "lucide-react"
import type { Availability, MusicEvent } from "@/lib/search-schema"

const AVAILABILITY: Record<Availability, string> = {
  available: "Available",
  limited: "Few tickets left",
  sold_out: "Sold out",
  unknown: "Availability: check on site",
}

const SOCIAL = /(^|\.)(facebook|fb|instagram|tiktok|twitter|x)\.(com|me)$/

export function EventCard({ event }: { event: MusicEvent }) {
  const date = event.start === event.end ? event.start : `${event.start} to ${event.end}`

  const social = SOCIAL.test(new URL(event.url).hostname)

  return (
    <article className="rounded-xl border border-l-4 border-line border-l-glow bg-surface/90 p-4 backdrop-blur">
      <p className="text-sm opacity-70">{date} · {event.type} · {event.genre}</p>
      <h3 className="text-lg font-semibold">
        <a href={event.url} target="_blank" rel="noopener noreferrer" className="text-accent-soft underline">
          {event.name} <ExternalLink size={14} className="inline" aria-hidden />
        </a>
      </h3>
      {event.wizardUrl && (
        <p className="text-sm">
          <a href={event.wizardUrl} target="_blank" rel="noopener noreferrer" className="text-spot underline">
            See on MusicFestivalWizard
          </a>
        </p>
      )}
      <p>{[event.venue, event.city].filter(Boolean).join(", ")}</p>
      <div className="mt-2 flex flex-wrap gap-2 text-sm">
        <span className="rounded border border-line px-2 py-0.5">{AVAILABILITY[event.availability]}</span>
        <span className="rounded border border-line px-2 py-0.5">Price: {event.price ?? "check on site"}</span>
        {social && <span className="rounded border border-amber-500 px-2 py-0.5">Social media page, not an official site</span>}
        {!event.verified && <span className="rounded border border-amber-500 px-2 py-0.5">Unconfirmed link</span>}
      </div>
    </article>
  )
}
