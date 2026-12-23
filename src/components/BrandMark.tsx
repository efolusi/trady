/**
 * The Trady logo as efolusi/efolusi brand/logos draws it, served from public/brand/logos byte for byte: with box in
 * the header (trady-box-light.svg, trady-box-dark.svg), without box in the footer (trady-light.svg in #8A6100,
 * trady-dark.svg in #FFD400). Each form has its light and its dark file; the theme shows one. Decorative: the
 * wordmark beside it carries the name.
 */
export function BrandMark({ size = 28, boxed = false, eager = false }: { size?: number; boxed?: boolean; eager?: boolean }) {
  const name = boxed ? 'trady-box' : 'trady'
  const load = eager ? ({ fetchPriority: 'high' } as const) : ({ loading: 'lazy' } as const)
  return (
    <span className={boxed ? 'logo-mark logo-box' : 'logo-mark logo-bare'} aria-hidden="true">
      <img className="logo-light" src={`/brand/logos/${name}-light.svg`} width={size} height={size} alt="" {...load} />
      <img className="logo-dark" src={`/brand/logos/${name}-dark.svg`} width={size} height={size} alt="" {...load} />
    </span>
  )
}
