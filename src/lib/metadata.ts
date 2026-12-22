import type { Metadata, Viewport } from 'next'
import { dictionaries, type Locale } from './i18n'
import { siteUrl } from './site'

const SITE_NAME = 'Trady'

/** The part of a page's address after the language: `''` for the landing page. */
export type SitePath = '' | '/pricing' | '/privacy' | '/terms'

/** The social card of a language. Each page names the card of its own language. */
export function cardPath(locale: Locale): string {
  return `/og/${locale}.png`
}

/**
 * What every page of one language shares: the address everything is relative to,
 * the title suffix, and a default description. A page names its own title,
 * description, address and card on top of this (see pageMetadata), because
 * Next.js does not merge `openGraph` and `alternates`: a page that left them to
 * the layout would announce the landing page's address.
 */
export function siteMetadata(locale: Locale): Metadata {
  const t = dictionaries[locale]
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
    description: t.meta.description,
  }
}

/** Browser chrome colour, matched to Meridian's --surface-page in each theme (a test reads the package). */
export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FCFBF9' },
    { media: '(prefers-color-scheme: dark)', color: '#1C1814' },
  ],
}

/**
 * The metadata of one page: its own title, description, canonical address, the
 * other language as an alternate, and its own Open Graph and Twitter card in the
 * language of the page.
 *
 * `path` is the part after the language, `''` for the landing page.
 * `absoluteTitle` is for the landing page, whose title already leads with the
 * name and must not get the suffix a second time.
 */
export function pageMetadata({
  locale,
  path,
  title,
  description,
  absoluteTitle = false,
  type = 'website',
}: {
  locale: Locale
  path: SitePath
  title: string
  description: string
  absoluteTitle?: boolean
  type?: 'website' | 'article'
}): Metadata {
  const t = dictionaries[locale]
  const url = `/${locale}${path}`
  const fullTitle = absoluteTitle ? title : `${title} · ${SITE_NAME}`
  const image = { url: cardPath(locale), width: 1200, height: 630, alt: t.meta.imageAlt }
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical: url,
      languages: { en: `/en${path}`, id: `/id${path}`, 'x-default': `/en${path}` },
    },
    openGraph: {
      siteName: SITE_NAME,
      type,
      locale: locale === 'id' ? 'id_ID' : 'en_US',
      alternateLocale: locale === 'id' ? ['en_US'] : ['id_ID'],
      url,
      title: fullTitle,
      description,
      images: [image],
    },
    twitter: { card: 'summary_large_image', title: fullTitle, description, images: [image.url] },
  }
}
