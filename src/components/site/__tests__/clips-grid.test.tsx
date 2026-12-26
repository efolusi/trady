import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { ROWS } from '@/content/catalog'
import { Chrome, chromePath, type Tab } from '@/lib/__tests__/chrome'
import { LOCALES } from '@/lib/i18n'

/**
 * The clips grid of the home page in a real browser, with the eight small cards of v1.2.0. The four live small cards
 * stay beside the lead card and the four new ones form the row under it, so the lead card's box (place and size in the
 * grid) is the box it has on main, measured on the same page rendered with main's five clip cells. Every row of small
 * cards is whole: four beside the lead card, the rest four to a row. The page is the home page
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

/** The clip cells of origin/main, in its order: the lead card and the four small cards beside it. */
const MAIN_CLIPS = ['Horizontal 16:9, captions word by word', 'Captions as a file', 'Vertical 9:16 that follows the speaker', 'Caption styles and style files', 'Motion graphics']
const clips = ROWS.find((r) => r.key === 'clips')
/** The home page with only main's five clip cells, the rest of the page as it is now. */
function renderMain(locale: (typeof LOCALES)[number]): string {
  const row = clips as NonNullable<typeof clips>
  const all = row.cells
  row.cells = all.slice(0, MAIN_CLIPS.length)
  try {
    return renderToStaticMarkup(<HomePage locale={locale} />)
  } finally {
    row.cells = all
  }
}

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

describe('the clip cells', () => {
  it('keep main\'s five first, in main\'s order, so the four new ones form the row under the lead card', () => {
    expect(clips?.cells.slice(0, MAIN_CLIPS.length).map((c) => c.en)).toEqual(MAIN_CLIPS)
    expect(clips?.cells.slice(MAIN_CLIPS.length).every((c) => c.s === 'today')).toBe(true)
  })
})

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
        for (const [kind, body] of [['now', renderToStaticMarkup(<HomePage locale={locale} />)], ['main', renderMain(locale)]] as const) {
          const file = join(dir, `${locale}-${theme}-${kind}.html`)
          writeFileSync(file, `<!doctype html><html lang="${locale}" data-theme="${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${links}</head><body>${body}</body></html>`)
          tabs.set(`${locale} ${theme} ${kind}`, await chrome.open(pathToFileURL(file).href))
        }
      }
    }
  }, 120_000)

  afterAll(async () => {
    await chrome?.stop()
    if (dir) rmSync(dir, { recursive: true, force: true })
  })

  for (const locale of LOCALES)
    for (const theme of THEMES)
      it(`keeps the lead card's box of main and whole rows of small cards, in ${locale}, ${theme}`, async () => {
        const tab = tabs.get(`${locale} ${theme} now`) as Tab
        const main = tabs.get(`${locale} ${theme} main`) as Tab
        for (const width of WIDTHS) {
          await tab.view(width, theme)
          const at = `${locale} ${theme} ${width}px`
          const m = await tab.ev<Measure>(MEASURE)
          await main.view(width, theme)
          const o = await main.ev<Measure>(MEASURE)
          // The lead card's box against the grid: x, y, width and height as on main, within 1 px.
          const rel = (x: Measure) => [x.lead.left - x.grid.left, x.lead.top - x.grid.top, x.lead.right - x.lead.left, x.lead.bottom - x.lead.top]
          rel(m).forEach((v, i) => expect(Math.abs(v - (rel(o)[i] as number)), `${at}: lead box ${['x', 'y', 'width', 'height'][i]} against main`).toBeLessThanOrEqual(1))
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
