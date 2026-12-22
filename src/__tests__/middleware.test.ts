import { NextRequest } from 'next/server'
import { afterEach, describe, expect, it } from 'vitest'

import { config, middleware } from '../middleware'

/**
 * Language routing for the landing page.
 *
 * `/` has no page of its own: this middleware is the only thing that answers
 * it. The language of every other page is fixed by its folder (src/app/en,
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
  init: { cookies?: Record<string, string>; country?: string; origin?: string } = {},
) {
  const headers = new Headers()
  if (init.country) headers.set('cf-ipcountry', init.country)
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

describe('landing language routing', () => {
  it('sends a first-time Indonesian visitor to the Indonesian page', () => {
    const res = middleware(request('/', { country: 'ID' }))
    expect(res.status).toBe(307)
    expect(redirectUrl(res).pathname).toBe('/id')
  })

  it('sends everyone else to English', () => {
    expect(redirectUrl(middleware(request('/', { country: 'DE' }))).pathname).toBe('/en')
    expect(redirectUrl(middleware(request('/'))).pathname).toBe('/en')
  })

  it('sends /pricing to the pricing page of the same language', () => {
    expect(redirectUrl(middleware(request('/pricing', { country: 'ID' }))).pathname).toBe('/id/pricing')
    expect(redirectUrl(middleware(request('/pricing', { cookies: { lang: 'en' }, country: 'ID' }))).pathname).toBe('/en/pricing')
    expect(redirectUrl(middleware(request('/pricing'))).pathname).toBe('/en/pricing')
  })

  it('lets a stored choice win over the country, both ways', () => {
    expect(redirectUrl(middleware(request('/', { country: 'ID', cookies: { lang: 'en' } }))).pathname).toBe('/en')
    expect(redirectUrl(middleware(request('/', { country: 'DE', cookies: { lang: 'id' } }))).pathname).toBe('/id')
  })

  it('ignores a stored value that is not a language', () => {
    expect(redirectUrl(middleware(request('/', { country: 'ID', cookies: { lang: 'fr' } }))).pathname).toBe('/id')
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
    expect(res.headers.get('set-cookie')).toMatch(/lang=id/)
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
  it('is `/`, `/pricing` and the two language trees, and nothing else', () => {
    expect(config.matcher).toEqual(['/', '/pricing', '/en/:path*', '/id/:path*'])
  })

  it('has no redirect to an app host any more', () => {
    for (const path of ['/projects', '/clips/abc', '/usage', '/editor', '/signin']) {
      expect(config.matcher.some((m) => new RegExp(`^${m.replace(/:path\*/, '.*')}$`).test(path)), path).toBe(false)
    }
  })
})
