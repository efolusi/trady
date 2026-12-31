import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { commandExists, commandProblems, USAGE } from '@/lib/__tests__/cli-source'
import { CHECKED_COMMIT } from '@/lib/cli-facts'
import { dictionaries, LOCALES, type Locale } from '@/lib/i18n'
import { LEGAL, PARTS } from '@/lib/legal'
import { LEGAL_VERSION } from '@/lib/legal-base-en.js'

/**
 * What each page says about itself, in the language it is in.
 *
 * The root layout names no address, no card and no title of its own that a page
 * could inherit by mistake: Next.js does not merge `openGraph` or `alternates`,
 * so a page that left them out would announce the landing page's address. Every
 * page names its own, and the card of its own language.
 */
vi.mock('@efolusi/meridian/base.css', () => ({}))
vi.mock('next/navigation', () => ({ usePathname: () => '/en' }))
vi.mock('@/components/BrandMark', () => ({ BrandMark: () => null }))

const PAGES = [
  { path: '', load: { en: () => import('../en/page'), id: () => import('../id/page') } },
  { path: '/privacy', load: { en: () => import('../en/privacy/page'), id: () => import('../id/privacy/page') } },
  { path: '/terms', load: { en: () => import('../en/terms/page'), id: () => import('../id/terms/page') } },
  { path: '/pricing', load: { en: () => import('../en/pricing/page'), id: () => import('../id/pricing/page') } },
  { path: '/compare', load: { en: () => import('../en/compare/page'), id: () => import('../id/compare/page') } },
  { path: '/docs', load: { en: () => import('../en/docs/page'), id: () => import('../id/docs/page') } },
  { path: '/download', load: { en: () => import('../en/download/page'), id: () => import('../id/download/page') } },
] as const

describe.each(PAGES)('the page at /<language>$path', ({ path, load }) => {
  it.each(LOCALES)('names its own address, language, card and alternate in %s', async (locale) => {
    const { metadata } = await load[locale]()
    const other: Locale = locale === 'en' ? 'id' : 'en'
    expect(metadata.alternates?.canonical).toBe(`/${locale}${path}`)
    expect(metadata.alternates?.languages).toEqual({
      en: `/en${path}`,
      id: `/id${path}`,
      'x-default': '/',
    })
    const og = metadata.openGraph as { url: string; locale: string; alternateLocale: string[]; images: Array<{ url: string }>; title: string }
    expect(og.url).toBe(`/${locale}${path}`)
    expect(og.locale).toBe(locale === 'id' ? 'id_ID' : 'en_US')
    expect(og.alternateLocale).toEqual([other === 'id' ? 'id_ID' : 'en_US'])
    expect(og.images.map((i) => i.url)).toEqual([`/og/${locale}${path.replace('/', '-')}.png`])
    const twitter = metadata.twitter as { card: string; images: string[]; title: string; description: string }
    expect(twitter.card).toBe('summary_large_image')
    expect(twitter.images).toEqual([`/og/${locale}${path.replace('/', '-')}.png`])
    expect(twitter.title).toBe(og.title)
  })

  it('has a title, and a description that is its own', async () => {
    const en = (await load.en()).metadata
    const id = (await load.id()).metadata
    expect(en.description).toBeTruthy()
    expect(id.description).toBeTruthy()
    expect(id.description).not.toBe(en.description)
    // A page that names no title of its own falls back to the layout's bare "Trady".
    for (const title of [en.title, id.title]) {
      const text = typeof title === 'string' ? title : (title as { absolute?: string } | null)?.absolute
      expect(text?.trim(), 'no title of its own').toBeTruthy()
    }
  })
})

describe('every page of the site', () => {
  // Lighthouse and search engines read the description; each of the fourteen pages needs one of its own.
  it('has a description no other page has', async () => {
    const all = await Promise.all(PAGES.flatMap(({ load }) => LOCALES.map(async (l) => (await load[l]()).metadata)))
    const descriptions = all.map((m) => m.description)
    expect(descriptions).toHaveLength(14)
    for (const d of descriptions) expect(typeof d === 'string' && d.length >= 50, String(d)).toBe(true)
    expect(new Set(descriptions).size).toBe(14)
  })
})

describe('the landing page', () => {
  it('leads with its own name in the title, once, and says what it is', async () => {
    for (const locale of LOCALES) {
      const { metadata } = await (locale === 'en' ? import('../en/page') : import('../id/page'))
      expect(metadata.title).toEqual({ absolute: dictionaries[locale].meta[''].title })
      expect(dictionaries[locale].meta[''].title.match(/Trady/g)).toHaveLength(1)
      expect(metadata.description).toBe(dictionaries[locale].meta[''].description)
    }
  })

  it('does not sell a service in its description or its card', () => {
    for (const locale of LOCALES) {
      const { meta } = dictionaries[locale]
      const text = [meta[''].title, meta[''].description, meta.imageAlt, meta.card.line, meta.card.foot].join(' ')
      expect(text).not.toMatch(/Start free|Mulai gratis|per minute|billed|credit|Pricing|Harga/)
    }
  })
})

