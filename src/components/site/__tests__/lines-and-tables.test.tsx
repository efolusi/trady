import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { Chrome, chromePath, type Tab } from '@/lib/__tests__/chrome'
import { archiveUrl } from '@/lib/cli-facts'
import { LOCALES, PAGES } from '@/lib/i18n'
import { clientScript, live, pageHtml } from './live-page'

/**
 * Lines and tables at every width, in a real browser:
 * - every page: no part of a command is hidden. The install script's line is never wider than its box (at 1280px the end
 *   of its host once lay hidden beside the copy button) and no letter of it lies under that button; another command
 *   box, a terminal or a table may be narrower than its command only while it scrolls and takes the focus. These pages run
 *   their script, which gives a command box the focus;
 * - the download page: the install script's line breaks only at a space, after a `/` or after a dot of its host, and its
 *   `$` stands at its first line (it once sat beside the third of five lines); a short command in the table of what else
 *   it needs stays on one line from 901px (`winget install Gyan.FFmpeg` once broke at 1440), a longer one breaks only at a space or
 *   after a `/`; that table fits its box and every cell is wide enough to read (at 500px its middle column was once one
 *   to three words wide), stacked into one block per program up to 900px; each archive name is a link to its file, a
 *   target at least 24px high; the page never scrolls sideways;
 * - the home page: the dot between the two items under the hero buttons ends the first item's line, never a line of
 *   its own (on /id at 1440 it once stood alone at the end of the first line).
 * The pages are rendered with every stylesheet the root layout loads, opened from a file: no build and no server.
 * Light theme only: the two themes share every size. Skipped where there is no Chrome.
 */
vi.mock('next/navigation', () => ({ usePathname: () => '/en' }))
const { DownloadPage, KEEP } = await import('../DownloadPage')
const { HomePage } = await import('../HomePage')

const CHROME = chromePath()
// A browser test waits on Chrome, which a busy machine slows past vitest's 5 s default.
vi.setConfig({ testTimeout: 60_000 })
const ROOT = process.cwd()
// The stylesheets RootDocument imports, in its order, read from its own import lines so the two cannot drift.
const SHEETS = [...readFileSync(join(ROOT, 'src/components/RootDocument.tsx'), 'utf8').matchAll(/^import '([^']+\.css)'$/gm)].map(([, spec = '']) =>
  spec.startsWith('@/') ? join(ROOT, 'src', spec.slice(2)) : join(ROOT, 'node_modules', spec),
)

/** In-page helpers: each character of an element with the box of its line, and the breaks between its lines. */
const HELPERS = `
  const chars = (el) => {
    const out = []
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    for (let n = walk.nextNode(); n; n = walk.nextNode())
      for (let i = 0; i < n.data.length; i++) {
        const r = document.createRange()
        r.setStart(n, i)
        r.setEnd(n, i + 1)
        const box = [...r.getClientRects()].find((b) => b.width > 0)
        out.push({ ch: n.data[i], box: box ? { top: box.top, bottom: box.bottom, left: box.left, right: box.right } : null })
      }
    return out
  }
  // Each break: the last character before it and whether a space stood between that and the next line.
  const lines = (el) => {
    const breaks = []
    let count = 1, prev = null, space = false
    for (const c of chars(el)) {
      if (/\\s/.test(c.ch)) { space = true; continue }
      if (!c.box) continue
      if (prev && c.box.top > prev.box.top + 2) { count++; breaks.push({ before: prev.ch, space }) }
      prev = c
      space = false
    }
    return { count, breaks }
  }
  const visible = (el) => chars(el).filter((c) => c.box && !/\\s/.test(c.ch))
  // The letters of a command that lie under its copy button.
  const covered = (cmd) => {
    const b = cmd.querySelector('.copy').getBoundingClientRect()
    return visible(cmd.querySelector('code')).filter((c) => c.box.right > b.left + 1 && c.box.left < b.right - 1 && c.box.bottom > b.top + 1 && c.box.top < b.bottom - 1).map((c) => c.ch).join('')
  }
`

type Break = { before: string; space: boolean }
type Lines = { count: number; breaks: Break[] }
type DownloadMeasure = {
  installs: Array<Lines & { promptMid: number; firstMid: number; client: number; scroll: number; covered: string }>
  chips: Array<Lines & { text: string; keep: boolean }>
  wrap: { client: number; scroll: number }
  cells: Array<{ label: string; width: number }>
  page: { scroll: number; inner: number }
  files: Array<{ href: string; text: string; height: number }>
}

