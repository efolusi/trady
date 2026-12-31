import { type ChildProcess, spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { type AddressInfo, createServer } from 'node:net'
import { join } from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { type Browser, chromium, type Page } from 'playwright-core'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { dictionaries, LOCALES, type Locale, PAGES, pageHref } from '@/lib/i18n'
import { bannerControls, problemsOf, shadowsAtRest, walkBanner } from './header-walk'

/**
 * The built site in a browser: axe on every page, a keyboard walk of the header and the phone menu, and a picture of
 * every page for the reader of a pull request. The pictures are compared with nothing. Reduced motion throughout, so
 * every part stands in its finished frame. Run `pnpm build` first; the site is served here with `next start`.
 */
/** Pictures, and everything axe found or could not decide; CI keeps this folder with the run. */
const OUT = join(process.cwd(), 'browser-results')
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
const THEMES = ['light', 'dark'] as const
type Theme = (typeof THEMES)[number]
const PHONE = 390
const DESKTOP = 1280
const WIDTHS = [PHONE, DESKTOP] as const

/** The widest screen on which the header folds into the menu button. */
const FOLD = 1080

let site: string
let server: ChildProcess
let browser: Browser

/** A port nothing listens on, so another server on this machine is never read in the site's place. */
const freePort = () =>
  new Promise<number>((resolve, reject) => {
    const probe = createServer().once('error', reject)
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address() as AddressInfo
      probe.close(() => resolve(port))
    })
  })

beforeAll(async () => {
  mkdirSync(OUT, { recursive: true })
  const port = await freePort()
  site = `http://127.0.0.1:${port}`
  server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)], {
    // Vitest sets NODE_ENV to test, and the server would take it over.
    env: { ...process.env, NODE_ENV: 'production' },
    stdio: ['ignore', 'inherit', 'inherit'],
  })
  for (const end = Date.now() + 60_000; ; ) {
    if (Date.now() > end) throw new Error('next start did not answer within a minute')
    if (server.exitCode !== null) throw new Error(`next start stopped with code ${server.exitCode}: is the site built?`)
    const up = await fetch(`${site}/en`).then((r) => r.ok, () => false)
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
    const answer = await page.goto(site + path, { waitUntil: 'load' })
    expect(answer?.status(), path).toBe(200)
    expect(await page.locator('html').getAttribute('data-theme'), 'the page follows the system theme').toBe(theme)
    const missing = await page.evaluate(async () => {
      await document.fonts.ready
      const pictures = [...document.images]
      for (const picture of pictures) picture.loading = 'eager'
      await Promise.all(pictures.map((picture) => picture.decode().catch(() => undefined)))
      return pictures.filter((picture) => !picture.complete || picture.naturalWidth === 0).map((picture) => picture.src)
    })
    expect(missing, 'pictures that do not load').toEqual([])
    // The page asked for, and not a redirect or the error screen, whose heading has no id.
    expect(new URL(page.url()).pathname).toBe(path)
    expect(new URL((await page.locator('link[rel="canonical"]').getAttribute('href')) ?? '').pathname, 'the page names itself').toBe(path)
    expect(await page.locator('main h1#h1').filter({ visible: true }).count(), 'the heading of the page').toBe(1)
    await use(page)
  } finally {
    await context.close()
  }
}

/**
 * What axe says by the WCAG A and AA rules, one line per element: a finding starts with its impact, and what axe could
 * not decide starts with "undecided", for a person to look at.
 */
async function axeFindings(page: Page): Promise<string[]> {
  const { violations, incomplete } = await new AxeBuilder({ page }).withTags(TAGS).analyze()
  const lines = (rules: typeof violations, word?: string) => rules.flatMap((r) => r.nodes.map((n) => `${word ?? r.impact} ${r.id}: ${n.target.join(' ')}`))
  return [...lines(violations), ...lines(incomplete, 'undecided')]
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
      // The page's script gives a command that scrolls its place in the Tab order; axe reads the page after that.
      // `expect.poll` does not work in concurrent tests, so the page itself waits.
      await page.waitForFunction(
        () => [...document.querySelectorAll<HTMLElement>('.cmd code')].every((el) => el.scrollWidth <= el.clientWidth || el.tabIndex >= 0),
        undefined,
        { timeout: 10_000 },
      )
      const findings = await axeFindings(page)
      all.push(...findings.map((f) => `${name} ${f}`))
      expect(failing(findings)).toEqual([])
    })
  })

  it.each(LOCALES.flatMap((locale) => [390, 768, 1024, 1280].map((width) => ({ locale, width }))))(
    '$locale home at $width px: a product name stays on one line',
    async ({ locale, width }) => {
      await on(pageHref(locale, ''), width, 'light', async (page) => {
        const lines = await page.evaluate(() =>
          [...document.querySelectorAll('.share-sec .ef-postcard__label')].map((label) => {
            const text = document.createRange()
            text.selectNodeContents(label)
            return `${label.textContent}: ${new Set([...text.getClientRects()].map((r) => Math.round(r.top))).size}`
          }),
        )
        expect(lines).toEqual(['Trady: 1', 'Kongkow: 1'])
      })
    },
  )

  it('a button without a name is a finding, so the check above can fail', async () => {
    await on('/en', DESKTOP, 'light', async (page) => {
      await page.evaluate(() => document.querySelector('main')?.append(document.createElement('button')))
      expect(failing(await axeFindings(page)).join('\n')).toContain('critical button-name')
    })
  })
})

