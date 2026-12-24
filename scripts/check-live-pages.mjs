#!/usr/bin/env node
// The check after a deploy (.github/workflows/deploy.yml): the plain addresses of the site answer with the build
// that was just deployed, and keep doing so.
//
//   node scripts/check-live-pages.mjs <site> <commit> <build id>
//
// <build id> is .next/BUILD_ID of the build that was deployed. Next writes it into every page as the comment
// right after the doctype, its first 24 characters with "-" as "_" (`escapeBuildId` in next's
// output-export-prefetch-encoding.js), so a page tells which build answered it. A new
// deployment takes a while to reach every Cloudflare location, and until then a request may still be answered by
// the version before, also at 100% of traffic (developers.cloudflare.com/workers/versions-and-deployments/version-skew/).
// Seen after v0.9.1: one /healthz named the new commit while plain reads of /en still came from the build before.
// So the check reads /healthz and every page ROUNDS times, INTERVAL_MS apart (about 3 minutes), without a query
// string, and logs every wrong answer. An old page, an error or a failed request in the first rounds is the
// deployment still on its way. Any wrong answer in the last SETTLED rounds fails the check: the old build is still
// served at the end. A page a Cloudflare cache answered fails at once, and every page and text route must carry the
// cache rule of src/lib/page-cache.ts, and so must the share picture /og/en.png. The first /_next/static file the
// page /en names must carry the year-long rule of public/_headers: a file a browser asks for again on every visit
// is a slow site, not a broken one, but it is caught here too.
import { pathToFileURL } from 'node:url'

/** Every page of the site in both languages; src/__tests__/live-pages-check.test.ts holds it to the site's own list. */
export const PAGES = [
  '/en', '/id', '/en/pricing', '/id/pricing', '/en/compare', '/id/compare', '/en/docs', '/id/docs',
  '/en/download', '/id/download', '/en/privacy', '/id/privacy', '/en/terms', '/id/terms',
]
/** The text routes the site writes; each must leave with the page cache rule. */
export const TEXT_ROUTES = ['/llms.txt', '/llms-full.txt', '/sitemap.xml', '/robots.txt', '/manifest.webmanifest']
/** A share picture: its name stays the same when it changes, so it leaves with the page cache rule too. */
export const SHARE_PICTURE = '/og/en.png'
export const PAGE_CACHE_RULE = /^public, max-age=0, must-revalidate$/i
export const STATIC_CACHE_RULE = /^public, max-age=31536000, immutable$/i
/** A file under /_next/static that a page names: its name is its content. */
const STATIC_FILE = /\/_next\/static\/[\w./-]+\.(?:js|css)/
/** Cf-Cache-Status values that mean a Cloudflare cache answered instead of the Worker. */
export const CACHED = ['HIT', 'STALE', 'UPDATING', 'REVALIDATED']
/** 20 rounds, 9 s apart: about 3 minutes. */
export const ROUNDS = 20
export const INTERVAL_MS = 9000
/** The last rounds, in which every answer must be of the deployed build. */
export const SETTLED = 5
const REQUEST_TIMEOUT_MS = 20000

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** The start of a page of build `buildId`, as Next writes it. */
export const pageStart = (buildId) => `<!DOCTYPE html><!--${buildId.slice(0, 24).replace(/-/g, '_')}-->`

class CachedError extends Error {}

/** What is wrong with one answer, as a phrase that follows the path ('' when nothing is), and its body. */
async function judge(fetchFn, site, path, sha, buildId) {
  const result = await read(fetchFn, site, path, sha, buildId)
  return typeof result === 'string' ? { problem: result, body: '' } : result
}

