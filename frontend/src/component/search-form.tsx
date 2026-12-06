"use client"

import { Search, X } from "lucide-react"
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react"
import { COUNTRY, GENRE } from "@/lib/option"
import { themeFor } from "@/lib/theme"

const field = "w-full rounded-lg border border-line bg-background px-3 py-2 focus:border-glow"

const subscribe = () => () => {}

type Props = { busy: boolean; onSearch: (value: object) => void; onClear: () => void }

export function SearchForm({ busy, onSearch, onClear }: Props) {
  // False in the server HTML: stops a click before the page is ready from reloading it
  const ready = useSyncExternalStore(subscribe, () => true, () => false)

  const [theme, setTheme] = useState("default")

  const [wrongDate, setWrongDate] = useState(false)
  // The end date the form filled in itself; once the user changes it, it is theirs
  const filledEnd = useRef("")

  const checkDate = (event: FormEvent<HTMLFormElement>) => {
    const { name } = event.target as HTMLInputElement
    if (name !== "start" && name !== "end") return
    const start = event.currentTarget.elements.namedItem("start") as HTMLInputElement
    const end = event.currentTarget.elements.namedItem("end") as HTMLInputElement
    // An end date in the start month makes its calendar open there
    if (name === "start" && (!end.value || end.value === filledEnd.current)) {
      end.value = filledEnd.current = start.value
    }
    // A year below 1000 means it is still being typed
    setWrongDate(Boolean(start.value && end.value >= "1000" && end.value < start.value))
  }

  // The background belongs to the whole page, so the choice is marked on <html>
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  const pickTheme = (event: FormEvent<HTMLFormElement>) =>
    setTheme(themeFor(new FormData(event.currentTarget).getAll("genre").map(String)))

  const reset = () => {
    setTheme("default")
    setWrongDate(false)
    filledEnd.current = ""
    onClear()
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (wrongDate) return
    const data = new FormData(event.currentTarget)
    onSearch({ ...Object.fromEntries(data), genre: data.getAll("genre") })
  }

  return (
    <form
      onSubmit={submit}
      onChange={event => {
        pickTheme(event)
        checkDate(event)
      }}
      onReset={reset}
      className="grid gap-5 rounded-2xl border border-line bg-surface/90 p-5 shadow-2xl shadow-accent/30 backdrop-blur sm:grid-cols-2"
    >
      <fieldset className="sm:col-span-2">
        <legend className="mb-2 font-medium">Music styles</legend>
        <div className="flex flex-wrap gap-2">
          {GENRE.map(genre => (
            <label
              key={genre}
              className="cursor-pointer rounded-full border border-line px-3 py-1 text-sm hover:border-glow has-checked:border-glow has-checked:bg-accent has-checked:text-white has-focus-visible:outline-2"
            >
              <input type="checkbox" name="genre" value={genre} className="sr-only" />
              {genre}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="grid gap-1 sm:col-span-2">
        Show or artist (optional)
        <input name="title" maxLength={80} placeholder="For example Chicago or Metallica" className={field} />
      </label>
      <label className="grid gap-1">
        Country
        <select name="country" required defaultValue="" className={field}>
          <option value="" disabled>Choose a country</option>
          {COUNTRY.map(country => <option key={country}>{country}</option>)}
        </select>
      </label>
      <label className="grid gap-1">
        City (optional)
        <input name="city" maxLength={80} placeholder="Empty searches the whole country" className={field} />
      </label>
      <label className="grid gap-1">
        Start date
        <input type="date" name="start" required className={field} />
      </label>
      <label className="grid gap-1">
        End date
        <input
          type="date"
          name="end"
          required
          aria-invalid={wrongDate}
          aria-describedby={wrongDate ? "date-error" : undefined}
          className={`${field} aria-invalid:border-red-500`}
        />
      </label>
      {wrongDate && (
        <p id="date-error" role="alert" className="rounded-lg border border-red-500 p-3 sm:col-span-2">
          Dates are incorrect: the end date is earlier than the start date.
        </p>
      )}
      <div className="flex flex-wrap gap-3 sm:col-span-2">
        <button
          type="submit"
          disabled={busy || !ready}
          className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-linear-to-r from-accent to-accent-deep px-4 py-3 font-medium text-white hover:brightness-110 disabled:opacity-60"
        >
          <Search size={18} aria-hidden />
          {busy ? "Searching…" : "Start search"}
        </button>
        <button
          type="reset"
          disabled={!ready}
          className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-line px-4 py-3 font-medium hover:border-glow disabled:opacity-60"
        >
          <X size={18} aria-hidden />
          Clear search
        </button>
      </div>
    </form>
  )
}
