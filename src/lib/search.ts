/**
 * What the site tells search engines and AI assistants beside the page itself (the search and AI visibility
 * plan of 2026-12-24): the day each page's content last changed, and the JSON-LD records each page carries.
 * Every record states only what the page shows: no rating, review, award or user number. The shape is the one of
 * the shared search JSON-LD note: one `@graph` a page, the company by its `@id`, no HowTo and no FAQPage.
 */
import { LATEST_RELEASE, LICENSE_URL, REPO_URL } from './cli-facts'
import { dictionaries, type Locale, type SitePath } from './i18n'
import { LEGAL } from './legal'
import { siteUrl } from './site'

/** The day the content of each page last changed. A page's text changes: this date moves in the same change. */
export const PAGE_UPDATED: Record<SitePath, string> = {
  '': '2026-12-24',
  '/pricing': '2026-12-24',
  '/compare': '2026-12-24',
  '/docs': '2026-12-24',
  '/download': '2026-12-24',
  '/privacy': [LEGAL.en.privacy.updated, LEGAL.id.privacy.updated].sort().at(-1) as string,
  '/terms': [LEGAL.en.terms.updated, LEGAL.id.terms.updated].sort().at(-1) as string,
}

export const ORGANIZATION_ID = 'https://efolusi.com/#organization'

type Json = Record<string, unknown>

/** The holder of the command line, as the rights line of the footer names him. */
const CLI_AUTHOR = { '@type': 'Person', name: 'Sugeng Agung Suganda' }

/** The company, as every product site repeats it (search JSON-LD note): `@id`, name, legal name and address only. */
const organization = {
  '@type': 'Organization',
  '@id': ORGANIZATION_ID,
  name: 'Efolusi',
  legalName: 'PT Efolusi Dunia Teknologi',
  url: 'https://efolusi.com',
}

/** The records of the home page: the publisher, the site and the program. */
export function homeRecords(locale: Locale): Json[] {
  const base = siteUrl()
  const t = dictionaries[locale]
  return [
    organization,
    {
      '@type': 'WebSite',
      '@id': `${base}/#website`,
      url: base,
      name: 'Trady',
      inLanguage: ['en', 'id'],
      publisher: { '@id': ORGANIZATION_ID },
    },
    {
      '@type': 'SoftwareApplication',
      '@id': `${base}/#software`,
      name: 'Trady',
      description: t.meta[''].description,
      url: base,
      applicationCategory: 'MultimediaApplication',
      operatingSystem: 'macOS, Linux, Windows',
      softwareVersion: LATEST_RELEASE.replace(/^v/, ''),
      license: LICENSE_URL,
      sameAs: [REPO_URL],
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'IDR' },
      // The open-source command line is made and published by its author in person (the legal text says so); the
      // company is the publisher of the site and the paid plan (the WebSite record).
      author: CLI_AUTHOR,
      copyrightHolder: CLI_AUTHOR,
      publisher: CLI_AUTHOR,
    },
  ]
}

/** The trail of an inner page: the home page, then the page. */
export function breadcrumb(locale: Locale, path: Exclude<SitePath, ''>, name: string): Json {
  const base = siteUrl()
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Trady', item: `${base}/${locale}` },
      { '@type': 'ListItem', position: 2, name, item: `${base}/${locale}${path}` },
    ],
  }
}

/** The docs page as an article, with the day its content last changed. */
export function docsArticle(locale: Locale, headline: string, description: string): Json {
  return {
    '@type': 'TechArticle',
    headline,
    description,
    url: `${siteUrl()}/${locale}/docs`,
    inLanguage: locale,
    dateModified: PAGE_UPDATED['/docs'],
    about: { '@id': `${siteUrl()}/#software` },
    isPartOf: { '@id': `${siteUrl()}/#website` },
    publisher: { '@id': ORGANIZATION_ID },
  }
}

/**
 * A page's records as the text of its one <script type="application/ld+json">: one `@graph`, JSON with `<` written
 * as \u003c, so no value can close the script.
 */
export function jsonLd(records: Json[]): string {
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': records }).replace(/</g, '\\u003c')
}
