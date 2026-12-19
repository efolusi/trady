/**
 * Puts values into the `{tokens}` of a copy string. An unknown token stays as
 * written, so a missing value shows in the page instead of vanishing.
 *
 * Its own file because the selection figure is a client component and must not
 * pull the whole dictionary, with both legal documents in it, into the bundle.
 */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{([a-zA-Z]+)\}/g, (whole, key: string) => {
    const value = values[key]
    return value === undefined ? whole : String(value)
  })
}