describe('the legal pages', () => {
  const KINDS = ['terms', 'privacy'] as const

  it.each(LOCALES)('render every section of the composed document, with a contents list, in %s', async (locale) => {
    const { LegalPage: LegalDocument } = await import('@/components/site/LegalPage')
    for (const kind of KINDS) {
      const doc = LEGAL[locale][kind]
      const html = renderToStaticMarkup(<LegalDocument doc={doc} locale={locale} path={`/${kind}`} />)
      expect(html).toContain(`<h1`)
      expect(html).toContain(doc.title)
      for (const section of doc.sections) {
        expect(html, section.id).toContain(`id="${section.id}"`)
        expect(html, section.id).toContain(`href="#${section.id}"`)
      }
    }
  })

  it.each(LOCALES)('show the version and date of the base text, in %s', async (locale) => {
    const { LegalPage: LegalDocument } = await import('@/components/site/LegalPage')
    for (const kind of KINDS) {
      const html = renderToStaticMarkup(<LegalDocument doc={LEGAL[locale][kind]} locale={locale} path={`/${kind}`} />)
      expect(html).toContain(LEGAL_VERSION)
    }
  })

  it.each(LOCALES)('date each page by the later of the base text and its part, in %s', async (locale) => {
    // The base's section "Changes to this notice" promises a new date with each change, so each part
    // gives the day it last changed and composeLegal shows the later of that and the base's date.
    const { LegalPage: LegalDocument } = await import('@/components/site/LegalPage')
    const html = (kind: (typeof KINDS)[number]) =>
      renderToStaticMarkup(<LegalDocument doc={LEGAL[locale][kind]} locale={locale} path={`/${kind}`} />)
    // Both parts changed after the base of 25 December, so each page shows the day of its part: the terms
    // 27 December 2026 (the moment signals and the chat file), the privacy notice 31 December (the theme cookie).
    expect(PARTS[locale].terms.updated).toBe('2026-12-27')
    expect(PARTS[locale].privacy.updated).toBe('2026-12-31')
    const day = (d: number) => (locale === 'en' ? `Last updated ${d} December 2026` : `Terakhir diperbarui ${d} Desember 2026`)
    for (const kind of KINDS) {
      const changed = kind === 'privacy' ? 31 : 27
      expect(LEGAL[locale][kind].updated).toBe(`2026-12-${changed}`)
      expect(html(kind)).toContain(day(changed))
    }
  })

  it.each(LOCALES)('name no Google Analytics on the privacy page, in %s', async (locale) => {
    // The site runs no Google Analytics, so its part does not list the base's googleAnalytics item.
    const { LegalPage: LegalDocument } = await import('@/components/site/LegalPage')
    const html = renderToStaticMarkup(<LegalDocument doc={LEGAL[locale].privacy} locale={locale} path="/privacy" />)
    expect(html).toContain('Web Analytics')
    expect(html).not.toContain('Google Analytics')
  })

  it.each(LOCALES)('leave no placeholder, token or retired notice in the page, in %s', async (locale) => {
    const { LegalPage: LegalDocument } = await import('@/components/site/LegalPage')
    for (const kind of KINDS) {
      const html = renderToStaticMarkup(<LegalDocument doc={LEGAL[locale][kind]} locale={locale} path={`/${kind}`} />)
      expect(html).not.toMatch(/<mark|\{lang\}|\{terms\}|\{privacy\}|\*\*|\]\(|TBD|TODO/)
      expect(html).not.toMatch(/hosted service|layanan daring yang dijelaskan/)
      // Each document links to the other, in the language of the page.
      expect(html).toContain(`href="/${locale}/${kind === 'terms' ? 'privacy' : 'terms'}`)
    }
  })

  it('refuse a block they cannot draw, instead of dropping it', async () => {
    const { LegalPage: LegalDocument } = await import('@/components/site/LegalPage')
    const doc = LEGAL.en.terms
    const broken = { ...doc, sections: [{ id: 'x', head: 'X', blocks: [{ table: { head: [], rows: [] } }] }] }
    expect(() => renderToStaticMarkup(<LegalDocument doc={broken as unknown as typeof doc} locale="en" path="/terms" />)).toThrow(
      /cannot draw/,
    )
  })

  it.each(LOCALES)('describe themselves with the description of the composed document, in %s', async (locale) => {
    const privacy = await (locale === 'en' ? import('../en/privacy/page') : import('../id/privacy/page'))
    expect(privacy.metadata.description).toBe(LEGAL[locale].privacy.meta.description)
    const terms = await (locale === 'en' ? import('../en/terms/page') : import('../id/terms/page'))
    expect(terms.metadata.description).toBe(LEGAL[locale].terms.meta.description)
  })
})

