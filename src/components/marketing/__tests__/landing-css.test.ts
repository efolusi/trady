import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * The CSS rules that keep the page usable on a phone. The unit tests do not lay
 * anything out, so each rule is pinned by what it says, and the widths are
 * measured in a browser (see the PR). Breaking one of these fails here first.
 */
const root = process.cwd()
const module_ = readFileSync(join(root, 'src/components/marketing/landing.module.css'), 'utf8')
const globals = readFileSync(join(root, 'src/app/globals.css'), 'utf8')

/** The bodies of every rule whose selector, or the last selector of a group, is exactly `selector`, joined. */
function rule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
  const matches = [...css.matchAll(new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`, 'g'))]
  expect(matches.length, `no rule for ${selector}`).toBeGreaterThan(0)
  return matches.map((m) => m[1] ?? '').join('\n')
}

/** The text of every `@media (max-width: width)` block, braces balanced, joined. */
function media(css: string, width: string): string {
  const marker = `@media (max-width: ${width})`
  const blocks: string[] = []
  for (let start = css.indexOf(marker); start !== -1; start = css.indexOf(marker, start + 1)) {
    let depth = 0
    for (let i = css.indexOf('{', start); i < css.length; i += 1) {
      if (css[i] === '{') depth += 1
      if (css[i] === '}') depth -= 1
      if (depth === 0) {
        blocks.push(css.slice(start, i + 1))
        break
      }
    }
  }
  expect(blocks.length, `no ${marker}`).toBeGreaterThan(0)
  return blocks.join('\n')
}

describe('a line of a command or an output is never cut off', () => {
  it('keeps each word of a command in a sentence in one piece', () => {
    expect(rule(module_, '.word')).toMatch(/white-space:\s*nowrap/)
    expect(rule(module_, '.wordLong')).toMatch(/overflow-wrap:\s*anywhere/)
  })

  it('wraps a long line of a command box or an output box under a hanging indent, so the rest of it shows', () => {
    for (const selector of ['.cmdLine', '.outputLine']) {
      const body = rule(module_, selector)
      expect(body, selector).toMatch(/white-space:\s*pre-wrap/)
      expect(body, selector).toMatch(/overflow-wrap:\s*anywhere/)
      expect(body, selector).toMatch(/padding-inline-start:\s*4ch/)
      expect(body, selector).toMatch(/text-indent:\s*-4ch/)
    }
  })

  it('never scrolls a box sideways, so no part of a line hides past its edge', () => {
    expect(rule(module_, '.cmd,\n.output')).not.toMatch(/overflow-x:\s*auto|white-space:\s*pre;/)
  })

  it('keeps the prompt out of a copied command', () => {
    expect(rule(module_, '.prompt')).toMatch(/user-select:\s*none/)
  })

  it('keeps the prompt inside its box: it does not inherit the hanging indent', () => {
    expect(rule(module_, '.prompt')).toMatch(/text-indent:\s*0/)
  })
})

describe('focus', () => {
  const base = readFileSync(join(root, 'node_modules/@efolusi/meridian/tokens/base.css'), 'utf8')

  it("draws no focus ring of its own: Meridian's brand ring, with its outline for forced colours, is the one", () => {
    expect(base).toMatch(/:focus-visible\{outline:2px solid var\(--focus-ring-color[^}]*box-shadow:var\(--focus-ring/)
    expect(module_).not.toMatch(/:focus-visible/)
    expect(globals).not.toMatch(/:focus-visible/)
    expect(module_).not.toMatch(/outline:\s*none/)
  })

  it('paints the ring in cream on the cocoa band, where the brown ring would not show', () => {
    const band = rule(globals, '.mk-site .mk-section--brand')
    expect(band).toMatch(/--focus-ring-color:\s*var\(--cream-50\);\s*--focus-ring-offset:\s*var\(--tone-cocoa-fill\);/)
    // A custom property resolves its var() where it is declared: without this line the band would
    // inherit the ring the root computed, a white gap and a brown ring under the cream outline.
    expect(band).toMatch(/--focus-ring:\s*0 0 0 2px var\(--focus-ring-offset\),\s*0 0 0 4px var\(--focus-ring-color\);/)
  })
})

describe('a capability', () => {
  it('sets its title on its own line under the label, apart from its body', () => {
    expect(rule(module_, '.item')).toMatch(/display:\s*grid/)
    expect(module_).not.toMatch(/\.item > \*\s*\{[^}]*display:\s*inline/)
    expect(rule(module_, '.itemTitle')).toMatch(/display:\s*block|margin:\s*0;/)
  })
})

describe('control edges', () => {
  it('draws the quiet button with --text-muted, which measures over 3:1 in both themes, and the coming-soon label with --accent-edge', () => {
    expect(globals).toMatch(/\.mk-site \.mk-btn--quiet \{[^}]*border-color:\s*var\(--text-muted\)/)
    expect(rule(module_, '.soon')).toMatch(/border:\s*1px solid var\(--accent-edge\)/)
  })

  it('draws the copper primary button with --accent-edge, as Meridian draws its own, since copper on the light page is under 3:1', () => {
    expect(globals).toMatch(/\.mk-site \.mk-btn--primary \{[^}]*border-color:\s*var\(--accent-edge\)/)
  })
})

describe('buttons on a phone', () => {
  const phone = media(globals, '640px')

  it('are as wide as their column and let the label wrap inside, below 641px', () => {
    expect(phone).toMatch(/\.mk-site main \.mk-btn\s*\{[^}]*white-space:\s*normal/)
    expect(phone).toMatch(/\.mk-site main \.mk-btn\s*\{[^}]*height:\s*auto/)
  })

  it('leave the header links to the footer below 900px, where the header folds them away', () => {
    expect(media(globals, '900px')).toMatch(/\.mk-site \.mk-header__nav\s*\{[^}]*display:\s*none/)
  })

  it('stack the hero buttons at full width in the module as well', () => {
    expect(media(module_, '640px')).toMatch(/\.actions\s*\{[^}]*flex-direction:\s*column/)
  })
})

describe('the table of what it needs', () => {
  it('turns into labelled rows on a phone instead of scrolling sideways', () => {
    const phone = media(module_, '760px')
    expect(phone).toMatch(/\.table td::before\s*\{[^}]*attr\(data-label\)/)
    expect(phone).toMatch(/\.table tr\s*\{/)
  })
})

describe('the contents list of a legal page', () => {
  // WCAG 2.5.8: each link was 14px text in a 23px line, stacked one per row, so a
  // tap target stood under 24px with its neighbour 0px away. Lighthouse marked it.
  const legal = readFileSync(join(root, 'src/components/marketing/LegalPage.module.css'), 'utf8')

  it('gives every link a target at least 24px tall', () => {
    const link = rule(legal, '.contentsList a')
    expect(link).toMatch(/display:\s*inline-block/)
    expect(link).toMatch(/min-height:\s*24px/)
  })
})
