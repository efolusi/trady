import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { viewport } from '@/lib/metadata'

/**
 * What the site takes from the installed Meridian, checked against the package itself.
 *
 * A `var()` of a token Meridian no longer defines fails without a word: the declaration
 * is dropped and the browser falls back to its default. A colour copied out of Meridian
 * by hand (the browser bar) stays behind when Meridian moves. Both happened in the move
 * from 1.21 to 2.x; each is pinned here against the package that is installed, so the next
 * bump fails here first. The contrast of the round-2 design's colour pairs, light and dark,
 * was measured with the design (its measure/contrast.txt) and is held by Lighthouse in the walk.
 */
const ROOT = process.cwd()
const MERIDIAN = join(ROOT, 'node_modules/@efolusi/meridian')

function cssFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return cssFiles(path)
    return path.endsWith('.css') ? [path] : []
  })
}

function definedIn(css: string): Set<string> {
  return new Set([...css.matchAll(/(--[a-zA-Z0-9-]+)\s*:/g)].map((m) => m[1] as string))
}

const siteCss = cssFiles(join(ROOT, 'src'))
  .map((path) => readFileSync(path, 'utf8'))
  .join('\n')
// Meridian's token files alone: components.css also defines properties, but only on the component that reads them,
// so the site's own markup would find them empty.
const meridianTokens = cssFiles(join(MERIDIAN, 'tokens'))
  .map((path) => readFileSync(path, 'utf8'))
  .join('\n')
const colors = readFileSync(join(MERIDIAN, 'tokens/colors.css'), 'utf8')

/** The declarations of the first block whose selector is exactly `selector`. */
function block(css: string, selector: string): Map<string, string> {
  const start = css.indexOf(`${selector} {`)
  expect(start, `no block ${selector}`).toBeGreaterThan(-1)
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start))
  return new Map([...body.matchAll(/(--[a-zA-Z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1] as string, (m[2] as string).trim()]))
}

const light = block(colors, ':root, [data-theme="light"]')
const dark = new Map([...light, ...block(colors, '[data-theme="dark"]')])

/** A token's value in one theme, following `var()` until it is a colour. */
function resolve(theme: Map<string, string>, name: string): string {
  const value = theme.get(name)
  expect(value, `${name} is not defined`).toBeDefined()
  const ref = /^var\((--[a-zA-Z0-9-]+)\)$/.exec(value as string)
  return ref ? resolve(theme, ref[1] as string) : (value as string).toUpperCase()
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

describe('the tokens the site reads', () => {
  it('are each defined by the site or by the token files of the installed Meridian', () => {
    const defined = new Set([...definedIn(siteCss), ...definedIn(meridianTokens)])
    const read = new Set([...siteCss.matchAll(/var\((--[a-zA-Z0-9-]+)/g)].map((m) => m[1] as string))
    expect([...read].filter((name) => !defined.has(name)).sort()).toEqual([])
  })
})

describe('the browser bar', () => {
  it('takes the page colour of each theme from the installed Meridian', () => {
    const colours = viewport.themeColor as { media: string; color: string }[]
    const of = (scheme: string) => colours.find((c) => c.media.includes(scheme))?.color.toUpperCase()
    expect(of('light')).toBe(resolve(light, '--surface-page'))
    expect(of('dark')).toBe(resolve(dark, '--surface-page'))
  })
})

describe('the logo', () => {
  it('without box reads at 3:1 or more on the page, in both themes (#8A6100 light, #FFD400 dark)', () => {
    expect(contrast('#8A6100', resolve(light, '--surface-page'))).toBeGreaterThanOrEqual(3)
    expect(contrast('#FFD400', resolve(dark, '--surface-page'))).toBeGreaterThanOrEqual(3)
  })

  it('with box draws its ink mark at 3:1 or more on the caption yellow', () => {
    expect(contrast('#1E1A14', '#FFD400')).toBeGreaterThanOrEqual(3)
  })

  it('shows the dark file only on the dark page', () => {
    expect(siteCss).toContain('.logo-mark .logo-dark,[data-theme="dark"] .logo-mark .logo-light{display:none}')
    expect(siteCss).toContain('[data-theme="dark"] .logo-mark .logo-dark{display:block}')
  })
})
