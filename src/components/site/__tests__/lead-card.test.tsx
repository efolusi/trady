import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { Chrome, chromePath, type Tab } from '@/lib/__tests__/chrome'
import { LOCALES } from '@/lib/i18n'

/**
 * The clips grid of the home page in a real browser, above 1080 px. The lead card is titled "Horizontal 16:9, captions
 * word by word", so it is one full-width row with its text on the left and the whole 16:9 picture on the right: the
 * picture is 16:9 and not cropped, and the space between the text and the picture is the card's own gap. The six
 * small cards fill whole rows under it. Every card of the catalog keeps its status badge whole and its title within
 * three lines, from 1081 to 1399 px a text column of at least 20 characters, and in each row its badges in one place against their icons
 * (all beside or all under). A lead card over three rows once grew its picture past its caption, and a five-column grid cut the
 * badges ("Available no"). The page is the home page rendered with every stylesheet the root layout loads, opened from
 * a file: no build and no server. Skipped where there is no Chrome.
 */
vi.mock('next/navigation', () => ({ usePathname: () => '/en' }))
const { HomePage } = await import('../HomePage')

const CHROME = chromePath()
vi.setConfig({ testTimeout: 30_000 })
const ROOT = process.cwd()
const SHEETS = [...readFileSync(join(ROOT, 'src/components/RootDocument.tsx'), 'utf8').matchAll(/^import '([^']+\.css)'$/gm)].map(([, spec = '']) =>
  spec.startsWith('@/') ? join(ROOT, 'src', spec.slice(2)) : join(ROOT, 'node_modules', spec),
)
const WIDTHS = [1440, 1400, 1399, 1280, 1180, 1081]
const THEMES = ['light', 'dark'] as const

type Box = { left: number; right: number; top: number; bottom: number; width: number; height: number }
type Measure = {
  grid: Box
  cards: Box[]
  gap: number
  title: Box
  pic: Box
  img: Box
  fit: string
  badges: Array<{ text: string; scroll: number; client: number }>
  titles: Array<{ text: string; height: number; line: number }>
  narrow: Array<{ text: string; width: number; min: number }>
  rows: Array<Array<{ text: string; place: string }>>
}

const MEASURE = `(() => {
  const box = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height } }
  const grid = document.querySelector('.clips-grid')
  const lead = grid.querySelector('.lead-card')
  const pic = lead.querySelector('.scene')
  const img = pic.querySelector('img')
  const catalog = document.querySelector('#catalog')
  return {
    grid: box(grid),
    cards: [...grid.children].map(box),
    gap: parseFloat(getComputedStyle(lead).columnGap),
    title: box(lead.querySelector('.ef-feature-card__title')),
    pic: box(pic),
    img: box(img),
    fit: getComputedStyle(img).objectFit,
    badges: [...catalog.querySelectorAll('.ef-badge')].map((b) => ({ text: b.textContent, scroll: b.scrollWidth, client: b.clientWidth })),
    titles: [...catalog.querySelectorAll('.ef-feature-card__title')].map((t) => ({ text: t.textContent, height: t.getBoundingClientRect().height, line: parseFloat(getComputedStyle(t).lineHeight) })),
    // The text column of each card title and run-list entry, against 20 characters of its own font.
    narrow: [...catalog.querySelectorAll('.ef-feature-card__title, .run-t')].map((el) => {
      const probe = document.createElement('span')
      probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap'
      probe.textContent = '0'.repeat(20)
      el.appendChild(probe)
      const min = probe.getBoundingClientRect().width
      probe.remove()
      return { text: el.textContent, width: el.getBoundingClientRect().width, min }
    }),
    // Each row of each card grid: where every badge sits against its icon (beside or under).
    rows: [...catalog.querySelectorAll('.ef-feature-grid')].flatMap((g) => {
      const byTop = new Map()
      for (const card of g.querySelectorAll(':scope > .ef-feature-card')) {
        const top = Math.round(card.getBoundingClientRect().top)
        const icon = card.querySelector('.ef-feature-card__icon').getBoundingClientRect()
        const badge = card.querySelector('.ef-feature-card__head .ef-badge').getBoundingClientRect()
        const place = badge.top >= icon.bottom - 1 ? 'under' : 'beside'
        byTop.set(top, [...(byTop.get(top) ?? []), { text: card.querySelector('.ef-feature-card__title').textContent, place }])
      }
      return [...byTop.values()]
    }),
  }
})()`

describe.skipIf(!CHROME)('the clips grid above 1080 px', () => {
  let chrome: Chrome
  let dir: string
  const tabs = new Map<string, Tab>()

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'trady-lead-'))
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
      it(`shows the lead picture whole beside its text, whole rows, whole badges in one place, short titles and wide enough text, in ${locale}, ${theme}`, async () => {
        const tab = tabs.get(`${locale} ${theme}`) as Tab
        for (const width of WIDTHS) {
          await tab.view(width, theme)
          const at = `${locale} ${theme} ${width}px`
          const m = await tab.ev<Measure>(MEASURE)

          // The picture: 16:9 within 1%, the frame neither cropped nor stretched (the image fills exactly that box).
          expect(Math.abs(m.pic.width / m.pic.height / (16 / 9) - 1), `${at}: picture not 16:9`).toBeLessThanOrEqual(0.01)
          expect(Math.abs(m.img.width - m.pic.width) + Math.abs(m.img.height - m.pic.height), `${at}: image not its box`).toBeLessThanOrEqual(1)
          if (m.fit === 'cover' || m.fit === 'fill') expect(Math.abs(m.img.width / m.img.height / (16 / 9) - 1), `${at}: frame cropped`).toBeLessThanOrEqual(0.01)

          // No empty band: the text column ends where the card's gap begins, and the picture starts after that gap.
          expect(Math.abs(m.pic.left - m.title.right - m.gap), `${at}: space between text and picture`).toBeLessThanOrEqual(1)

          // Whole rows: the lead card spans the grid, and each row of small cards spans it too.
          const [lead, ...small] = m.cards
          expect(Math.abs((lead?.width ?? 0) - m.grid.width), `${at}: lead card not full width`).toBeLessThanOrEqual(1)
          const rows = new Map<number, Box[]>()
          for (const card of small) rows.set(Math.round(card.top), [...(rows.get(Math.round(card.top)) ?? []), card])
          for (const [top, row] of rows) {
            const span = Math.max(...row.map((c) => c.right)) - Math.min(...row.map((c) => c.left))
            expect(Math.abs(span - m.grid.width), `${at}: half-empty row at ${top}`).toBeLessThanOrEqual(1)
          }

          for (const b of m.badges) expect(b.scroll, `${at}: badge cut: ${b.text}`).toBeLessThanOrEqual(b.client)
          for (const t of m.titles) expect(t.height, `${at}: title over three lines: ${t.text}`).toBeLessThanOrEqual(3 * t.line + 1)
          // Only where the layout changed for it (1081 to 1399 px); from 1400 px the four-column row is the approved design.
          if (width <= 1399) for (const n of m.narrow) expect(n.width, `${at}: text column under 20 characters: ${n.text}`).toBeGreaterThanOrEqual(n.min)
          for (const row of m.rows) expect(new Set(row.map((c) => c.place)).size, `${at}: badges in different places in one row: ${JSON.stringify(row)}`).toBe(1)
        }
      })
})
