import { type ChildProcess, spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { type Browser, chromium, type Page } from 'playwright-core'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { dictionaries, LOCALES, type Locale, PAGES, pageHref } from '@/lib/i18n'
import { bannerControls, problemsOf, walkBanner } from './header-walk'

/**
 * The built site in a browser: axe on every page, a keyboard walk of the header and the phone menu, and a picture of
 * every page for the reader of a pull request. The pictures are compared with nothing. Reduced motion throughout, so
 * every part stands in its finished frame. Run `pnpm build` first; the site is served here with `next start`.
 */
const PORT = 4400
const SITE = `http://127.0.0.1:${PORT}`
/** Pictures and the full list of axe findings; CI keeps this folder with the run. */
const OUT = join(process.cwd(), 'browser-results')
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
const THEMES = ['light', 'dark'] as const
type Theme = (typeof THEMES)[number]
const PHONE = 390
const DESKTOP = 1280
const WIDTHS = [PHONE, DESKTOP] as const

let server: ChildProcess
let browser: Browser

beforeAll(async () => {
  mkdirSync(OUT, { recursive: true })
  server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(PORT)], {
    // Vitest sets NODE_ENV to test, and the server would take it over.
    env: { ...process.env, NODE_ENV: 'production' },
    stdio: ['ignore', 'inherit', 'inherit'],
  })
  for (const end = Date.now() + 60_000; ; ) {
    if (Date.now() > end) throw new Error('next start did not answer within a minute')
    if (server.exitCode !== null) throw new Error(`next start stopped with code ${server.exitCode}: is the site built, and port ${PORT} free?`)
    const up = await fetch(`${SITE}/en`).then((r) => r.ok, () => false)
    if (up) break
    await new Promise((r) => setTimeout(r, 200))
  }
  // The system's Chrome, so no browser is downloaded; the two keychain flags keep a Mac from asking for its keychain.
  browser = await chromium.launch({ channel: 'chrome', args: ['--hide-scrollbars', '--use-mock-keychain', '--password-store=basic'] })
})

afterAll(async () => {
  await browser?.close()
  server?.kill()
})

/** Runs `use` on a page opened in a context of its own, at rest: loaded, fonts in, every picture drawn. */
async function on(path: string, width: number, theme: Theme, use: (page: Page) => Promise<void>) {
  const phone = width < 600
  const context = await browser.newContext({
    viewport: { width, height: phone ? 844 : 900 },
    isMobile: phone,
    hasTouch: phone,
    colorScheme: theme,
    reducedMotion: 'reduce',
  })
  try {
    const page = await context.newPage()
    const answer = await page.goto(SITE + path, { waitUntil: 'load' })
    expect(answer?.status(), path).toBe(200)
    expect(await page.locator('html').getAttribute('data-theme'), 'the page follows the system theme').toBe(theme)
    await page.evaluate(async () => {
      await document.fonts.ready
      const pictures = [...document.images]
      for (const picture of pictures) picture.loading = 'eager'
      await Promise.all(pictures.map((picture) => picture.decode().catch(() => undefined)))
    })
    await use(page)
  } finally {
    await context.close()
  }
}

/** Every axe finding of the WCAG A and AA rules, one line per element, the impact first. */
async function axeFindings(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze()
  return violations.flatMap((v) => v.nodes.map((n) => `${v.impact} ${v.id}: ${n.target.join(' ')}`))
}
const failing = (findings: string[]) => findings.filter((f) => /^(serious|critical) /.test(f))

const pageRuns = LOCALES.flatMap((locale) =>
  PAGES.flatMap((path) => WIDTHS.flatMap((width) => THEMES.map((theme) => ({ locale, path, width, theme })))),
)

describe('every page', () => {
  const all: string[] = []
  afterAll(() => writeFileSync(join(OUT, 'accessibility.txt'), `${all.sort().join('\n')}\n`))

  it.concurrent.each(pageRuns)('$locale "$path" at $width px, $theme: no serious or critical finding', async ({ locale, path, width, theme }) => {
    await on(pageHref(locale, path), width, theme, async (page) => {
      // The picture first, so a page with a finding has one too. No style is injected for it: the site's policy refuses that.
      const name = `${locale}-${path.slice(1) || 'home'}-${width}-${theme}`
      await page.screenshot({ path: join(OUT, `${name}.png`), fullPage: true, caret: 'initial' })
      const findings = await axeFindings(page)
      all.push(...findings.map((f) => `${name} ${f}`))
      expect(failing(findings)).toEqual([])
    })
  })

  it('a button without a name is a finding, so the check above can fail', async () => {
    await on('/en', DESKTOP, 'light', async (page) => {
      await page.evaluate(() => document.querySelector('main')?.append(document.createElement('button')))
      expect(failing(await axeFindings(page)).join('\n')).toContain('critical button-name')
    })
  })
})