describe('what a crawler is told', () => {
  it('lists every page in both languages, each with the day it changed and its language links', async () => {
    const { default: sitemap } = await import('../sitemap')
    const entries = sitemap()
    const site = 'https://trady.efolusi.com'
    const paths = ['', '/pricing', '/compare', '/docs', '/download', '/privacy', '/terms']
    expect(entries.map((e) => e.url)).toEqual(paths.flatMap((p) => [`${site}/en${p}`, `${site}/id${p}`]))
    for (const entry of entries) {
      const path = entry.url.replace(/^https:\/\/trady\.efolusi\.com\/(en|id)/, '')
      expect(entry.lastModified, entry.url).toMatch(/^202[67]-\d\d-\d\d$/)
      expect(entry.alternates?.languages, entry.url).toEqual({
        en: `${site}/en${path}`,
        id: `${site}/id${path}`,
        'x-default': `${site}/`,
      })
    }
    // A legal page is dated by its composed documents, not by the build: the later of its two languages
    // (both parts of the privacy notice changed on 31 December).
    expect(LEGAL.en.privacy.updated).toBe('2026-12-31')
    expect(entries.find((e) => e.url === `${site}/en/privacy`)?.lastModified).toBe('2026-12-31')
  })

  it('allows the production origin, and only that, except the framework error page', async () => {
    // Next answers /_global-error with a page of its own; it is not a page of the site.
    const { default: robots } = await import('../robots')
    const rules = robots()
    expect(rules.rules).toEqual({ userAgent: '*', allow: '/', disallow: '/_global-error' })
    expect(rules.sitemap).toBe('https://trady.efolusi.com/sitemap.xml')
  })

  it('briefs an answer engine with what the command line does, and no service', async () => {
    const { GET } = await import('../llms.txt/route')
    const text = await GET().text()
    expect(text).toContain('free, open-source command line')
    expect(text).toContain('network: none: Trady has no network code and links are off')
    expect(text).toContain('Newest release: v1.9.0')
    expect(text).toContain('`trady transcript create NAME --language id` names it')
    expect(text).toContain('cue words are English or Indonesian')
    expect(text).toContain(`Checked against commit ${CHECKED_COMMIT}`)
    expect(text).toContain('windows of 15 to 60 seconds')
    expect(text).toContain('between 1 and 8')
    expect(text).toContain('it costs nothing')
    // Homebrew's ffmpeg has no libass, so its clips get an .srt instead; an agent setting up a Mac must know.
    expect(text).toContain('burning in captions needs an ffmpeg built with libass')
    expect(text).toContain("Homebrew's ffmpeg formula has no libass")
    const flat = text.replace(/\s+/g, ' ')
    expect(flat).toContain("Homebrew's ffmpeg-full has libass, and the demo on the landing page was cut with it.")
    expect(flat).toContain("Debian 13's ffmpeg package has it.")
    expect(flat).toContain('Systems: macOS, Linux and Windows, each on amd64 and arm64.')
    expect(text).not.toMatch(/Pricing|price|sign-in|Sign in|OpenRouter|credits/)
    // What is not built is named only under its own heading, which says it is coming soon.
    const [today, soon = ''] = text.split('## Coming soon')
    expect(today).not.toMatch(/follow the speaker|measured accuracy|hashtag|app for|hosted service renders|Homebrew formula/)
    // What v1.1.0 added is told as working: vertical clips, the JSON beside a clip, the MCP server.
    expect(today).toContain('`--frame crop`')
    expect(today).toContain('`--sidecar off`')
    expect(today).toContain('`trady agent mcp start`')
    expect(soon).toMatch(/9:16 that follow the speaker/)
    expect(soon).not.toMatch(/MCP/)
    expect(soon).toContain('A paid plan')
    expect(text).not.toMatch(/\u2014|\u2013/)
  })

  it('names only commands the command line has, each in backticks', async () => {
    const { GET } = await import('../llms.txt/route')
    const text = await GET().text()
    const spans = [...text.matchAll(/`([^`]+)`/g)].map((m) => m[1] as string).filter((s) => s.startsWith('trady '))
    expect(spans.length).toBeGreaterThan(5)
    for (const span of spans) {
      // A bare name (`trady schema`) is checked as a command; a full line (with a flag) against its usage.
      if (!commandExists(span)) expect(commandProblems(span), span).toEqual([])
    }
    // A command written in prose without backticks would escape the check above.
    const prose = text.replace(/`[^`]+`/g, '')
    const firstWords = new Set(Object.keys(USAGE).map((path) => path.split(' ')[0]))
    const bare = [...prose.matchAll(/\btrady ([a-z]+)/g)].map((m) => m[1] as string).filter((w) => firstWords.has(w))
    expect(bare).toEqual([])
  })
})

describe('the social cards', () => {
  it('are one static route that renders the card of each page and language', async () => {
    const { readFileSync } = await import('node:fs')
    const source = readFileSync('src/app/og/[card]/route.tsx', 'utf8')
    expect(source).toContain("dynamic = 'force-static'")
    expect(source).toContain('dynamicParams = false')
  })

  it('say something different in each language', () => {
    expect(dictionaries.en.meta.card.line).not.toBe(dictionaries.id.meta.card.line)
    expect(dictionaries.en.meta.card.foot).not.toBe(dictionaries.id.meta.card.foot)
  })
})