const walks = LOCALES.flatMap((locale) => THEMES.map((theme) => ({ locale, theme })))
const menuButton = (page: Page, open: boolean) => page.getByRole('banner').getByRole('button', { name: /menu/i, expanded: open })

/** Opens the menu. The page's script may still be starting: `press` runs again only while the menu says it is closed. */
async function openMenu(page: Page, press: () => Promise<void>) {
  await expect
    .poll(
      async () => {
        if ((await menuButton(page, true).count()) === 0) await press()
        return menuButton(page, true).count()
      },
      { interval: 500, timeout: 10_000 },
    )
    .toBe(1)
}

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
      const stops = await walkBanner(page, await shadowsAtRest(page), pictures(page, `${locale}-${DESKTOP}-${theme}`))
      expect(stops.map((s) => s.name)).toContain(WORDS[locale].skip)
      expect(problemsOf(stops)).toEqual([])
    })
  })

  it.each(walks)('phone, $locale, $theme: the menu opens, every control in it is reached, Escape closes it', async ({ locale, theme }) => {
    await on(`/${locale}`, PHONE, theme, async (page) => {
      const known = await bannerControls(page)
      const rest = await shadowsAtRest(page)
      const bar = await walkBanner(page, rest, pictures(page, `${locale}-${PHONE}-${theme}-bar`))
      expect(problemsOf(bar)).toEqual([])

      await menuButton(page, false).focus()
      await openMenu(page, () => page.keyboard.press('Enter'))
      await expectTools(page, locale)
      expect((await bannerControls(page)).length, 'the open menu adds controls').toBeGreaterThan(known.length)

      const menu = await walkBanner(page, rest, pictures(page, `${locale}-${PHONE}-${theme}-menu`), known)
      expect(problemsOf(menu)).toEqual([])

      await page.keyboard.press('Escape')
      await expect.poll(() => menuButton(page, false).count()).toBe(1)
      expect(await menuButton(page, false).evaluate((el) => el === document.activeElement), 'focus is back on the menu button').toBe(true)
    })
  })

  it('a control without a ring is a finding, so the walks above can fail', async () => {
    await on('/en', DESKTOP, 'light', async (page) => {
      const rest = await shadowsAtRest(page)
      await page
        .getByRole('banner')
        .getByRole('link', { name: dictionaries.en.download })
        .filter({ visible: true })
        .evaluate((el) => {
          el.style.setProperty('outline', 'none', 'important')
          el.style.setProperty('box-shadow', 'none', 'important')
        })
      expect(problemsOf(await walkBanner(page, rest))).toEqual([`"${dictionaries.en.download}": it shows no focus ring`])
    })
  })
})

const headers = walks.flatMap((walk) => [PHONE, FOLD, FOLD + 1, 1440].map((width) => ({ ...walk, width })))

describe('pictures of the header', () => {
  it.each(headers)('$locale, $theme, $width px: the bar, and the open menu where the header folds', async ({ locale, theme, width }) => {
    await on(`/${locale}`, width, theme, async (page) => {
      const name = `header-${locale}-${width}-${theme}`
      await page.screenshot({ path: join(OUT, `${name}-bar.png`), clip: { x: 0, y: 0, width, height: 160 }, caret: 'initial' })
      expect(await menuButton(page, false).filter({ visible: true }).count(), 'a menu button').toBe(width <= FOLD ? 1 : 0)
      if (width > FOLD) return
      await openMenu(page, () => menuButton(page, false).click())
      await page.screenshot({ path: join(OUT, `${name}-menu.png`), caret: 'initial' })
    })
  })
})

describe('a command wider than its box', () => {
  it.each(LOCALES)('/%s/download: takes the focus with a name and a ring only while it scrolls', async (locale) => {
    await on(`/${locale}/download`, DESKTOP, 'light', async (page) => {
      const boxes = page.locator('.cmd code')
      // The page's script sets it once it runs.
      await expect.poll(() => boxes.and(page.locator('[tabindex="0"]')).count()).toBeGreaterThan(0)
      for (const box of await boxes.all()) {
        const scrolls = await box.evaluate((el) => el.scrollWidth > el.clientWidth)
        expect(await box.getAttribute('tabindex')).toBe(scrolls ? '0' : null)
        if (!scrolls) continue
        expect(await box.getAttribute('aria-label')).toBe(`${dictionaries[locale].copy.command}: ${await box.textContent()}`)
        // Back from the copy button behind it, so the focus comes by keyboard.
        await box.locator('xpath=following-sibling::button').focus()
        await page.keyboard.press('Shift+Tab')
        const ring = await box.evaluate((el) => ({ focused: el === document.activeElement, style: getComputedStyle(el).outlineStyle }))
        expect(ring).toEqual({ focused: true, style: 'solid' })
      }
    })
  })
})
