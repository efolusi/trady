import { ImageResponse } from 'next/og'
import { BRAND_BOX, BRAND_BOX_TRANSFORM, BRAND_MARK_PATH, BRAND_MARK_VIEWBOX } from '@/components/brand-mark-path'
import { dictionaries, type Locale } from './i18n'

/**
 * The social-share card of one language, generated rather than hand-drawn.
 *
 * Next renders it once at build time and serves it as a static PNG. Kept to
 * ImageResponse's flexbox subset and its built-in font: fetching a web font
 * here would make the card a network round trip that fails closed to a blank
 * image the first time the font host is slow.
 */
export const CARD_SIZE = { width: 1200, height: 630 } as const

/** The page's dark ground and its text; the logo with box keeps its own caption yellow and ink. */
const GROUND = '#1C1814'
const INK = '#F3EFE7'

export function cardResponse(locale: Locale): ImageResponse {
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
      <div style={{ display: 'flex', fontSize: 40, letterSpacing: 4, opacity: 0.8 }}>
        trady.efolusi.com
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
          <svg viewBox={BRAND_MARK_VIEWBOX} width={132} height={132} role="img" aria-label="Trady">
            <rect width="64" height="64" rx={BRAND_BOX.radius} fill={BRAND_BOX.fill} />
            <path transform={BRAND_BOX_TRANSFORM} d={BRAND_MARK_PATH} fill={BRAND_BOX.ink} />
          </svg>
          <div style={{ display: 'flex', fontSize: 132, fontWeight: 800, lineHeight: 1 }}>
            Trady
          </div>
        </div>
        <div style={{ display: 'flex', fontSize: 52, fontWeight: 500, maxWidth: 960 }}>
          {card.line}
        </div>
      </div>
      <div style={{ display: 'flex', fontSize: 34, opacity: 0.85 }}>{card.foot}</div>
    </div>,
    { ...CARD_SIZE },
  )
}
