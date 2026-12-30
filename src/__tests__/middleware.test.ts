import { NextRequest } from 'next/server'
import { afterEach, describe, expect, it } from 'vitest'

import { config, middleware } from '../middleware'

/**
 * Language routing for every page without a language.
 *
 * `/`, `/docs`, `/compare`, `/download`, `/pricing`, `/privacy` and `/terms` have no page of their own: this
 * middleware is the only thing that answers them. The language of every other page is fixed by its folder (src/app/en,
 * src/app/id), so the middleware tells the render nothing, and every page can
 * be prerendered. What pins the wiring is `config.matcher`; the behaviour tests
 * would pass even if the middleware never ran.
 */

const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL

afterEach(() => {
  if (originalSiteUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL
  else process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl
})

function request(
  path: string,
  init: { cookies?: Record<string, string>; country?: string; browser?: string; origin?: string } = {},
) {
  const headers = new Headers()
  if (init.country) headers.set('cf-ipcountry', init.country)
  if (init.browser) headers.set('accept-language', init.browser)
  const cookie = Object.entries(init.cookies ?? {})
    .map(([k, v]) => `${k}=${v}`)
    .join('; ')
  if (cookie) headers.set('cookie', cookie)
  return new NextRequest(new URL(path, init.origin ?? 'https://trady.efolusi.com'), { headers })
}

function redirectUrl(res: { headers: Headers }): URL {
  const location = res.headers.get('location')
  expect(location, 'expected a redirect').not.toBeNull()
  return new URL(location ?? '', 'https://trady.efolusi.com')
}

const UNPREFIXED = ['/', '/docs', '/compare', '/download', '/pricing', '/privacy', '/terms'] as const
const target = (lang: string, path: string) => (path === '/' ? `/${lang}` : `/${lang}${path}`)

describe('the language of a visit without one, in its four steps', () => {
  it('1. a stored choice wins over the browser and the country, both ways', () => {
    expect(redirectUrl(middleware(request('/', { cookies: { lang: 'en' }, browser: 'id-ID', country: 'ID' }))).pathname).toBe('/en')
    expect(redirectUrl(middleware(request('/', { cookies: { lang: 'id' }, browser: 'en-US', country: 'DE' }))).pathname).toBe('/id')
  })

  it('2. the browser language comes before the country: an English browser from Indonesia lands on English', () => {
    expect(redirectUrl(middleware(request('/', { browser: 'en-US,en;q=0.9', country: 'ID' }))).pathname).toBe('/en')
    expect(redirectUrl(middleware(request('/', { browser: 'id-ID,id;q=0.9,en;q=0.8', country: 'DE' }))).pathname).toBe('/id')
  })

  it('3. with no supported browser language, the country decides', () => {
    expect(redirectUrl(middleware(request('/', { country: 'ID' }))).pathname).toBe('/id')
    expect(redirectUrl(middleware(request('/', { browser: 'fr-FR', country: 'ID' }))).pathname).toBe('/id')
  })

  it('4. otherwise English', () => {
    expect(redirectUrl(middleware(request('/', { country: 'DE' }))).pathname).toBe('/en')
    expect(redirectUrl(middleware(request('/'))).pathname).toBe('/en')
  })

  it('ignores a stored value that is not a language', () => {
    expect(redirectUrl(middleware(request('/', { country: 'ID', cookies: { lang: 'fr' } }))).pathname).toBe('/id')
  })
})

describe('every page without a language', () => {
  it.each(UNPREFIXED)('%s goes to the same page in the chosen language, as a guess no shared cache keeps', (path) => {
    for (const lang of ['en', 'id']) {
      const res = middleware(request(path, { cookies: { lang } }))
      expect(res.status).toBe(307)
      expect(redirectUrl(res).pathname).toBe(target(lang, path))
      expect(res.headers.get('cache-control')).toBe('private, no-store')
      expect(res.headers.get('vary')).toMatch(/Cookie/)
      expect(res.headers.get('vary')).toMatch(/Accept-Language/)
      expect(res.headers.get('set-cookie')).toBeNull()
    }
  })

  it.each(UNPREFIXED)('%s is in the matcher, so the middleware answers it', (path) => {
    expect(config.matcher).toContain(path)
  })

  it('keeps the query string', () => {
    expect(redirectUrl(middleware(request('/?utm=x', { country: 'ID' }))).search).toBe('?utm=x')
  })

  it('redirects to the site origin, never to the internal listener it was reached on', () => {
    const res = middleware(request('/', { origin: 'https://localhost:13002' }))
    expect(redirectUrl(res).origin).toBe('https://trady.efolusi.com')
  })

  it('follows NEXT_PUBLIC_SITE_URL for a preview', () => {
    process.env.NEXT_PUBLIC_SITE_URL = 'https://preview.example'
    expect(redirectUrl(middleware(request('/'))).origin).toBe('https://preview.example')
  })
})

describe('remembering the language', () => {
  it('stores the language of the page being read, once', () => {
    const res = middleware(request('/id/terms'))
    expect(res.status).toBe(200)
    expect(res.headers.get('set-cookie')).toMatch(/^lang=id; Path=\/; Max-Age=31536000; SameSite=Lax/)
    expect(middleware(request('/id/terms', { cookies: { lang: 'id' } })).headers.get('set-cookie')).toBeNull()
  })

  it('stores a switch from one language to the other', () => {
    expect(middleware(request('/en', { cookies: { lang: 'id' } })).headers.get('set-cookie')).toMatch(/lang=en/)
  })

  it('does not tell the render the language, so no page has to read the request', () => {
    const res = middleware(request('/id/privacy'))
    expect(res.headers.get('x-middleware-request-x-locale')).toBeNull()
    expect(res.headers.get('x-middleware-request-x-nonce')).toBeNull()
    expect(res.headers.get('content-security-policy')).toBeNull()
  })
})

describe('what the middleware runs on', () => {
  it('is every page without a language and the two language trees, and nothing else', () => {
    expect(config.matcher).toEqual([...UNPREFIXED, '/en/:path*', '/id/:path*'])
  })

  it('has no redirect to an app host any more', () => {
    for (const path of ['/projects', '/clips/abc', '/usage', '/editor', '/signin']) {
      expect(config.matcher.some((m) => new RegExp(`^${m.replace(/:path\*/, '.*')}$`).test(path)), path).toBe(false)
    }
  })
})
