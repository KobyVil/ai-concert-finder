import { expect, test } from "@playwright/test"

const day = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10)

test("search in mock mode lists events with link, availability and price", async ({ page }) => {
  await page.goto("/")
  await page.locator("label", { hasText: "Rock" }).click()
  await expect(page.getByRole("checkbox", { name: "Rock" })).toBeChecked()
  await page.getByRole("combobox", { name: "Country" }).selectOption("Germany")
  await page.getByLabel("Start date").fill(day(10))
  await page.getByLabel("End date").fill(day(40))
  await page.getByRole("button", { name: "Start search" }).click()

  const first = page.getByRole("article").first()
  await expect(first.getByRole("link").first()).toHaveAttribute("href", /^https:/)
  await expect(first.getByText("Available")).toBeVisible()
  await expect(first.getByText(/Price:/)).toBeVisible()
  await expect(page.getByText(/Sample results/)).toBeVisible()
})
