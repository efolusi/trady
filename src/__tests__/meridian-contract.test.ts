import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { viewport } from '@/lib/metadata'

/**
 * What the site takes from the installed Meridian, checked against the package itself.
 *
 * A `var()` of a token Meridian no longer defines fails without a word: the declaration
 * is dropped and the browser falls back to its default. A colour copied out of Meridian
 * by hand (the browser bar) stays behind when Meridian moves. And a band that must stay
 * dark in both themes goes light when the token under it changes meaning. Each of these
 * happened in the move from 1.21 to 2.x; each is pinned here against the package that is
 * installed, so the next bump fails here first.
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
const meridianCss = [
  ...readdirSync(MERIDIAN)
    .filter((name) => name.endsWith('.css'))
    .map((name) => join(MERIDIAN, name)),
  ...cssFiles(join(MERIDIAN, 'tokens')),
]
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

/** The tokens one rule of the site's CSS reads for `property`. */
function tokensOf(selector: string, property: string): string[] {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
  const bodies = [...siteCss.matchAll(new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`, 'g'))].map((m) => m[1] ?? '')
  expect(bodies.length, `no rule for ${selector}`).toBeGreaterThan(0)
  return bodies.flatMap((body) =>
    [...body.matchAll(new RegExp(`(?:^|\\n)\\s*${property}\\s*:\\s*var\\((--[a-zA-Z0-9-]+)\\)`, 'g'))].map((m) => m[1] as string),
  )
}

describe('the tokens the site reads', () => {
  it('are each defined by the site or by the installed Meridian', () => {
    const defined = new Set([...definedIn(siteCss), ...definedIn(meridianCss)])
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

describe('the brown band', () => {
  const fill = tokensOf('.mk-site .mk-section--brand', 'background')
  const inks = [
    ...tokensOf('.mk-site .mk-section--brand', 'color'),
    ...tokensOf('.mk-site .mk-section--brand .mk-lede,\n.mk-site .mk-section--brand .mk-prose,\n.mk-site .mk-section--brand .mk-eyebrow', 'color'),
    ...tokensOf('.paidLede', 'color'),
    ...tokensOf('.paidHead .title', 'color'),
    ...tokensOf('.paid p', 'color'),
    ...tokensOf('.paidTitle', 'color'),
  ]

  it('is one dark fill, the same in both themes', () => {
    expect(fill).toHaveLength(1)
    const [token] = fill as [string]
    expect(resolve(light, token)).toBe(resolve(dark, token))
    expect(luminance(resolve(light, token))).toBeLessThan(0.05)
  })

  it('carries text that reads at 4.5:1 or more on it, in both themes', () => {
    const [token] = fill as [string]
    expect(inks.length).toBeGreaterThanOrEqual(6)
    for (const theme of [light, dark]) {
      for (const ink of inks) {
        expect(contrast(resolve(theme, ink), resolve(theme, token)), ink).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})
