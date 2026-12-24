import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PAGE_CACHE_CONTROL, STATIC_CACHE_CONTROL } from '@/lib/page-cache'
// @ts-ignore -- a plain Node script; its types come from its JSDoc.
import {
  checkLivePages,
  pageStart,
  PAGE_CACHE_RULE,
  PAGES,
  ROUNDS,
  SETTLED,
  INTERVAL_MS,
  SHARE_PICTURE,
  STATIC_CACHE_RULE,
  TEXT_ROUTES,
} from '../../scripts/check-live-pages.mjs'

/**
 * The check after a deploy, against a stand-in site: the test says which build answers each read, the way the
 * version before answers some reads while a new deployment spreads.
 */
const SITE = 'https://site.invalid'
const SHA = '0123456789abcdef0123456789abcdef01234567'
const NEW = 'new-Build_123'
const OLD = 'oldBuild_456'
const STATIC = '/_next/static/chunks/main-app-f7f160f80ed5d3c1.js'
const WORKFLOW = readFileSync(join(process.cwd(), '.github/workflows/deploy.yml'), 'utf8')

type Answer = { build?: string; status?: number; cacheControl?: string; cfCache?: string; fail?: boolean }

const page = (a: Answer) =>
  new Response(`${pageStart(a.build ?? NEW)}<html lang="en"><body><script src="${STATIC}" async=""></script></body></html>`, {
    status: a.status ?? 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': a.cacheControl ?? PAGE_CACHE_CONTROL,
      ...(a.cfCache ? { 'cf-cache-status': a.cfCache } : {}),
    },
  })

const file = (type: string, cacheControl: string, status = 200) =>
  new Response('x', { status, headers: { 'content-type': type, 'cache-control': cacheControl } })

/** Runs the check; `answer(round, path)` says what the site answers. The round is counted from the reads of /healthz. */
async function run(answer: (round: number, path: string) => Answer, rounds = 6, settled = 2) {
  const lines: string[] = []
  const sleeps: number[] = []
  const urls: string[] = []
  let round = 0
  const fetchFn = async (input: string | URL | Request) => {
    const url = String(input)
    urls.push(url)
    const path = url.slice(SITE.length)
    if (path === '/healthz') round++
    const a = answer(round, path)
    if (a.fail) throw new TypeError('fetch failed', { cause: { code: 'ECONNRESET' } })
    if (path === '/healthz') return Response.json({ ok: true, release: a.build === OLD ? 'f'.repeat(40) : SHA })
    if (path === STATIC) return file('text/javascript', a.cacheControl ?? STATIC_CACHE_CONTROL, a.status)
    if (TEXT_ROUTES.includes(path)) return file('text/plain', a.cacheControl ?? PAGE_CACHE_CONTROL, a.status)
    if (path === SHARE_PICTURE) return file('image/png', a.cacheControl ?? PAGE_CACHE_CONTROL, a.status)
    return page(a)
  }
  const result = checkLivePages({
    site: SITE,
    sha: SHA,
    buildId: NEW,
    rounds,
    settled,
    intervalMs: 7,
    fetchFn,
    sleep: async (ms: number) => void sleeps.push(ms),
    log: (line: string) => void lines.push(line),
  })
  return { result, lines, sleeps, urls }
}

