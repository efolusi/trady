import type { MetadataRoute } from 'next'
import { ICONS_VERSION } from '@/lib/metadata'

/** The installable icons of efolusi/efolusi brand/logos/favicons/trady: the box at 192 and 512, and a maskable 512. */
export default function manifest(): MetadataRoute.Manifest {
  const v = `v=${ICONS_VERSION}`
  return {
    name: 'Trady',
    short_name: 'Trady',
    start_url: '/',
    display: 'standalone',
    background_color: '#FCFBF9',
    theme_color: '#FFD400',
    icons: [
      { src: `/icon-192.png?${v}`, sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: `/icon-512.png?${v}`, sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: `/icon-maskable-512.png?${v}`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
