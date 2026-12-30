import { languageCookie } from '@efolusi/meridian/lang'

/**
 * Remembers the language of the page being read, for the next visit to `/` (src/middleware.ts reads the cookie). The
 * page's own script does this, so no answer of the site carries a Set-Cookie. The language is the one in the address:
 * an address without one (a 404) leaves the reader's choice alone.
 */
export function rememberLanguage(page: Pick<Document, 'cookie'>, path: string): void {
  const lang = /^\/(en|id)(?=\/|$)/.exec(path)?.[1]
  if (lang) page.cookie = languageCookie(lang)
}
