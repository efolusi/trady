import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { dictionaries, LOCALES, type Locale } from '@/lib/i18n'

/**
 * What each page says about itself, in the language it is in.
 *
 * The root layout names no address, no card and no title of its own that a page
 * could inherit by mistake: Next.js does not merge `openGraph` or `alternates`,
 * so a page that left them out would announce the landing page's address. Every
 * page names its own, and the card of its own language.
 */
vi.mock('@efolusi/meridian/styles.css', () => ({}))
vi.mock('next/navigation', () => ({ usePathname: () => '/en' }))
vi.mock('@/components/marketing/ThemeCycle', () => ({ ThemeCycle: () => null }))
vi.mock('@/components/BrandMark', () => ({ BrandMark: () => null }))

const PAGES = [
  { path: '', load: { en: () => import('../en/page'), id: () => import('../id/page') } },
  { path: '/privacy', load: { en: () => import('../en/privacy/page'), id: () => import('../id/privacy/page') } },
  { path: '/terms', load: { en: () => import('../en/terms/page'), id: () => import('../id/terms/page') } },
] as const

describe.each(PAGES)('the page at /<language>$path', ({ path, load }) => {
  it.each(LOCALES)('names its own address, language, card and alternate in %s', async (locale) => {
    const { metadata } = await load[locale]()
    const other: Locale = locale === 'en' ? 'id' : 'en'
    expect(metadata.alternates?.canonical).toBe(`/${locale}${path}`)
    expect(metadata.alternates?.languages).toEqual({
      en: `/en${path}`,
      id: `/id${path}`,
      'x-default': `/en${path}`,
    })
    const og = metadata.openGraph as { url: string; locale: string; alternateLocale: string[]; images: Array<{ url: string }>; title: string }
    expect(og.url).toBe(`/${locale}${path}`)
    expect(og.locale).toBe(locale === 'id' ? 'id_ID' : 'en_US')
    expect(og.alternateLocale).toEqual([other === 'id' ? 'id_ID' : 'en_US'])
    expect(og.images.map((i) => i.url)).toEqual([`/og/${locale}.png`])
    const twitter = metadata.twitter as { card: string; images: string[]; title: string; description: string }
    expect(twitter.card).toBe('summary_large_image')
    expect(twitter.images).toEqual([`/og/${locale}.png`])
    expect(twitter.title).toBe(og.title)
  })

  it('has a title, and a description that is its own', async () => {
    const en = (await load.en()).metadata
    const id = (await load.id()).metadata
    expect(en.description).toBeTruthy()
    expect(id.description).toBeTruthy()
    expect(id.description).not.toBe(en.description)
  })
})

describe('the landing page', () => {
  it('leads with its own name in the title, once, and says what it is', async () => {
    for (const locale of LOCALES) {
      const { metadata } = await (locale === 'en' ? import('../en/page') : import('../id/page'))
      expect(metadata.title).toEqual({ absolute: dictionaries[locale].meta.title })
      expect(dictionaries[locale].meta.title.match(/Trady/g)).toHaveLength(1)
      expect(metadata.description).toBe(dictionaries[locale].meta.description)
    }
  })

  it('does not sell a service in its description or its card', () => {
    for (const locale of LOCALES) {
      const { meta } = dictionaries[locale]
      const text = [meta.title, meta.description, meta.imageAlt, meta.card.line, meta.card.foot].join(' ')
      expect(text).not.toMatch(/Start free|Mulai gratis|per minute|billed|credit|Pricing|Harga/)
    }
  })
})

