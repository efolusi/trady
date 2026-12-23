/**
 * The theme switch. A visitor who never pressed it follows the system; one press stores the theme the page
 * now shows the other of, under THEME_STORAGE_KEY, and that choice wins on every later visit.
 */

export const THEME_STORAGE_KEY = 'trady-theme'

export type Theme = 'light' | 'dark'

/** The theme one press of the switch shows, from the one on the page now. */
export function nextTheme(current: string | undefined): Theme {
  return current === 'dark' ? 'light' : 'dark'
}
