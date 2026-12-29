import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { ROWS } from '@/content/catalog'
import { Chrome, chromePath, type Tab } from '@/lib/__tests__/chrome'
import { LOCALES } from '@/lib/i18n'
import { LEGAL } from '@/lib/legal'

/**
 * Every chip, badge and button next to text, measured in a real browser: one that follows running text stands at least
 * 16px (--space-4) under the text's last line box, one over a heading at least 12px (--space-3) above the heading's
 * first line box, within 1px, light and dark, at 390 and 1280px, in both languages. These are minimums: a wider gap
 * set on purpose stays. The pages are rendered with every stylesheet
 * the root layout loads and opened from a file: no build and no server. Skipped where there is no Chrome.
 */
vi.mock('next/navigation', () => ({ usePathname: () => '/en' }))
const { HomePage } = await import('../HomePage')
const { PricingPage } = await import('../PricingPage')
const { ComparePage } = await import('../ComparePage')
const { DownloadPage } = await import('../DownloadPage')
const { DocsPage } = await import('../DocsPage')
const { LegalPage } = await import('../LegalPage')

const CHROME = chromePath()
// A browser test waits on Chrome, which a busy machine slows past vitest's 5 s default.
vi.setConfig({ testTimeout: 30_000 })
const ROOT = process.cwd()
// The stylesheets RootDocument imports, in its order, read from its own import lines so the two cannot drift.
const SHEETS = [...readFileSync(join(ROOT, 'src/components/RootDocument.tsx'), 'utf8').matchAll(/^import '([^']+\.css)'$/gm)].map(([, spec = '']) =>
  spec.startsWith('@/') ? join(ROOT, 'src', spec.slice(2)) : join(ROOT, 'node_modules', spec),
)
const THEMES = ['light', 'dark'] as const
const WIDTHS = [390, 1280]

/** A pair: in each `scope`, the `control` follows the `text` (at least 16px under it) or stands over the heading (at least 12px above). */
type Pair = { name: string; scope: string; text: string; control: string; kind: 'after' | 'above' }
const AFTER = 16
const ABOVE = 12

const catalogCards = ROWS.filter((r) => ['sources', 'clips', 'picks'].includes(r.key)).reduce((n, r) => n + r.cells.length, 0)

const PAGES: Record<string, { render: (locale: (typeof LOCALES)[number]) => React.ReactElement; pairs: Pair[]; count: (locale: (typeof LOCALES)[number]) => number }> = {
  home: {
    render: (locale) => <HomePage locale={locale} />,
    pairs: [
      { name: 'catalog badge over its title', scope: '.ef-feature-card', text: '.ef-feature-card__title', control: '.ef-feature-card__head .ef-badge', kind: 'above' },
      { name: 'share button under the lede', scope: '.share-grid .ef-section-head', text: '.ef-section-head__lede', control: '.btn-row>.btn', kind: 'after' },
      { name: 'agent chips under the lede', scope: '.agent-copy', text: '.ef-section-head__lede', control: '.agents>*', kind: 'after' },
    ],
    count: () => catalogCards + 2,
  },
  pricing: {
    render: (locale) => <PricingPage locale={locale} />,
    pairs: [
      { name: 'plan badge over its heading', scope: '.plan', text: 'h2', control: '.card-head .badge', kind: 'above' },
      { name: 'plan button under its list', scope: '.plan-free', text: 'ul', control: '.btn-row>.btn', kind: 'after' },
    ],
    // A badge over each plan's heading; buttons under the free plan's list only (the paid plan has no link yet).
    count: () => 3,
  },
  compare: {
    render: (locale) => <ComparePage locale={locale} />,
    // The cards of "When another way fits better" carry no badge: each says its state in its own words.
    pairs: [],
    count: () => 0,
  },
  download: {
    render: (locale) => <DownloadPage locale={locale} />,
    pairs: [{ name: 'releases button under the file list', scope: '.card.os:has(>.btn)', text: '.files', control: ':scope>.btn', kind: 'after' }],
    count: () => 1,
  },
  docs: {
    render: (locale) => <DocsPage locale={locale} />,
    pairs: [{ name: 'agent chips under the lede', scope: '#agents .sec-head', text: '.t-lead', control: '.agents>*', kind: 'after' }],
    count: () => 1,
  },
  terms: { render: (locale) => <LegalPage doc={LEGAL[locale].terms} locale={locale} path="/terms" />, pairs: [], count: () => 0 },
  privacy: { render: (locale) => <LegalPage doc={LEGAL[locale].privacy} locale={locale} path="/privacy" />, pairs: [], count: () => 0 },
}

