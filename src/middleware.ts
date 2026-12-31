import { chooseLanguage, guessRedirectHeaders } from '@efolusi/meridian/lang'
import { type NextRequest, NextResponse } from 'next/server'
import { siteUrl } from './lib/site'

/**
 * Answers the addresses without a language, by the one scheme of every Efolusi site.
 *
 * `/` only picks a language, by Meridian's rule (`chooseLanguage`): the `lang` cookie, then the browser's
 * Accept-Language, then the country Cloudflare resolves at the edge (`cf-ipcountry`), then English. So an English
 * browser in Indonesia gets English. The redirect is a guess about this reader, so it is a 307 that no shared cache
 * keeps. An old address (`/pricing`) moved for good to its English page: a 308, the same for every reader.
 *
 * The language pages (src/app/en, src/app/id) do not pass here: they stay prerendered, and their own script
 * remembers the language (src/lib/language.ts).
 */
export function middleware(request: NextRequest) {
  // `request.nextUrl` can be an internal listener, even when Host and X-Forwarded-* describe the public request
  // correctly. Build the redirect from the validated site origin so an internal address can never escape into a
  // Location header.
  const { pathname, search } = request.nextUrl
  const url = new URL(siteUrl())
  url.search = search
  if (pathname !== '/') {
    url.pathname = `/en${pathname}`
    return NextResponse.redirect(url, 308)
  }
  url.pathname = `/${chooseLanguage(request).lang}`
  const response = NextResponse.redirect(url, 307)
  for (const [key, value] of Object.entries(guessRedirectHeaders())) response.headers.set(key, value)
  return response
}

/** The root and the old addresses. A literal, because Next reads it statically. */
export const config = {
  matcher: ['/', '/docs', '/compare', '/download', '/pricing', '/privacy', '/terms'],
}
