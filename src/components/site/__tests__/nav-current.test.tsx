import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { Chrome, chromePath, type Tab } from '@/lib/__tests__/chrome'
import { LOCALES } from '@/lib/i18n'

/**
 * The current page in the header bar, measured in a real browser: the light rounded ground and semibold only, with
 * no line under it (no box shadow, no border, no underline, nothing drawn before or after it). Both languages,
 * light and dark, on the docs page. Skipped where there is no Chrome.
 */
vi.mock('next/navigation', () => ({ usePathname: () => '/en/docs' }))
const { SiteShell } = await import('../SiteShell')

const CHROME = chromePath()
vi.setConfig({ testTimeout: 30_000 })
const ROOT = process.cwd()
const SHEETS = [...readFileSync(join(ROOT, 'src/components/RootDocument.tsx'), 'utf8').matchAll(/^import '([^']+\.css)'$/gm)].map(([, spec = '']) =>
  spec.startsWith('@/') ? join(ROOT, 'src', spec.slice(2)) : join(ROOT, 'node_modules', spec),
)
const THEMES = ['light', 'dark'] as const

type Seen = { ground: string; ownGround: string; weight: string; shadow: string; border: number; decoration: string; before: string; after: string }
const SEEN = `(() => {
  const a = document.querySelector('.nav-links a[aria-current="page"]'), s = getComputedStyle(a)
  const other = getComputedStyle(document.querySelector('.nav-links a:not([aria-current])'))
  return { ground: s.backgroundColor, ownGround: other.backgroundColor, weight: s.fontWeight, shadow: s.boxShadow,
    border: ['Top', 'Right', 'Bottom', 'Left'].reduce((n, e) => n + parseFloat(s['border' + e + 'Width']), 0),
    decoration: s.textDecorationLine, before: getComputedStyle(a, '::before').content, after: getComputedStyle(a, '::after').content }
})()`

describe.skipIf(!CHROME)('the current page in the header bar', () => {
  let chrome: Chrome
  let dir: string
  const tabs = new Map<string, Tab>()

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'trady-nav-'))
    chrome = await Chrome.start(CHROME as string)
    const links = SHEETS.map((f) => `<link rel="stylesheet" href="${pathToFileURL(f).href}">`).join('')
    for (const locale of LOCALES) {
      const body = renderToStaticMarkup(
        <SiteShell locale={locale} path="/docs">
          <p>page</p>
        </SiteShell>,
      )
      for (const theme of THEMES) {
        const file = join(dir, `${locale}-${theme}.html`)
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
    for (const theme of THEMES)
      it(`has the ground and semibold, and no line under it, in ${locale}, ${theme}`, async () => {
        const tab = tabs.get(`${locale} ${theme}`) as Tab
        await tab.view(1280, theme)
        const s = await tab.ev<Seen>(SEEN)
        expect(s.ground, 'a ground of its own').not.toBe(s.ownGround)
        expect(s.weight).toBe('600')
        expect([s.shadow, s.border, s.decoration, s.before, s.after]).toEqual(['none', 0, 'none', 'none', 'none'])
      })
})
