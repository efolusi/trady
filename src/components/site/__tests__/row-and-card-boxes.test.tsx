import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { Chrome, chromePath, type Tab } from '@/lib/__tests__/chrome'
import { LOCALES } from '@/lib/i18n'

/**
 * Three boxes measured in a real browser, light and dark, both languages, at a phone, a tablet and a desktop width:
 * - a tag or code chip of a list row with a hover ground (the home rail's steps) sits inside the row's box, hovered;
 * - a command or terminal block inside a card keeps the card's inner padding on all four sides (the download cards,
 *   the closing card of the home page);
 * - every card of a group of cards is as wide as its siblings, so a card alone on its row is a box like the others,
 *   not full width (the home page's feature grids, the docs' guides, the download cards, the compare page's cards);
 *   the home page's lead clip card spans two columns by design and is left out.
 * The pages are rendered with every stylesheet the root layout loads, opened from a file: no build and no server.
 * Skipped where there is no Chrome.
 */
vi.mock('next/navigation', () => ({ usePathname: () => '/en' }))
const { HomePage } = await import('../HomePage')
const { DownloadPage } = await import('../DownloadPage')
const { DocsPage } = await import('../DocsPage')
const { ComparePage } = await import('../ComparePage')

const CHROME = chromePath()
// A browser test waits on Chrome, which a busy machine slows past vitest's 5 s default.
vi.setConfig({ testTimeout: 30_000 })
const ROOT = process.cwd()
// The stylesheets RootDocument imports, in its order, read from its own import lines so the two cannot drift.
const SHEETS = [...readFileSync(join(ROOT, 'src/components/RootDocument.tsx'), 'utf8').matchAll(/^import '([^']+\.css)'$/gm)].map(([, spec = '']) =>
  spec.startsWith('@/') ? join(ROOT, 'src', spec.slice(2)) : join(ROOT, 'node_modules', spec),
)
const THEMES = ['light', 'dark'] as const
const WIDTHS = [390, 1000, 1280]

const PAGES = {
  home: (locale: (typeof LOCALES)[number]) => <HomePage locale={locale} />,
  download: (locale: (typeof LOCALES)[number]) => <DownloadPage locale={locale} />,
  docs: (locale: (typeof LOCALES)[number]) => <DocsPage locale={locale} />,
  compare: (locale: (typeof LOCALES)[number]) => <ComparePage locale={locale} />,
}

type Measure = { tags: Array<{ at: string; out: number }>; blocks: Array<{ at: string; short: number }>; groups: Array<{ at: string; widths: number[] }> }

const MEASURE = `(() => {
  const tags = [], blocks = [], groups = []
  document.querySelectorAll('main .rail-step').forEach((row, i) => {
    row.classList.add('is-hover')
    const r = row.getBoundingClientRect()
    row.querySelectorAll('code, .badge, .ef-badge').forEach((tag, j) => {
      const t = tag.getBoundingClientRect()
      tags.push({ at: 'rail step ' + i + ' tag ' + j, out: Math.max(r.left - t.left, t.right - r.right, r.top - t.top, t.bottom - r.bottom) })
    })
    row.classList.remove('is-hover')
  })
  document.querySelectorAll('main :is(.card, .close-card)').forEach((card, i) => {
    const r = card.getBoundingClientRect(), s = getComputedStyle(card)
    const px = (p) => parseFloat(s[p])
    card.querySelectorAll(':scope :is(.cmd, .term)').forEach((block, j) => {
      const b = block.getBoundingClientRect()
      const insets = [
        b.left - r.left - px('borderLeftWidth') - px('paddingLeft'),
        r.right - px('borderRightWidth') - px('paddingRight') - b.right,
        b.top - r.top - px('borderTopWidth') - px('paddingTop'),
        r.bottom - px('borderBottomWidth') - px('paddingBottom') - b.bottom,
      ]
      blocks.push({ at: card.className + ' ' + i + ' block ' + j, short: -Math.min(...insets) })
    })
  })
  document.querySelectorAll('main :is(.ef-feature-grid, .doc-cards, .os-cards, .grid:has(>.card))').forEach((group, i) => {
    const cards = [...group.children].filter((c) => c.matches('.card, .ef-feature-card') && !c.matches('.lead-card'))
    if (cards.length > 1) groups.push({ at: group.className + ' ' + i, widths: cards.map((c) => c.getBoundingClientRect().width) })
  })
  return { tags, blocks, groups }
})()`

describe.skipIf(!CHROME)('rows, cards and their blocks', () => {
  let chrome: Chrome
  let dir: string
  const tabs = new Map<string, Tab>()

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'trady-boxes-'))
    chrome = await Chrome.start(CHROME as string)
    const links = SHEETS.map((f) => `<link rel="stylesheet" href="${pathToFileURL(f).href}">`).join('')
    for (const [page, render] of Object.entries(PAGES))
      for (const locale of LOCALES) {
        const file = join(dir, `${page}-${locale}.html`)
        writeFileSync(file, `<!doctype html><html lang="${locale}" class="js"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${links}</head><body>${renderToStaticMarkup(render(locale))}</body></html>`)
        tabs.set(`${page} ${locale}`, await chrome.open(pathToFileURL(file).href))
      }
  }, 180_000)

  afterAll(async () => {
    await chrome?.stop()
    if (dir) rmSync(dir, { recursive: true, force: true })
  })

  for (const page of Object.keys(PAGES))
    for (const locale of LOCALES)
      it(`keeps tags in their row, blocks inside the card's padding and cards of a group alike on ${page}, in ${locale}`, async () => {
        const tab = tabs.get(`${page} ${locale}`) as Tab
        for (const theme of THEMES) {
          await tab.ev(`document.documentElement.dataset.theme = '${theme}'`)
          for (const width of WIDTHS) {
            await tab.view(width, theme)
            const at = `${page} ${locale} ${theme} ${width}px`
            const { tags, blocks, groups } = await tab.ev<Measure>(MEASURE)
            if (page === 'home') expect(tags.length, `${at}: rail tags`).toBeGreaterThan(0)
            if (page === 'home' || page === 'download') expect(blocks.length, `${at}: blocks in cards`).toBeGreaterThan(0)
            expect(groups.length, `${at}: groups of cards`).toBeGreaterThan(0)
            for (const t of tags) expect(t.out, `${at}: ${t.at} past its row by`).toBeLessThanOrEqual(1)
            for (const b of blocks) expect(b.short, `${at}: ${b.at} short of the card's padding by`).toBeLessThanOrEqual(1)
            for (const g of groups) expect(Math.max(...g.widths) - Math.min(...g.widths), `${at}: ${g.at} card widths ${g.widths.join(', ')}`).toBeLessThanOrEqual(1)
          }
        }
      })
})
