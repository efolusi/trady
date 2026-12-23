/**
 * What the site tells search engines and AI assistants beside the page itself (the search and AI visibility
 * plan of 2026-12-24): the day each page's content last changed, and the JSON-LD records each page carries.
 * Every record states only what the page shows: no rating, review, award or user number.
 *
 * The Organization record is the shared one of efolusi.com. Its `@id` is the plan's
 * (https://efolusi.com/#organization): landing's main had no `@id` yet on 2026-12-24.
 */
import { FLOW_COMMANDS, HOME } from '@/content/home'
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

const organization = {
  '@type': 'Organization',
  '@id': ORGANIZATION_ID,
  name: 'PT Efolusi Dunia Teknologi',
  alternateName: 'Efolusi',
  url: 'https://efolusi.com',
}

type Json = Record<string, unknown>

/** The records of the home page: the publisher, the site, the program, and the four commands as steps. */
export function homeRecords(locale: Locale): Json[] {
  const base = siteUrl()
  const t = dictionaries[locale]
  const h = HOME[locale]
  const url = `${base}/${locale}`
  return [
    { '@context': 'https://schema.org', ...organization },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': `${base}/#website`,
      name: 'Trady',
      url: base,
      inLanguage: ['en', 'id'],
      publisher: { '@id': ORGANIZATION_ID },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      '@id': `${base}/#software`,
      name: 'Trady',
      description: t.meta[''].description,
      url,
      applicationCategory: 'MultimediaApplication',
      operatingSystem: 'macOS, Linux, Windows',
      softwareVersion: LATEST_RELEASE.replace(/^v/, ''),
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      license: LICENSE_URL,
      sameAs: [REPO_URL],
      downloadUrl: `${REPO_URL}/releases/tag/${LATEST_RELEASE}`,
      publisher: { '@id': ORGANIZATION_ID },
      inLanguage: locale,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: h.flowTitle,
      inLanguage: locale,
      step: FLOW_COMMANDS.map(([, command], i) => ({
        '@type': 'HowToStep',
        position: i + 1,
        name: command,
        text: h.steps[i],
      })),
    },
  ]
}

/** The trail of an inner page: the home page, then the page. */
export function breadcrumb(locale: Locale, path: Exclude<SitePath, ''>, name: string): Json {
  const base = siteUrl()
  return {
    '@context': 'https://schema.org',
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
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline,
    description,
    inLanguage: locale,
    dateModified: PAGE_UPDATED['/docs'],
    url: `${siteUrl()}/${locale}/docs`,
    publisher: { '@id': ORGANIZATION_ID },
    about: { '@id': `${siteUrl()}/#software` },
  }
}

/**
 * The records as the text of a <script type="application/ld+json">: JSON with `<` written as \u003c, so no
 * value can close the script.
 */
export function jsonLd(records: Json | Json[]): string {
  return JSON.stringify(records).replace(/</g, '\\u003c')
}
