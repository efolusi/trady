import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare'
import type { NextConfig } from 'next'

/**
 * The Content-Security-Policy of the site, one value for every page.
 *
 * The pages are prerendered, so there is no request to mint a nonce for and the
 * inline scripts of Next and of the theme switch need `'unsafe-inline'`. The
 * site has no sign-in, no cookie but the language choice, no request that talks
 * to an API and no input that is written back into a page, so there is nothing
 * for an injected script to read or to send. Everything else is closed: no
 * framing, no other origin for scripts, styles, images or requests.
 *
 * `script-src-attr 'none'` closes the one way `'unsafe-inline'` would also let
 * markup run script: an inline event-handler attribute (`onclick="..."`). The
 * pages have none (React attaches its handlers with addEventListener), so it
 * costs nothing and keeps an injected attribute from running.
 *
 * static.cloudflareinsights.com is Cloudflare Web Analytics' beacon host
 * (cookieless), which the Worker's zone injects into the page.
 *
 * A test (src/__tests__/next-config.test.ts) pins every directive.
 */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com",
  "script-src-attr 'none'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data:",
  "connect-src 'self' https://cloudflareinsights.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ')

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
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
