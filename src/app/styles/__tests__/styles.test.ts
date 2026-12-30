import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ROWS } from '../../../content/catalog'
import { DEMO_CAPTION, DEMO_CLIP } from '../../../lib/demo-run'

/**
 * What the stylesheets promise, read from the CSS as the browser gets it (the files in the order RootDocument
 * loads them). Motion: nothing moves for more than 5 seconds by itself, nothing needs a button to stop, and
 * reduced motion shows the finished frame.
 */
const dir = join(process.cwd(), 'src/app/styles')
const read = (f: string) => readFileSync(join(dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const meridian = ['marketing/Thread.css', 'marketing/Reveal.css', 'marketing/Counter.css'].map((f) =>
  readFileSync(join(process.cwd(), 'node_modules/@efolusi/meridian', f), 'utf8'),
)
const css = [...meridian, ...['base.css', 'design-parts.css', 'home.css', 'site.css'].map(read)].join('\n')
const site = read('site.css')

/** The body of the first rule whose selector is exactly `selector` (the top-level one; a later copy sits in an @media). */
function rule(source: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const all = [...source.matchAll(new RegExp(`(?:^|[}/])\\s*${escaped}\\{([^}]*)\\}`, 'gm'))]
  return all[0]?.[1] ?? ''
}
const seconds = (value: string) => (value.endsWith('ms') ? Number.parseFloat(value) / 1000 : Number.parseFloat(value))

describe('motion comes to rest', () => {
  it('rests the caption line at the poster frame, and fills it once, ending there within 5 seconds', () => {
    expect(rule(site, '.karaoke span::after')).toContain('animation:none')
    expect(rule(site, '.karaoke span::after')).toContain('clip-path:inset(0 var(--rest,0) 0 0)')
    expect(css).toMatch(/@keyframes fill\{[\s\S]*?100%\{clip-path:inset\(0 var\(--rest,0\) 0 0\)\}\}/)
    const run = rule(site, '.karaoke.run span::after')
    expect(run).toContain('animation-iteration-count:1')
    expect(run).toContain('animation-fill-mode:both')
    const duration = seconds(/animation-duration:([\d.]+m?s)/.exec(run)?.[1] ?? '99s')
    const delays = [...css.matchAll(/\.karaoke span:nth-child\(\d\)::after\{animation-delay:([\d.]+m?s)\}/g)].map((m) => seconds(m[1] ?? '0'))
    expect(delays.length).toBeGreaterThan(0)
    expect(Math.max(0, ...delays) + duration).toBeLessThanOrEqual(5)
  })

  it('fills each word of the resting caption line as far as the poster frame has it', () => {
    // Read off the poster itself: "So what ch" is yellow, so "changed," is under a third filled.
    const rests = DEMO_CAPTION.map(({ from, to }, i) => {
      const filled = Math.min(1, Math.max(0, (DEMO_CLIP.posterSec - from) / (to - from)))
      const own = new RegExp(`\\.karaoke span:nth-child\\(${i + 1}\\)\\{--rest:([\\d.]+)%\\}`).exec(site)?.[1]
      expect(Number(own ?? 0), `word ${i + 1}`).toBeCloseTo((1 - filled) * 100, 1)
      return filled
    })
    expect(rests.slice(0, 2)).toEqual([1, 1])
    expect(rests[2]).toBeGreaterThan(0)
    expect(rests[2]).toBeLessThan(1 / 3)
    expect(rests[3]).toBe(0)
  })

  it('runs the dashes of a picture a few times and stops within 5 seconds', () => {
    expect(rule(site, '.flow-line')).toBe('animation:none')
    const [, dur, count] = /animation:flow ([\d.]+m?s) linear (\d+)/.exec(rule(site, '.ef-stage.run .flow-line')) ?? []
    expect(seconds(dur ?? '99s') * Number(count)).toBeLessThanOrEqual(5)
  })

  it('loops nothing forever in the site’s own rules once site.css is applied', () => {
    const infinite = [...css.matchAll(/([^{}]+)\{[^}]*animation:[^;}]*infinite[^}]*\}/g)].map((m) => (m[1] ?? '').trim())
    for (const selector of infinite) expect(['.karaoke span::after'], selector).toContain(selector)
  })

  it('shows the finished frame under reduced motion', () => {
    // No rule gives some words of the caption line another fill than their own rest point.
    expect(css).not.toMatch(/\.karaoke span:nth-child\([^)]*\)::after\{[^}]*clip-path/)
    expect(site).toMatch(/@media \(prefers-reduced-motion:reduce\)\{\.karaoke\.run span::after\{animation:none\}\.ef-stage\.run \.flow-line\{animation:none\}\}/)
  })
})

