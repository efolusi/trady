import type { MetadataRoute } from 'next'
import { PRODUCTION_ORIGIN, siteUrl } from '@/lib/site'

/**
 * Allow every page on the production origin. Anything else (a preview, a copy)
 * is closed to crawlers, which would otherwise index a duplicate of the site.
 *
 * `/_global-error` is the framework's own error page, which it answers at that
 * address. It is not a page of the site, so it stays out of the index.
 */
export default function robots(): MetadataRoute.Robots {
  if (siteUrl() !== PRODUCTION_ORIGIN) {
    return { rules: { userAgent: '*', disallow: '/' } }
  }
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/_global-error' },
    sitemap: `${siteUrl()}/sitemap.xml`,
    host: siteUrl(),
  }
}
