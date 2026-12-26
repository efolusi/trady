import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { Chrome, chromePath, type Tab } from '@/lib/__tests__/chrome'
import { DEMO_CLIP } from '@/lib/demo-run'
import { LOCALES } from '@/lib/i18n'

/**
 * The lead card of the clips grid in a real browser, above 1080 px (two of five columns, two rows): the picture sits under
 * the text with no more space between them than the card's own gap, it reaches the foot of the card (no empty band),
 * and its frame is never stretched (at least 16:9, filled by cropping). A taller lead card once kept the picture at its
 * foot, leaving 339 px of empty card at 1440 px. The page is the home page rendered with every stylesheet the root
 * layout loads, opened from a file: no build and no server. Skipped where there is no Chrome.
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

type Measure = {
  gap: number
  textBottom: number
  picTop: number
  picBottom: number
  cardInnerBottom: number
  picWidth: number
  picHeight: number
  fit: string
}

const MEASURE = `(() => {
  const card = document.querySelector('.clips-grid .lead-card')
  const pic = card.querySelector('.scene')
  const img = pic.querySelector('img')
  const before = [...card.children].filter((el) => el !== pic && !pic.contains(el) && (el.compareDocumentPosition(pic) & Node.DOCUMENT_POSITION_FOLLOWING))
  const cs = getComputedStyle(card)
  const c = card.getBoundingClientRect(), p = pic.getBoundingClientRect()
  return {
    gap: parseFloat(cs.rowGap),
    textBottom: Math.max(...before.map((el) => el.getBoundingClientRect().bottom)),
    picTop: p.top,
    picBottom: p.bottom,
    cardInnerBottom: c.bottom - parseFloat(cs.paddingBottom) - parseFloat(cs.borderBottomWidth),
    picWidth: p.width,
    picHeight: p.height,
    fit: getComputedStyle(img).objectFit,
  }
})()`

describe.skipIf(!CHROME)('the lead card of the clips grid', () => {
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
      it(`keeps the picture under the text, to the card's foot, unstretched, in ${locale}, ${theme}`, async () => {
        const tab = tabs.get(`${locale} ${theme}`) as Tab
        for (const width of WIDTHS) {
          await tab.view(width, theme)
          const at = `${locale} ${theme} ${width}px`
          const m = await tab.ev<Measure>(MEASURE)
          expect(m.picTop - m.textBottom, `${at}: space between the text and the picture`).toBeLessThanOrEqual(m.gap + 1)
          expect(m.picTop - m.textBottom, `${at}: picture over the text`).toBeGreaterThanOrEqual(0)
          expect(Math.abs(m.cardInnerBottom - m.picBottom), `${at}: empty band under the picture`).toBeLessThanOrEqual(1)
          // The frame keeps its aspect: the box is never flatter than the clip, and a taller box is filled by cropping.
          expect(m.picHeight, `${at}: picture flatter than the clip`).toBeGreaterThanOrEqual((m.picWidth * DEMO_CLIP.height) / DEMO_CLIP.width - 1)
          expect(m.fit, `${at}: frame stretched`).toBe('cover')
        }
      })
})
