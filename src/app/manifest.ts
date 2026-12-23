import type { MetadataRoute } from 'next'

/** The installable icons: the logo with box at 192 and 512, and a maskable 512 with no transparent corners. */
const V = 'v=2026-12-24'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Trady',
    short_name: 'Trady',
    start_url: '/',
    display: 'standalone',
    background_color: '#FCFBF9',
    theme_color: '#FFD400',
    icons: [
      { src: `/icon-192.png?${V}`, sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: `/icon-512.png?${V}`, sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: `/icon-maskable-512.png?${V}`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: `/icon.svg?${V}`, type: 'image/svg+xml', sizes: 'any', purpose: 'any' },
    ],
  }
}
