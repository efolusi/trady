import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import config, { CONTENT_SECURITY_POLICY, releaseOf } from '../../next.config'

/**
 * The routes the site has and the ones it no longer has.
 *
 * The old pricing page sold a hosted plan that did not exist. The pricing page now
 * is a page of each language with no price: the free command line and the paid
 * plan as "Coming soon" (visitor-words.test.tsx holds it to that). It answers
 * at its own address, so no redirect sends it to the landing page any more.
 */
const ROOT = process.cwd()

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? [path, ...walk(path)] : [path]
  })
}

describe('redirects', async () => {
  const redirects = await (config.redirects?.() ?? [])
  const find = (source: string) => redirects.find((r) => r.source === source)

  it.each(['/pricing', '/en/pricing', '/id/pricing'])('does not redirect %s: the pricing page answers it', (source) => {
    expect(find(source)).toBeUndefined()
  })

  it('keeps the old unprefixed legal addresses working', () => {
    expect(find('/terms')).toMatchObject({ destination: '/en/terms', permanent: false })
    expect(find('/privacy')).toMatchObject({ destination: '/en/privacy', permanent: false })
  })

  it('redirects nothing to a host outside the site', () => {
    for (const r of redirects) expect(r.destination, r.source).toMatch(/^\//)
  })
})

describe('pages', () => {
  const files = walk(join(ROOT, 'src/app'))

  it('has no sign-in page and no app route left in the tree', () => {
    expect(files.filter((f) => /signin|\/projects|\/clips|\/usage|\/editor|\/social/.test(f))).toEqual([])
  })

  it('has a root layout and a landing page for each language, and none above them', () => {
    for (const language of ['en', 'id']) {
      for (const file of ['layout.tsx', 'page.tsx', 'pricing/page.tsx', 'privacy/page.tsx', 'terms/page.tsx', 'error.tsx']) {
        expect(existsSync(join(ROOT, 'src/app', language, file)), `${language}/${file}`).toBe(true)
      }
    }
    expect(existsSync(join(ROOT, 'src/app/layout.tsx'))).toBe(false)
    expect(existsSync(join(ROOT, 'src/app/page.tsx'))).toBe(false)
  })

  it('reads nothing from the request in any page or layout, so every page is prerendered', () => {
    const source = walk(join(ROOT, 'src'))
      .filter((f) => /\.(ts|tsx)$/.test(f) && !f.includes('__tests__') && !f.endsWith('middleware.ts'))
      .map((f) => [f, readFileSync(f, 'utf8')] as const)
    for (const [file, text] of source) {
      expect(text, file).not.toMatch(/from 'next\/headers'|searchParams|x-locale|x-nonce/)
    }
  })

  it('has no client, wire contract or session reader of the retired hosted API left in the tree', () => {
    for (const path of ['src/lib/api', 'src/lib/contracts', 'src/lib/session-cookie.ts', 'src/lib/open-graph.ts']) {
      expect(existsSync(join(ROOT, path)), path).toBe(false)
    }
  })

  it('names no retired host or API setting in the source, the config, the README or the workflows', () => {
    const files = [
      ...walk(join(ROOT, 'src')).filter((f) => /\.(ts|tsx|css|json)$/.test(f) && !f.includes('__tests__')),
      ...walk(join(ROOT, '.github')).filter((f) => statSync(f).isFile()),
      ...['next.config.ts', 'open-next.config.ts', 'vitest.config.ts', 'wrangler.jsonc', 'README.md'].map((f) =>
        join(ROOT, f),
      ),
    ]
    // The two API hosts and the two app hosts the site used to talk to or send people to, their dev twins, and the
    // variables that pointed at them. my.efolusi.com is checked in the copy (landing-text.test.tsx).
    const retired = [
      'trady-api.efolusi.com',
      'dev-trady-api.efolusi.com',
      'app.trady.efolusi.com',
      'dev-app.trady.efolusi.com',
      'dev-trady.efolusi.com',
      'NEXT_PUBLIC_API_ORIGIN',
      'NEXT_PUBLIC_API_TOKEN',
      'TRADY_INTERNAL_API_ORIGIN',
    ]
    expect(files.length).toBeGreaterThan(40)
    for (const file of files) {
      const text = readFileSync(file, 'utf8')
      for (const word of retired) expect(text, `${file}: ${word}`).not.toContain(word)
    }
  })

  it('has the 404 as a whole document, and turns on the option it needs', () => {
    expect(existsSync(join(ROOT, 'src/app/global-not-found.tsx'))).toBe(true)
    expect(config.experimental).toMatchObject({ globalNotFound: true })
  })
})

describe('the domain binding', () => {
  // wrangler.jsonc has comments; they are whole lines, so dropping those lines leaves JSON.
  const wrangler = JSON.parse(
    readFileSync(join(ROOT, 'wrangler.jsonc'), 'utf8')
      .split('\n')
      .filter((line) => !line.trim().startsWith('//'))
      .join('\n'),
  ) as { name: string; routes: unknown[]; workers_dev: boolean; preview_urls: boolean }

  it('is the one custom domain, where the deploy makes the DNS record, as the other product sites have it', () => {
    expect(wrangler.routes).toEqual([{ pattern: 'trady.efolusi.com', custom_domain: true }])
  })

  it('serves nothing on a workers.dev address or a preview address', () => {
    expect(wrangler.name).toBe('trady')
    expect(wrangler.workers_dev).toBe(false)
    expect(wrangler.preview_urls).toBe(false)
  })
})

describe('headers', () => {
  it('sends the same security headers on every path', async () => {
    const rules = (await config.headers?.()) ?? []
    expect(rules).toHaveLength(1)
    expect(rules[0]?.source).toBe('/:path*')
    const keys = (rules[0]?.headers ?? []).map((h) => h.key)
    for (const key of [
      'Content-Security-Policy',
      'X-Content-Type-Options',
      'X-Frame-Options',
      'Referrer-Policy',
      'Permissions-Policy',
      'Strict-Transport-Security',
    ]) {
      expect(keys).toContain(key)
    }
  })

  it('asks for HTTPS for a year on the domain and its subdomains, without the preload list', async () => {
    // preload is a commitment that is slow to undo, so the header leaves it out; a year is the HSTS norm.
    const rules = (await config.headers?.()) ?? []
    const hsts = (rules[0]?.headers ?? []).filter((h) => h.key === 'Strict-Transport-Security')
    expect(hsts.map((h) => h.value)).toEqual(['max-age=31536000; includeSubDomains'])
    // One place sends it: the static-asset rules and the Worker add no second copy.
    for (const file of ['public/_headers', 'worker.ts', 'src/lib/page-cache.ts']) {
      expect(readFileSync(join(ROOT, file), 'utf8'), file).not.toMatch(/strict-transport-security/i)
    }
  })

  it('closes everything the site does not use', () => {
    const directives = Object.fromEntries(
      CONTENT_SECURITY_POLICY.split('; ').map((d) => [d.split(' ')[0], d.split(' ').slice(1).join(' ')]),
    )
    expect(directives['default-src']).toBe("'self'")
    expect(directives['frame-ancestors']).toBe("'none'")
    expect(directives['object-src']).toBe("'none'")
    expect(directives['base-uri']).toBe("'self'")
    expect(directives['form-action']).toBe("'self'")
    // Scripts: itself, the inline scripts of a prerendered page, and the analytics beacon, nothing else.
    expect(directives['script-src']).toBe("'self' 'unsafe-inline' https://static.cloudflareinsights.com")
    expect(CONTENT_SECURITY_POLICY).not.toContain('unsafe-eval')
    // 'unsafe-inline' above also allows an inline event-handler attribute unless this says otherwise.
    expect(directives['script-src-attr']).toBe("'none'")
    // The site has no API: the page talks to itself and to the analytics host only.
    expect(directives['connect-src']).toBe("'self' https://cloudflareinsights.com")
    expect(CONTENT_SECURITY_POLICY).not.toMatch(/trady-api|https:(?!\/\/)|\*/)
  })

  it('loads styles, fonts and images from the site alone, with nothing inline and no data: address', () => {
    const directives = Object.fromEntries(
      CONTENT_SECURITY_POLICY.split('; ').map((d) => [d.split(' ')[0], d.split(' ').slice(1).join(' ')]),
    )
    expect(directives['style-src']).toBe("'self'")
    expect(directives['font-src']).toBe("'self'")
    expect(directives['img-src']).toBe("'self'")
    expect(CONTENT_SECURITY_POLICY).not.toContain('data:')
  })
})

describe('the release marker /healthz reports', () => {
  it('is the full commit of a GitHub Actions build', () => {
    const sha = '3f6cfb1a2b3c4d5e6f708192a3b4c5d6e7f80910'
    expect(releaseOf(sha)).toBe(sha)
  })

  it.each([
    ['unset', undefined],
    ['empty', ''],
    ['a short commit', '3f6cfb1'],
    ['upper case', '3F6CFB1A2B3C4D5E6F708192A3B4C5D6E7F80910'],
    ['a branch name', 'refs/heads/main'],
    ['a commit with a newline after it', '3f6cfb1a2b3c4d5e6f708192a3b4c5d6e7f80910\n'],
  ])('is dev when GITHUB_SHA is %s', (_name, value) => {
    expect(releaseOf(value)).toBe('dev')
  })

  it('is inlined into the build, because a Worker has no process environment of its own', () => {
    expect(config.env).toHaveProperty('RELEASE_SHA')
  })
})

describe('the install', () => {
  const workspace = readFileSync(join(ROOT, 'pnpm-workspace.yaml'), 'utf8')

  it('takes a package release only after it is 14 days old', () => {
    // pnpm counts minutes: 14 days is 20160. A release pulled within days of a hijack never reaches the install.
    expect(workspace).toMatch(/^minimumReleaseAge: 20160$/m)
  })

  it('excludes only our own packages from that wait', () => {
    const excluded = /^minimumReleaseAgeExclude:\n((?: {2}- .+\n)+)/m.exec(workspace)?.[1] ?? ''
    const names = excluded.trim().split('\n').map((l) => l.replace(/^\s*- '?|'?$/g, ''))
    expect(names.length).toBeGreaterThan(0)
    for (const name of names) expect(name).toMatch(/^@efolusi\//)
  })
})
