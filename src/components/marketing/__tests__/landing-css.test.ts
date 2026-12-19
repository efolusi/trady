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

/** The body of the first rule whose selector is exactly `selector`. */
function rule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
  const match = new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`).exec(css)
  expect(match, `no rule for ${selector}`).not.toBeNull()
  return match?.[1] ?? ''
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

describe('commands never break inside a flag', () => {
  it('keeps each word of a command in one piece', () => {
    expect(rule(module_, '.word')).toMatch(/white-space:\s*nowrap/)
  })

  it('lets only a word wider than any box, the installer address, break inside itself', () => {
    expect(rule(module_, '.wordLong')).toMatch(/overflow-wrap:\s*anywhere/)
    expect(rule(module_, '.wordLong')).not.toMatch(/nowrap/)
  })

  it('wraps a long command with a hanging indent, so it is not read as two commands', () => {
    const body = rule(module_, '.cmdLine')
    expect(body).toMatch(/padding-left:\s*2ch/)
    expect(body).toMatch(/text-indent:\s*-2ch/)
  })

  it('keeps the prompt out of a copied command', () => {
    expect(rule(module_, '.prompt')).toMatch(/user-select:\s*none/)
  })

  it('never scrolls a command box sideways, so no keyboard stop is needed to reach it', () => {
    expect(rule(module_, '.cmd')).not.toMatch(/overflow(-x)?:\s*(auto|scroll)/)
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
    expect(phone).toMatch(/\.needs td::before\s*\{[^}]*attr\(data-label\)/)
    expect(phone).toMatch(/\.needs tr\s*\{/)
  })
})