type Gap = { name: string; at: number; gap: number }
type Measure = { gaps: Gap[]; controls: number }

/** The gap of every pair, from the text's line box (its content box) to the control's border box. */
const measure = (pairs: Pair[]) => `(() => {
  const pairs = ${JSON.stringify(pairs)}
  const content = (el) => {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el)
    return { top: r.top + parseFloat(s.borderTopWidth) + parseFloat(s.paddingTop), bottom: r.bottom - parseFloat(s.borderBottomWidth) - parseFloat(s.paddingBottom) }
  }
  const gaps = []
  for (const p of pairs) {
    document.querySelectorAll('main ' + p.scope).forEach((scope, at) => {
      const text = scope.querySelector(p.text), control = scope.querySelector(p.control)
      if (!text || !control) return gaps.push({ name: p.name, at, gap: NaN })
      const c = control.getBoundingClientRect(), t = content(text)
      gaps.push({ name: p.name, at, gap: p.kind === 'after' ? c.top - t.bottom : t.top - c.bottom })
    })
  }
  // Every chip, badge and button the main part draws, for the pages that should have none.
  const controls = [...document.querySelectorAll('main :is(.badge,.ef-badge,.agent-chip,.btn)')].filter((el) => el.getBoundingClientRect().width > 0).length
  return { gaps, controls }
})()`

describe.skipIf(!CHROME)('a chip, badge or button next to text', () => {
  let chrome: Chrome
  let dir: string
  const tabs = new Map<string, Tab>()

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'trady-gaps-'))
    chrome = await Chrome.start(CHROME as string)
    const links = SHEETS.map((f) => `<link rel="stylesheet" href="${pathToFileURL(f).href}">`).join('')
    for (const [page, { render }] of Object.entries(PAGES))
      for (const locale of LOCALES) {
        const file = join(dir, `${page}-${locale}.html`)
        writeFileSync(file, `<!doctype html><html lang="${locale}" class="js"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${links}</head><body>${renderToStaticMarkup(render(locale))}</body></html>`)
        tabs.set(`${page} ${locale}`, await chrome.open(pathToFileURL(file).href))
      }
  }, 180_000)

  afterAll(async () => {
    await chrome?.stop()
    if (dir) rmSync(dir, { recursive: true, force: true })
  })

  for (const [page, { pairs, count }] of Object.entries(PAGES))
    for (const locale of LOCALES)
      it(`stands each one at least 16px under its text or 12px over its heading on ${page}, in ${locale}`, async () => {
        const tab = tabs.get(`${page} ${locale}`) as Tab
        for (const theme of THEMES) {
          await tab.ev(`document.documentElement.dataset.theme = '${theme}'`)
          for (const width of WIDTHS) {
            await tab.view(width, theme)
            const at = `${page} ${locale} ${theme} ${width}px`
            const { gaps, controls } = await tab.ev<Measure>(measure(pairs))
            expect(gaps.length, `${at}: pairs found`).toBe(count(locale))
            if (pairs.length === 0) expect(controls, `${at}: a chip, badge or button with no pair measured`).toBe(0)
            for (const g of gaps) {
              const want = pairs.find((p) => p.name === g.name)?.kind === 'above' ? ABOVE : AFTER
              expect(g.gap, `${at}: ${g.name} #${g.at} stands ${g.gap}px off, under the ${want}px minimum`).toBeGreaterThanOrEqual(want - 1)
            }
          }
        }
      })
})