describe('the values of the stylesheets', () => {
  // A value is written once, in a :root block, and every rule reads it by name. A picture's circle (50%), a size that
  // follows its box (em, cqw) and a 3px corner, which Meridian has no step for, are no tokens.
  const ROOT = /^:root(?:\[data-theme="dark"\]|:not\(\[data-theme="light"\]\))?$/
  const rules = ['base.css', 'design-parts.css', 'home.css', 'site.css'].flatMap((file) =>
    [...read(file).matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .map((m) => ({ selector: (m[1] ?? '').trim(), body: m[2] ?? '' }))
      .filter(({ selector }) => !ROOT.test(selector))
      .flatMap(({ selector, body }) => body.split(';').map((d) => ({ at: `${file} ${selector}`, d: d.trim() }))),
  )
  const found = (wrong: (declaration: string) => boolean) => rules.filter(({ d }) => wrong(d)).map(({ at, d }) => `${at} { ${d} }`)

  it('reads the declarations of all four files', () => {
    expect(rules.length).toBeGreaterThan(1000)
  })

  it('name every colour: no hex value in a rule', () => {
    expect(found((d) => /#[0-9a-f]{3,8}\b/i.test(d))).toEqual([])
  })

  it('take every corner and type size in px from a token', () => {
    expect(found((d) => /^border-radius:/.test(d) && /\d+px/.test(d) && d !== 'border-radius:3px')).toEqual([])
    expect(found((d) => /^font(?:-size)?:/.test(d) && /(?:^|[\s:])[\d.]+px/.test(d))).toEqual([])
  })

  it('take every easing curve from a token', () => {
    const literal = (d: string) => /\bease(?:-in|-out|-in-out)?\b|cubic-bezier/.test(d.replace(/var\([^)]*\)/g, ''))
    expect(found((d) => /^(?:transition|animation)/.test(d) && literal(d))).toEqual([])
  })
})

describe('what stays on screen while the page scrolls', () => {
  it('is only the site header and the docs contents, never a section heading', () => {
    const sticky = [...css.matchAll(/([^{}]+)\{[^}]*position:sticky[^}]*\}/g)].map((m) => (m[1] ?? '').trim())
    expect(sticky.sort()).toEqual(['.site-header', '.toc'])
  })
})

describe('a heading in a split section', () => {
  it('has no bottom margin of its own: the grid gap is the space under it', () => {
    const margins = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)]
      .filter((m) => (m[1] ?? '').split(',').some((s) => s.trim() === '.split>.sec-head'))
      .flatMap((m) => [...(m[2] ?? '').matchAll(/margin-bottom:([^;]+)/g)].map((d) => d[1]))
    expect(margins).toEqual(['0'])
  })
})

describe('the header', () => {
  it('sets the first menu link 32px from the logo: the bar gap and the menu margin add up to 32', () => {
    expect(rule(css, '.bar')).toContain('gap:var(--space-6)')
    expect(rule(site, '.nav-links')).toBe('margin-inline-start:calc(32px - var(--space-6))')
  })
})

describe('a page without JavaScript', () => {
  it('hides the controls that need it, and keeps the page readable', () => {
    expect(site).toContain('html:not(.js) .menu-btn,html:not(.js) .theme-btn,html:not(.js) .copy,html:not(.js) .player-play{display:none}')
  })
})

