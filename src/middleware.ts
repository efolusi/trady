import { type NextRequest, NextResponse } from 'next/server'
import { siteUrl } from './lib/site'

/**
 * Sends a first-time Indonesian visitor from `/` to the Indonesian landing page, and from
 * `/pricing` to the Indonesian pricing page.
 *
 * `/` and `/pricing` have no page of their own, so this is the only thing that answers them.
 * Cloudflare resolves the country at the edge (`cf-ipcountry`), so this costs
 * no lookup and no third-party call. A choice wins over the guess: visiting
 * either language writes `lang`, and that cookie decides every later visit.
 *
 * The language of every other page is fixed by its folder (src/app/en,
 * src/app/id), so nothing here tells the render which language it is in, and
 * every page stays prerendered.
 */
const COOKIE = 'lang'
const YEAR = 60 * 60 * 24 * 365

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Remember whichever language page is being read, including a manual switch.
  const onLanguagePath = /^\/(en|id)(?=\/|$)/.exec(pathname)
  if (onLanguagePath) {
    const current = onLanguagePath[1] as 'en' | 'id'
    const response = NextResponse.next()
    if (request.cookies.get(COOKIE)?.value !== current) {
      response.cookies.set(COOKIE, current, { maxAge: YEAR, path: '/', sameSite: 'lax' })
    }
    return response
  }

  const stored = request.cookies.get(COOKIE)?.value
  const locale =
    stored === 'en' || stored === 'id'
      ? stored
      : request.headers.get('cf-ipcountry') === 'ID'
        ? 'id'
        : 'en'

  // `request.nextUrl` can be an internal listener, even when Host and
  // X-Forwarded-* describe the public request correctly. Build the redirect from
  // the validated site origin so an internal address can never escape into a
  // Location header.
  const url = new URL(siteUrl())
  url.pathname = pathname === '/pricing' ? `/${locale}/pricing` : `/${locale}`
  url.search = request.nextUrl.search
  // 307: the destination depends on who is asking and must not be cached as a
  // fact about this URL.
  return NextResponse.redirect(url, 307)
}

/** Only `/`, `/pricing` and the two language trees. A literal, because Next reads it statically. */
export const config = {
  matcher: ['/', '/pricing', '/en/:path*', '/id/:path*'],
}
