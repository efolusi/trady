import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { Chrome, chromePath, type Tab } from '@/lib/__tests__/chrome'
import { REPO_URL } from '@/lib/cli-facts'
import { dictionaries, LOCALES } from '@/lib/i18n'

/**
 * The tools of the header in a real browser: the GitHub icon has the theme button's box (size, corners, border, glyph)
 * within 1px, light and dark, on a phone and on a desktop; the tools stand at equal gaps; on a phone the icon is at least
 * 44px; it shows at every width (it once vanished between 1081 and 1240px) with the header inside the content edges;
 * keyboard focus shows its name in a tooltip. The page is the frame rendered with every stylesheet the root layout
 * loads, opened from a file: no build and no server. Skipped where there is no Chrome.
 */
vi.mock('next/navigation', () => ({ usePathname: () => '/en' }))
const { SiteShell } = await import('../SiteShell')

const CHROME = chromePath()
const ROOT = process.cwd()
// The stylesheets RootDocument imports, in its order, read from its own import lines so the two cannot drift.
const SHEETS = [...readFileSync(join(ROOT, 'src/components/RootDocument.tsx'), 'utf8').matchAll(/^import '([^']+\.css)'$/gm)].map(([, spec = '']) =>
  spec.startsWith('@/') ? join(ROOT, 'src', spec.slice(2)) : join(ROOT, 'node_modules', spec),
)
const THEMES = ['light', 'dark'] as const
// Both sides of the 380, 760, 1080 and 1240 breakpoints.
const WIDTHS = [320, 380, 381, 390, 760, 761, 1080, 1081, 1160, 1240, 1241, 1280, 1440]

type Box = { w: number; h: number; radius: number; border: number; color: string; icon: number }
type Measure = {
  gh: Box & { shown: boolean }
  theme: Box
  gaps: number[]
  edges: { content: [number, number]; logoLeft: number; navRight: number; toolsLeft: number; toolsRight: number }
}

const MEASURE = `(() => {
  const gh = document.querySelector('.head-actions a[href="${REPO_URL}"]')
  const theme = document.querySelector('.head-actions .theme-btn')
  const box = (el) => {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el)
    const icon = [...el.querySelectorAll('svg')].find((g) => getComputedStyle(g).display !== 'none').getBoundingClientRect()
    return { w: r.width, h: r.height, radius: Math.min(parseFloat(s.borderTopLeftRadius), r.height / 2), border: parseFloat(s.borderTopWidth), color: s.borderTopColor, icon: icon.width }
  }
  const tools = [...document.querySelector('.head-actions').children].filter((el) => el.getBoundingClientRect().width > 0)
  const gaps = tools.slice(1).map((el, i) => el.getBoundingClientRect().left - tools[i].getBoundingClientRect().right)
  const wrap = document.querySelector('.site-header .bar'), ws = getComputedStyle(wrap), wr = wrap.getBoundingClientRect()
  const nav = document.querySelector('.nav-links').getBoundingClientRect()
  const actions = document.querySelector('.head-actions').getBoundingClientRect()
  return {
    gh: { ...box(gh), shown: gh.getBoundingClientRect().width > 0 && getComputedStyle(gh).visibility === 'visible' },
    theme: box(theme),
    gaps,
    edges: {
      content: [wr.left + parseFloat(ws.paddingLeft), wr.right - parseFloat(ws.paddingRight)],
      logoLeft: document.querySelector('.site-header .logo').getBoundingClientRect().left,
      navRight: nav.width > 0 ? nav.right : 0,
      toolsLeft: actions.left,
      toolsRight: actions.right,
    },
  }
})()`

