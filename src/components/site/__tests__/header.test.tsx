import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { Chrome, chromePath, type Tab } from '@/lib/__tests__/chrome'
import { LOCALES, PAGES } from '@/lib/i18n'
import { clientScript, live, pageHtml } from './live-page'

/**
 * The header in a real browser, with its script running: Meridian's SiteHeader under this site's stylesheets, which are
 * outside every cascade layer and so could override it. The boxes of the bar and of the phone menu, the width where
 * the one becomes the other, the current page, and the menu by keyboard and by pointer. Both languages, light and
 * dark, on the docs page. Skipped where there is no Chrome.
 */
const CHROME = chromePath()
// A browser test waits on Chrome, which a busy machine slows past vitest's 5 s default.
vi.setConfig({ testTimeout: 60_000 })
const THEMES = ['light', 'dark'] as const
// 1080px is the widest screen with the phone bar; 1081px the narrowest that shows the whole bar.
const PHONE = [320, 390, 859, 1080]
const DESKTOP = [1081, 1240, 1280, 1440]

const BAR = '.ef-site-header__inner>.ef-header-tools'
const NAV = '.ef-site-header__nav'
const MENU = '.ef-site-header__menu'
const PANEL = '.ef-site-header__panel'
const WORDS = {
  en: { rows: ['Product', 'Pricing', 'Compare', 'Docs'], download: 'Download', language: 'ID, Bahasa Indonesia', theme: 'Switch to dark theme' },
  id: { rows: ['Produk', 'Harga', 'Perbandingan', 'Dokumentasi'], download: 'Unduh', language: 'EN, English', theme: 'Ganti ke tema gelap' },
} as const

type Rect = { left: number; right: number; top: number; bottom: number; width: number; height: number }
type Tool = Rect & { radius: number; border: number; edge: string; icon: number }

// Shared by every expression below: the box of an element, whether it shows, and the boxes of a row of tools.
const LIB = `
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)]
  const box = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height } }
  const shown = (el) => el.getBoundingClientRect().width > 0 && getComputedStyle(el).visibility === 'visible'
  const tool = (el) => {
    const s = getComputedStyle(el), icon = [...el.querySelectorAll('svg')].find(shown)
    return { ...box(el), radius: parseFloat(s.borderTopLeftRadius), border: parseFloat(s.borderTopWidth), edge: s.borderTopColor, icon: icon ? box(icon).width : 0 }
  }
  // A colour token as the browser computes it.
  const colour = (token) => { const p = document.body.appendChild(document.createElement('i')); p.style.color = 'var(' + token + ')'; const c = getComputedStyle(p).color; p.remove(); return c }
`
const read = <T,>(tab: Tab, body: string) => tab.ev<T>(`(() => { ${LIB} ${body} })()`)

const isOpen = (tab: Tab) => tab.ev<string>(`document.querySelector('${MENU}').getAttribute('aria-expanded')`)
/** What has focus: its accessible name, or its words. */
const focused = (tab: Tab) => read<string>(tab, `const el = document.activeElement; return el.getAttribute('aria-label') ?? [...el.querySelectorAll('[data-theme-for]')].find(shown)?.textContent ?? el.textContent`)
const inHeader = (tab: Tab) => tab.ev<boolean>(`!!document.activeElement.closest('.ef-site-header')`)
const ring = (tab: Tab) => tab.ev<boolean>(`document.activeElement.matches(':focus-visible')`)
/**
 * Starts a fresh record of what the page hears: each press with its place and target, each resize and crossing of the
 * fold, each key, and each change of the menu. Chrome answers a sent press with success also when no page got it
 * (InjectMouseEvent in its input_handler.cc), so only the page can say whether a press was lost, missed the button, or
 * opened a menu that closed again.
 */
const listen = (tab: Tab) =>
  tab.ev(`(() => {
    if (window.heard) return void (window.heard.length = 0)
    const heard = (window.heard = [])
    const note = (what) => heard.push(Math.round(performance.now()) + ' ms, ' + innerWidth + 'x' + innerHeight + ': ' + what)
    for (const type of ['pointerdown', 'pointerup', 'click'])
      addEventListener(type, (e) => note(type + ' at ' + Math.round(e.clientX) + ',' + Math.round(e.clientY) + ' on ' + (e.target.closest?.('[class]')?.getAttribute('class') ?? e.target.nodeName)), true)
    addEventListener('keydown', (e) => note('keydown ' + e.key), true)
    addEventListener('resize', () => note('resize'))
    matchMedia('(max-width: 1080px)').addEventListener('change', (e) => note('fold ' + e.matches))
    const button = document.querySelector('${MENU}')
    new MutationObserver(() => note('menu open: ' + button.getAttribute('aria-expanded'))).observe(button, { attributeFilter: ['aria-expanded'] })
  })()`)