describe('the download page', () => {
  it('draws each system card as tall as its content, top-aligned, with the files right under the command, and lets the install line wrap without cutting a word', () => {
    expect(rule(site, '.os-cards')).toBe('align-items:start')
    expect(site).not.toMatch(/\.card\.os>\.files\{[^}]*margin-top:auto/)
    expect(rule(site, '.os .cmd-long code')).toBe('overflow-wrap:normal;word-break:normal;white-space:normal')
  })
})

describe('the home hero', () => {
  it('sets the clip card on the right edge line of the page', () => {
    expect(site).toContain('@media (min-width:1081px){.hero-post{inset-inline-end:0}}')
  })
})

describe('the header standard', () => {
  // With four links and the standard's tools the header fits from 1081px: by the fonts' advance widths it leaves 77px
  // (English) and 26px (Indonesian) at 1081px, so the links stay out there and fold into the menu only up to 1080px.
  it('folds the links into the menu up to 1080px, and moves the tools into it below 860px', () => {
    expect(css).toContain('@media (max-width:1080px){.nav-links{display:none}.menu-btn{display:inline-grid}}')
    expect(css).not.toMatch(/min-width:1081px\)[^{]*\{[^}]*\.nav-links\{display:none\}/)
    expect(css).toContain('@media (min-width:860px){.mnav-download,.mnav-tools{display:none}}')
    expect(css).toContain('@media (max-width:859px){.js .head-actions>:not(.menu-btn){display:none}html:not(.js) .head-actions>:not(.lang){display:none}}')
  })

  it('keeps the logo word at every width', () => {
    expect(css).not.toMatch(/\.logo>span[^{]*\{display:none\}/)
  })

  it('draws the bar 76px high on an even, opaque ground', () => {
    expect(rule(css, '.bar')).toContain('height:76px')
    const ground = rule(css, '.site-header')
    expect(ground).toContain('background:var(--surface-page)')
    expect(ground).not.toMatch(/color-mix|transparent|backdrop-filter|opacity/)
  })

  it('makes every tool 44px high: language, theme and GitHub edged in --border-control with --radius-md', () => {
    expect(rule(css, '.icon-btn')).toContain('width:var(--tap);height:var(--tap)')
    expect(css).toMatch(/--tap:44px/)
    expect(rule(css, '.site-header .icon-btn')).toBe('border-radius:var(--radius-md);border-color:var(--border-control)')
    const lang = rule(css, '.lang')
    for (const part of ['height:44px', 'min-width:44px', 'padding:0 var(--space-2-5)', 'border-radius:var(--radius-md)', 'border:1px solid var(--border-control)', 'font:600 var(--text-sm)/1 var(--font-sans)'])
      expect(lang).toContain(part)
    expect(rule(css, '.head-download,.mnav-download')).toBe('--h:44px;padding:0 var(--space-4);border-radius:var(--radius-md);font-size:var(--text-md)')
    expect(rule(css, '.btn')).toContain('height:var(--h)')
  })

  it('spaces the tools 8px apart and the links 4px apart with 10 by 14px padding', () => {
    expect(rule(css, '.head-actions')).toContain('gap:var(--space-2)')
    expect(rule(css, '.nav-links')).toContain('gap:var(--space-1)')
    expect(rule(css, '.nav-links a')).toContain('padding:var(--space-2-5) 14px')
  })
})

describe('the focus tooltip of an icon-only control', () => {
  it('is not drawn at rest, so it takes no room, and is drawn on keyboard focus', () => {
    expect(rule(site, '.tip::after')).toContain('display:none')
    expect(rule(site, '.tip::after')).not.toContain('visibility')
    expect(rule(site, '.tip:focus-visible::after')).toBe('display:block')
  })

  it('ends at the menu button\'s end and starts at the first phone menu tool\'s start', () => {
    expect(rule(site, '.menu-btn.tip::after')).toBe('inset-inline:auto 0;translate:none')
    expect(rule(site, '.mnav-tools>.tip:first-child::after')).toBe('inset-inline:0 auto;translate:none')
  })

  it('is not drawn once Escape set .tip-off, on focus or on hover, and the language link shows it on hover', () => {
    expect(rule(site, '.tip.tip-off:focus-visible::after,.tip.tip-off:hover::after')).toBe('display:none')
    expect(site).toContain('@media (hover:hover){.lang.tip:hover::after{display:block}}')
    expect(site.indexOf('.tip.tip-off:focus-visible::after')).toBeGreaterThan(site.indexOf('.lang.tip:hover::after'))
  })
})

describe('the home hero from 761 to 1080px', () => {
  it('ends the tool-call card before the clip card, so they never overlap', () => {
    expect(site).toContain('@media (min-width:761px) and (max-width:1080px){.hero-tool{width:calc(100% - 280px - 2 * var(--space-6) - var(--space-4))}}')
  })
})

describe('the plan matrix', () => {
  it('shows every row, with no inner scroll capped at the screen height', () => {
    expect(css).toContain('.matrix-sec{--ef-feature-matrix-height:none}')
  })
})

describe('the free plan note', () => {
  it('keeps its words together on one line', () => {
    expect(css).toMatch(/\.plan \.price small\{[^}]*white-space:nowrap/)
  })

  it('lines up with the price when it wraps under it, so the space beside the price is a gap and not its own margin', () => {
    // A margin on the note stays when the note wraps, and sat it 8px in from the price's left edge.
    expect(rule(css, '.plan .price small')).not.toMatch(/margin/)
    const price = rule(css, '.plan .price')
    expect(price).toContain('display:flex')
    expect(price).toContain('flex-wrap:wrap')
    expect(price).toContain('align-items:baseline')
    expect(price).toMatch(/(?:^|;)(?:column-)?gap:[^;]*var\(--space-2\)/)
  })
})

describe('the rail line of the home page', () => {
  const home = read('home.css')

  it('is drawn per step, so its ends come from the steps and never from a fixed offset', () => {
    // A line 28px in from both ends of the list left a stub past the first or last dot once a step was taller than 96px.
    expect(home).not.toMatch(/\.rail::(?:before|after)\{/)
    expect(home).not.toMatch(/\.rail[^{]*\{[^}]*inset-block:\d/)
    expect(rule(home, '.rail>li::before')).toBe('top:0;bottom:50%')
    expect(rule(home, '.rail>li::after')).toBe('top:50%;bottom:0')
    expect(rule(home, '.rail>li:first-child::before,.rail>li:last-child::after')).toBe('content:none')
  })

  it('meets each dot at its centre: the dot sits in the middle of its step, the line on the dot\'s middle', () => {
    const step = rule(home, '.rail-step')
    expect(step).toContain('align-items:center')
    const [top, , bottom] = (/(?:^|;)padding:([^;]+)/.exec(step)?.[1] ?? '').split(' ')
    expect(top).toBe(bottom)
    expect(rule(home, '.rail>li::before,.rail>li::after')).toContain('inset-inline-start:19px;width:2px')
    expect(rule(home, '.rail-dot')).toContain('width:40px')
  })
})

describe('a chip, badge or button next to text', () => {
  // The gaps are minimums (16px after running text, 12px over a heading); the wider gaps set on purpose stay.
  it('keeps the approved wider gaps of the chips, the plan list and the share button', () => {
    expect(rule(css, '.agents')).toContain('margin-top:var(--space-6)')
    expect(rule(css, '.plan ul')).toMatch(/margin-block:var\(--space-4\)(;|$)/)
    expect(rule(read('home.css'), '.share-grid .ef-section-head .btn-row')).toBe('margin-top:var(--space-4)')
  })

  it('keeps a badge at the top of its card head, not pulled down onto the heading', () => {
    expect(rule(css, '.card-head')).toContain('align-items:flex-start')
    expect(rule(css, '.card>.card-head')).toBe('')
    expect(rule(css, '.plan>.card-head')).toBe('')
    expect(rule(css, '.ef-feature-card__head+.ef-feature-card__title')).toBe('')
  })
})

describe('the compare table', () => {
  // A row divider through the tinted Trady column is drawn as clearly as the plain divider on a plain cell, in both
  // themes. The plain divider kept on the tint was fainter there (1.16 against 1.21 light, 1.19 against 1.28 dark).
  const base = readFileSync(join(dir, 'base.css'), 'utf8')
  const hex = (block: string, name: string): string => {
    const v = new RegExp(`--${name}:([^;]+);`).exec(block)?.[1] ?? ''
    return v.startsWith('var(--') ? hex(block, v.slice(6, -1)) || hex(base, v.slice(6, -1)) : v
  }
  const lum = (h: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0)
  }
  const ratio = (a: string, b: string) => {
    const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m)
    return ((x ?? 0) + 0.05) / ((y ?? 0) + 0.05)
  }
  const mix = (a: string, b: string, p: number) =>
    `#${[1, 3, 5].map((i) => Math.round(Number.parseInt(a.slice(i, i + 2), 16) * p + Number.parseInt(b.slice(i, i + 2), 16) * (1 - p)).toString(16).padStart(2, '0')).join('')}`
  const light = /:root\{([\s\S]*?)\n\}/.exec(base)?.[1] ?? ''
  const dark = /:root\[data-theme="dark"\]\{([\s\S]*?)\n\}/.exec(base)?.[1] ?? ''
  // The card ground the table sits on, from Meridian's colour tokens.
  const colors = readFileSync(join(process.cwd(), 'node_modules/@efolusi/meridian/tokens/colors.css'), 'utf8')
  const card = (theme: string) => new RegExp(`${theme === 'dark' ? '\\[data-theme="dark"\\]' : ':root, \\[data-theme="light"\\]'} \\{[^}]*?--surface-card: (#[0-9A-F]{6});`).exec(colors)?.[1] ?? ''

  it('draws the divider through the tinted column in its own colour', () => {
    expect(rule(css, '.ctable td.us')).toContain('background:color-mix(in srgb,var(--accent-subtle) 55%,transparent)')
    expect(rule(css, '.ctable td.us')).toContain('border-top-color:var(--accent-subtle-line)')
  })

  it.each([
    ['light', light],
    ['dark', dark],
  ] as const)('gives that divider at least the plain divider’s contrast, in %s', (theme, block) => {
    const ground = card(theme)
    expect(ground).toMatch(/^#[0-9A-F]{6}$/)
    const tint = mix(hex(block, 'accent-subtle'), ground, 0.55)
    expect(ratio(hex(block, 'accent-subtle-line'), tint)).toBeGreaterThanOrEqual(ratio(hex(block, 'border-default'), ground))
  })
})

describe('the clips grid of the home page', () => {
  const home = read('home.css')
  const small = (ROWS.find((r) => r.key === 'clips')?.cells.length ?? 0) - 1

  it('keeps the live lead card: two of four columns over two rows, four small cards beside it, the rest in whole rows of four', () => {
    expect(rule(home, '.clips-grid')).toBe('grid-template-columns:repeat(4,minmax(0,1fr))')
    expect(rule(home, '.clips-grid .lead-card')).toBe('grid-column:span 2;grid-row:span 2')
    expect(home).not.toMatch(/\.clips-grid[^{]*\{[^}]*grid-row:span 3/)
    // Beside the lead card: two columns by two rows. Under it: rows of four.
    expect(small).toBe(8)
    expect((small - 4) % 4).toBe(0)
  })

  it('keeps the live tablet and phone forms, where the small cards go two to a row, then one', () => {
    expect(home).toContain('@media (max-width:1080px){.cat-intro,.cat-split{grid-template-columns:minmax(0,1fr)}.grid-4,.clips-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}')
    expect(home).toMatch(/@media \(max-width:760px\)\{[^\n]*\.clips-grid \.lead-card\{grid-column:auto;grid-row:auto\}/)
    expect(small % 2).toBe(0)
  })
})

describe('the current page in the header', () => {
  it('marks the current link with the ground and semibold only: no shadow, border or underline', () => {
    const current = [...css.matchAll(/\.nav-links a\[aria-current="page"\][^{]*\{([^}]*)\}/g)].map((m) => m[1]).join(';')
    expect(current).toContain('background:var(--surface-sunken)')
    expect(current).not.toMatch(/box-shadow|border|text-decoration|outline/)
  })
})
