import { chooseLanguage, guessRedirectHeaders, languageCookie } from '@efolusi/meridian/lang'
import { type NextRequest, NextResponse } from 'next/server'
import { siteUrl } from './lib/site'

/**
 * Sends a visit to a page without a language (`/`, `/docs`, `/compare`, `/download`, `/pricing`, `/privacy`,
 * `/terms`) to the same page in the reader's language, and remembers the language of every page read.
 *
 * The language comes from Meridian's one rule for every Efolusi site (`chooseLanguage`): the `lang` cookie, then the
 * browser's Accept-Language, then the country Cloudflare resolves at the edge (`cf-ipcountry`), then English. So an
 * English browser in Indonesia gets English. The redirect is a guess about this reader, so it is a 307 that no shared
 * cache keeps.
 *
 * The language of every other page is fixed by its folder (src/app/en, src/app/id), so nothing here tells the render
 * which language it is in, and every page stays prerendered.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Remember whichever language page is being read, including a manual switch.
  const onLanguagePath = /^\/(en|id)(?=\/|$)/.exec(pathname)
  if (onLanguagePath) {
    const current = onLanguagePath[1] as 'en' | 'id'
    const response = NextResponse.next()
    if (request.cookies.get('lang')?.value !== current) response.headers.append('Set-Cookie', languageCookie(current))
    return response
  }

  const { lang } = chooseLanguage(request)

  // `request.nextUrl` can be an internal listener, even when Host and X-Forwarded-* describe the public request
  // correctly. Build the redirect from the validated site origin so an internal address can never escape into a
  // Location header.
  const url = new URL(siteUrl())
  url.pathname = pathname === '/' ? `/${lang}` : `/${lang}${pathname}`
  url.search = request.nextUrl.search
  const response = NextResponse.redirect(url, 307)
  for (const [key, value] of Object.entries(guessRedirectHeaders())) response.headers.set(key, value)
  return response
}

/** Every page without a language, and the two language trees. A literal, because Next reads it statically. */
export const config = {
  matcher: ['/', '/docs', '/compare', '/download', '/pricing', '/privacy', '/terms', '/en/:path*', '/id/:path*'],
}
