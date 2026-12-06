"use client"

import { Guitar } from "lucide-react"
import { useRef, useState } from "react"
import { EventCard } from "@/component/event-card"
import { SearchForm } from "@/component/search-form"
import type { MusicEvent } from "@/lib/search-schema"

type State =
  | { status: "idle" | "loading" }
  | { status: "error"; error: string }
  | { status: "done"; event: MusicEvent[]; mock: boolean }

export default function Home() {
  const [state, setState] = useState<State>({ status: "idle" })

  const running = useRef<AbortController | null>(null)

  const clear = () => {
    running.current?.abort()
    setState({ status: "idle" })
  }

  const search = async (value: object) => {
    running.current?.abort()
    const controller = new AbortController()
    running.current = controller
    setState({ status: "loading" })
    try {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(value),
        signal: controller.signal,
      })
      const data = await response.json()
      // A cleared search must not bring its results back
      if (controller.signal.aborted) return
      if (!response.ok) return setState({ status: "error", error: data.error })
      setState({ status: "done", event: data.event, mock: data.mock })
    } catch {
      if (controller.signal.aborted) return
      setState({ status: "error", error: "Could not reach the server. Please try again." })
    }
  }

  return (
    <main className="mx-auto grid max-w-3xl gap-6 px-4 py-10">
      <header className="grid justify-items-center gap-2 rounded-2xl bg-background/80 p-5 text-center backdrop-blur">
        <Guitar size={44} className="text-glow" aria-hidden />
        <h1 className="bg-linear-to-r from-glow via-accent-soft to-spot bg-clip-text font-display text-5xl uppercase tracking-wide text-transparent sm:text-6xl">
          Concert Finder
        </h1>
        <p className="opacity-80">Pick your music, place and dates. We search the web for concerts and festivals.</p>
      </header>
      <SearchForm busy={state.status === "loading"} onSearch={search} onClear={clear} />
      <section aria-live="polite" className="grid gap-3">
        {state.status === "loading" && <p>Searching the web. This can take a minute or two.</p>}
        {state.status === "error" && <p role="alert" className="rounded-lg border border-red-500 p-3">{state.error}</p>}
        {state.status === "done" && (
          <>
            {state.mock && <p className="rounded-lg border border-amber-500 p-3">Sample results (mock mode), not real events.</p>}
            {state.event.length === 0 ? (
              <p>No events found. Try more music styles, a nearby city or a longer date range.</p>
            ) : (
              <>
                <h2 className="text-xl font-semibold">Found {state.event.length}</h2>
                <p className="text-sm opacity-70">Prices and availability can change. Confirm them on the linked page.</p>
                {state.event.map(event => <EventCard key={`${event.name}|${event.city}|${event.start}`} event={event} />)}
              </>
            )}
          </>
        )}
      </section>
    </main>
  )
}
