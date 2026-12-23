import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PAGE_CACHE_CONTROL, withPageCache } from '../page-cache'

const ROOT = process.cwd()
const OPENNEXT_RULE = 's-maxage=31536000, stale-while-revalidate=2592000'

const answer = (type: string, body = 'x') =>
  new Response(body, { status: 200, headers: { 'content-type': type, 'cache-control': OPENNEXT_RULE, etag: '"e1"' } })

describe('the page cache rule', () => {
  it('replaces the one-year shared-cache lifetime of a page and of its RSC payload', async () => {
    for (const type of ['text/html; charset=utf-8', 'text/x-component']) {
      const out = withPageCache(answer(type, '<p>page</p>'))
      expect(out.headers.get('cache-control')).toBe(PAGE_CACHE_CONTROL)
      expect(out.headers.get('etag')).toBe('"e1"')
      expect(out.status).toBe(200)
      expect(await out.text()).toBe('<p>page</p>')
    }
  })

  it('leaves every other answer as it is', () => {
    for (const type of ['application/json', 'image/png', 'text/plain; charset=utf-8']) {
      const original = answer(type)
      expect(withPageCache(original)).toBe(original)
    }
  })

  it('lets no shared cache keep a page', () => {
    expect(PAGE_CACHE_CONTROL).toMatch(/max-age=0/)
    expect(PAGE_CACHE_CONTROL).not.toMatch(/s-maxage|stale-while-revalidate/)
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
    expect(worker).toContain('return withPageCache(await handler.fetch(request, env, ctx))')
  })
})
