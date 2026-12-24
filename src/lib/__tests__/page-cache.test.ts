import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PAGE_CACHE_CONTROL, STATIC_CACHE_CONTROL, TEXT_ROUTES, withPageCache } from '../page-cache'
// @ts-ignore -- a plain Node script; its types come from its JSDoc.
import { TEXT_ROUTES as CHECKED_TEXT_ROUTES } from '../../../scripts/check-live-pages.mjs'

const ROOT = process.cwd()
const OPENNEXT_RULE = 's-maxage=31536000, stale-while-revalidate=2592000'

const answer = (type: string, body = 'x') =>
  new Response(body, { status: 200, headers: { 'content-type': type, 'cache-control': OPENNEXT_RULE, etag: '"e1"' } })

describe('the page cache rule', () => {
  // Each class of answer the Worker sends, at its path, with the type it leaves with (curl -sI of the live site,
  // 2026-12-24). /nope is no page path: there only the type decides (the 404 page, an RSC request).
  const ROUTES: [string, string, number][] = [
    ['/en', 'text/html; charset=utf-8', 200],
    ['/id/pricing', 'text/x-component', 200],
    ['/nope', 'text/html; charset=utf-8', 404],
    ['/nope', 'text/x-component', 404],
    ['/llms.txt', 'text/plain; charset=utf-8', 200],
    ['/llms-full.txt', 'text/plain; charset=utf-8', 200],
    ['/robots.txt', 'text/plain', 200],
    ['/sitemap.xml', 'application/xml', 200],
    ['/manifest.webmanifest', 'application/manifest+json', 200],
  ]

  it.each(ROUTES)('replaces the one-year shared-cache lifetime of %s (%s, %i)', async (path, type, status) => {
    const original = new Response('body', {
      status,
      headers: { 'content-type': type, 'cache-control': OPENNEXT_RULE, etag: '"e1"' },
    })
    const out = withPageCache(original, path)
    expect(out.headers.get('cache-control')).toBe('public, max-age=0, must-revalidate')
    expect(out.headers.get('etag')).toBe('"e1"')
    expect(out.headers.get('content-type')).toBe(type)
    expect(out.status).toBe(status)
    expect(await out.text()).toBe('body')
  })

  it('replaces the year-long immutable rule of a share picture, whose name stays the same', async () => {
    const picture = new Response('png', {
      headers: { 'content-type': 'image/png', 'cache-control': 'public, immutable, no-transform, max-age=31536000' },
    })
    const out = withPageCache(picture, '/og/id-pricing.png')
    expect(out.headers.get('cache-control')).toBe('public, max-age=0, must-revalidate')
    expect(out.headers.get('content-type')).toBe('image/png')
    expect(await out.text()).toBe('png')
  })

  // As `wrangler dev` answered GET /en with If-None-Match on 2026-12-24: no content type, OpenNext's s-maxage.
  it.each(['/en', '/id/pricing', '/llms.txt', '/sitemap.xml', '/og/en.png'])(
    'replaces the year-long shared-cache lifetime of a 304 for %s, which carries no content type',
    (path) => {
      const notModified = new Response(null, {
        status: 304,
        headers: { 'cache-control': 's-maxage=31536000', etag: '"e1"' },
      })
      const out = withPageCache(notModified, path)
      expect(out.status).toBe(304)
      expect(out.headers.get('cache-control')).toBe('public, max-age=0, must-revalidate')
      expect(out.headers.get('etag')).toBe('"e1"')
    },
  )

  it('reads the same text routes as the check after a deploy', () => {
    expect(TEXT_ROUTES).toEqual(CHECKED_TEXT_ROUTES)
  })

  it.each([
    ['/healthz', 'application/json'],
    ['/apple-touch-icon.png', 'image/png'],
    ['/english', 'image/png'],
    ['/healthz', ''],
    ['/nope', 'text/plain'],
    ['/nope', 'text/htmlish'],
  ])('leaves %s (%s) as it is', (path, type) => {
    const original = answer(type)
    expect(withPageCache(original, path)).toBe(original)
  })

  it('lets no shared cache keep a page', () => {
    expect(PAGE_CACHE_CONTROL).toMatch(/max-age=0/)
    expect(PAGE_CACHE_CONTROL).not.toMatch(/s-maxage|stale-while-revalidate/)
  })

  it('gives the files under /_next/static a year in the static assets, and nothing else', () => {
    expect(STATIC_CACHE_CONTROL).toBe('public, max-age=31536000, immutable')
    const rules = readFileSync(join(ROOT, 'public/_headers'), 'utf8')
      .split('\n')
      .filter((line) => line.trim() && !line.startsWith('#'))
    expect(rules).toEqual(['/_next/static/*', `  Cache-Control: ${STATIC_CACHE_CONTROL}`])
  })

  it('is applied by the Worker that wrangler deploys', () => {
    const wrangler = JSON.parse(
      readFileSync(join(ROOT, 'wrangler.jsonc'), 'utf8')
        .split('\n')
        .filter((line) => !line.trim().startsWith('//'))
        .join('\n'),
    )
    expect(wrangler.main).toBe('worker.ts')
    const worker = readFileSync(join(ROOT, 'worker.ts'), 'utf8')
    expect(worker).toContain("import handler from './.open-next/worker.js'")
    expect(worker).toContain('return withPageCache(await handler.fetch(request, env, ctx), new URL(request.url).pathname)')
  })
})
