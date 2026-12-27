import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { Chrome, chromePath, type Tab } from '@/lib/__tests__/chrome'
import { dictionaries, LOCALES } from '@/lib/i18n'

/**
 * The theme button in its first frame, with no script of the page run: the page is the frame rendered with every
 * stylesheet the root layout loads, opened from a file with no script at all. With the head script's mark (class
 * "js") and data-theme set, as the head script leaves them before first paint, the button shows the icon, the
 * accessible name and the tooltip of the theme a press gives. Without the mark (scripts off) the button is hidden,
 * since it cannot work. Both languages, light and dark. Skipped where there is no Chrome.
 */
vi.mock('next/navigation', () => ({ usePathname: () => '/en' }))
const { SiteShell } = await import('../SiteShell')

const CHROME = chromePath()
vi.setConfig({ testTimeout: 30_000 })
const ROOT = process.cwd()
const SHEETS = [...readFileSync(join(ROOT, 'src/components/RootDocument.tsx'), 'utf8').matchAll(/^import '([^']+\.css)'$/gm)].map(([, spec = '']) =>
  spec.startsWith('@/') ? join(ROOT, 'src', spec.slice(2)) : join(ROOT, 'node_modules', spec),
)
const THEMES = ['light', 'dark'] as const

type Seen = { shown: boolean; moon: boolean; sun: boolean; name: string; tip: string }
// The bar's theme button at 1280px: whether it shows, which glyph, its accessible name (the shown hidden-text
// span) and its tooltip text.
const SEEN = `(() => {
  const b = document.querySelector('.head-tools .theme-btn, header .theme-btn')
  const shows = (el) => !!el && getComputedStyle(el).display !== 'none'
  const name = [...b.querySelectorAll('.visually-hidden')].filter(shows).map((el) => el.textContent).join('|')
  return { shown: shows(b), moon: shows(b.querySelector('.i-moon')), sun: shows(b.querySelector('.i-sun')), name, tip: getComputedStyle(b, '::after').content.replace(/^"|"$/g, '') }
})()`

describe.skipIf(!CHROME)('the theme button in the first frame', () => {
  let chrome: Chrome
  let dir: string
  const tabs = new Map<string, Tab>()

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'trady-theme-'))
    chrome = await Chrome.start(CHROME as string)
    const links = SHEETS.map((f) => `<link rel="stylesheet" href="${pathToFileURL(f).href}">`).join('')
    for (const locale of LOCALES) {
      const body = renderToStaticMarkup(
        <SiteShell locale={locale} path="">
          <p>page</p>
        </SiteShell>,
      )
      for (const mark of ['js', 'off'])
        for (const theme of THEMES) {
          const file = join(dir, `${locale}-${mark}-${theme}.html`)
          const cls = mark === 'js' ? ' class="js"' : ''
          writeFileSync(file, `<!doctype html><html lang="${locale}"${cls} data-theme="${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${links}</head><body>${body}</body></html>`)
          tabs.set(`${locale} ${mark} ${theme}`, await chrome.open(pathToFileURL(file).href))
        }
    }
  }, 120_000)

  afterAll(async () => {
    await chrome?.stop()
    if (dir) rmSync(dir, { recursive: true, force: true })
  })

  for (const locale of LOCALES)
    for (const theme of THEMES) {
      it(`names and shows the theme a press gives, before any script, in ${locale}, ${theme}`, async () => {
        const tab = tabs.get(`${locale} js ${theme}`) as Tab
        await tab.view(1280, theme)
        const t = dictionaries[locale].theme
        const want = theme === 'dark' ? t.toLight : t.toDark
        expect(await tab.ev<Seen>(SEEN)).toEqual({ shown: true, moon: theme === 'light', sun: theme === 'dark', name: want, tip: want })
      })

      it(`hides the theme button with scripts off, in ${locale}, ${theme}`, async () => {
        const tab = tabs.get(`${locale} off ${theme}`) as Tab
        await tab.view(1280, theme)
        expect((await tab.ev<Seen>(SEEN)).shown).toBe(false)
      })
    }
})
