import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { COMMAND_ROWS } from '@/content/docs'
import { BRAND_BOX } from '@/components/brand-mark-path'
import { LATEST_RELEASE, LICENSE_URL, REPO_URL } from '@/lib/cli-facts'
import { dictionaries, LOCALES, type Locale } from '@/lib/i18n'
import { ORGANIZATION_ID, PAGE_UPDATED } from '@/lib/search'

/**
 * Search and AI visibility (the plan of 2026-12-24, ten parts): titles and descriptions, JSON-LD in the served
 * HTML, direct answers, llms.txt, the sitemap (pages.test.tsx), robots, language links, the favicon set and
 * the share picture. Speed is the Lighthouse gate of the walk.
 */
vi.mock('next/navigation', () => ({ usePathname: () => '/en' }))

const ROUTES = {
  '': { en: () => import('@/app/en/page'), id: () => import('@/app/id/page') },
  '/pricing': { en: () => import('@/app/en/pricing/page'), id: () => import('@/app/id/pricing/page') },
  '/compare': { en: () => import('@/app/en/compare/page'), id: () => import('@/app/id/compare/page') },
  '/docs': { en: () => import('@/app/en/docs/page'), id: () => import('@/app/id/docs/page') },
  '/download': { en: () => import('@/app/en/download/page'), id: () => import('@/app/id/download/page') },
  '/privacy': { en: () => import('@/app/en/privacy/page'), id: () => import('@/app/id/privacy/page') },
  '/terms': { en: () => import('@/app/en/terms/page'), id: () => import('@/app/id/terms/page') },
} as const
type Path = keyof typeof ROUTES

async function page(path: Path, locale: Locale) {
  const mod = await ROUTES[path][locale]()
  const html = renderToStaticMarkup(<mod.default />)
  const records = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => {
    const value = JSON.parse(m[1] ?? 'null') as unknown
    return Array.isArray(value) ? value : [value]
  }) as Array<Record<string, unknown>>
  return { metadata: mod.metadata, html, records }
}

const fullTitle = (title: unknown) =>
  typeof title === 'string' ? `${title} · Trady` : ((title as { absolute: string }).absolute ?? '')

describe('titles and descriptions', () => {
  it.each(LOCALES)('name the product and what each page answers, in about 60 characters, in %s', async (locale) => {
    for (const path of ['', '/pricing', '/compare', '/docs', '/download'] as const) {
      const { metadata } = await page(path, locale)
      const title = fullTitle(metadata.title)
      expect(title, path).toContain('Trady')
      expect(title.length, title).toBeLessThanOrEqual(62)
      // A title of one word and the name says nothing ("Pricing · Trady").
      expect(title.split(/\s+/).length, title).toBeGreaterThanOrEqual(4)
    }
  })

  it.each(LOCALES)('describe each page in 110 to 160 characters, in %s', (locale) => {
    const meta = dictionaries[locale].meta
    for (const path of ['', '/pricing', '/compare', '/docs', '/download'] as const) {
      const length = meta[path].description.length
      expect(length, `${path}: ${meta[path].description}`).toBeGreaterThanOrEqual(110)
      expect(length, `${path}: ${meta[path].description}`).toBeLessThanOrEqual(160)
    }
  })
})

describe('JSON-LD in the served page', () => {
  it.each(LOCALES)('describes the publisher, the site and the program on the home page, in %s', async (locale) => {
    const { records } = await page('', locale)
    const byType = Object.fromEntries(records.map((r) => [r['@type'], r]))
    expect(Object.keys(byType).sort()).toEqual(['HowTo', 'Organization', 'SoftwareApplication', 'WebSite'])
    for (const r of records) expect(r['@context']).toBe('https://schema.org')
    expect(byType.Organization).toMatchObject({ '@id': ORGANIZATION_ID, name: 'PT Efolusi Dunia Teknologi', url: 'https://efolusi.com' })
    expect(byType.WebSite).toMatchObject({ name: 'Trady', url: 'https://trady.efolusi.com', publisher: { '@id': ORGANIZATION_ID } })
    expect(byType.SoftwareApplication).toMatchObject({
      name: 'Trady',
      applicationCategory: 'MultimediaApplication',
      operatingSystem: 'macOS, Linux, Windows',
      softwareVersion: LATEST_RELEASE.replace(/^v/, ''),
      offers: { '@type': 'Offer', price: '0' },
      license: LICENSE_URL,
      sameAs: [REPO_URL],
      publisher: { '@id': ORGANIZATION_ID },
      description: dictionaries[locale].meta[''].description,
    })
    expect((byType.HowTo?.step as unknown[]).length).toBe(4)
    // Only what the page shows: no rating, review, award or count of users.
    expect(JSON.stringify(records)).not.toMatch(/aggregateRating|review|award|userInteractionCount/i)
  })

  it.each(LOCALES)('gives every inner page its breadcrumb, and the docs an article with its date, in %s', async (locale) => {
    for (const path of ['/pricing', '/compare', '/docs', '/download', '/privacy', '/terms'] as const) {
      const { records } = await page(path, locale)
      const crumb = records.find((r) => r['@type'] === 'BreadcrumbList')
      const items = (crumb?.itemListElement ?? []) as Array<{ position: number; item: string; name: string }>
      expect(items.map((i) => i.item), path).toEqual([`https://trady.efolusi.com/${locale}`, `https://trady.efolusi.com/${locale}${path}`])
      expect(items[1]?.name, path).toBeTruthy()
    }
    const { records } = await page('/docs', locale)
    expect(records.find((r) => r['@type'] === 'TechArticle')).toMatchObject({ dateModified: PAGE_UPDATED['/docs'], inLanguage: locale })
  })

  it('escapes < so no value can close the script', async () => {
    const { jsonLd } = await import('@/lib/search')
    expect(jsonLd({ a: '</script><script>alert(1)</script>' })).not.toContain('<')
  })
})

