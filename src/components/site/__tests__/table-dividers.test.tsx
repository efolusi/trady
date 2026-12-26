import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { Chrome, chromePath, type Tab } from '@/lib/__tests__/chrome'
import { LOCALES } from '@/lib/i18n'

/**
 * The row dividers of the site's tables in a real browser: in every row, every cell draws the divider, at the same y
 * and thickness, so the line runs the full row width; through a highlighted column (the Trady column of the compare
 * table) it is drawn too, with a contrast against the tint at least the plain divider's against a plain cell. The
 * compare table once kept the plain divider on the tint, fainter there than anywhere else. Light and dark, both
 * languages. The pages are rendered with every stylesheet the root layout and the page load, opened from a file: no
 * build and no server. Skipped where there is no Chrome.
 */
vi.mock('next/navigation', () => ({ usePathname: () => '/en' }))
const { ComparePage } = await import('../ComparePage')
const { PricingPage } = await import('../PricingPage')

const CHROME = chromePath()
// A browser test waits on Chrome, which a busy machine slows past vitest's 5 s default.
vi.setConfig({ testTimeout: 30_000 })
const ROOT = process.cwd()
/** The stylesheets a file imports, in its order, read from its own import lines so the two cannot drift. */
const sheets = (file: string) =>
  [...readFileSync(join(ROOT, file), 'utf8').matchAll(/^import '([^']+\.css)'$/gm)].map(([, spec = '']) =>
    spec.startsWith('@/') ? join(ROOT, 'src', spec.slice(2)) : join(ROOT, 'node_modules', spec),
  )
const SHEETS = sheets('src/components/RootDocument.tsx')
const THEMES = ['light', 'dark'] as const

/** A table: its rows, the edge each cell draws the divider on, and the cells of a highlighted column (none: ''). */
type Table = { table: string; rows: string; side: 'top' | 'bottom'; tint: string }
const PAGES = {
  compare: {
    render: (locale: (typeof LOCALES)[number]) => <ComparePage locale={locale} />,
    file: 'src/components/site/ComparePage.tsx',
    // Under 761px the table stacks into one card per row; from there up it is a table.
    widths: [761, 1280],
    table: { table: '.ctable', rows: 'tbody tr', side: 'top', tint: '.us' } as Table,
  },
  pricing: {
    render: (locale: (typeof LOCALES)[number]) => <PricingPage locale={locale} />,
    file: 'src/components/site/PricingPage.tsx',
    widths: [390, 1280],
    // The last row has none: the box's own border closes the table.
    table: { table: '.ef-matrix__table', rows: 'tbody tr:not(tbody:last-child tr:last-child)', side: 'bottom', tint: '' } as Table,
  },
}

type Cell = { width: number; style: string; y: number; left: number; right: number; contrast: number; tint: boolean }
type Row = { left: number; right: number; cells: Cell[] }

/** Each row's box and, for each cell it shows, its divider and that divider's contrast against the cell's ground. */
const measure = (t: Table) => `(() => {
  const t = ${JSON.stringify(t)}
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  const rgba = (c) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data; return [r, g, b, a / 255] }
  const over = (top, under) => top.slice(0, 3).map((v, i) => v * top[3] + under[i] * (1 - top[3])).concat(1)
  // The ground a cell paints on: its own background over each ancestor's, down to the first opaque one.
  const ground = (el) => {
    const layers = []
    for (let e = el; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); layers.push(c); if (c[3] === 1) break }
    return layers.reverse().reduce((under, top) => over(top, under), [255, 255, 255, 1])
  }
  const lum = (c) => { const [r, g, b] = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05) }
  const side = t.side === 'top' ? 'Top' : 'Bottom'
  return [...document.querySelectorAll(t.table + ' ' + t.rows)].map((row) => {
    const box = row.getBoundingClientRect()
    const cells = [...row.children].filter((c) => c.getBoundingClientRect().width > 0).map((c) => {
      const s = getComputedStyle(c), r = c.getBoundingClientRect(), g = ground(c)
      return {
        width: parseFloat(s['border' + side + 'Width']), style: s['border' + side + 'Style'], y: t.side === 'top' ? r.top : r.bottom,
        left: r.left, right: r.right, contrast: ratio(over(rgba(s['border' + side + 'Color']), g), g), tint: !!t.tint && c.matches(t.tint),
      }
    })
    return { left: box.left, right: box.right, cells }
  })
})()`

