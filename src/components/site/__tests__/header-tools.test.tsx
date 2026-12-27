import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { Chrome, chromePath, type Tab } from '@/lib/__tests__/chrome'
import { REPO_URL } from '@/lib/cli-facts'
import { dictionaries, LOCALES } from '@/lib/i18n'
import { wireMenu } from '@/lib/menu'
import { wireTips } from '@/lib/tip'

/**
 * The header standard in a real browser. From 860px up the bar holds language, theme, the GitHub icon and Download:
 * the GitHub icon has the theme button's box (size, corners, border, glyph) within 1px, the tools stand at equal gaps
 * and the bar stays inside the content edges. Below 860px the bar holds the logo with its word and the menu button
 * only; the open menu holds language, theme and GitHub in one row, GitHub in the theme button's box, each at least
 * 44px. Keyboard focus shows the GitHub name in a tooltip, in the bar and in the menu. The header's ground is opaque:
 * over a dark block scrolled under it, it reads the same colour at five places across. Light and dark, both
 * languages. The page is the frame rendered with every stylesheet the root layout loads and the menu's own wiring,
 * opened from a file: no build and no server. Skipped where there is no Chrome.
 */
vi.mock('next/navigation', () => ({ usePathname: () => '/en' }))
const { SiteShell } = await import('../SiteShell')

const CHROME = chromePath()
// A browser test waits on Chrome, which a busy machine slows past vitest's 5 s default.
vi.setConfig({ testTimeout: 30_000 })
const ROOT = process.cwd()
// The stylesheets RootDocument imports, in its order, read from its own import lines so the two cannot drift.
const SHEETS = [...readFileSync(join(ROOT, 'src/components/RootDocument.tsx'), 'utf8').matchAll(/^import '([^']+\.css)'$/gm)].map(([, spec = '']) =>
  spec.startsWith('@/') ? join(ROOT, 'src', spec.slice(2)) : join(ROOT, 'node_modules', spec),
)
const THEMES = ['light', 'dark'] as const
// Both sides of the 860 and 1080 breakpoints, and the widths the standard names.
const PHONE = [320, 390, 859]
// The bar's tools from 860px up, in order; up to 1080px the menu button follows them.
const DESKTOP_TOOLS = ['language', 'theme', 'GitHub', 'Download']
const DESKTOP = [860, 1080, 1081, 1240, 1280, 1440]

type Rect = { left: number; right: number; top: number; bottom: number }
type Box = { w: number; h: number; top: number; radius: number; border: number; color: string; icon: number }
type Measure = {
  lang: Box
  theme: Box
  gh: Box & { shown: boolean }
  gaps: number[]
  tools: string[]
  bar: string[]
  logoWord: number
  edges: { content: [number, number]; left: number; right: number; navRight: number; toolsLeft: number }
}