async function read(fetchFn, site, path, sha, buildId) {
  let response
  let body
  try {
    response = await fetchFn(`${site}${path}`, { redirect: 'manual', signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
    body = await response.text()
  } catch (error) {
    const cause = error?.cause?.code ?? error?.cause?.message
    return `failed: ${error?.message ?? error}${cause ? ` (${cause})` : ''}`
  }
  if (path === '/healthz') {
    if (!response.ok) return `answered ${response.status}`
    return body.includes(`"release":"${sha}"`) ? '' : `answered ${body.slice(0, 120)}`
  }
  const rule = response.headers.get('cache-control') ?? ''
  if (path.startsWith('/_next/static/')) {
    if (response.status !== 200) return `answered ${response.status}`
    return STATIC_CACHE_RULE.test(rule) ? '' : `lacks the static cache rule: cache-control: ${rule}`
  }
  const cached = (response.headers.get('cf-cache-status') ?? '').toUpperCase()
  if (CACHED.includes(cached)) throw new CachedError(`${path} was answered by a Cloudflare cache: cf-cache-status: ${cached}`)
  if (response.status !== 200) return `answered ${response.status}`
  if (TEXT_ROUTES.includes(path) || path === SHARE_PICTURE) {
    return PAGE_CACHE_RULE.test(rule) ? '' : `lacks the page cache rule: cache-control: ${rule}`
  }
  if (!body.startsWith(pageStart(buildId))) {
    const other = /^<!DOCTYPE html><!--([\w-]+)-->/i.exec(body)?.[1]
    return other ? `is the page of build ${other}` : 'carries no build id'
  }
  if (!PAGE_CACHE_RULE.test(rule)) return `lacks the page cache rule: cache-control: ${rule}`
  return { problem: '', body }
}

/**
 * Checks that `site` serves the build `buildId` of commit `sha`. Throws an Error that names every wrong answer of
 * the last SETTLED rounds, or the first page a Cloudflare cache answered.
 * @param {{ site: string, sha: string, buildId: string, rounds?: number, settled?: number, intervalMs?: number,
 *   fetchFn?: typeof fetch, sleep?: (ms: number) => Promise<unknown>, log?: (line: string) => void }} options
 */
export async function checkLivePages({
  site,
  sha,
  buildId,
  rounds = ROUNDS,
  settled = SETTLED,
  intervalMs = INTERVAL_MS,
  fetchFn = fetch,
  sleep = wait,
  log = console.log,
}) {
  const late = []
  let early = 0
  for (let round = 1; round <= rounds; round++) {
    let staticFile = ''
    const note = (path, problem) => {
      log(`round ${round} of ${rounds}: ${path} ${problem}`)
      if (round > rounds - settled) late.push(`round ${round}: ${path} ${problem}`)
      else early++
    }
    for (const path of ['/healthz', ...PAGES, ...TEXT_ROUTES, SHARE_PICTURE]) {
      const { problem, body } = await judge(fetchFn, site, path, sha, buildId)
      if (path === PAGES[0]) staticFile = STATIC_FILE.exec(body)?.[0] ?? ''
      if (problem) note(path, problem)
    }
    if (staticFile) {
      const { problem } = await judge(fetchFn, site, staticFile, sha, buildId)
      if (problem) note(staticFile, problem)
    } else note(PAGES[0], 'names no /_next/static file')
    if (round < rounds) await sleep(intervalMs)
  }
  if (late.length > 0) {
    throw new Error(`wrong answers in the last ${settled} of ${rounds} rounds:\n${late.join('\n')}`)
  }
  log(`every page is of build ${buildId} (${sha}) in the last ${settled} of ${rounds} rounds; ${early} wrong answers before`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [site, sha, buildId] = process.argv.slice(2)
  if (!/^https:\/\/[^/]+$/.test(site ?? '') || !/^[0-9a-f]{40}$/.test(sha ?? '') || !/^[\w-]+$/.test(buildId ?? '')) {
    console.error('usage: node scripts/check-live-pages.mjs <https://host> <40-character commit> <build id>')
    process.exit(2)
  }
  checkLivePages({ site, sha, buildId }).catch((error) => {
    console.error(error.message)
    process.exit(1)
  })
}
