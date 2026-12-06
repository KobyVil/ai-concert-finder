// One style gets its own background; none or a mix gets the default
export function themeFor(genre: readonly string[]) {
  if (genre.length !== 1) return "default"
  return genre[0].toLowerCase().replace("&", "n")
}
