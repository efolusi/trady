import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { Chrome, chromePath, type Tab } from '@/lib/__tests__/chrome'
import { LOCALES } from '@/lib/i18n'

/**
 * The rail of the home page in a real browser: its line starts at the centre of the first dot and ends at the
 * centre of the last, with no stub past either and no break between, whatever height a step takes. The line was
 * once drawn 28px in from the top and the bottom of the list, so a step taller than 96px (a command that wraps)
 * left a stub. The page is the home page rendered with every stylesheet the root layout loads, opened from a file:
 * no build and no server. Skipped where there is no Chrome.
 */
vi.mock('next/navigation', () => ({ usePathname: () => '/en' }))
const { HomePage } = await import('../HomePage')

const CHROME = chromePath()
// A browser test waits on Chrome, which a busy machine slows past vitest's 5 s default.
vi.setConfig({ testTimeout: 30_000 })
const ROOT = process.cwd()
// The stylesheets RootDocument imports, in its order, read from its own import lines so the two cannot drift.
const SHEETS = [...readFileSync(join(ROOT, 'src/components/RootDocument.tsx'), 'utf8').matchAll(/^import '([^']+\.css)'$/gm)].map(([, spec = '']) =>
  spec.startsWith('@/') ? join(ROOT, 'src', spec.slice(2)) : join(ROOT, 'node_modules', spec),
)
// Every width where the rail shows (it shows at all of them), on both sides of the 760 and 1080 breakpoints.
const WIDTHS = [320, 390, 760, 761, 1080, 1081, 1440]
const THEMES = ['light', 'dark'] as const

type Measure = { dots: number[]; dotX: number[]; lines: Array<{ top: number; bottom: number; x: number }> }

/** Every box drawn by a ::before or ::after inside the rail that is a vertical line, and every dot's centre. */
const MEASURE = `(() => {
  const rail = document.querySelector('.rail')
  const centre = (r) => [r.top + r.height / 2, r.left + r.width / 2]
  const dots = [...rail.querySelectorAll('.rail-dot')].map((d) => centre(d.getBoundingClientRect()))
  const lines = []
  for (const el of [rail, ...rail.querySelectorAll('*')]) {
    for (const pseudo of ['::before', '::after']) {
      const s = getComputedStyle(el, pseudo)
      if (s.content === 'none' || s.content === 'normal' || s.position !== 'absolute') continue
      // The containing block: the originating element when it is positioned, else its nearest positioned ancestor.
      let box = el
      while (box && getComputedStyle(box).position === 'static') box = box.parentElement
      const r = box.getBoundingClientRect()
      const top = r.top + box.clientTop + parseFloat(s.top)
      const left = r.left + box.clientLeft + parseFloat(s.left)
      const width = parseFloat(s.width), height = parseFloat(s.height)
      if (width <= 4 && height > 4) lines.push({ top, bottom: top + height, x: left + width / 2 })
    }
  }
  return { dots: dots.map((d) => d[0]), dotX: dots.map((d) => d[1]), lines }
})()`

describe.skipIf(!CHROME)('the rail line of the home page', () => {
  let chrome: Chrome
  let dir: string
  const tabs = new Map<string, Tab>()

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'trady-rail-'))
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
      it(`starts at the first dot's centre and ends at the last's, unbroken, in ${locale}, ${theme}`, async () => {
        const tab = tabs.get(`${locale} ${theme}`) as Tab
        for (const width of WIDTHS) {
          await tab.view(width, theme)
          const at = `${locale} ${theme} ${width}px`
          const { dots, dotX, lines } = await tab.ev<Measure>(MEASURE)
          expect(dots.length, at).toBe(4)
          expect(lines.length, `${at}: no line drawn`).toBeGreaterThan(0)
          const sorted = [...lines].sort((a, b) => a.top - b.top)
          const first = dots[0] as number
          const last = dots[dots.length - 1] as number
          expect(Math.abs((sorted[0]?.top ?? 0) - first), `${at}: start against the first dot`).toBeLessThanOrEqual(1)
          expect(Math.abs(Math.max(...sorted.map((l) => l.bottom)) - last), `${at}: end against the last dot`).toBeLessThanOrEqual(1)
          for (let i = 1; i < sorted.length; i++)
            expect((sorted[i]?.top ?? 0) - Math.max(...sorted.slice(0, i).map((l) => l.bottom)), `${at}: break before piece ${i}`).toBeLessThanOrEqual(1)
          for (const l of sorted) expect(Math.abs(l.x - (dotX[0] as number)), `${at}: line off the dots' centre`).toBeLessThanOrEqual(1)
        }
      })
})
