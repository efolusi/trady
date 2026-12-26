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

describe('the header between 1081 and 1240px', () => {
  it('folds the links into the phone menu instead of hiding the GitHub icon', () => {
    expect(site).toContain('@media (min-width:1081px) and (max-width:1240px){.nav-links{display:none}.menu-btn{display:inline-grid}}')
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
  // The rule: a control that follows running text stands --space-4 under its last line; a badge over a heading stands
  // --space-3 above it. Each gap below is the sum of a container's gap and a margin, so both halves are pinned.
  const parts = read('design-parts.css')
  const meridianPart = (f: string) => readFileSync(join(process.cwd(), 'node_modules/@efolusi/meridian', f), 'utf8')

  it('stands the badge of a plan or a compare card 12px above the card heading', () => {
    // The badge sat at the top of a 48px row: 40px over the plan heading, 32px over the compare card heading.
    expect(rule(css, '.card-head')).toContain('align-items:flex-end')
    expect(rule(css, '.card')).toContain('gap:var(--space-2)')
    expect(rule(css, '.card>.card-head')).toBe('margin-bottom:calc(var(--space-3) - var(--space-2))')
    expect(rule(css, '.plan')).toContain('gap:var(--space-4)')
    expect(rule(css, '.plan>.card-head')).toBe('margin-bottom:calc(var(--space-3) - var(--space-4))')
  })

  it('stands the badge of a catalog card 12px above its title', () => {
    // Centred in the 48px head, the badge stood 28px over the title.
    expect(meridianPart('marketing/FeatureCard.css')).toMatch(/\.ef-feature-card\{[^}]*flex-direction:column;gap:var\(--space-4\)/)
    expect(rule(parts, '.ef-feature-card__head')).toBe('align-items:flex-end')
    expect(rule(parts, '.ef-feature-card__head+.ef-feature-card__title')).toBe('margin-top:calc(var(--space-3) - var(--space-4))')
  })

  it('stands the button under the share lede 16px below it', () => {
    // The head's 12px gap and a 16px margin put it 28px down.
    expect(meridianPart('marketing/Section.css')).toMatch(/\.ef-section-head\{[^}]*gap:var\(--space-3\)/)
    expect(rule(read('home.css'), '.share-grid .ef-section-head .btn-row')).toBe('margin-top:calc(var(--space-4) - var(--space-3))')
  })

  it('stands the agent chips 16px under the lede, on the home page and in the docs', () => {
    // 24px on the home page; in the docs the head's 16px gap and the 24px margin made 40px.
    expect(rule(css, '.agents')).toContain('margin-top:var(--space-4)')
    expect(rule(css, '.sec-head')).toContain('gap:var(--space-4)')
    expect(rule(css, '.sec-head>.agents')).toBe('margin-top:0')
  })

  it('stands a plan button 16px under the last line of its list', () => {
    // The list's 16px bottom margin and the card's 16px gap made 32px.
    expect(rule(css, '.plan ul')).toContain('margin-block:var(--space-4) 0')
  })
})
