import { ImageResponse } from 'next/og'
import { BRAND_BOX, BRAND_INK, BRAND_VIEWBOX } from '@/components/brand-mark-path'
import { dictionaries, LOCALES, type Locale, PAGES, type SitePath } from './i18n'
import { LEGAL } from './legal'
import { cardFile } from './metadata'

/**
 * The share picture of one page in one language, generated rather than hand-drawn: the logo with box, the name, the
 * page's own title, and the line under it, on the page's dark ground with the caption yellow.
 *
 * Next renders each once at build time and serves it as a static PNG. Kept to ImageResponse's flexbox subset and its
 * built-in font: fetching a web font here would make the card a network round trip that fails closed to a blank image
 * the first time the font host is slow.
 */
export const CARD_SIZE = { width: 1200, height: 630 } as const

/** The page's dark ground and its text; the logo with box keeps its own caption yellow and ink. */
const GROUND = '#1C1814'
const INK = '#F3EFE7'

export const CARDS = LOCALES.flatMap((locale) => PAGES.map((path) => ({ locale, path, file: cardFile(locale, path) })))

/** The title a card carries: the page's own title, without the name the card already shows. */
export function cardTitle(locale: Locale, path: SitePath): string {
  const t = dictionaries[locale]
  if (path === '') return t.meta.card.line
  if (path === '/privacy' || path === '/terms') return LEGAL[locale][path.slice(1) as 'privacy' | 'terms'].title
  return t.meta[path].title
}

export function cardResponse(locale: Locale, path: SitePath): ImageResponse {
  const { card } = dictionaries[locale].meta
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '80px',
        background: GROUND,
        color: INK,
        fontFamily: 'sans-serif',
      }}
    >
      <div style={{ display: 'flex', fontSize: 40, letterSpacing: 4, opacity: 0.8 }}>trady.efolusi.com</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
          <svg viewBox={BRAND_VIEWBOX} width={132} height={132} role="img" aria-label="Trady">
            <path d={BRAND_BOX.path} fill={BRAND_BOX.fill} />
            <path d={BRAND_INK.path} fill={BRAND_INK.fill} />
          </svg>
          <div style={{ display: 'flex', fontSize: 132, fontWeight: 800, lineHeight: 1 }}>Trady</div>
        </div>
        <div style={{ display: 'flex', fontSize: 52, fontWeight: 500, maxWidth: 1040, color: BRAND_BOX.fill }}>
          {cardTitle(locale, path)}
        </div>
      </div>
      <div style={{ display: 'flex', fontSize: 34, opacity: 0.85 }}>{card.foot}</div>
    </div>,
    { ...CARD_SIZE },
  )
}