describe('llms.txt and llms-full.txt', () => {
  it('state the facts, the version of the released command line, the docs, the source and a contact', async () => {
    const { GET } = await import('@/app/llms.txt/route')
    const text = await GET().text()
    expect(text).toContain(`Version: ${LATEST_RELEASE}.`)
    expect(text).toContain('Licence: AGPL-3.0')
    expect(text).toContain('Systems: macOS, Linux and Windows')
    expect(text).toContain('hi@efolusi.com')
    for (const path of ['/en/docs', '/en/download', '/llms-full.txt']) expect(text).toContain(`https://trady.efolusi.com${path}`)
    expect(text).toContain(`[Source](${REPO_URL})`)
  })

  it('carry the docs page in full: every command and every question of the home page', async () => {
    const { GET } = await import('@/app/llms-full.txt/route')
    const text = await GET().text()
    for (const [, usage] of COMMAND_ROWS.flat()) expect(text).toContain(`\`${usage}\``)
    expect(text).toContain('### What is Trady?')
    expect(text).toContain(`Version ${LATEST_RELEASE}`)
  })
})

describe('robots.txt', () => {
  it('opens the whole production site to every crawler and names the sitemap', async () => {
    const { default: robots } = await import('@/app/robots')
    const rules = robots()
    expect(rules.rules).toEqual({ userAgent: '*', allow: '/', disallow: '/_global-error' })
    expect(rules.sitemap).toBe('https://trady.efolusi.com/sitemap.xml')
  })
})

describe('the favicon set, from the logo with box', () => {
  const app = (f: string) => join(process.cwd(), 'src/app', f)
  const pub = (f: string) => join(process.cwd(), 'public', f)
  const png = (path: string) => {
    const b = readFileSync(path)
    return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), colourType: b.readUInt8(25) }
  }

  it('has favicon.ico with 16, 32 and 48', () => {
    const ico = readFileSync(app('favicon.ico'))
    expect(ico.readUInt16LE(2)).toBe(1)
    const count = ico.readUInt16LE(4)
    const sizes = Array.from({ length: count }, (_, i) => ico.readUInt8(6 + 16 * i) || 256)
    expect(sizes).toEqual([16, 32, 48])
  })

  it('has icon.svg: the caption-yellow box, corners of 24%, the ink mark at 70%', () => {
    const svg = readFileSync(app('icon.svg'), 'utf8')
    expect(svg).toContain(`<rect width="64" height="64" rx="${BRAND_BOX.radius}" fill="${BRAND_BOX.fill}"/>`)
    expect(svg).toContain(`transform="translate(9.6 9.6) scale(0.7)" fill="${BRAND_BOX.ink}"`)
  })

  it('has a 180 apple touch icon with no transparent corners, and 192, 512 and a maskable 512 in the manifest', async () => {
    const apple = png(app('apple-icon.png'))
    expect([apple.width, apple.height]).toEqual([180, 180])
    // Colour type 2 is RGB with no alpha channel; 6 is RGBA. A square from ffmpeg is RGB or RGBA with full alpha.
    expect([2, 6]).toContain(apple.colourType)
    for (const [file, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['icon-maskable-512.png', 512]] as const) {
      expect(existsSync(pub(file)), file).toBe(true)
      expect(png(pub(file)).width, file).toBe(size)
    }
    const { default: manifest } = await import('@/app/manifest')
    const icons = manifest().icons ?? []
    expect(icons.map((i) => i.purpose)).toEqual(['any', 'any', 'maskable', 'any'])
    // Each address carries a version, so a browser fetches the new icon.
    for (const icon of icons) expect(icon.src).toMatch(/\?v=\d{4}-\d\d-\d\d$/)
  })

  it('puts the logo with box on the share picture of each language', () => {
    const card = readFileSync(join(process.cwd(), 'src/lib/og-card.tsx'), 'utf8')
    expect(card).toContain('fill={BRAND_BOX.fill}')
    expect(card).toContain('fill={BRAND_BOX.ink}')
    for (const locale of LOCALES) expect(dictionaries[locale].meta.card.line).toBeTruthy()
  })
})