/** The record, or one line that says why there is none. */
const heard = (tab: Tab) => tab.ev<string[]>(`window.heard ?? ['no record: the page was loaded again after it started']`)
const setMenu = async (tab: Tab, open: boolean) => {
  await listen(tab)
  if ((await isOpen(tab)) !== String(open)) await tab.click(MENU)
  // One press only: a second would hide a lost press and a menu that closes by itself.
  try {
    await expect.poll(() => isOpen(tab), { timeout: 5_000 }).toBe(String(open))
  } catch (cause) {
    const button = await read<Rect>(tab, `return box($('${MENU}'))`)
    throw new Error(`the menu is not ${open ? 'open' : 'closed'} after one press; its button is at ${JSON.stringify(button)}; the page heard:\n${(await heard(tab)).join('\n') || 'nothing'}`, { cause })
  }
}

function sameBox(at: string, a: Tool, b: Tool) {
  for (const key of ['width', 'height', 'radius', 'border', 'icon'] as const) expect(Math.abs(a[key] - b[key]), `${at}: ${key}`).toBeLessThanOrEqual(1)
  expect(a.edge, `${at}: edge`).toBe(b.edge)
}

describe.skipIf(!CHROME)('the header', () => {
  let chrome: Chrome
  let dir: string
  const tabs = new Map<string, Tab>()
  const open = async (locale: (typeof LOCALES)[number], path: (typeof PAGES)[number], theme: (typeof THEMES)[number]) => {
    const file = join(dir, `${locale}${path.replace('/', '-')}-${theme}.html`)
    writeFileSync(file, pageHtml({ locale, path, theme, script: 'client.js' }))
    return live(await chrome.open(pathToFileURL(file).href))
  }

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'trady-header-'))
    writeFileSync(join(dir, 'client.js'), await clientScript())
    chrome = await Chrome.start(CHROME as string)
    for (const locale of LOCALES) for (const theme of THEMES) tabs.set(`${locale} ${theme}`, await open(locale, '/docs', theme))
  }, 180_000)

  afterAll(async () => {
    await chrome?.stop()
    if (dir) rmSync(dir, { recursive: true, force: true })
  })

  for (const locale of LOCALES)
    for (const theme of THEMES) {
      const name = `in ${locale}, ${theme}`
      const page = () => tabs.get(`${locale} ${theme}`) as Tab

      it(`fits the whole bar on one row from 1081px, 76px high, its tools 44px high and 8px apart, ${name}`, async () => {
        const tab = page()
        for (const width of DESKTOP) {
          await tab.view(width, theme)
          const at = `${width}px`
          const m = await read<{ header: Rect; button: boolean; brand: Rect; links: Rect[]; tools: Tool[]; edges: [number, number] }>(
            tab,
            `const main = $('main .wrap'), ms = getComputedStyle(main), mr = box(main)
             return { header: box($('.ef-site-header')), button: shown($('${MENU}')), brand: box($('.ef-site-header__brand')), links: $$('${NAV} a').map(box), tools: [...$('${BAR}').children].map(tool),
               edges: [mr.left + parseFloat(ms.paddingLeft), mr.right - parseFloat(ms.paddingRight)] }`,
          )
          expect(m.button, `${at}: menu button`).toBe(false)
          expect(Math.abs(m.header.height - 76), `${at}: height ${m.header.height}`).toBeLessThanOrEqual(1)
          expect(m.links, at).toHaveLength(4)
          expect(m.tools, at).toHaveLength(4)
          // One line of text each: a wrapped label makes its box higher than 44px.
          for (const b of [...m.links, ...m.tools]) expect(Math.abs(b.height - 44), `${at}: height ${b.height}`).toBeLessThanOrEqual(1)
          m.tools.slice(1).forEach((b, i) => expect(Math.abs(b.left - (m.tools[i] as Tool).right - 8), `${at}: gap ${i}`).toBeLessThanOrEqual(1))
          sameBox(at, m.tools[2] as Tool, m.tools[1] as Tool)
          expect(Math.abs((m.links[0] as Rect).left - m.brand.right - 32), `${at}: logo to the first link`).toBeLessThanOrEqual(1)
          expect((m.links[3] as Rect).right, `${at}: links run into the tools`).toBeLessThanOrEqual((m.tools[0] as Tool).left)
          // The logo and Download stand on the edge lines of the page under them.
          expect(Math.abs(m.brand.left - m.edges[0]), `${at}: left edge`).toBeLessThanOrEqual(1)
          expect(Math.abs((m.tools[3] as Tool).right - m.edges[1]), `${at}: right edge`).toBeLessThanOrEqual(1)
        }
      })

      it(`keeps Meridian's colours on its links, with no underline from the page's own link rule, ${name}`, async () => {
        const tab = page()
        await tab.view(1280, theme)
        const m = await read<{ lines: string[]; brand: string[]; other: string[]; current: string[] }>(
          tab,
          `const c = (el) => getComputedStyle(el).color
           return { lines: $$('.ef-site-header a').map((el) => getComputedStyle(el).textDecorationLine),
             brand: [c($('.ef-site-header__brand')), colour('--text-primary')],
             other: [c($('${NAV} a:not([aria-current])')), colour('--text-secondary')],
             current: [c($('${NAV} a[aria-current]')), colour('--text-primary')] }`,
        )
        expect(new Set(m.lines)).toEqual(new Set(['none']))
        for (const [seen, want] of [m.brand, m.other, m.current]) expect(seen).toBe(want)
      })

      it(`marks the current page in the bar with a rounded ground and nothing else, ${name}`, async () => {
        const tab = page()
        await tab.view(1280, theme)
        const m = await read<{ words: string; ground: string[]; other: string; radius: string; shadow: string; border: string; before: string; after: string }>(
          tab,
          `const a = $('${NAV} a[aria-current="page"]'), s = getComputedStyle(a)
           return { words: a.textContent, ground: [s.backgroundColor, colour('--surface-sunken')], other: getComputedStyle($('${NAV} a:not([aria-current])')).backgroundColor, radius: s.borderTopLeftRadius,
             shadow: s.boxShadow, border: s.borderBottomWidth, before: getComputedStyle(a, '::before').content, after: getComputedStyle(a, '::after').content }`,
        )
        expect(m.words).toBe(WORDS[locale].rows[3])
        expect(m.ground[0]).toBe(m.ground[1])
        expect(m.ground[0]).not.toBe(m.other)
        expect([m.radius, m.shadow, m.border, m.before, m.after]).toEqual(['16px', 'none', '0px', 'none', 'none'])
      })

      it(`folds up to 1080px: the logo with its word and the menu button in a 64px bar, ${name}`, async () => {
        const tab = page()
        for (const width of PHONE) {
          await tab.view(width, theme)
          await setMenu(tab, false)
          const m = await read<{ height: number; seen: string[]; word: number; button: Rect; brand: Rect }>(
            tab,
            `return { height: box($('.ef-site-header')).height, seen: [...$('.ef-site-header__inner').children].filter(shown).map((el) => el.classList[0]), word: box($('.ef-site-header__brand>span:not(.logo-mark)')).width,
               button: box($('${MENU}')), brand: box($('.ef-site-header__brand')) }`,
          )
          expect(m.seen, `${width}px`).toEqual(['ef-site-header__brand', 'ef-site-header__menu'])
          expect(Math.abs(m.height - 64), `${width}px: height ${m.height}`).toBeLessThanOrEqual(1)
          expect(m.word, `${width}px: the logo's word`).toBeGreaterThan(0)
          expect([m.button.width, m.button.height], `${width}px: menu button`).toEqual([44, 44])
          expect(m.brand.left, `${width}px`).toBeGreaterThanOrEqual(0)
          expect(m.button.right, `${width}px`).toBeLessThanOrEqual(width)
        }
      })

      it(`opens a menu of plain rows with a line under each, Download full width, then one row of tools, ${name}`, async () => {
        const tab = page()
        type Row = { words: string; height: number; icons: number; ground: string; left: string; line: string; weight: string; current: boolean }
        for (const width of PHONE) {
          await tab.view(width, theme)
          await setMenu(tab, true)
          const at = `${width}px`
          const m = await read<{ rows: Row[]; panel: Rect; inner: [number, number]; spare: number; scroll: number; download: Rect & { words: string }; tools: Tool[]; bar: Rect; icons: string[] }>(
            tab,
            `const panel = $('${PANEL}'), ps = getComputedStyle(panel), pr = box(panel), button = $('${PANEL} .ef-btn'), tools = $('${PANEL} .ef-header-tools')
             return {
               rows: $$('${PANEL} nav a').map((a) => { const s = getComputedStyle(a); return { words: a.textContent, height: box(a).height, icons: a.querySelectorAll('svg').length, ground: s.backgroundColor, left: s.borderLeftWidth, line: s.borderBottomWidth, weight: s.fontWeight, current: a.getAttribute('aria-current') === 'page' } }),
               panel: pr, inner: [pr.left + parseFloat(ps.paddingLeft), pr.right - parseFloat(ps.paddingRight)],
               spare: pr.bottom - parseFloat(ps.paddingBottom) - parseFloat(ps.borderBottomWidth) - box(tools).bottom, scroll: panel.scrollHeight - panel.clientHeight,
               download: { ...box(button), words: button.textContent }, tools: [...tools.children].map(tool), bar: box($('.ef-site-header__inner')),
               icons: $$('${MENU} [data-icon]').filter(shown).map((el) => el.dataset.icon) }`,
          )
          expect(m.rows.map((r) => r.words), at).toEqual(WORDS[locale].rows)
          for (const r of m.rows) {
            expect(r.height, `${at} ${r.words}: height`).toBeGreaterThanOrEqual(52)
            expect([r.icons, r.ground, r.left, r.line], `${at} ${r.words}: icons, ground, bar at the side, line under it`).toEqual([0, 'rgba(0, 0, 0, 0)', '0px', '1px'])
            expect(r.weight, `${at} ${r.words}: weight`).toBe(r.current ? '600' : '400')
          }
          expect(m.rows.map((r) => r.current), at).toEqual([false, false, false, true])
          expect(m.download.words, at).toBe(WORDS[locale].download)
          expect(Math.abs(m.download.left - m.inner[0]) + Math.abs(m.download.right - m.inner[1]), `${at}: Download full width`).toBeLessThanOrEqual(2)
          expect(m.download.height, at).toBeGreaterThanOrEqual(43)
          expect(m.tools, at).toHaveLength(3)
          for (const b of m.tools) {
            expect(Math.min(b.width, b.height), `${at}: tool target`).toBeGreaterThanOrEqual(43.5)
            expect(Math.abs(b.top - (m.tools[0] as Tool).top), `${at}: tools on one row`).toBeLessThanOrEqual(1)
          }
          sameBox(at, m.tools[2] as Tool, m.tools[1] as Tool)
          expect(m.icons, `${at}: the button's icon`).toEqual(['x'])
          // The bar stays over the page, and the panel starts under it and ends with its content.
          expect(Math.abs(m.bar.top), at).toBeLessThanOrEqual(1)
          expect(Math.abs(m.panel.top - m.bar.bottom), `${at}: panel under the bar`).toBeLessThanOrEqual(1)
          expect(Math.abs(m.spare), `${at}: room under the last row`).toBeLessThanOrEqual(1)
          expect(m.scroll, `${at}: the panel scrolls`).toBeLessThanOrEqual(1)
          // Under the menu the page is dimmed, down to the end of the screen, and does not scroll.
          const behind = await tab.ev<{ part: string; ground: string; scroll: string }>(
            `(() => { const el = document.elementFromPoint(innerWidth / 2, innerHeight - 10); return { part: el.className, ground: getComputedStyle(el).backgroundColor, scroll: getComputedStyle(document.documentElement).overflowY } })()`,
          )
          expect(behind.part, `${at}: what covers the page`).toBe('ef-site-header__scrim')
          expect(behind.ground, `${at}: the page is not dimmed`).not.toBe('rgba(0, 0, 0, 0)')
          expect(behind.scroll, `${at}: the page scrolls behind the menu`).toBe('hidden')
          await setMenu(tab, false)
          expect(await read<string[]>(tab, `return $$('${MENU} [data-icon]').filter(shown).map((el) => el.dataset.icon)`), `${at}: closed`).toEqual(['menu'])
        }
      })

      it(`keeps an opaque ground over a dark block scrolled under it, ${name}`, async () => {
        const tab = page()
        for (const width of [390, 1440]) {
          await tab.view(width, theme)
          // A red block from the top of the page, scrolled so it runs on under the sticky header; then, in one frame,
          // the viewport boxes of the header and the block, which the samples are taken from.
          const { header, block } = await tab.ev<{ header: Rect; block: Rect }>(`new Promise((done) => { ${LIB}
            const block = document.createElement('div')
            block.id = 'under'
            Object.assign(block.style, { position: 'absolute', top: '0', left: '0', width: '50%', height: '3000px', background: '#f00', zIndex: '10' })
            document.body.append(block)
            scrollTo(0, 600)
            requestAnimationFrame(() => requestAnimationFrame(() => done({ header: box($('.ef-site-header')), block: box(block) })))
          })`)
          const at = `${width}px`
          // Five places across the header's top rows, where no control sits; the left three lie over the block. A sixth,
          // just under the header inside the block, proves the samples are where the test thinks they are.
          const y = Math.floor(header.top) + 3
          const xs = [0.02, 0.2, 0.45, 0.7, 0.98].map((f) => Math.floor(header.left + header.width * f))
          const probe = [Math.floor(block.left) + 10, Math.ceil(header.bottom) + 20] as const
          expect(Math.abs(header.top) <= 1 && block.top < header.top, `${at}: the header does not hold at the top over the block (${header.top}, ${block.top})`).toBe(true)
          const colours = await tab.pixels([...xs.map((x) => [x, y] as const), probe])
          await tab.ev(`document.getElementById('under').remove(), scrollTo(0, 0)`)
          const under = colours.pop() ?? [0, 0, 0]
          expect(under[0] > 200 && under[1] < 60 && under[2] < 60, `${at}: the block under the header reads ${under}`).toBe(true)
          for (const k of [0, 1, 2]) {
            const channel = colours.map((c) => c[k] ?? 0)
            expect(Math.max(...channel) - Math.min(...channel), `${at}: the ground reads ${colours.map((c) => `(${c})`).join(' ')}`).toBeLessThanOrEqual(2)
          }
        }
      })
    }

  for (const locale of LOCALES) {
    const s = WORDS[locale]
    const light = () => tabs.get(`${locale} light`) as Tab

    it(`opens by keyboard onto the first link, walks in reading order, and closes on Escape back to its button, in ${locale}`, async () => {
      const tab = light()
      await tab.view(390, 'light')
      for (const key of ['Enter', ' '] as const) {
        await tab.ev(`document.querySelector('.ef-site-header__brand').focus()`)
        await tab.press('Tab')
        expect([await focused(tab), await isOpen(tab)]).toEqual(['Menu', 'false'])
        await tab.press(key)
        // One name in both states: aria-expanded alone says which.
        expect([await isOpen(tab), await tab.ev<string>(`document.querySelector('${MENU}').getAttribute('aria-label')`)]).toEqual(['true', 'Menu'])
        const walk = [await focused(tab)]
        expect(await ring(tab), 'the first link shows its ring').toBe(true)
        for (let i = 0; i < 7; i++) {
          await tab.press('Tab')
          walk.push(await focused(tab))
        }
        expect(walk).toEqual([...s.rows, s.download, s.language, s.theme, 'GitHub'])
        await tab.press('Escape')
        expect([await isOpen(tab), await focused(tab)]).toEqual(['false', 'Menu'])
      }
    })

    it(`records a press beside the menu button, and what closes an open menu, for the message of a failed press, in ${locale}`, async () => {
      const tab = light()
      await tab.view(390, 'light')
      await setMenu(tab, false)
      await listen(tab)
      // The empty middle of the bar.
      await tab.click([240, 32])
      const beside = (await heard(tab)).join('\n')
      expect(beside).toContain('390x844: pointerdown at 240,32 on ef-site-header__inner')
      expect(beside).not.toContain('menu open')
      await setMenu(tab, true)
      await tab.press('Escape')
      const closed = (await heard(tab)).map((line) => line.split(': ').slice(1).join(': ')).filter((line) => /^(menu|keydown)/.test(line))
      expect(closed).toEqual(['menu open: true', 'keydown Escape', 'menu open: false'])
    })

    it(`closes when Tab leaves its last tool, and leaves focus on the page, in ${locale}`, async () => {
      const tab = light()
      await tab.view(390, 'light')
      await setMenu(tab, true)
      await tab.ev(`document.querySelector('${PANEL} .ef-header-tools__github').focus()`)
      await tab.press('Tab')
      expect([await isOpen(tab), await inHeader(tab)]).toEqual(['false', false])
    })

    it(`opens by pointer with no ring, and closes on a click outside and on its button, focus back on the button, in ${locale}`, async () => {
      const tab = light()
      await tab.view(390, 'light')
      for (const close of [[195, 760], MENU] as const) {
        await tab.click(MENU)
        expect([await isOpen(tab), await focused(tab), await ring(tab)]).toEqual(['true', s.rows[0], false])
        await tab.click(close)
        expect([await isOpen(tab), await focused(tab)]).toEqual(['false', 'Menu'])
      }
    })

    it(`names language and GitHub in a tooltip on focus, in the bar and the menu, and Escape hides it in the bar until focus comes back, in ${locale}`, async () => {
      const tab = light()
      const tip = (scope: string, tool: string) => tab.ev<string>(`getComputedStyle(document.querySelector('${scope} .ef-header-tools__${tool}>.ef-header-tools__tip')).display`)
      await tab.view(1280, 'light')
      await tab.hover([600, 700])
      expect([await tip(BAR, 'language'), await tip(BAR, 'github')], 'at rest').toEqual(['none', 'none'])
      await tab.ev(`document.querySelector('${NAV} a:last-child').focus()`)
      await tab.press('Tab')
      expect([await focused(tab), await tip(BAR, 'language')]).toEqual([s.language, 'block'])
      await tab.press('Tab')
      await tab.press('Tab')
      expect([await focused(tab), await tip(BAR, 'language'), await tip(BAR, 'github')]).toEqual(['GitHub', 'none', 'block'])
      await tab.press('Escape')
      expect([await focused(tab), await tip(BAR, 'github')], 'after Escape').toEqual(['GitHub', 'none'])
      await tab.press('Tab')
      await tab.press('Tab', { shift: true })
      expect([await focused(tab), await tip(BAR, 'github')], 'after Tab away and back').toEqual(['GitHub', 'block'])
      await tab.ev('document.activeElement.blur()')
    })

    it(`shows the language tooltip again after Escape, once the pointer left from its text or its icon, in ${locale}`, async () => {
      const tab = light()
      await tab.view(1280, 'light')
      const lang = `${BAR} .ef-header-tools__language`
      const tip = () => tab.ev<string>(`getComputedStyle(document.querySelector('${lang}>.ef-header-tools__tip')).display`)
      for (const part of ['.ef-header-tools__code', 'svg']) {
        await tab.hover(`${lang} ${part}`)
        expect(await tip(), `${part}: on hover`).toBe('block')
        await tab.press('Escape')
        expect(await tip(), `${part}: after Escape`).toBe('none')
        await tab.hover([600, 700])
        await tab.hover(`${lang} ${part}`)
        expect(await tip(), `${part}: back on it`).toBe('block')
        await tab.hover([600, 700])
      }
    })

    it(`keeps every tooltip of the phone menu on the screen, in ${locale}`, async () => {
      const tab = light()
      for (const width of [320, 390, 430]) {
        await tab.view(width, 'light')
        await setMenu(tab, true)
        await tab.ev(`document.querySelector('${PANEL} .ef-btn').focus()`)
        for (const name of [s.language, s.theme, 'GitHub']) {
          await tab.press('Tab')
          expect(await focused(tab)).toBe(name)
          const tip = await read<Rect>(tab, `return box([...document.activeElement.querySelectorAll('.ef-header-tools__tip, .ef-theme-toggle__tip')].find(shown))`)
          expect(tip.width, `${width}px ${name}: drawn`).toBeGreaterThan(10)
          expect(tip.left, `${width}px ${name}`).toBeGreaterThanOrEqual(0)
          expect(tip.right, `${width}px ${name}`).toBeLessThanOrEqual(width)
        }
        await setMenu(tab, false)
      }
    })

    it(`never makes a page scroll sideways on a phone, menu closed or open, on any page, in ${locale}`, async () => {
      for (const path of PAGES) {
        const tab = await open(locale, path, 'light')
        for (const width of [320, 390, 430]) {
          await tab.view(width, 'light')
          for (const shown of [false, true]) {
            await setMenu(tab, shown)
            const m = await tab.ev<{ scroll: number; client: number }>('({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth })')
            expect(m.scroll, `${path || '/'} ${width}px, menu ${shown ? 'open' : 'closed'}`).toBe(m.client)
          }
          await setMenu(tab, false)
        }
        await tab.close()
      }
    }, 120_000)
  }
})