const DOWNLOAD_MEASURE = `(() => {
  ${HELPERS}
  const mid = (c) => (c.box.top + c.box.bottom) / 2
  const table = document.querySelector('.needs')
  const wrap = table.closest('.table-wrap')
  return {
    installs: [...document.querySelectorAll('.os .cmd-long')].map((cmd) => {
      const code = cmd.querySelector('code')
      return { ...lines(code), client: code.clientWidth, scroll: code.scrollWidth, covered: covered(cmd), promptMid: mid(visible(cmd.querySelector('.prompt'))[0]), firstMid: mid(visible(code)[0]) }
    }),
    chips: [...table.querySelectorAll('td code')].map((c) => ({ text: c.textContent, keep: c.classList.contains('keep'), ...lines(c) })),
    wrap: { client: wrap.clientWidth, scroll: wrap.scrollWidth },
    cells: [...table.querySelectorAll('tbody td')].map((td) => ({ label: td.dataset.label, width: td.getBoundingClientRect().width })),
    page: { scroll: document.documentElement.scrollWidth, inner: innerWidth },
    files: [...document.querySelectorAll('.files a')].map((a) => ({ href: a.getAttribute('href'), text: a.textContent, height: a.getBoundingClientRect().height })),
  }
})()`

type Command = { text: string; wraps: boolean; over: number; scrolls: boolean; focus: boolean; covered: string }

/** Every command box, terminal and command in a table: how far it is wider than the box that holds it, and whether that box scrolls by keyboard. */
const COMMANDS_MEASURE = `(() => {
  ${HELPERS}
  return [...document.querySelectorAll('main :is(.cmd code, .term pre, table code)')].filter((el) => visible(el).length > 0).map((el) => {
    let holder = el
    while (holder !== document.documentElement && getComputedStyle(holder).overflowX === 'visible') holder = holder.parentElement
    const cmd = el.closest('.cmd')
    return {
      text: el.textContent, wraps: !!el.closest('.cmd-long'), over: holder.scrollWidth - holder.clientWidth,
      scrolls: /auto|scroll/.test(getComputedStyle(holder).overflowX), focus: holder.tabIndex >= 0, covered: el.closest('.cmd-long') ? covered(cmd) : '',
    }
  })
})()`
/** What is hidden from a visitor: a command wider than its box with no way to reach its end, or one under its button. */
const hidden = (c: Command) => c.covered !== '' || (c.over > 1 && (c.wraps || !c.scrolls || !c.focus))

type ProofMeasure = { inFirst: boolean; shown: boolean; sep: { top: number; bottom: number; left: number }; last: { top: number; bottom: number; right: number } | null }

const PROOF_MEASURE = `(() => {
  ${HELPERS}
  const proof = document.querySelector('.ef-hero__proof')
  const sep = proof.querySelector('.sep')
  const item = sep.parentElement
  const text = visible(item)
  const last = text[text.length - 1]
  const r = sep.getBoundingClientRect()
  return {
    inFirst: item === proof.querySelector('.pf'),
    shown: getComputedStyle(sep).display !== 'none',
    sep: { top: r.top, bottom: r.bottom, left: r.left },
    last: last ? last.box : null,
  }
})()`

/** A break at a sensible place: at a space, or after the `/` of an address. */
const sensible = (b: Break) => b.space || b.before === '/'
/** The same for the install script, whose host may also break after a dot. */
const sensibleInstall = (b: Break) => sensible(b) || b.before === '.'