describe.skipIf(!CHROME)('the row dividers of a table', () => {
  let chrome: Chrome
  let dir: string
  const tabs = new Map<string, Tab>()

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'trady-dividers-'))
    chrome = await Chrome.start(CHROME as string)
    for (const [page, { render, file }] of Object.entries(PAGES)) {
      const links = [...SHEETS, ...sheets(file)].map((f) => `<link rel="stylesheet" href="${pathToFileURL(f).href}">`).join('')
      for (const locale of LOCALES) {
        const html = join(dir, `${page}-${locale}.html`)
        writeFileSync(html, `<!doctype html><html lang="${locale}" class="js"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${links}</head><body>${renderToStaticMarkup(render(locale))}</body></html>`)
        tabs.set(`${page} ${locale}`, await chrome.open(pathToFileURL(html).href))
      }
    }
  }, 120_000)

  afterAll(async () => {
    await chrome?.stop()
    if (dir) rmSync(dir, { recursive: true, force: true })
  })

  for (const [page, { table, widths }] of Object.entries(PAGES))
    for (const locale of LOCALES)
      it(`draws a divider in every column of every row of the ${page} table, through a tint as clearly, in ${locale}`, async () => {
        const tab = tabs.get(`${page} ${locale}`) as Tab
        for (const theme of THEMES) {
          await tab.ev(`document.documentElement.dataset.theme = '${theme}'`)
          for (const width of widths) {
            await tab.view(width, theme)
            const at = `${page} ${locale} ${theme} ${width}px`
            const rows = await tab.ev<Row[]>(measure(table))
            expect(rows.length, `${at}: rows`).toBeGreaterThan(1)
            const plain = rows.flatMap((r) => r.cells).filter((c) => !c.tint)
            const floor = Math.min(...plain.map((c) => c.contrast))
            rows.forEach((row, i) => {
              const [first] = row.cells
              expect(first, `${at}: row ${i} has no cell`).toBeDefined()
              for (const [j, c] of row.cells.entries()) {
                expect(c.style, `${at}: row ${i} cell ${j} draws no divider`).not.toBe('none')
                expect(c.width, `${at}: row ${i} cell ${j} divider width`).toBeGreaterThanOrEqual(1)
                expect(c.width, `${at}: row ${i} cell ${j} divider thickness`).toBe(first?.width)
                expect(Math.abs(c.y - (first?.y ?? 0)), `${at}: row ${i} cell ${j} divider y`).toBeLessThanOrEqual(0.5)
                if (c.tint) expect(c.contrast, `${at}: row ${i} cell ${j} divider on the tint, against the plain ${floor.toFixed(3)}`).toBeGreaterThanOrEqual(floor)
              }
              // The cells meet edge to edge and fill the row, so the line runs its full width.
              expect(Math.abs((row.cells[0]?.left ?? 0) - row.left), `${at}: row ${i} starts`).toBeLessThanOrEqual(1)
              expect(Math.abs((row.cells.at(-1)?.right ?? 0) - row.right), `${at}: row ${i} ends`).toBeLessThanOrEqual(1)
              for (let j = 1; j < row.cells.length; j++)
                expect(Math.abs((row.cells[j]?.left ?? 0) - (row.cells[j - 1]?.right ?? 0)), `${at}: row ${i} gap before cell ${j}`).toBeLessThanOrEqual(1)
            })
          }
        }
      })
})
