import type { Metadata, Viewport } from 'next'
import { dictionaries, type Locale, type SitePath } from './i18n'
import { siteUrl } from './site'

const SITE_NAME = 'Trady'

export type { SitePath }

/** The file name of a page's share picture: `en.png` for the home page, `en-pricing.png` for /en/pricing. */
export function cardFile(locale: Locale, path: SitePath): string {
  return `${locale}${path.replace('/', '-')}.png`
}

/** The share picture of a page: its own, in its own language (lib/og-card.tsx). */
export function cardPath(locale: Locale, path: SitePath): string {
  return `/og/${cardFile(locale, path)}`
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
    description: t.meta[''].description,
    // The favicon set of efolusi/efolusi brand/logos/favicons/trady, copied into public/ as it is. `?v=` names the
    // release of those files, so a browser fetches the new icons; /favicon.ico also answers without it.
    icons: {
      icon: [
        { url: `/favicon.ico?v=${ICONS_VERSION}`, sizes: '32x32' },
        { url: `/icon.svg?v=${ICONS_VERSION}`, type: 'image/svg+xml' },
      ],
      apple: `/apple-touch-icon.png?v=${ICONS_VERSION}`,
    },
  }
}

/** The release of the logo files the favicon set comes from (efolusi/efolusi 2c55a3e). */
export const ICONS_VERSION = '2026-12-24'

/** Browser chrome colour, matched to Meridian's --surface-page in each theme (a test reads the package). */
export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FCFBF9' },
    { media: '(prefers-color-scheme: dark)', color: '#1C1814' },
  ],
}

/**
 * The metadata of one page: its own title, description, canonical address, the
 * other language and the root (x-default, which picks a language) as alternates, and its own Open Graph and Twitter card in the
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
  const image = { url: cardPath(locale, path), width: 1200, height: 630, alt: t.meta.imageAlt }
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical: url,
      languages: { en: `/en${path}`, id: `/id${path}`, 'x-default': '/' },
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
