import type { MetadataRoute } from 'next'
import { PRODUCTION_ORIGIN, siteUrl } from '@/lib/site'

/**
 * Allow every page on the production origin. Anything else (a preview, a copy)
 * is closed to crawlers, which would otherwise index a duplicate of the site.
 */
export default function robots(): MetadataRoute.Robots {
  if (siteUrl() !== PRODUCTION_ORIGIN) {
    return { rules: { userAgent: '*', disallow: '/' } }
  }
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: `${siteUrl()}/sitemap.xml`,
    host: siteUrl(),
  }
}
