import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/site'

/**
 * The public pages, at their language addresses. `/` is not listed: it has no
 * page and answers with a redirect that depends on who asks, so the stable
 * address a reader or a crawler can be given is `/en` or `/id`. Each page
 * declares the other language as an `hreflang` alternate in its own head.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl()
  const pages = [
    { path: '/en', priority: 1 },
    { path: '/id', priority: 1 },
    { path: '/en/pricing', priority: 0.6 },
    { path: '/id/pricing', priority: 0.6 },
    { path: '/en/terms', priority: 0.3 },
    { path: '/id/terms', priority: 0.3 },
    { path: '/en/privacy', priority: 0.3 },
    { path: '/id/privacy', priority: 0.3 },
  ]
  return pages.map((page) => ({
    url: `${base}${page.path}`,
    changeFrequency: 'weekly' as const,
    priority: page.priority,
  }))
}
