import type { MetadataRoute } from 'next'
import { PAGE_UPDATED } from '@/lib/search'
import { LOCALES, PAGES } from '@/lib/i18n'
import { siteUrl } from '@/lib/site'

/**
 * Every public page in both languages, each with its language links (en, id and x-default, the English page)
 * and the day its content last changed (lib/search.ts), not the day of the build. `/` is not listed: it has
 * no page and answers with a redirect that depends on who asks, so the stable addresses are `/en` and `/id`.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl()
  return PAGES.flatMap((path) =>
    LOCALES.map((locale) => ({
      url: `${base}/${locale}${path}`,
      lastModified: PAGE_UPDATED[path],
      changeFrequency: 'weekly' as const,
      priority: path === '' ? 1 : path === '/privacy' || path === '/terms' ? 0.3 : 0.6,
      alternates: {
        languages: { en: `${base}/en${path}`, id: `${base}/id${path}`, 'x-default': `${base}/en${path}` },
      },
    })),
  )
}
