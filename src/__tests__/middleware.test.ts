import { NextRequest } from 'next/server'
import { afterEach, describe, expect, it } from 'vitest'

import { rememberLanguage } from '../lib/language'
import { config, middleware } from '../middleware'

/**
 * The addresses without a language: `/` picks one for the reader, and the old addresses (`/docs`, `/pricing`, ...)
 * moved for good to their English page. None has a page of its own, so this middleware is the only thing that answers
 * them. What pins the wiring is `config.matcher`; the behaviour tests would pass even if the middleware never ran.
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

const OLD = ['/docs', '/compare', '/download', '/pricing', '/privacy', '/terms'] as const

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

describe('the root', () => {
  it('goes to a language as a guess no shared cache keeps, and sets no cookie', () => {
    for (const lang of ['en', 'id']) {
      const res = middleware(request('/', { cookies: { lang } }))
      expect(res.status).toBe(307)
      expect(redirectUrl(res).pathname).toBe(`/${lang}`)
      expect(res.headers.get('cache-control')).toBe('private, no-store')
      expect(res.headers.get('vary')).toMatch(/Cookie/)
      expect(res.headers.get('vary')).toMatch(/Accept-Language/)
      expect(res.headers.get('set-cookie')).toBeNull()
    }
  })

  it('keeps the query string', () => {
    expect(redirectUrl(middleware(request('/?utm=x', { country: 'ID' }))).search).toBe('?utm=x')
  })
})

describe('an old address without a language', () => {
  it.each(OLD)('%s moved for good to its English page, whoever asks', (path) => {
    for (const reader of [{}, { cookies: { lang: 'id' } }, { browser: 'id-ID' }, { country: 'ID' }]) {
      const res = middleware(request(path, reader))
      expect(res.status).toBe(308)
      expect(redirectUrl(res).pathname).toBe(`/en${path}`)
      // The answer is the same for every reader, so nothing in it says it depends on one.
      expect(res.headers.get('vary')).toBeNull()
      expect(res.headers.get('set-cookie')).toBeNull()
    }
  })

  it('keeps the query string', () => {
    expect(redirectUrl(middleware(request('/pricing?utm=x'))).search).toBe('?utm=x')
  })
})

describe('the address a redirect names', () => {
  it.each(['/', '/pricing'])('is on the site origin, never the internal listener %s was reached on', (path) => {
    const res = middleware(request(path, { origin: 'https://localhost:13002' }))
    expect(redirectUrl(res).origin).toBe('https://trady.efolusi.com')
  })

  it('follows NEXT_PUBLIC_SITE_URL for a preview', () => {
    process.env.NEXT_PUBLIC_SITE_URL = 'https://preview.example'
    expect(redirectUrl(middleware(request('/'))).origin).toBe('https://preview.example')
  })
})

describe('remembering the language', () => {
  /** What the script of the page at `path` leaves in the browser: the name and value of the cookie, or nothing. */
  function cookieAfter(path: string): Record<string, string> {
    const page = { cookie: '' }
    rememberLanguage(page, path)
    const pair = /^(\w+)=(\w+);/.exec(page.cookie)
    return pair ? { [pair[1] as string]: pair[2] as string } : {}
  }

  it('sends a reader from Indonesia who opened /en back to /en from the root', () => {
    const reader = { country: 'ID', browser: 'id-ID,id;q=0.9' }
    expect(redirectUrl(middleware(request('/', reader))).pathname).toBe('/id')
    expect(redirectUrl(middleware(request('/', { ...reader, cookies: cookieAfter('/en') }))).pathname).toBe('/en')
  })

  it('is the work of the page: a language page never reaches the middleware, so no answer of it sets a cookie', () => {
    for (const path of ['/en', '/id', '/en/pricing', '/id/terms']) {
      expect(config.matcher.some((m) => m === path || m.includes(':')), path).toBe(false)
    }
  })

  it('takes the language from the address, one year for the whole site', () => {
    const page = { cookie: '' }
    rememberLanguage(page, '/id/terms')
    expect(page.cookie).toBe('lang=id; Path=/; Max-Age=31536000; SameSite=Lax; Secure')
    expect(cookieAfter('/en/docs')).toEqual({ lang: 'en' })
  })

  it('leaves the choice alone at an address without a language, such as a 404', () => {
    for (const path of ['/', '/nope', '/english', '/identity/en']) expect(cookieAfter(path), path).toEqual({})
  })
})

describe('what the middleware runs on', () => {
  it('is the root and the old addresses, and nothing else', () => {
    expect(config.matcher).toEqual(['/', ...OLD])
  })
})
