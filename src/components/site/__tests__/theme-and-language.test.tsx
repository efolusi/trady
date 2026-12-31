import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { NextRequest } from 'next/server'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { Chrome, chromePath, type Tab } from '@/lib/__tests__/chrome'
import { LOCALES } from '@/lib/i18n'
import { middleware } from '@/middleware'
import { clientScript, live, pageHtml } from './live-page'

/**
 * The two choices a page keeps for its reader, in a real browser. The theme button in its first frame, with no script
 * of the page run: it shows the icon, the name and the tooltip of the theme a press gives; without the head script's
 * mark (scripts off) it is hidden, since it cannot work, and the bar keeps the language at every width. Then a press.
 * And the language: the page's own script leaves it in a cookie the root reads. Skipped where there is no Chrome.
 */
const CHROME = chromePath()
vi.setConfig({ testTimeout: 30_000 })
const THEMES = ['light', 'dark'] as const
const NAMES = {
  en: { light: 'Switch to dark theme', dark: 'Switch to light theme' },
  id: { light: 'Ganti ke tema gelap', dark: 'Ganti ke tema terang' },
} as const

const BAR = '.ef-site-header__inner>.ef-header-tools'
// A theme button: whether it shows, and the name and icon of each face that shows (the sun alone has a circle).
const button = (scope: string) => `(() => {
  const b = document.querySelector('${scope} .ef-theme-toggle'), shows = (el) => getComputedStyle(el).display !== 'none'
  const faces = [...b.querySelectorAll('[data-theme-for]')].filter(shows)
  return { shown: b.getBoundingClientRect().width > 0, faces: faces.map((f) => [f.textContent, f.querySelector('circle') ? 'sun' : 'moon']) }
})()`
type Button = { shown: boolean; faces: [string, string][] }

describe.skipIf(!CHROME)('what a page keeps for its reader', () => {
  let chrome: Chrome
  let dir: string
  let script: string
  const file = (name: string, html: string) => {
    writeFileSync(join(dir, name), html)
    return pathToFileURL(join(dir, name)).href
  }

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'trady-choices-'))
    script = await clientScript()
    writeFileSync(join(dir, 'client.js'), script)
    chrome = await Chrome.start(CHROME as string)
  }, 120_000)

  afterAll(async () => {
    await chrome?.stop()
    if (dir) rmSync(dir, { recursive: true, force: true })
  })

  for (const locale of LOCALES)
    for (const theme of THEMES) {
      it(`names and shows the theme a press gives, before any script, in ${locale}, ${theme}`, async () => {
        const html = pageHtml({ locale, path: '/terms', theme, script: '' }).replace('<script src=""></script>', '')
        const tab = await chrome.open(file(`first-${locale}-${theme}.html`, html))
        await tab.view(1280, theme)
        expect(await tab.ev<Button>(button(BAR))).toEqual({ shown: true, faces: [[NAMES[locale][theme], theme === 'light' ? 'moon' : 'sun']] })
        await tab.close()
      })

      it(`hides what needs a script with scripts off, and keeps the language in the bar, in ${locale}, ${theme}`, async () => {
        const html = pageHtml({ locale, path: '/terms', theme, script: '' }).replace('<script src=""></script>', '').replace(' class="js"', '')
        const tab = await chrome.open(file(`off-${locale}-${theme}.html`, html))
        for (const [width, seen] of [
          [390, ['ef-header-tools__language']],
          [1080, ['ef-header-tools__language']],
          [1280, ['ef-header-tools__language', 'ef-header-tools__github', 'ef-header-tools__primary']],
        ] as const) {
          await tab.view(width, theme)
          const shown = await tab.ev<string[]>(
            `[...document.querySelectorAll('${BAR}>*, .ef-site-header__menu')].filter((el) => el.getBoundingClientRect().width > 0).map((el) => [...el.classList].find((c) => /__(language|github|primary|menu)$|theme-toggle/.test(c)))`,
          )
          expect(shown, `${width}px`).toEqual(seen)
        }
        await tab.close()
      })
    }

  it('changes the theme on a press in the phone menu, which stays open, and keeps the choice for the next page', async () => {
    const url = file('press.html', pageHtml({ locale: 'en', path: '/terms', theme: 'light', script: 'client.js' }))
    const tab = await live(await chrome.open(url))
    await tab.view(390, 'light')
    await tab.click('.ef-site-header__menu')
    await tab.click('.ef-site-header__panel .ef-theme-toggle')
    const now = (t: Tab) => t.ev<[string | undefined, string | null]>(`[document.documentElement.dataset.theme, localStorage.getItem('efolusi-theme')]`)
    expect(await now(tab)).toEqual(['dark', 'dark'])
    expect(await tab.ev<string>(`document.querySelector('.ef-site-header__menu').getAttribute('aria-expanded')`)).toBe('true')
    for (const scope of [BAR, '.ef-site-header__panel']) expect((await tab.ev<Button>(button(scope))).faces, scope).toEqual([[NAMES.en.dark, 'sun']])
    const next = await live(await chrome.open(url))
    expect(await now(next)).toEqual(['dark', 'dark'])
  })

  it.each(LOCALES)('remembers the language of the page read, so the root sends a reader from Indonesia back to it, in %s', async (locale) => {
    const site = 'https://trady.efolusi.com'
    const html = pageHtml({ locale, path: '/terms', theme: 'light', script: '/client.js' })
    const tab = await live(
      await chrome.open(`${site}/${locale}`, (url) =>
        url === `${site}/${locale}` ? { type: 'text/html; charset=utf-8', body: html } : url === `${site}/client.js` ? { type: 'text/javascript', body: script } : undefined,
      ),
    )
    const cookie = await tab.ev<string>('document.cookie')
    expect(cookie).toBe(`lang=${locale}`)
    const root = middleware(new NextRequest(site, { headers: { cookie, 'cf-ipcountry': 'ID', 'accept-language': 'id-ID' } }))
    expect(root.headers.get('location')).toBe(`${site}/${locale}`)
    // The next language starts from no choice.
    await tab.ev(`document.cookie = 'lang=; Path=/; Max-Age=0; Secure'`)
    await tab.close()
  })
})