describe.skipIf(!CHROME)('the tools of the header', () => {
  let chrome: Chrome
  let dir: string
  const tabs = new Map<string, Tab>()

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'trady-header-'))
    chrome = await Chrome.start(CHROME as string)
    const links = SHEETS.map((f) => `<link rel="stylesheet" href="${pathToFileURL(f).href}">`).join('')
    for (const locale of LOCALES) {
      for (const theme of THEMES) {
        const body = renderToStaticMarkup(
          <SiteShell locale={locale} path="">
            <p>page</p>
          </SiteShell>,
        )
        const file = join(dir, `${locale}-${theme}.html`)
        // class="js": the head script's mark, without which the theme button is hidden.
        writeFileSync(file, `<!doctype html><html lang="${locale}" class="js" data-theme="${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${links}</head><body>${body}</body></html>`)
        tabs.set(`${locale} ${theme}`, await chrome.open(pathToFileURL(file).href))
      }
    }
  }, 120_000)

  afterAll(async () => {
    await chrome?.stop()
    if (dir) rmSync(dir, { recursive: true, force: true })
  })

  for (const locale of LOCALES)
    for (const theme of THEMES) {
      it(`gives the GitHub icon the theme button's box, at equal gaps, in ${locale}, ${theme}`, async () => {
        const tab = tabs.get(`${locale} ${theme}`) as Tab
        for (const width of [390, 1280]) {
          await tab.view(width, theme)
          const at = `${locale} ${theme} ${width}px`
          const { gh, theme: th, gaps } = await tab.ev<Measure>(MEASURE)
          for (const key of ['w', 'h', 'radius', 'border', 'icon'] as const) expect(Math.abs(gh[key] - th[key]), `${at}: ${key}`).toBeLessThanOrEqual(1)
          expect(gh.color, `${at}: border colour`).toBe(th.color)
          expect(gaps.length, `${at}: tools shown`).toBeGreaterThanOrEqual(3)
          for (const g of gaps) expect(Math.abs(g - (gaps[0] as number)), `${at}: gaps ${gaps.join(', ')}`).toBeLessThanOrEqual(1)
          if (width < 600) expect(Math.min(gh.w, gh.h), `${at}: tap target`).toBeGreaterThanOrEqual(44)
        }
      })

      it(`shows the GitHub icon at every width, inside the content edges, in ${locale}, ${theme}`, async () => {
        const tab = tabs.get(`${locale} ${theme}`) as Tab
        for (const width of WIDTHS) {
          await tab.view(width, theme)
          const at = `${locale} ${theme} ${width}px`
          const { gh, edges } = await tab.ev<Measure>(MEASURE)
          expect(gh.shown, `${at}: GitHub icon hidden`).toBe(true)
          expect(edges.logoLeft, `${at}: logo past the left edge`).toBeGreaterThanOrEqual(edges.content[0] - 1)
          expect(edges.toolsRight, `${at}: tools past the right edge`).toBeLessThanOrEqual(edges.content[1] + 1)
          expect(edges.navRight, `${at}: links run into the tools`).toBeLessThanOrEqual(edges.toolsLeft)
        }
      })
    }

  for (const locale of LOCALES)
    it(`names the GitHub icon in a tooltip on keyboard focus only, in ${locale}`, async () => {
      const tab = tabs.get(`${locale} light`) as Tab
      const name = dictionaries[locale].githubSource
      for (const width of [390, 1280]) {
        await tab.view(width, 'light')
        const tip = `getComputedStyle(document.querySelector('.head-actions a[href="${REPO_URL}"]'), '::after')`
        expect(await tab.ev<string>(`${tip}.visibility`), `${width}px: shown at rest`).toBe('hidden')
        await tab.ev(`document.querySelector('.head-actions .theme-btn').focus()`)
        for (const type of ['keyDown', 'keyUp']) await tab.send('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
        expect(await tab.ev<string>(`document.activeElement.getAttribute('href')`), `${width}px: Tab from the theme button`).toBe(REPO_URL)
        expect(await tab.ev<string>(`${tip}.visibility`), `${width}px: hidden on focus`).toBe('visible')
        // Chrome gives the computed content of attr() either resolved or as written; data-tip holds the name either way.
        expect([`"${name}"`, 'attr(data-tip)'], `${width}px: tooltip text`).toContain(await tab.ev<string>(`${tip}.content`))
        expect(await tab.ev<string>(`document.activeElement.dataset.tip`), `${width}px: tooltip text`).toBe(name)
        await tab.ev('document.activeElement.blur()')
      }
    })
})