/** The tools in `scope` (the bar's .head-actions or the menu's .mnav-tools) and the bar around them. */
const measure = (scope: string) => `(() => {
  const root = document.querySelector('${scope}')
  const shown = (el) => el.getBoundingClientRect().width > 0 && getComputedStyle(el).visibility === 'visible'
  const box = (el) => {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el)
    const icon = [...el.querySelectorAll('svg')].find((g) => getComputedStyle(g).display !== 'none')?.getBoundingClientRect()
    return { w: r.width, h: r.height, top: r.top, radius: Math.min(parseFloat(s.borderTopLeftRadius), r.height / 2), border: parseFloat(s.borderTopWidth), color: s.borderTopColor, icon: icon ? icon.width : 0 }
  }
  const gh = root.querySelector('a[href="${REPO_URL}"]')
  const tools = [...root.children].filter(shown)
  const bar = document.querySelector('.site-header .bar'), bs = getComputedStyle(bar), br = bar.getBoundingClientRect()
  const inBar = [...bar.querySelectorAll('.logo, .nav-links, .head-actions > *')].filter(shown)
  const nav = document.querySelector('.nav-links').getBoundingClientRect()
  const actions = document.querySelector('.head-actions').getBoundingClientRect()
  return {
    lang: box(root.querySelector('.lang')),
    theme: box(root.querySelector('.theme-btn')),
    gh: { ...box(gh), shown: shown(gh) },
    gaps: tools.slice(1).map((el, i) => el.getBoundingClientRect().left - tools[i].getBoundingClientRect().right),
    tools: tools.map((el) => el.matches('.lang') ? 'language' : el.matches('.theme-btn') ? 'theme' : el.matches('a[href="${REPO_URL}"]') ? 'GitHub' : el.matches('.head-download') ? 'Download' : el.id || el.className),
    bar: inBar.map((el) => el.id || el.classList[0]),
    logoWord: document.querySelector('.site-header .logo > span:not(.logo-mark)').getBoundingClientRect().width,
    edges: {
      content: [br.left + parseFloat(bs.paddingLeft), br.right - parseFloat(bs.paddingRight)],
      left: Math.min(...inBar.map((el) => el.getBoundingClientRect().left)),
      right: Math.max(...inBar.map((el) => el.getBoundingClientRect().right)),
      navRight: nav.width > 0 ? nav.right : 0,
      toolsLeft: actions.left,
    },
  }
})()`
const BAR = measure('.head-actions')
const MENU = measure('.mnav-tools')

const setMenu = async (tab: Tab, open: boolean) => {
  if ((await tab.ev<string>(`document.getElementById('menu').getAttribute('aria-expanded')`)) !== String(open)) await tab.ev(`document.getElementById('menu').click()`)
  expect(await tab.ev<boolean>(`!document.getElementById('mnav').hidden`), `menu ${open ? 'open' : 'closed'}`).toBe(open)
}

function sameBox(at: string, gh: Box, theme: Box) {
  for (const key of ['w', 'h', 'radius', 'border', 'icon'] as const) expect(Math.abs(gh[key] - theme[key]), `${at}: ${key}`).toBeLessThanOrEqual(1)
  expect(gh.color, `${at}: border colour`).toBe(theme.color)
}

