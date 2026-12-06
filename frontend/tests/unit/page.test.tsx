import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import Home from "@/app/page"

const found = {
  name: "Show", type: "concert", genre: "Rock", start: "2099-01-10", end: "2099-01-10", venue: "Hall",
  city: "Berlin", url: "https://example.com/show", availability: "sold_out", price: null, verified: false,
}
const reply = (status: number, data: object) =>
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(data), { status })))

const submit = async () => {
  const user = userEvent.setup()
  render(<Home />)
  await user.click(screen.getByLabelText("Rock"))
  await user.selectOptions(screen.getByRole("combobox", { name: "Country" }), "Germany")
  await user.type(screen.getByLabelText("City (optional)"), "Berlin")
  await user.type(screen.getByLabelText("Start date"), "2099-01-01")
  await user.clear(screen.getByLabelText("End date"))
  await user.type(screen.getByLabelText("End date"), "2099-01-31")
  await user.click(screen.getByRole("button", { name: "Start search" }))
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe("Home", () => {
  it("shows results with link, availability and price", async () => {
    reply(200, { event: [found], mock: false })
    await submit()
    expect((await screen.findByRole("link", { name: /Show/ })).getAttribute("href")).toBe(found.url)
    expect(screen.getByText("Sold out")).toBeTruthy()
    expect(screen.getByText(/Price: check on site/)).toBeTruthy()
    expect(screen.getByText("Unconfirmed link")).toBeTruthy()
  })

  it("shows an empty state", async () => {
    reply(200, { event: [], mock: false })
    await submit()
    expect(await screen.findByText(/No events found/)).toBeTruthy()
  })

  it("shows the server error", async () => {
    reply(503, { error: "Add your key" })
    await submit()
    expect((await screen.findByRole("alert")).textContent).toContain("Add your key")
  })

  it("clears the results and the entered input", async () => {
    reply(200, { event: [found], mock: false })
    await submit()
    await screen.findByRole("link", { name: /Show/ })
    await userEvent.click(screen.getByRole("button", { name: "Clear search" }))

    expect(screen.queryByRole("link", { name: /Show/ })).toBeNull()
    expect((screen.getByLabelText("Rock") as HTMLInputElement).checked).toBe(false)
    expect((screen.getByRole("combobox", { name: "Country" }) as HTMLSelectElement).value).toBe("")
    for (const label of ["City (optional)", "Start date", "End date"]) {
      expect((screen.getByLabelText(label) as HTMLInputElement).value).toBe("")
    }
  })

  it("ignores a late answer after clearing a running search", async () => {
    let answer = (_: Response) => {}
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(resolve => { answer = resolve })))
    await submit()
    await userEvent.click(screen.getByRole("button", { name: "Clear search" }))
    await act(async () => answer(new Response(JSON.stringify({ event: [found], mock: false }))))

    expect(screen.queryByRole("link", { name: /Show/ })).toBeNull()
    expect(screen.getByRole("button", { name: "Start search" })).toBeTruthy()
  })

  it("matches the background to a single music style", async () => {
    const user = userEvent.setup()
    render(<Home />)
    const theme = () => document.documentElement.dataset.theme
    expect(theme()).toBe("default")
    await user.click(screen.getByLabelText("Hip-Hop"))
    expect(theme()).toBe("hip-hop")
    await user.click(screen.getByLabelText("Jazz"))
    expect(theme()).toBe("default")
    await user.click(screen.getByLabelText("Hip-Hop"))
    expect(theme()).toBe("jazz")
    await user.click(screen.getByRole("button", { name: "Clear search" }))
    expect(theme()).toBe("default")
  })

  const dates = () => {
    render(<Home />)
    const start = screen.getByLabelText("Start date") as HTMLInputElement
    const end = screen.getByLabelText("End date") as HTMLInputElement
    const set = (input: HTMLInputElement, value: string) => fireEvent.change(input, { target: { value } })
    return { start, end, set }
  }

  it("starts the end date in the month of the start date", () => {
    const { start, end, set } = dates()
    set(start, "2099-07-10")
    expect(end.value).toBe("2099-07-10")
    set(start, "2099-09-05")
    expect(end.value).toBe("2099-09-05")
  })

  it("keeps an end date the user chose", () => {
    const { start, end, set } = dates()
    set(start, "2099-07-10")
    set(end, "2099-08-20")
    set(start, "2099-07-15")
    expect(end.value).toBe("2099-08-20")
  })

  it("warns about an end date before the start date and does not search", async () => {
    const fetch = vi.fn()
    vi.stubGlobal("fetch", fetch)
    const { start, end, set } = dates()
    set(start, "2099-07-10")
    set(end, "2099-07-01")
    expect(screen.getByRole("alert").textContent).toContain("Dates are incorrect")
    fireEvent.submit(end.closest("form")!)
    expect(fetch).not.toHaveBeenCalled()
    set(end, "2099-07-12")
    expect(screen.queryByRole("alert")).toBeNull()
    set(start, "2099-07-20")
    expect(screen.getByRole("alert")).toBeTruthy()
    await userEvent.click(screen.getByRole("button", { name: "Clear search" }))
    expect(screen.queryByRole("alert")).toBeNull()
  })

  it("sends the show or artist name and clears it", async () => {
    reply(200, { event: [], mock: false })
    const user = userEvent.setup()
    await submit()
    const input = screen.getByLabelText("Show or artist (optional)") as HTMLInputElement
    await user.type(input, "Chicago")
    await user.click(screen.getByRole("button", { name: "Start search" }))
    const sent = vi.mocked(fetch).mock.calls.at(-1)![1]!.body as string
    expect(JSON.parse(sent).title).toBe("Chicago")
    await user.click(screen.getByRole("button", { name: "Clear search" }))
    expect(input.value).toBe("")
  })

  it("links the event name to its page, once, beside the MusicFestivalWizard link", async () => {
    const wizardUrl = "https://www.musicfestivalwizard.com/festivals/show/"
    reply(200, { event: [{ ...found, wizardUrl }], mock: false })
    await submit()
    expect((await screen.findByRole("link", { name: /Show/ })).getAttribute("href")).toBe(found.url)
    expect(screen.queryByText(/Event page/)).toBeNull()
    expect(screen.getAllByRole("link")).toHaveLength(2)
    expect(screen.getByRole("link", { name: /MusicFestivalWizard/ }).getAttribute("href")).toBe(wizardUrl)
  })

  it.each([
    ["https://www.facebook.com/events/1", true],
    ["https://instagram.com/fest", true],
    ["https://midalidarerock.bg/en", false],
    ["https://notfacebook.com/x", false],
  ])("marks %s as social media: %s", async (url, social) => {
    reply(200, { event: [{ ...found, url }], mock: false })
    await submit()
    expect((await screen.findByRole("link", { name: /Show/ })).getAttribute("href")).toBe(url)
    expect(Boolean(screen.queryByText("Social media page, not an official site"))).toBe(social)
  })
})
