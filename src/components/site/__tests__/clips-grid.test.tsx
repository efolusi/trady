import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { Chrome, chromePath, type Tab } from '@/lib/__tests__/chrome'
import { LOCALES } from '@/lib/i18n'

/**
 * The clips grid of the home page in a real browser, with the eight small cards of v1.2.0. The lead card keeps its live
 * placement (two columns over two rows, from the grid's left edge), and every row of small cards is whole: four beside
 * the lead card, the rest four to a row on a desktop, two to a row on a tablet width. The page is the home page
 * rendered with every stylesheet the root layout loads, opened from a file: no build and no server. Skipped where
 * there is no Chrome.
 */
vi.mock('next/navigation', () => ({ usePathname: () => '/en' }))
const { HomePage } = await import('../HomePage')

const CHROME = chromePath()
vi.setConfig({ testTimeout: 30_000 })
const ROOT = process.cwd()
const SHEETS = [...readFileSync(join(ROOT, 'src/components/RootDocument.tsx'), 'utf8').matchAll(/^import '([^']+\.css)'$/gm)].map(([, spec = '']) =>
  spec.startsWith('@/') ? join(ROOT, 'src', spec.slice(2)) : join(ROOT, 'node_modules', spec),
)
const WIDTHS = [1440, 1280, 1081]
const THEMES = ['light', 'dark'] as const

type Box = { left: number; right: number; top: number; bottom: number }
type Measure = { grid: Box; columns: number; gap: number; lead: Box & { column: string; row: string }; small: Box[] }

const MEASURE = `(() => {
  const box = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom } }
  const grid = document.querySelector('.clips-grid')
  const lead = grid.querySelector('.lead-card')
  const ls = getComputedStyle(lead), gs = getComputedStyle(grid)
  return {
    grid: box(grid),
    columns: gs.gridTemplateColumns.split(' ').length,
    gap: parseFloat(gs.columnGap),
    lead: { ...box(lead), column: ls.gridColumnStart + ' / ' + ls.gridColumnEnd, row: ls.gridRowStart + ' / ' + ls.gridRowEnd },
    small: [...grid.children].filter((c) => c !== lead).map(box),
  }
})()`

describe.skipIf(!CHROME)('the clips grid with eight small cards', () => {
  let chrome: Chrome
  let dir: string
  const tabs = new Map<string, Tab>()

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'trady-clips-'))
    chrome = await Chrome.start(CHROME as string)
    const links = SHEETS.map((f) => `<link rel="stylesheet" href="${pathToFileURL(f).href}">`).join('')
    for (const locale of LOCALES) {
      for (const theme of THEMES) {
        const body = renderToStaticMarkup(<HomePage locale={locale} />)
        const file = join(dir, `${locale}-${theme}.html`)
        writeFileSync(file, `<!doctype html><html lang="${locale}" data-theme="${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${links}</head><body>${body}</body></html>`)
        tabs.set(`${locale} ${theme}`, await chrome.open(pathToFileURL(file).href))
      }
    }
  }, 120_000)

  afterAll(async () => {
    await chrome?.stop()
    if (dir) rmSync(dir, { recursive: true, force: true })
  })

  for (const locale of LOCALES)
    for (const theme of THEMES)
      it(`keeps the live lead card and whole rows of small cards, in ${locale}, ${theme}`, async () => {
        const tab = tabs.get(`${locale} ${theme}`) as Tab
        for (const width of WIDTHS) {
          await tab.view(width, theme)
          const at = `${locale} ${theme} ${width}px`
          const m = await tab.ev<Measure>(MEASURE)
          expect(m.columns, `${at}: columns`).toBe(4)
          // The placement of origin/main, as Chrome reports grid-column:span 2 (start span 2, end auto), and the same for rows.
          expect([m.lead.column, m.lead.row], `${at}: lead placement`).toEqual(['span 2 / auto', 'span 2 / auto'])
          expect(Math.abs(m.lead.left - m.grid.left), `${at}: lead not at the left edge`).toBeLessThanOrEqual(1)
          const column = (m.grid.right - m.grid.left - 3 * m.gap) / 4
          expect(Math.abs(m.lead.right - m.lead.left - (2 * column + m.gap)), `${at}: lead not two columns wide`).toBeLessThanOrEqual(1)
          // Whole rows: beside the lead card the rows span its right half, under it the whole grid.
          const rows = new Map<number, Box[]>()
          for (const card of m.small) rows.set(Math.round(card.top), [...(rows.get(Math.round(card.top)) ?? []), card])
          for (const [top, row] of rows) {
            const beside = top < m.lead.bottom - 1
            const start = beside ? m.lead.right + m.gap : m.grid.left
            const left = Math.min(...row.map((c) => c.left))
            const right = Math.max(...row.map((c) => c.right))
            expect(row.length, `${at}: cards in the row at ${top}`).toBe(beside ? 2 : 4)
            expect(Math.abs(left - start) + Math.abs(right - m.grid.right), `${at}: half-empty row at ${top}`).toBeLessThanOrEqual(2)
          }
        }
      })
})
