// @vitest-environment node
import { describe, expect, it } from "vitest"
import { prepareEvent } from "@/lib/event-filter"

const range = { start: "2027-01-01", end: "2027-01-31" }
const raw = {
  name: "Winter Fest", type: "festival", genre: "Rock", start: "2027-01-10", end: "2027-01-12",
  venue: "Hall", city: "Berlin", url: "https://example.com/fest", availability: "available", price: "40 EUR",
}
const run = (list: unknown[], seen: string[] = ["https://www.example.com/fest/"]) => prepareEvent(list, range, seen)

describe("prepareEvent", () => {
  it("marks a link found in search results as verified", () => {
    expect(run([raw])[0].verified).toBe(true)
  })

  it("marks an unseen link as unverified", () => {
    expect(run([raw], [])[0].verified).toBe(false)
  })

  it("drops invalid events and unsafe links", () => {
    expect(run([{ name: "x" }, { ...raw, url: "javascript:alert(1)" }, { ...raw, start: "soon" }, null])).toEqual([])
  })

  it("keeps only events that overlap the range", () => {
    const list = [
      { ...raw, name: "before", start: "2026-12-01", end: "2026-12-02" },
      { ...raw, name: "overlap", start: "2026-12-30", end: "2027-01-02" },
      { ...raw, name: "after", start: "2027-02-01", end: "2027-02-01" },
    ]
    expect(run(list).map(event => event.name)).toEqual(["overlap"])
  })

  it("removes duplicates and sorts by date", () => {
    const list = [{ ...raw, name: "Later", start: "2027-01-20", end: "2027-01-20" }, raw, { ...raw, name: "winter  fest" }]
    expect(run(list).map(event => event.name)).toEqual(["Winter Fest", "Later"])
  })

  it("keeps unknown price and availability as unknown", () => {
    const [event] = run([{ ...raw, price: "", availability: "maybe" }])
    expect(event.price).toBeNull()
    expect(event.availability).toBe("unknown")
  })

  it("keeps staged shows such as a musical", () => {
    expect(run([{ ...raw, type: "show", genre: "Musical" }])[0].type).toBe("show")
  })

  const wizard = "https://www.musicfestivalwizard.com/festivals/winter-fest/"

  it("keeps a MusicFestivalWizard link found in the search results", () => {
    expect(run([{ ...raw, wizardUrl: wizard }], [wizard])[0].wizardUrl).toBe(wizard)
  })

  it.each([
    ["a link the search never returned", wizard, []],
    ["another site", "https://musicfestivalwizard.com.example.net/x", ["https://musicfestivalwizard.com.example.net/x"]],
    ["an unsafe link", "javascript:alert(1)", ["javascript:alert(1)"]],
    ["no link", null, []],
  ])("drops the wizard link for %s but keeps the event", (_, wizardUrl, seen) => {
    const [event] = run([{ ...raw, wizardUrl }], seen as string[])
    expect(event.wizardUrl).toBeNull()
  })
})
