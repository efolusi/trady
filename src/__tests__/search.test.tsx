import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { COMMAND_ROWS } from '@/content/docs'
import { BRAND_BOX, BRAND_INK } from '@/components/brand-mark-path'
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
  const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(
    (m) => JSON.parse(m[1] ?? 'null') as { '@context': string; '@graph': Array<Record<string, unknown>> },
  )
  const records = scripts.flatMap((s) => s['@graph'])
  return { metadata: mod.metadata, html, records, scripts }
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
  it.each(LOCALES)('describes the publisher, the site and the program on the home page, in one graph, in %s', async (locale) => {
    const { records, scripts } = await page('', locale)
    // The shape of the shared search JSON-LD note: one script, one @graph, the company by its @id.
    expect(scripts).toHaveLength(1)
    expect(scripts[0]?.['@context']).toBe('https://schema.org')
    const byType = Object.fromEntries(records.map((r) => [r['@type'], r]))
    expect(Object.keys(byType).sort()).toEqual(['Organization', 'SoftwareApplication', 'WebSite'])
    expect(byType.Organization).toEqual({
      '@type': 'Organization',
      '@id': ORGANIZATION_ID,
      name: 'Efolusi',
      legalName: 'PT Efolusi Dunia Teknologi',
      url: 'https://efolusi.com',
    })
    expect(byType.WebSite).toMatchObject({
      '@id': 'https://trady.efolusi.com/#website',
      name: 'Trady',
      url: 'https://trady.efolusi.com',
      inLanguage: ['en', 'id'],
      publisher: { '@id': ORGANIZATION_ID },
    })
    expect(byType.SoftwareApplication).toMatchObject({
      '@id': 'https://trady.efolusi.com/#software',
      name: 'Trady',
      url: 'https://trady.efolusi.com',
      applicationCategory: 'MultimediaApplication',
      operatingSystem: 'macOS, Linux, Windows',
      softwareVersion: LATEST_RELEASE.replace(/^v/, ''),
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'IDR' },
      license: LICENSE_URL,
      sameAs: [REPO_URL],
      // The command line is made and published by its author; the company publishes the site (WebSite above).
      publisher: { '@type': 'Person', name: 'Sugeng Agung Suganda' },
      author: { '@type': 'Person', name: 'Sugeng Agung Suganda' },
      copyrightHolder: { '@type': 'Person', name: 'Sugeng Agung Suganda' },
      description: dictionaries[locale].meta[''].description,
    })
    // Only what the page shows: no rating, review, award or count of users; no HowTo or FAQPage (the note leaves them out).
    expect(JSON.stringify(records)).not.toMatch(/aggregateRating|review|award|userInteractionCount|HowTo|FAQPage/i)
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
    expect(records.find((r) => r['@type'] === 'TechArticle')).toMatchObject({
      dateModified: PAGE_UPDATED['/docs'],
      inLanguage: locale,
      url: `https://trady.efolusi.com/${locale}/docs`,
      about: { '@id': 'https://trady.efolusi.com/#software' },
      isPartOf: { '@id': 'https://trady.efolusi.com/#website' },
      publisher: { '@id': ORGANIZATION_ID },
    })
  })

  it('escapes < so no value can close the script', async () => {
    const { jsonLd } = await import('@/lib/search')
    expect(jsonLd([{ a: '</script><script>alert(1)</script>' }])).not.toContain('<')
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
    // The command line is its author's; the site and the paid plan are the company's.
    expect(text).toContain('Made and published by Sugeng Agung Suganda: the command line (AGPL-3.0). This site and the paid plan: PT Efolusi\n  Dunia Teknologi.')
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

describe('the logo files and the favicon set of efolusi/efolusi', () => {
  // brand/logos and brand/logos/favicons/trady at 2c55a3e, copied byte for byte: a change there is a change here.
  const FILES: Record<string, string> = {
    'brand/logos/trady-box-dark.svg': '806b94b3050fdfa6d1a7220de921d8ca987a2eebb4d28cc7841b60265cef3d09',
    'brand/logos/trady-box-light.svg': '806b94b3050fdfa6d1a7220de921d8ca987a2eebb4d28cc7841b60265cef3d09',
    'brand/logos/trady-dark.svg': 'd07edea596f3377c3654f0a6de1d6c6408c56e4abd681b43874654c07bf8233f',
    'brand/logos/trady-light.svg': '067a8274596f737bb0ab9fc5ec06a2d00c5ce99109e67bc245d9fcbd7546f7c5',
    'favicon.ico': '8ef1244295738257e6076e779fd3f52bf510474f7e79f4d0a971e19904de158f',
    'icon.svg': 'ca112795c1d70d94eac8eb99b46098ec40a6520dbf1c5d2be42443589346f208',
    'apple-touch-icon.png': '1eb9ed25b456da2fce32f44d61d1ad88a4098e2ca4ef8684028433b63350efe0',
    'icon-192.png': '5772785e3e7a81f0f5fb6b0ba0e87b24994f074c560f1112c10c374663a04c3e',
    'icon-512.png': '11ca0c1d88f72b03b48c4ac621d5d47ac9da788de37cfbded9a99cc6526f07d7',
    'icon-maskable-512.png': '45f6e2a2d3cf5e6637b487083dae4d1e63cfad9d1c67a6438040f1391e43cad7',
  }

  it.each(Object.entries(FILES))('serves %s as the brand repository holds it', (file, hash) => {
    const bytes = readFileSync(join(process.cwd(), 'public', file))
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(hash)
  })

  it('draws none of its own: no icon file in src/app, which Next would serve beside the copied set', () => {
    for (const name of ['favicon.ico', 'icon.svg', 'icon.png', 'apple-icon.png']) expect(existsSync(join(process.cwd(), 'src/app', name)), name).toBe(false)
  })

  it('links the set in the head of every page with its version, and the manifest icons too', async () => {
    const { siteMetadata, ICONS_VERSION } = await import('@/lib/metadata')
    const icons = siteMetadata('en').icons as { icon: Array<{ url: string; sizes?: string; type?: string }>; apple: string }
    expect(icons.icon).toEqual([
      { url: `/favicon.ico?v=${ICONS_VERSION}`, sizes: '32x32' },
      { url: `/icon.svg?v=${ICONS_VERSION}`, type: 'image/svg+xml' },
    ])
    expect(icons.apple).toBe(`/apple-touch-icon.png?v=${ICONS_VERSION}`)
    const { default: manifest } = await import('@/app/manifest')
    expect(manifest().icons).toEqual([
      { src: `/icon-192.png?v=${ICONS_VERSION}`, sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: `/icon-512.png?v=${ICONS_VERSION}`, sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: `/icon-maskable-512.png?v=${ICONS_VERSION}`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ])
  })

  it('draws the share picture from the same two paths as trady-box-light.svg', () => {
    const svg = readFileSync(join(process.cwd(), 'public/brand/logos/trady-box-light.svg'), 'utf8')
    expect(svg).toContain(`<path fill="${BRAND_BOX.fill}" d="${BRAND_BOX.path}"/>`)
    expect(svg).toContain(`<path fill="${BRAND_INK.fill}" d="${BRAND_INK.path}"/>`)
  })
})

describe('the share pictures', () => {
  it('are one per page and language, each carrying the page title', async () => {
    const { CARDS, cardTitle } = await import('@/lib/og-card')
    expect(CARDS).toHaveLength(14)
    const titles = CARDS.map(({ locale, path }) => cardTitle(locale, path))
    expect(new Set(titles).size).toBe(14)
    expect(cardTitle('en', '/pricing')).toBe(dictionaries.en.meta['/pricing'].title)
    const { generateStaticParams } = await import('@/app/og/[card]/route')
    expect(generateStaticParams().map((p) => p.card)).toContain('id-download.png')
  })
})
