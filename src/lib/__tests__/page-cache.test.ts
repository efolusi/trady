import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PAGE_CACHE_CONTROL, STATIC_CACHE_CONTROL, withPageCache } from '../page-cache'

const ROOT = process.cwd()
const OPENNEXT_RULE = 's-maxage=31536000, stale-while-revalidate=2592000'

const answer = (type: string, body = 'x') =>
  new Response(body, { status: 200, headers: { 'content-type': type, 'cache-control': OPENNEXT_RULE, etag: '"e1"' } })

describe('the page cache rule', () => {
  // Each class of answer the Worker sends, with the type it leaves with (curl -sI of the live site, 2026-12-24).
  const ROUTES: [string, string][] = [
    ['a page', 'text/html; charset=utf-8'],
    ['the RSC payload of a page', 'text/x-component'],
    ['/llms.txt and /llms-full.txt', 'text/plain; charset=utf-8'],
    ['/robots.txt', 'text/plain'],
    ['/sitemap.xml', 'application/xml'],
    ['/manifest.webmanifest', 'application/manifest+json'],
  ]

  it.each(ROUTES)('replaces the one-year shared-cache lifetime of %s', async (_, type) => {
    const out = withPageCache(answer(type, 'body'), '/en')
    expect(out.headers.get('cache-control')).toBe('public, max-age=0, must-revalidate')
    expect(out.headers.get('etag')).toBe('"e1"')
    expect(out.headers.get('content-type')).toBe(type)
    expect(out.status).toBe(200)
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

  it.each([
    ['/healthz', 'application/json'],
    ['/apple-touch-icon.png', 'image/png'],
    ['/en/og', 'image/png'],
    ['/en', 'text/plainish'],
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