describe.skipIf(!CHROME)('lines and tables at every width', () => {
  let chrome: Chrome
  let dir: string
  const tabs = new Map<string, Tab>()

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'trady-lines-'))
    chrome = await Chrome.start(CHROME as string)
    const links = SHEETS.map((f) => `<link rel="stylesheet" href="${pathToFileURL(f).href}">`).join('')
    for (const locale of LOCALES) {
      for (const [page, body] of [
        ['download', renderToStaticMarkup(<DownloadPage locale={locale} />)],
        ['home', renderToStaticMarkup(<HomePage locale={locale} />)],
      ] as const) {
        const file = join(dir, `${page}-${locale}.html`)
        // class="js": without it the copy buttons are hidden, and the commands get room they do not have on the site.
        writeFileSync(file, `<!doctype html><html lang="${locale}" class="js" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${links}</head><body>${body}</body></html>`)
        tabs.set(`${page} ${locale}`, await chrome.open(pathToFileURL(file).href))
      }
    }
  }, 120_000)

  afterAll(async () => {
    await chrome?.stop()
    if (dir) rmSync(dir, { recursive: true, force: true })
  })

  for (const locale of LOCALES) {
    it(`hides no part of a command on any page: it fits its box, or the box scrolls and takes the focus, in ${locale}`, async () => {
      writeFileSync(join(dir, 'client.js'), await clientScript())
      for (const path of PAGES) {
        const file = join(dir, `live-${locale}${path.replace('/', '-')}.html`)
        writeFileSync(file, pageHtml({ locale, path, theme: 'light', script: 'client.js' }))
        const tab = await live(await chrome.open(pathToFileURL(file).href))
        for (const width of [1280, 1024, 768, 390]) {
          await tab.view(width, 'light')
          const at = `${path || '/'} ${width}px`
          const commands = await tab.ev<Command[]>(COMMANDS_MEASURE)
          if (['', '/docs', '/download'].includes(path)) expect(commands.length, `${at}: commands`).toBeGreaterThan(1)
          expect(commands.filter(hidden), at).toEqual([])
        }
        await tab.close()
      }
    }, 120_000)

    it(`breaks commands at sensible places, keeps the table readable and links the archives on /download, in ${locale}`, async () => {
      const tab = tabs.get(`download ${locale}`) as Tab
      // Both sides of the 760 and 1080 breakpoints, the two phone widths of the walk, and the wide screen.
      for (const width of [1440, 1081, 1080, 901, 900, 761, 760, 500, 390]) {
        await tab.view(width, 'light')
        const at = `${locale} ${width}px`
        const m = await tab.ev<DownloadMeasure>(DOWNLOAD_MEASURE)

        expect(m.installs, `${at}: the script on the macOS and the Linux card`).toHaveLength(2)
        for (const install of m.installs) {
          expect(install.scroll, `${at}: the install line is wider than its box`).toBeLessThanOrEqual(install.client)
          expect(install.covered, `${at}: letters under the copy button`).toBe('')
          for (const b of install.breaks) expect(sensibleInstall(b), `${at}: install line breaks after "${b.before}"`).toBe(true)
          expect(Math.abs(install.promptMid - install.firstMid), `${at}: the $ beside the first line`).toBeLessThanOrEqual(2)
        }

        expect(m.chips.length, `${at}: commands in the table`).toBeGreaterThan(5)
        expect(m.chips.some((c) => c.text === 'winget install Gyan.FFmpeg' && c.keep), `${at}: the winget chip is a short one`).toBe(true)
        for (const c of m.chips) {
          for (const b of c.breaks) expect(sensible(b), `${at}: "${c.text}" breaks after "${b.before}"`).toBe(true)
          expect(c.keep, `${at}: "${c.text}" kept or not by its length`).toBe(c.text.length <= KEEP)
          if (c.keep && width >= 901) expect(c.count, `${at}: "${c.text}" on one line`).toBe(1)
        }

        expect(m.wrap.scroll, `${at}: the table fits its box`).toBeLessThanOrEqual(m.wrap.client + 1)
        expect(m.cells.length).toBe(8)
        for (const cell of m.cells) {
          expect(cell.width, `${at}: the ${cell.label} cell is wide enough to read`).toBeGreaterThanOrEqual(width <= 900 ? 0.8 * m.wrap.client : 160)
        }
        expect(m.page.scroll, `${at}: the page scrolls sideways`).toBeLessThanOrEqual(m.page.inner)

        expect(m.files).toHaveLength(6)
        for (const f of m.files) {
          expect(f.href, `${at}: ${f.text}`).toBe(archiveUrl(f.text))
          expect(f.height, `${at}: ${f.text} target height`).toBeGreaterThanOrEqual(24)
        }
      }
    })

    it(`ends the first item under the hero buttons with its dot, never a line with the dot alone, in ${locale}`, async () => {
      const tab = tabs.get(`home ${locale}`) as Tab
      for (const width of [1440, 1280, 1081, 1080, 761, 760]) {
        await tab.view(width, 'light')
        const at = `${locale} ${width}px`
        const m = await tab.ev<ProofMeasure>(PROOF_MEASURE)
        expect(m.inFirst, `${at}: the dot belongs to the first item`).toBe(true)
        // Under 761px the items stack and the dot is hidden.
        expect(m.shown, `${at}: the dot shown`).toBe(width >= 761)
        if (!m.shown) continue
        const last = m.last as NonNullable<ProofMeasure['last']>
        const mid = (m.sep.top + m.sep.bottom) / 2
        expect(mid, `${at}: the dot on the line of the text before it`).toBeGreaterThanOrEqual(last.top)
        expect(mid, `${at}: the dot on the line of the text before it`).toBeLessThanOrEqual(last.bottom)
        expect(m.sep.left, `${at}: the dot after the text`).toBeGreaterThanOrEqual(last.right - 1)
      }
    })
  }
})
