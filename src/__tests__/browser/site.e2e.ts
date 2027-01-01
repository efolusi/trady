import { type ChildProcess, spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { type AddressInfo, createServer } from 'node:net'
import { join } from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { type Browser, chromium, type Page } from 'playwright-core'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { HOME } from '@/content/home'
import { BREW_INSTALL_COMMAND, INSTALL_COMMAND } from '@/lib/cli-facts'
import { dictionaries, LOCALES, type Locale, PAGES, pageHref } from '@/lib/i18n'
import { bannerControls, problemsOf, shadowsAtRest, walkBanner } from './header-walk'

/**
 * The built site in a browser: axe on every page, whole words in headings and tables on a phone, a keyboard walk of the
 * header and the phone menu, the copy buttons, the demo's play control, and a picture of every page for the reader of a
 * pull request. The pictures are compared with nothing. Reduced motion throughout, so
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

/**
 * The words of the page's headings and tables that break across two lines, each with its "|" at the break. Every word is
 * read inside one piece of text. In a heading or a command a break at a hyphen counts too; a command may break after the
 * `/` of an address or the `|` between two choices.
 */
const brokenWords = (page: Page) =>
  page.evaluate(() => {
    const broken: string[] = []
    let read = 0
    for (const el of document.querySelectorAll('h1, h2, h3, h4, h5, h6, th, td')) {
      const texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      for (let node = texts.nextNode() as Text | null; node; node = texts.nextNode() as Text | null) {
        // Text for a screen reader only sits in a box of 1 px.
        let hidden = false
        for (let box = node.parentElement; box && box !== document.body; box = box.parentElement) if (box.getBoundingClientRect().width <= 1) hidden = true
        if (hidden) continue
        const whole = el.matches('h1, h2, h3, h4, h5, h6') || node.parentElement?.closest('code') != null
        const inside = whole ? /[^\s/|]/ : /[\p{L}\p{N}]/u
        const top = (at: number) => {
          const range = document.createRange()
          range.setStart(node as Text, at)
          range.setEnd(node as Text, at + 1)
          return [...range.getClientRects()].find((box) => box.width > 0)?.top
        }
        for (let i = 1; i < node.data.length; i++) {
          if (!inside.test(node.data[i - 1] ?? '') || !inside.test(node.data[i] ?? '')) continue
          const [before, after] = [top(i - 1), top(i)]
          if (before === undefined || after === undefined) continue
          read++
          if (after > before + 2) broken.push(`${/\S*$/.exec(node.data.slice(0, i))?.[0]}|${/^\S*/.exec(node.data.slice(i))?.[0]}`)
        }
      }
    }
    return { broken, read }
  })

describe('words on a phone', () => {
  it.concurrent.each(LOCALES.flatMap((locale) => PAGES.map((path) => ({ locale, path }))))(
    '$locale "$path": no word of a heading or a table breaks across two lines, and nothing is wider than the screen',
    async ({ locale, path }) => {
      await on(pageHref(locale, path), PHONE, 'light', async (page) => {
        const { broken, read } = await brokenWords(page)
        expect(read, 'letters read').toBeGreaterThan(10)
        expect(broken).toEqual([])
        expect(await page.evaluate(() => document.documentElement.scrollWidth), 'the width of the page').toBeLessThanOrEqual(PHONE)
        const wide = await page.evaluate(() => [...document.querySelectorAll('.table-wrap')].filter((box) => box.scrollWidth > box.clientWidth + 1).map((box) => box.querySelector('table')?.className))
        expect(wide, 'tables wider than their box').toEqual([])
      })
    },
  )

  it('a command squeezed until it breaks is a finding, so the check above can fail', async () => {
    await on('/en/docs', PHONE, 'light', async (page) => {
      await page.evaluate(() => {
        const cell = document.querySelector<HTMLElement>('#transcript-create td')
        cell?.style.setProperty('width', '60px')
        cell?.querySelector('code')?.style.setProperty('overflow-wrap', 'anywhere')
      })
      expect((await brokenWords(page)).broken.map((word) => word.replace('|', ''))).toContain('transcript')
    })
  })

  it.each(LOCALES.flatMap((locale) => WIDTHS.map((width) => ({ locale, width }))))(
    '$locale docs at $width px: a command stands over its text on a phone and beside it on a desktop',
    async ({ locale, width }) => {
      await on(pageHref(locale, '/docs'), width, 'light', async (page) => {
        const rows = await page.evaluate(() =>
          [...document.querySelectorAll('.cmd-list tbody tr[id]')].map((row) => {
            const [command, text] = [...row.children].map((cell) => cell.getBoundingClientRect())
            if (!command || !text) return 'a cell is missing'
            if (text.top >= command.bottom && Math.abs(text.left - command.left) <= 1) return 'over'
            return text.left >= command.right - 1 && Math.abs(text.top - command.top) <= 1 ? 'beside' : 'neither'
          }),
        )
        expect(rows.length).toBeGreaterThan(20)
        expect(new Set(rows)).toEqual(new Set([width === PHONE ? 'over' : 'beside']))
      })
    },
  )
})

/** What a press of a copy button did: what the status region and the button say, and what the clipboard holds. */
const copyState = (page: Page, index: number) =>
  page.evaluate(async (at) => {
    const button = document.querySelectorAll('.copy[data-copy]')[at]
    return {
      heard: document.getElementById('copy-status')?.textContent,
      label: button?.querySelector('.lbl')?.textContent,
      clipboard: await navigator.clipboard.readText(),
    }
  }, index)

/** Presses a copy button until it answers: the page's script may still be starting. */
async function pressCopy(page: Page, index: number, want: Awaited<ReturnType<typeof copyState>>) {
  const button = page.locator('.copy[data-copy]').nth(index)
  await expect
    .poll(
      async () => {
        if (!(await button.evaluate((el) => el.matches('.done, .failed')))) await button.click()
        return copyState(page, index)
      },
      { interval: 200, timeout: 10_000 },
    )
    .toEqual(want)
  // Its word goes again, so the next press starts from silence.
  await page.waitForFunction(() => document.getElementById('copy-status')?.textContent === '', undefined, { timeout: 10_000 })
}

describe('the copy buttons', () => {
  it.each(LOCALES)('/%s/download: each copies its whole command and says so, then offers to copy again', async (locale) => {
    await on(`/${locale}/download`, DESKTOP, 'light', async (page) => {
      await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: site })
      const t = dictionaries[locale].copy
      const commands = [BREW_INSTALL_COMMAND, BREW_INSTALL_COMMAND, INSTALL_COMMAND, INSTALL_COMMAND]
      expect(await page.locator('.copy[data-copy]').count()).toBe(commands.length)
      for (const [index, command] of commands.entries()) {
        await page.evaluate(() => navigator.clipboard.writeText('before'))
        await pressCopy(page, index, { heard: t.done, label: t.done, clipboard: command })
        expect((await copyState(page, index)).label).toBe(t.label)
      }
    })
  })

  it.each(LOCALES)('/%s/download: says so when the clipboard refuses', async (locale) => {
    await on(`/${locale}/download`, DESKTOP, 'light', async (page) => {
      await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: site })
      const t = dictionaries[locale].copy
      await page.evaluate(async () => {
        await navigator.clipboard.writeText('before')
        Object.defineProperty(navigator.clipboard, 'writeText', { value: () => Promise.reject(new DOMException('refused', 'NotAllowedError')) })
      })
      await pressCopy(page, 0, { heard: t.failed, label: t.failed, clipboard: 'before' })
      expect((await copyState(page, 0)).label).toBe(t.label)
    })
  })
})

describe('the demo', () => {
  it.each(LOCALES)('/%s: its control plays the clip, then pauses it, and is named for what it does next', async (locale) => {
    await on(`/${locale}`, DESKTOP, 'light', async (page) => {
      // The page's script takes the browser's own controls away when it wires ours.
      await page.waitForFunction(() => document.querySelector<HTMLVideoElement>('#demo-video')?.controls === false, undefined, { timeout: 10_000 })
      const control = (name: string) => page.getByRole('button', { name, exact: true })
      const video = page.locator('#demo-video')
      const state = () => video.evaluate((el: HTMLVideoElement) => ({ paused: el.paused, started: el.currentTime > 0, error: el.error?.message ?? null }))
      expect(await state()).toEqual({ paused: true, started: false, error: null })

      await control(HOME[locale].playClip).click()
      await expect.poll(state, { timeout: 15_000 }).toEqual({ paused: false, started: true, error: null })
      await control(HOME[locale].pauseClip).click()
      await expect.poll(state).toEqual({ paused: true, started: true, error: null })
      await expect.poll(() => control(HOME[locale].playClip).count()).toBe(1)
      expect(await control(HOME[locale].pauseClip).count()).toBe(0)
    })
  })
})