describe('the legal pages', () => {
  it.each(LOCALES)('open with the notice that the service they describe is not available, in %s', async (locale) => {
    const { LegalDocument } = await import('@/components/marketing/LegalDocument')
    const t = dictionaries[locale]
    for (const doc of [t.legal.privacy, t.legal.terms]) {
      const html = renderToStaticMarkup(<LegalDocument doc={doc} locale={locale} />)
      const notice = html.indexOf('<strong>')
      expect(notice, 'no notice').toBeGreaterThan(-1)
      expect(html.slice(notice)).toContain(locale === 'en' ? 'is not available' : 'tidak tersedia')
      // First of the note, before the document's own paragraphs and the sections.
      expect(notice).toBeLessThan(html.indexOf(doc.note[0] ?? 'zzz'))
      expect(notice).toBeLessThan(html.indexOf('aria-labelledby='))
      expect(html).toContain('mailto:hi@efolusi.com')
    }
  })

  it.each(LOCALES)('say in their search description that they describe a retired service, in %s', async (locale) => {
    const page = await (locale === 'en' ? import('../en/privacy/page') : import('../id/privacy/page'))
    expect(page.metadata.description).toBe(dictionaries[locale].legal.retiredShort)
    const terms = await (locale === 'en' ? import('../en/terms/page') : import('../id/terms/page'))
    expect(terms.metadata.description).toBe(dictionaries[locale].legal.retiredShort)
  })

  it('keep the body of both documents as it was written', () => {
    // Rewriting legal text is the company's decision, not a side effect of a copy change.
    expect(dictionaries.en.legal.privacy.sections['what-we-collect']?.title).toBe('What we collect')
    expect(Object.keys(dictionaries.en.legal.privacy.sections)).toEqual(
      Object.keys(dictionaries.id.legal.privacy.sections),
    )
    expect(Object.keys(dictionaries.en.legal.terms.sections)).toEqual(Object.keys(dictionaries.id.legal.terms.sections))
  })
})

describe('what a crawler is told', () => {
  it('lists the language pages and the legal pages, and no page that is gone', async () => {
    const { default: sitemap } = await import('../sitemap')
    const urls = sitemap().map((entry) => entry.url)
    expect(urls).toEqual([
      'https://trady.efolusi.com/en',
      'https://trady.efolusi.com/id',
      'https://trady.efolusi.com/en/terms',
      'https://trady.efolusi.com/id/terms',
      'https://trady.efolusi.com/en/privacy',
      'https://trady.efolusi.com/id/privacy',
    ])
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
    expect(text).toContain('network: none: trady makes no network calls')
    expect(text).toContain('Newest release: v0.0.1')
    expect(text).toContain('Checked against commit 5e18fa1')
    expect(text).toContain('windows of 15 to 60 seconds')
    expect(text).toContain('between 1 and 8')
    expect(text).toContain('it costs nothing')
    // Homebrew's ffmpeg has no libass, so its clips with captions fail; an agent setting up a Mac must know.
    expect(text).toContain('burning in captions needs an ffmpeg built with libass')
    expect(text).toContain("Homebrew's ffmpeg formula has no libass")
    expect(text).not.toMatch(/Pricing|price|sign-in|Sign in|OpenRouter|credits/)
    // What is not built is named only under its own heading, which says it is not built.
    const [today, planned = ''] = text.split('## Planned, not built yet')
    expect(today).not.toMatch(/9:16|word by word|MCP|app for|hosted service renders/)
    expect(planned).toMatch(/9:16/)
    expect(planned).toContain('None of it is available, and nothing is for sale.')
    expect(text).not.toMatch(/\u2014|\u2013/)
  })
})

describe('the social cards', () => {
  it('are two route files that each render the card of their own language', async () => {
    const { readFileSync } = await import('node:fs')
    for (const locale of LOCALES) {
      const source = readFileSync(`src/app/og/${locale}.png/route.tsx`, 'utf8')
      expect(source).toContain(`cardResponse('${locale}')`)
      expect(source).toContain("dynamic = 'force-static'")
    }
  })

  it('say something different in each language', () => {
    expect(dictionaries.en.meta.card.line).not.toBe(dictionaries.id.meta.card.line)
    expect(dictionaries.en.meta.card.foot).not.toBe(dictionaries.id.meta.card.foot)
  })
})
