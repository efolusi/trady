import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare'
import type { NextConfig } from 'next'

/**
 * The Content-Security-Policy of the site, one value for every response.
 *
 * Every page is prerendered, so there is no request to mint a nonce for. Next writes its page data
 * into the page as inline scripts (`self.__next_f.push(...)`), and those, with the theme switch's
 * first-paint script, need `'unsafe-inline'` in `script-src`. What that costs is bounded: the site
 * has no sign-in, no cookie but the language choice, no request that talks to an API and no input
 * that is written back into a page, so an injected script would have nothing to read and nowhere
 * to send it. `script-src-attr 'none'` still refuses an inline event-handler attribute, which the
 * pages never use (React attaches its handlers with addEventListener).
 *
 * Styles, fonts and images come from the site alone: stylesheets are linked from /_next/static,
 * the fonts are woff2 files beside them, and every picture is a file under /brand or the icon.
 * Nothing is inline and nothing is a data: address.
 *
 * static.cloudflareinsights.com and cloudflareinsights.com belong to Cloudflare Web Analytics
 * (cookieless), which the Worker's zone may inject into the page: its beacon loads from the first
 * host and posts to the second. They were allowed before this policy took its present form, and
 * stay allowed so a switched-on beacon does not fill the console with violations. It is not on today.
 * The pages served on 2026-12-21 carried no beacon, so the privacy notice names no visit statistics
 * (src/lib/legal-en.ts and legal-id.ts). Switching it on means naming it there first.
 *
 * Tests pin every directive (src/__tests__/next-config.test.ts).
 */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com",
  "script-src-attr 'none'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self'",
  "connect-src 'self' https://cloudflareinsights.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ')

/**
 * The release marker /healthz reports: the full commit GitHub Actions builds, or "dev" for any
 * other build. Inlined at build time (`env` below) because a Worker has no process environment of
 * its own to read.
 */
export function releaseOf(githubSha: string | undefined): string {
  return githubSha !== undefined && /^[0-9a-f]{40}$/.test(githubSha) ? githubSha : 'dev'
}

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  env: { RELEASE_SHA: releaseOf(process.env.GITHUB_SHA) },
  // Meridian ships ESM with explicit .js specifiers and no runtime deps, so it
  // needs no transpilation. Listed here only so a per-component import graph
  // is optimised rather than treated as an opaque external.
  //
  // `globalNotFound`: the site has two root layouts (src/app/en, src/app/id), so
  // an address that matches no route has no layout above it. src/app/global-not-found.tsx
  // is that 404, a whole document.
  experimental: { optimizePackageImports: ['@efolusi/meridian'], globalNotFound: true },
  async redirects() {
    return [
      // Pricing sold a hosted plan that does not exist. The landing page says
      // what does; temporary, because a price list may come back with a service.
      { source: '/pricing', destination: '/en', permanent: false },
      { source: '/en/pricing', destination: '/en', permanent: false },
      { source: '/id/pricing', destination: '/id', permanent: false },
      // Old unprefixed legal addresses. `/` itself is answered by the middleware, which picks the language.
      { source: '/terms', destination: '/en/terms', permanent: false },
      { source: '/privacy', destination: '/en/privacy', permanent: false },
    ]
  },
  // nginx used to add these in front of the old app; on the Worker the site sends them.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: CONTENT_SECURITY_POLICY },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
        ],
      },
    ]
  },
}

if (process.env.NODE_ENV === 'development') initOpenNextCloudflareForDev()

export default config
