import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DEMO_CAPTION, DEMO_CLIP } from '../../../lib/demo-run'

/**
 * What the stylesheets promise, read from the CSS as the browser gets it (the files in the order RootDocument
 * loads them). Motion: nothing moves for more than 5 seconds by itself, nothing needs a button to stop, and
 * reduced motion shows the finished frame.
 */
const dir = join(process.cwd(), 'src/app/styles')
const read = (f: string) => readFileSync(join(dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const meridian = ['marketing/Marquee.css', 'marketing/Thread.css', 'marketing/Reveal.css', 'marketing/Counter.css'].map((f) =>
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

  it('stands the strip of commands still, and moves it only under the pointer or by hand', () => {
    expect(rule(site, '.ef-marquee__track')).toBe('animation-play-state:paused')
    expect(site).toMatch(/@media \(hover:hover\)\{\.ef-marquee:hover \.ef-marquee__track\{animation-play-state:running\}\}/)
    expect(rule(site, '.ef-marquee__viewport')).toContain('overflow-x:auto')
  })

  it('loops nothing forever in the site’s own rules once site.css is applied', () => {
    // The only infinite animation left is the marquee's track, which stands paused unless pointed at.
    const infinite = [...css.matchAll(/([^{}]+)\{[^}]*animation:[^;}]*infinite[^}]*\}/g)].map((m) => (m[1] ?? '').trim())
    for (const selector of infinite) expect(['.karaoke span::after', '.ef-marquee__track'], selector).toContain(selector)
  })

  it('shows the finished frame under reduced motion', () => {
    // No rule gives some words of the caption line another fill than their own rest point.
    expect(css).not.toMatch(/\.karaoke span:nth-child\([^)]*\)::after\{[^}]*clip-path/)
    expect(site).toMatch(/@media \(prefers-reduced-motion:reduce\)\{\.karaoke\.run span::after\{animation:none\}\.ef-stage\.run \.flow-line\{animation:none\}\}/)
    expect(css).toMatch(/@media \(prefers-reduced-motion:reduce\)\{[\s\S]*?\.ef-marquee__track\{animation:none\}/)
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

describe('the header above 1080px', () => {
  // With four links and the one Download button the header fits from 1081px: by the fonts' advance widths it leaves
  // 98px (English) and 47px (Indonesian) at 1081px, so the links stay out and the menu stays folded away.
  it('shows the links and no menu button, and keeps every tool', () => {
    expect(css).toContain('@media (max-width:1080px){.nav-links{display:none}.menu-btn{display:inline-grid}.hide-s{display:none}}')
    expect(css).not.toMatch(/min-width:1081px\)[^{]*\{[^}]*\.nav-links\{display:none\}/)
    expect(css).not.toMatch(/btn-secondary\.hide-s\{display:none\}/)
  })
})

describe('the strip of commands', () => {
  it('shows the commands lowercase, as they are typed', () => {
    expect(read('design-parts.css')).toContain('.ef-marquee__item{text-transform:none}')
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