describe('the check after a deploy', () => {
  it('passes when every read is of the new build, and reads /healthz, every page, text route and a static file each round', async () => {
    const { result, lines, sleeps, urls } = await run(() => ({}))
    await expect(result).resolves.toBeUndefined()
    expect(urls).toHaveLength(6 * (3 + PAGES.length + TEXT_ROUTES.length))
    expect(urls.filter((u) => u === `${SITE}${SHARE_PICTURE}`)).toHaveLength(6)
    expect(urls.filter((u) => u === `${SITE}${STATIC}`)).toHaveLength(6)
    expect(urls.filter((u) => u === `${SITE}/sitemap.xml`)).toHaveLength(6)
    expect(urls.every((u) => !u.includes('?'))).toBe(true)
    expect(sleeps).toEqual([7, 7, 7, 7, 7])
    expect(lines.at(-1)).toContain('0 wrong answers before')
  })

  it('passes when the build before answers only in the first rounds, and logs each of those answers', async () => {
    const { result, lines } = await run((round, path) => (round <= 3 && path === '/en' ? { build: OLD } : {}))
    await expect(result).resolves.toBeUndefined()
    expect(lines.filter((l) => l.includes(`/en is the page of build ${OLD}`))).toHaveLength(3)
  })

  it('fails when the build before still answers a plain read at the end, the alternation seen after v0.9.1', async () => {
    const { result } = await run((round, path) => (round === 5 && path === '/id/pricing' ? { build: OLD } : {}))
    await expect(result).rejects.toThrow(`round 5: /id/pricing is the page of build ${OLD}`)
  })

  it('fails when /healthz names an older commit at the end', async () => {
    const { result } = await run((round, path) => (round === 6 && path === '/healthz' ? { build: OLD } : {}))
    await expect(result).rejects.toThrow('round 6: /healthz answered')
  })

  it('takes a failed request or an error answer in the first rounds, and fails on one at the end', async () => {
    const early = await run((round, path) => (round === 1 ? (path === '/en' ? { fail: true } : { status: 404 }) : {}))
    await expect(early.result).resolves.toBeUndefined()
    expect(early.lines.some((l) => l.includes('/en failed: fetch failed (ECONNRESET)'))).toBe(true)
    const late = await run((round, path) => (round === 6 && path === '/id' ? { status: 503 } : {}))
    await expect(late.result).rejects.toThrow('round 6: /id answered 503')
  })

  it('fails at once on a page a Cloudflare cache answered', async () => {
    const { result, urls } = await run((round, path) => (round === 1 && path === '/id' ? { cfCache: 'HIT' } : {}))
    await expect(result).rejects.toThrow('/id was answered by a Cloudflare cache: cf-cache-status: HIT')
    expect(urls).toHaveLength(3)
  })

  it('fails when a page at the end leaves with a shared-cache lifetime, as OpenNext sets it', async () => {
    const { result } = await run(() => ({ cacheControl: 's-maxage=31536000, stale-while-revalidate=2592000' }))
    await expect(result).rejects.toThrow('lacks the page cache rule: cache-control: s-maxage=31536000')
  })

  it.each(TEXT_ROUTES)('fails when %s at the end leaves with a year-long shared-cache lifetime', async (route) => {
    const { result } = await run((round, path) =>
      round === 6 && path === route ? { cacheControl: 'public, s-maxage=31536000, stale-while-revalidate=2592000' } : {},
    )
    await expect(result).rejects.toThrow(`round 6: ${route} lacks the page cache rule: cache-control: public, s-maxage=31536000`)
  })

  it('fails when the share picture at the end leaves with a year and immutable, though its name is not hashed', async () => {
    const year = 'public, immutable, no-transform, max-age=31536000'
    const { result } = await run((round, path) => (round === 6 && path === SHARE_PICTURE ? { cacheControl: year } : {}))
    await expect(result).rejects.toThrow(`round 6: ${SHARE_PICTURE} lacks the page cache rule: cache-control: ${year}`)
  })

  it('reads a share picture the site has', async () => {
    const { CARDS } = await import('@/lib/og-card')
    expect(CARDS.map(({ file }: { file: string }) => `/og/${file}`)).toContain(SHARE_PICTURE)
  })

  it('fails when the /_next/static file of /en at the end leaves with max-age=0, the assets default', async () => {
    const { result } = await run((round, path) => (round === 6 && path === STATIC ? { cacheControl: PAGE_CACHE_CONTROL } : {}))
    await expect(result).rejects.toThrow(`round 6: ${STATIC} lacks the static cache rule: cache-control: ${PAGE_CACHE_CONTROL}`)
  })

  it('fails when /en at the end names no /_next/static file to read', async () => {
    const { result } = await run((round, path) => (round === 6 && path === '/en' ? { status: 500 } : {}))
    await expect(result).rejects.toThrow('round 6: /en names no /_next/static file')
  })

  it('reads for about three minutes and judges the last rounds, and wants the rule the Worker sets', () => {
    expect(ROUNDS * INTERVAL_MS).toBeGreaterThanOrEqual(170_000)
    expect(ROUNDS * INTERVAL_MS).toBeLessThanOrEqual(200_000)
    expect(SETTLED).toBeGreaterThanOrEqual(3)
    expect(SETTLED).toBeLessThan(ROUNDS / 2)
    expect(PAGE_CACHE_RULE.test(PAGE_CACHE_CONTROL)).toBe(true)
    expect(STATIC_CACHE_RULE.test(STATIC_CACHE_CONTROL)).toBe(true)
  })

  it('finds the build id as Next writes it after the doctype: 24 characters at most, "-" as "_"', () => {
    // As in .next/server/app/en.html of a local build on 2026-12-24, whose .next/BUILD_ID was 3q-BsuUMr7XO4PCDc9eRw.
    expect(pageStart('3q-BsuUMr7XO4PCDc9eRw')).toBe('<!DOCTYPE html><!--3q_BsuUMr7XO4PCDc9eRw-->')
    expect(pageStart('a-b'.repeat(10))).toBe(`<!DOCTYPE html><!--${'a_b'.repeat(8)}-->`)
  })

  it('refuses arguments it cannot use', () => {
    const script = join(process.cwd(), 'scripts/check-live-pages.mjs')
    for (const args of [[], ['http://site.invalid', SHA, NEW], [SITE, 'abc', NEW], [SITE, SHA, 'a b']]) {
      expect(spawnSync(process.execPath, [script, ...args]).status, args.join(' ')).toBe(2)
    }
  })

  it('runs in the Deploy workflow after the deploy, on the live site, with this commit and this build', () => {
    expect(WORKFLOW).toContain(
      'run: node scripts/check-live-pages.mjs https://trady.efolusi.com "$GITHUB_SHA" "$(cat .next/BUILD_ID)"',
    )
    expect(WORKFLOW.indexOf('check-live-pages.mjs https')).toBeGreaterThan(WORKFLOW.indexOf('opennextjs-cloudflare deploy'))
  })

  it('has a time limit in the workflow: room for every round, but no hour-long wait on reads that hang', () => {
    const limit = /- name: Check that the pages are of this build\n\s+timeout-minutes: (\d+)\n/.exec(WORKFLOW)?.[1]
    expect(limit, 'timeout-minutes on the check step').toBeDefined()
    const minutes = Number(limit)
    // The rounds alone take ROUNDS - 1 waits; reads of every page each round come on top.
    expect(minutes).toBeGreaterThanOrEqual(3 * Math.ceil(((ROUNDS - 1) * INTERVAL_MS) / 60000))
    expect(minutes).toBeLessThanOrEqual(10)
  })
})

describe('the pages the check reads', () => {
  it('are every page of the site, in both languages', async () => {
    const { LOCALES, PAGES: SITE_PAGES } = await import('@/lib/i18n')
    expect([...PAGES].sort()).toEqual(SITE_PAGES.flatMap((path) => LOCALES.map((locale) => `/${locale}${path}`)).sort())
  })

  it('hold every text route of src/app: the *.txt route folders, sitemap, robots and manifest', () => {
    const app = join(process.cwd(), 'src/app')
    const special: Record<string, string> = {
      'sitemap.ts': '/sitemap.xml',
      'robots.ts': '/robots.txt',
      'manifest.ts': '/manifest.webmanifest',
    }
    const routes = readdirSync(app).flatMap((name) => (name.endsWith('.txt') ? [`/${name}`] : special[name] ?? []))
    expect([...TEXT_ROUTES].sort()).toEqual(routes.sort())
  })
})