describe.skipIf(!CHROME)('the header standard', () => {
  let chrome: Chrome
  let dir: string
  const tabs = new Map<string, Tab>()

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'trady-header-'))
    chrome = await Chrome.start(CHROME as string)
    const links = SHEETS.map((f) => `<link rel="stylesheet" href="${pathToFileURL(f).href}">`).join('')
    // The phone menu's and the tooltips' own wiring (SiteScript attaches them after hydration; this page has none).
    const menu = `<script>(${wireMenu.toString()})(document.getElementById('menu'), document.getElementById('mnav'), document);(${wireTips.toString()})(document)</script>`
    for (const locale of LOCALES) {
      for (const theme of THEMES) {
        const body = renderToStaticMarkup(
          <SiteShell locale={locale} path="">
            <p>page</p>
          </SiteShell>,
        )
        const file = join(dir, `${locale}-${theme}.html`)
        // class="js": the head script's mark, without which the theme and menu buttons are hidden.
        writeFileSync(file, `<!doctype html><html lang="${locale}" class="js" data-theme="${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${links}</head><body>${body}${menu}</body></html>`)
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
      it(`shows language, theme, the GitHub icon in the theme box and Download in the bar from 860px, in ${locale}, ${theme}`, async () => {
        const tab = tabs.get(`${locale} ${theme}`) as Tab
        for (const width of DESKTOP) {
          await tab.view(width, theme)
          const at = `${locale} ${theme} ${width}px`
          const { gh, theme: th, gaps, tools, edges } = await tab.ev<Measure>(BAR)
          expect(gh.shown, `${at}: GitHub icon hidden`).toBe(true)
          sameBox(at, gh, th)
          expect(tools, `${at}: the tools`).toEqual(width <= 1080 ? [...DESKTOP_TOOLS, 'menu'] : DESKTOP_TOOLS)
          for (const g of gaps) expect(Math.abs(g - (gaps[0] as number)), `${at}: gaps ${gaps.join(', ')}`).toBeLessThanOrEqual(1)
          expect(edges.left, `${at}: past the left edge`).toBeGreaterThanOrEqual(edges.content[0] - 1)
          expect(edges.right, `${at}: past the right edge`).toBeLessThanOrEqual(edges.content[1] + 1)
          expect(edges.navRight, `${at}: links run into the tools`).toBeLessThanOrEqual(edges.toolsLeft)
        }
      })

      it(`keeps the logo with its word and the menu button in the phone bar, the tools in one row of the menu, in ${locale}, ${theme}`, async () => {
        const tab = tabs.get(`${locale} ${theme}`) as Tab
        for (const width of PHONE) {
          await tab.view(width, theme)
          const at = `${locale} ${theme} ${width}px`
          await setMenu(tab, false)
          const closed = await tab.ev<Measure>(BAR)
          expect(closed.bar, `${at}: the bar`).toEqual(['logo', 'menu'])
          expect(closed.logoWord, `${at}: the logo's word`).toBeGreaterThan(0)
          expect(closed.edges.left, `${at}: past the left edge`).toBeGreaterThanOrEqual(closed.edges.content[0] - 1)
          expect(closed.edges.right, `${at}: past the right edge`).toBeLessThanOrEqual(closed.edges.content[1] + 1)
          await setMenu(tab, true)
          const { lang, theme: th, gh } = await tab.ev<Measure>(MENU)
          expect(gh.shown, `${at}: GitHub icon not in the open menu`).toBe(true)
          sameBox(`${at} menu`, gh, th)
          for (const [name, b] of [['language', lang], ['theme', th], ['GitHub', gh]] as const) {
            expect(Math.min(b.w, b.h), `${at} menu: ${name} target`).toBeGreaterThanOrEqual(44)
            expect(Math.abs(b.top - gh.top), `${at} menu: ${name} off the row`).toBeLessThanOrEqual(1)
          }
          await setMenu(tab, false)
        }
      })

      it(`keeps an opaque ground over a dark block scrolled under the header, in ${locale}, ${theme}`, async () => {
        const tab = tabs.get(`${locale} ${theme}`) as Tab
        for (const width of [390, 1440]) {
          await tab.view(width, theme)
          // A red block from the top of the page, scrolled so it runs on under the sticky header; then, in one frame,
          // the viewport rects of the header and the block, which the samples are taken from.
          const { header, block } = await tab.ev<{ header: Rect; block: Rect }>(`new Promise((done) => {
            const block = document.createElement('div')
            block.id = 'under'
            Object.assign(block.style, { position: 'absolute', top: '0', left: '0', width: '50%', height: '3000px', background: '#f00', zIndex: '1' })
            document.body.append(block)
            // The test page is short; a sticky header holds only while its parent (body) runs on past the scroll.
            document.body.style.minHeight = '4000px'
            scrollTo(0, 600)
            const rect = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom } }
            requestAnimationFrame(() => requestAnimationFrame(() => done({ header: rect(document.querySelector('.site-header')), block: rect(block) })))
          })`)
          const at = `${locale} ${theme} ${width}px`
          // Five places across the header's top rows, where no control sits; the left three lie over the block. A sixth,
          // just under the header inside the block, proves the samples are where the test thinks they are.
          const y = Math.floor(header.top) + 3
          const xs = [0.02, 0.2, 0.45, 0.7, 0.98].map((f) => Math.floor(header.left + (header.right - header.left) * f))
          const probe = [Math.floor(block.left) + 10, Math.ceil(header.bottom) + 20] as const
          expect(probe[0] < block.right && probe[1] > block.top && probe[1] < block.bottom, `${at}: the sixth sample ${probe} outside the block`).toBe(true)
          expect(Math.abs(header.top) <= 1 && block.top < header.top, `${at}: the header does not hold at the top over the block (${header.top}, ${block.top})`).toBe(true)
          const colours = await tab.pixels([...xs.map((x) => [x, y] as const), probe])
          await tab.ev(`document.getElementById('under').remove(), document.body.style.minHeight = '', scrollTo(0, 0)`)
          const under = colours.pop() ?? [0, 0, 0]
          expect(under[0] > 200 && under[1] < 60 && under[2] < 60, `${at}: the block under the header reads ${under}`).toBe(true)
          for (const k of [0, 1, 2]) {
            const channel = colours.map((c) => c[k] ?? 0)
            expect(Math.max(...channel) - Math.min(...channel), `${at}: the ground reads ${colours.map((c) => `(${c})`).join(' ')} at x ${xs.join(', ')}`).toBeLessThanOrEqual(2)
          }
        }
      })
    }

  for (const locale of LOCALES)
    it(`names the GitHub icon in a tooltip on keyboard focus only, in the bar and the menu, in ${locale}`, async () => {
      const tab = tabs.get(`${locale} light`) as Tab
      const name = dictionaries[locale].githubSource
      for (const [width, scope] of [
        [1280, '.head-actions'],
        [390, '.mnav-tools'],
      ] as const) {
        await tab.view(width, 'light')
        await setMenu(tab, scope === '.mnav-tools')
        const at = `${width}px ${scope}`
        const tip = `getComputedStyle(document.querySelector('${scope} a[href="${REPO_URL}"]'), '::after')`
        expect(await tab.ev<string>(`${tip}.display`), `${at}: drawn at rest`).toBe('none')
        await tab.ev(`document.querySelector('${scope} .theme-btn').focus()`)
        for (const type of ['keyDown', 'keyUp']) await tab.send('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
        expect(await tab.ev<boolean>(`document.activeElement === document.querySelector('${scope} a[href="${REPO_URL}"]')`), `${at}: Tab from the theme button`).toBe(true)
        expect(await tab.ev<string>(`${tip}.display`), `${at}: not drawn on focus`).toBe('block')
        // Chrome gives the computed content of attr() either resolved or as written; data-tip holds the name either way.
        expect([`"${name}"`, 'attr(data-tip)'], `${at}: tooltip text`).toContain(await tab.ev<string>(`${tip}.content`))
        expect(await tab.ev<string>(`document.activeElement.dataset.tip`), `${at}: tooltip text`).toBe(name)
        await tab.ev('document.activeElement.blur()')
        await setMenu(tab, false)
      }
    })

  for (const locale of LOCALES)
    it(`hides a focused tooltip on Escape, keeps focus, and shows it again after Tab away and back, in ${locale}`, async () => {
      const tab = tabs.get(`${locale} light`) as Tab
      const key = async (k: 'Tab' | 'Escape', shift = false) => {
        const code = k === 'Tab' ? 9 : 27
        for (const type of ['keyDown', 'keyUp']) await tab.send('Input.dispatchKeyEvent', { type, key: k, code: k, windowsVirtualKeyCode: code, modifiers: shift ? 8 : 0 })
      }
      const gh = `document.querySelector('.head-actions a[href="${REPO_URL}"]')`
      const drawn = () => tab.ev<string>(`getComputedStyle(${gh}, '::after').display`)
      await tab.view(1280, 'light')
      await setMenu(tab, false)
      await tab.ev(`document.querySelector('.head-actions .theme-btn').focus()`)
      await key('Tab')
      expect(await tab.ev<boolean>(`document.activeElement === ${gh}`), 'Tab from the theme button').toBe(true)
      expect(await drawn(), 'tooltip on focus').toBe('block')
      await key('Escape')
      expect(await drawn(), 'tooltip after Escape').toBe('none')
      expect(await tab.ev<boolean>(`document.activeElement === ${gh}`), 'focus after Escape').toBe(true)
      await key('Tab')
      await key('Tab', true)
      expect(await tab.ev<boolean>(`document.activeElement === ${gh}`), 'Shift+Tab back').toBe(true)
      expect(await drawn(), 'tooltip after Tab away and back').toBe('block')
      await tab.ev('document.activeElement.blur()')
      // In the open phone menu Escape still closes the menu and gives focus back to its button.
      await tab.view(390, 'light')
      await setMenu(tab, true)
      await tab.ev(`document.querySelector('.mnav-tools .theme-btn').focus()`)
      await key('Escape')
      expect(await tab.ev<boolean>(`document.getElementById('mnav').hidden`), 'menu after Escape').toBe(true)
      expect(await tab.ev<string>('document.activeElement.id'), 'focus after Escape in the menu').toBe('menu')
      await tab.ev('document.activeElement.blur()')
    })

  for (const locale of LOCALES)
    it(`never scrolls sideways on a phone, menu closed or open, at rest or with a tooltip shown, in ${locale}`, async () => {
      const tab = tabs.get(`${locale} light`) as Tab
      const tab1 = async () => {
        for (const type of ['keyDown', 'keyUp']) await tab.send('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
      }
      const page = () => tab.ev<{ scroll: number; client: number }>('({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth })')
      // The focused control's tooltip box: the ::after is placed in the control's padding box, then moved by its translate.
      const tipBox = () =>
        tab.ev<{ name: string; display: string; left: number; right: number }>(`(() => {
          const el = document.activeElement, s = getComputedStyle(el, '::after'), r = el.getBoundingClientRect()
          const width = parseFloat(s.width), shift = s.translate.startsWith('-50%') ? -width / 2 : 0
          const left = r.left + el.clientLeft + parseFloat(s.left) + shift
          // The theme button has no data-tip: its name is the hidden span its theme shows.
          const name = el.dataset.tip ?? [...el.querySelectorAll('.visually-hidden')].find((n) => getComputedStyle(n).display !== 'none')?.textContent
          return { name, display: s.display, left, right: left + width }
        })()`)
      for (const width of [320, 390, 430]) {
        await tab.view(width, 'light')
        const at = `${locale} ${width}px`
        for (const open of [false, true]) {
          await setMenu(tab, open)
          const rest = await page()
          expect(rest.scroll, `${at} menu ${open ? 'open' : 'closed'}, at rest: page width`).toBe(rest.client)
        }
        await setMenu(tab, false)
        // The menu button: from the logo, Tab passes the bar's hidden links and tools.
        await tab.ev(`document.querySelector('.site-header .logo').focus()`)
        await tab1()
        const shown = [await tipBox()]
        const withMenuTip = await page()
        expect(withMenuTip.scroll, `${at} menu button tooltip: page width`).toBe(withMenuTip.client)
        await tab.ev('document.activeElement.blur()')
        // The open menu's tools: from Download, Tab reaches language, theme and GitHub in turn.
        await setMenu(tab, true)
        await tab.ev(`document.querySelector('.mnav-download').focus()`)
        for (let i = 0; i < 3; i++) {
          await tab1()
          shown.push(await tipBox())
          const p = await page()
          expect(p.scroll, `${at} ${shown.at(-1)?.name} tooltip: page width`).toBe(p.client)
        }
        expect(shown.map((t) => t.name), `${at}: focus order`).toEqual([
          dictionaries[locale].menu.open,
          dictionaries[locale === 'en' ? 'id' : 'en'].languageName,
          dictionaries[locale].theme.toDark,
          dictionaries[locale].githubSource,
        ])
        for (const t of shown) {
          expect(t.display, `${at} ${t.name}: tooltip not drawn on focus`).toBe('block')
          expect(t.left, `${at} ${t.name}: tooltip past the left of the screen`).toBeGreaterThanOrEqual(0)
          expect(t.right, `${at} ${t.name}: tooltip past the right of the screen`).toBeLessThanOrEqual(width)
        }
        await tab.ev('document.activeElement.blur()')
        await setMenu(tab, false)
      }
    })
})
