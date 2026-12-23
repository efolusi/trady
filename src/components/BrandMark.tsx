import { BRAND_BOX, BRAND_BOX_TRANSFORM, BRAND_MARK_PATH, BRAND_MARK_VIEWBOX } from './brand-mark-path'

/**
 * The product mark in UI. Decorative: the wordmark beside it carries the name.
 *
 * `boxed` draws the form with box (header): the caption-yellow square with the ink mark, the same
 * colours in both themes. Without it the bare mark takes `currentColor`, which `.logo-bare` sets to
 * the accent ink (#8A6100 light, #FFD400 dark).
 */
export function BrandMark({ size = 28, boxed = false }: { size?: number; boxed?: boolean }) {
  return (
    <svg
      className={boxed ? 'logo-box' : 'logo-bare'}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={BRAND_MARK_VIEWBOX}
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      {boxed ? (
        <>
          <rect width="64" height="64" rx={BRAND_BOX.radius} fill={BRAND_BOX.fill} />
          <path transform={BRAND_BOX_TRANSFORM} d={BRAND_MARK_PATH} fill={BRAND_BOX.ink} />
        </>
      ) : (
        <path d={BRAND_MARK_PATH} fill="currentColor" />
      )}
    </svg>
  )
}
