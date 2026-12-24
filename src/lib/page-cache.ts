/**
 * How long a cache between the visitor and the Worker may keep what the site sends.
 *
 * Pages and generated text: OpenNext answers a prerendered page with `s-maxage=31536000,
 * stale-while-revalidate=2592000` (its cache interception, `computeCacheControl`): a shared cache may then keep the
 * old page for a year after a deploy. The same holds for any text a route writes (llms.txt, sitemap.xml, robots.txt,
 * the web manifest), and of the share pictures under /og/, whose names stay the same when the picture changes. They
 * are small and the Worker answers them from its own static assets, so keeping them gains
 * nothing: every cache asks again (a 304 when nothing changed), and a deploy is seen at once.
 *
 * Files under /_next/static do not pass through the Worker: the static assets answer them, with the rule of
 * public/_headers (STATIC_CACHE_CONTROL). Their names change with their content, so a browser keeps them a year and
 * asks for none of them again. Other public files (favicon, icons) keep the assets' default, `max-age=0`.
 *
 * Cloudflare keeps no copy of a Worker's answer (no Cf-Cache-Status on a page). A page that is still the old one
 * in the first minutes after a deploy comes from the version before, which a location still runs until the new
 * deployment has reached it (version skew). The check after a deploy waits that out and fails when an old page is
 * still answered at its end (scripts/check-live-pages.mjs).
 */
import { LOCALES } from './i18n'

export const PAGE_CACHE_CONTROL = 'public, max-age=0, must-revalidate'
export const STATIC_CACHE_CONTROL = 'public, max-age=31536000, immutable'

/** The types of a page, of the RSC payload a link prefetches, and of the text routes. */
const PAGE_TYPES = ['text/html', 'text/x-component', 'text/plain', 'text/xml', 'application/xml', 'application/manifest+json']

/** The text routes; scripts/check-live-pages.mjs reads the same list. */
export const TEXT_ROUTES = ['/llms.txt', '/llms-full.txt', '/sitemap.xml', '/robots.txt', '/manifest.webmanifest']

/**
 * The addresses whose every answer takes the page rule: the pages (and their RSC payloads), the text routes and the
 * share pictures. A 304 Not Modified carries no content type, and OpenNext sends it with `s-maxage=31536000`, so
 * the type alone would let a shared cache keep it for a year.
 */
const pagePath = (path: string) =>
  TEXT_ROUTES.includes(path) || path.startsWith('/og/') || LOCALES.some((l) => path === `/${l}` || path.startsWith(`/${l}/`))

/** A page, generated text or a share picture leaves with PAGE_CACHE_CONTROL, a 304 too; anything else as it is. */
export function withPageCache(response: Response, path: string): Response {
  const type = (response.headers.get('content-type') ?? '').replace(/;.*/, '').trim().toLowerCase()
  if (!PAGE_TYPES.includes(type) && !pagePath(path)) return response
  const headers = new Headers(response.headers)
  headers.set('Cache-Control', PAGE_CACHE_CONTROL)
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
}