const walks = LOCALES.flatMap((locale) => THEMES.map((theme) => ({ locale, theme })))
const menuButton = (page: Page, open: boolean) => page.getByRole('banner').getByRole('button', { name: /menu/i, expanded: open })

/** A picture of the screen at each stop of a walk, so a reader sees a ring that is cut off. */
const pictures = (page: Page, name: string) => async (index: number) => {
  await page.screenshot({ path: join(OUT, `walk-${name}-${String(index + 1).padStart(2, '0')}.png`), caret: 'initial' })
}

/** What a visitor hears in the header, written out here: the test holds whichever component draws the header. */
const WORDS = {
  en: { skip: 'Skip to content', otherLanguage: 'Bahasa Indonesia' },
  id: { skip: 'Lewati ke konten', otherLanguage: 'English' },
} as const

/** The header holds its links and tools, found by what they are called. */
async function expectTools(page: Page, locale: Locale) {
  const t = dictionaries[locale]
  const banner = page.getByRole('banner')
  for (const name of [...t.nav, t.download, WORDS[locale].otherLanguage, /github/i])
    expect(await banner.getByRole('link', { name }).filter({ visible: true }).count(), `a link named ${name}`).toBeGreaterThan(0)
  expect(await banner.getByRole('button', { name: /theme|tema/i }).filter({ visible: true }).count(), 'the theme button').toBe(1)
}

describe('the header by keyboard', () => {
  it.each(walks)('desktop, $locale, $theme: Tab reaches every control, each whole on the screen with a ring', async ({ locale, theme }) => {
    await on(`/${locale}`, DESKTOP, theme, async (page) => {
      await expectTools(page, locale)
      const stops = await walkBanner(page, pictures(page, `${locale}-${DESKTOP}-${theme}`))
      expect(stops.map((s) => s.name)).toContain(WORDS[locale].skip)
      expect(problemsOf(stops)).toEqual([])
    })
  })

  it.each(walks)('phone, $locale, $theme: the menu opens, every control in it is reached, Escape closes it', async ({ locale, theme }) => {
    await on(`/${locale}`, PHONE, theme, async (page) => {
      const known = await bannerControls(page)
      const bar = await walkBanner(page, pictures(page, `${locale}-${PHONE}-${theme}-bar`))
      expect(problemsOf(bar)).toEqual([])

      await menuButton(page, false).focus()
      // The page's script may still be starting: press again only while the menu says it is closed.
      await expect
        .poll(
          async () => {
            if ((await menuButton(page, true).count()) === 0) await page.keyboard.press('Enter')
            return menuButton(page, true).count()
          },
          { interval: 500, timeout: 10_000 },
        )
        .toBe(1)
      await expectTools(page, locale)
      expect((await bannerControls(page)).length, 'the open menu adds controls').toBeGreaterThan(known.length)

      const menu = await walkBanner(page, pictures(page, `${locale}-${PHONE}-${theme}-menu`), known)
      expect(problemsOf(menu)).toEqual([])

      await page.keyboard.press('Escape')
      await expect.poll(() => menuButton(page, false).count()).toBe(1)
      expect(await menuButton(page, false).evaluate((el) => el === document.activeElement), 'focus is back on the menu button').toBe(true)
    })
  })

  it('a control without a ring is a finding, so the walks above can fail', async () => {
    await on('/en', DESKTOP, 'light', async (page) => {
      await page
        .getByRole('banner')
        .getByRole('link', { name: dictionaries.en.download })
        .filter({ visible: true })
        .evaluate((el) => {
          el.style.setProperty('outline', 'none', 'important')
          el.style.setProperty('box-shadow', 'none', 'important')
        })
      expect(problemsOf(await walkBanner(page))).toEqual([`"${dictionaries.en.download}": it shows no focus ring`])
    })
  })
})
