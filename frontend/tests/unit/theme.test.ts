// @vitest-environment node
import { existsSync, readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { GENRE } from "@/lib/option"
import { themeFor } from "@/lib/theme"

const css = readFileSync("src/app/globals.css", "utf8")

describe("style backgrounds", () => {
  it.each(GENRE)("has its own background for %s", genre => {
    const theme = themeFor([genre])
    expect(existsSync(`public/background/${theme}.svg`)).toBe(true)
    expect(css).toContain(`html[data-theme="${theme}"] body::before`)
  })

  it("uses the default for no style or several", () => {
    expect(themeFor([])).toBe("default")
    expect(themeFor(["Rock", "Metal"])).toBe("default")
  })
})
