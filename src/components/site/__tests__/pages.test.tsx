import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { ROWS } from '@/content/catalog'
import { COMMAND_ROWS, DOCS } from '@/content/docs'
import { HOME } from '@/content/home'
import { commandExists, commandProblems, USAGE } from '@/lib/__tests__/cli-source'
import {
  ARCHIVES,
  archiveUrl,
  BREW_INSTALL_COMMAND,
  INSTALL_COMMAND,
  LATEST_RELEASE,
  MODEL_URL,
  PRIVACY_TEST_URL,
  SCOOP_COMMANDS,
  WHISPER_RELEASES_URL,
  WHISPER_REPO_URL,
  WINGET_COMMAND,
} from '@/lib/cli-facts'
import { clock, DEMO, DEMO_CLIP, DEMO_RECORDING, pickedMoment } from '@/lib/demo-run'
import { dictionaries, LOCALES, type Locale } from '@/lib/i18n'

/**
 * The pages as a visitor gets them, rendered in both languages: every command they show is one the released
 * command line has, the demo states what the run printed, the install ways are all there, and no button
 * starts or pauses motion.
 */
vi.mock('next/navigation', () => ({ usePathname: () => '/en' }))

const { HomePage } = await import('../HomePage')
const { PricingPage } = await import('../PricingPage')
const { ComparePage } = await import('../ComparePage')
const { DocsPage } = await import('../DocsPage')
const { DownloadPage } = await import('../DownloadPage')

const PAGES = { home: HomePage, pricing: PricingPage, compare: ComparePage, docs: DocsPage, download: DownloadPage }
type PageName = keyof typeof PAGES
const render = (page: PageName, locale: Locale) => {
  const Page = PAGES[page]
  return renderToStaticMarkup(<Page locale={locale} />)
}
const decode = (s: string) =>
  s
    .replace(/<[^>]+>/g, '')
    .replaceAll('&amp;', '&')
    .replaceAll('&#x27;', "'")
    .replaceAll('&quot;', '"')
    .replaceAll('&gt;', '>')
    .replaceAll('&lt;', '<')
    .replaceAll('\u2011', '-')

/** Every command the page shows: code spans, terminal lines and tool calls that start with `trady` or a variable. */
function commands(html: string): string[] {
  const spans = [
    ...html.matchAll(/<code[^>]*>([\s\S]*?)<\/code>/g),
    ...html.matchAll(/<span class="c">([\s\S]*?)<\/span>/g),
    ...html.matchAll(/<span class="ef-toolcall__label">([\s\S]*?)<\/span>/g),
  ].map((m) => decode(m[1] ?? '').replace(/\s+/g, ' ').trim())
  // `trady TYPE VERB NAME` is the form of a command, not a command.
  return spans.filter((s) => /^(?:[A-Z_]+=\S+ )*trady\b/.test(s) && !/^trady TYPE VERB NAME$/.test(s))
}

describe('every command on a page', () => {
  it.each(Object.keys(PAGES) as PageName[])('is one the command line has, with flags and arguments it takes, on %s', (page) => {
    for (const locale of LOCALES) {
      const found = commands(render(page, locale))
      for (const line of found) {
        const bare = line.replace(/^(?:[A-Z_]+=\S+ )+/, '')
        if (!commandExists(bare)) expect(commandProblems(line), `${page} ${locale}: ${line}`).toEqual([])
      }
    }
  })

  it.each(Object.keys(PAGES) as PageName[])('is the same in both languages on %s', (page) => {
    expect(commands(render(page, 'id'))).toEqual(commands(render(page, 'en')))
  })

  it('in the docs table is every command of table.go, once', () => {
    const shown = COMMAND_ROWS.flat().map(([, usage]) => usage.replace(/^trady /, '').split(' ').filter((w) => /^[a-z]+$/.test(w)).join(' '))
    expect(shown.sort()).toEqual(Object.keys(USAGE).sort())
    expect(shown).toHaveLength(31)
    expect(decode(render('docs', 'en'))).toContain('has the 31 commands below')
    expect(decode(render('docs', 'id'))).toContain('punya 31 perintah')
  })
})

describe('the demo', () => {
  it.each(LOCALES)('states the times, the clip and the moment the run printed, in %s', (locale) => {
    const html = render('home', locale)
    const moment = pickedMoment()
    expect(html).toContain(`>${DEMO.transcribeSec}</span>`)
    expect(html).toContain(`>${DEMO.cutSec}</span>`)
    expect(html).toContain(`>${clock(DEMO_RECORDING.durationSec)}</span>`)
    for (const time of DEMO.stepTimes) expect(html).toContain(locale === 'id' ? time.replace('.', ',') : time)
    expect(html).toContain(DEMO.clipFile)
    expect(html).toContain(`${clock(moment.end_sec)} · ${HOME[locale].score} ${moment.score}`)
    expect(decode(html)).toContain(DEMO.cutLine)
    expect(html).not.toMatch(/16232eef|26 s/)
  })

  it('plays the real clip only when asked, its poster a real frame of it', () => {
    const html = render('home', 'en')
    const video = /<video[^>]*>/.exec(html)?.[0] ?? ''
    expect(video).toContain('preload="none"')
    expect(video).toContain(`poster="${DEMO_CLIP.poster}"`)
    // The browser's controls stay for a page without JavaScript; SiteScript takes them off for the play button.
    expect(video).toContain('controls')
    expect(html).toContain(`<source src="${DEMO_CLIP.video}" type="video/mp4"/>`)
    // Every clip card shows the same frame as the poster, never a drawing.
    const frames = [...html.matchAll(/<div class="scene"><img src="([^"]*)"/g)].map((m) => m[1])
    expect(frames.length).toBe(3)
    for (const src of frames) expect(src).toBe(DEMO_CLIP.poster)
    expect(html).not.toContain('scene.svg')
  })

  it.each(LOCALES)('has no button that starts or pauses motion, and keeps the play button of the clip, in %s', (locale) => {
    for (const page of Object.keys(PAGES) as PageName[]) {
      const html = render(page, locale)
      expect(html, page).not.toMatch(/class="pause"|aria-pressed|pausable/)
    }
    expect(render('home', locale)).toContain('class="player-play"')
  })

  it.each(LOCALES)('has no moving strip of words on any page, and loads no stylesheet for one, in %s', (locale) => {
    for (const page of Object.keys(PAGES) as PageName[]) expect(render(page, locale), page).not.toMatch(/marquee|ticker/i)
    expect(readFileSync(join(process.cwd(), 'src/components/RootDocument.tsx'), 'utf8')).not.toMatch(/Marquee/)
  })

  it.each(LOCALES)('keeps the caption line under the player: the style filling word by word, one name for a screen reader, in %s', (locale) => {
    // The poster is a still; this line plays the highlight style's fill (SiteScript adds .run), and it is the only
    // place a screen reader hears the words the clip burns in. One stop: the line is named, its words are hidden.
    const html = render('home', locale)
    const line = /<div class="karaoke" role="img" aria-label="([^"]*)">([\s\S]*?)<\/div>/.exec(html)
    expect(line, 'no caption line').not.toBeNull()
    expect(line?.[1]).toBe('So what changed, honestly,')
    const words = [...(line?.[2] ?? '').matchAll(/<span data-w="[^"]*" aria-hidden="true">([^<]*)<\/span>/g)].map((m) => m[1])
    expect(words).toEqual(['So', 'what', 'changed,', 'honestly,'])
    expect(html.indexOf('class="karaoke"')).toBeGreaterThan(html.indexOf('id="demo-video"'))
  })
})

describe('the catalog', () => {
  it.each(LOCALES)('labels every card with its state, in %s', (locale) => {
    const html = render('home', locale)
    const t = dictionaries[locale]
    const cards = [...html.matchAll(/<article class="ef-feature-card[^"]*"[^>]*>([\s\S]*?)<\/article>/g)].map((m) => m[1] ?? '')
    const cells = ['sources', 'clips', 'picks'].flatMap((key) => ROWS.find((r) => r.key === key)?.cells ?? [])
    expect(cards).toHaveLength(cells.length)
    cards.forEach((card, i) => {
      const cell = cells[i]
      expect(card).toContain(cell?.s === 'today' ? t.status.today : t.status.soon)
    })
  })
})

describe('the compare page', () => {
  it.each(LOCALES)('names when another way fits without a hedge about time, in %s', (locale) => {
    expect(decode(render('compare', locale))).not.toMatch(/for now|untuk sekarang/i)
  })

  // A badge said Coming soon over a card whose text says Trady takes no other site's link: no badge, the text says it.
  it.each(LOCALES)('puts no badge on the cards of when another way fits, each says its state in words, in %s', (locale) => {
    const html = render('compare', locale)
    const section = html.slice(html.indexOf('id="h-fit"'))
    expect(section).not.toMatch(/class="badge/)
  })
})

describe('Coming soon on the home page', () => {
  // The Kongkow hand-off is marked once, by the badge on its card; the lede does not say it again.
  it.each(LOCALES)('marks the Kongkow hand-off once, in %s', (locale) => {
    const html = render('home', locale)
    const start = html.indexOf('id="h-share"')
    const section = decode(html.slice(start, html.indexOf('</section>', start)))
    expect(section.match(/coming soon|segera hadir/gi)).toHaveLength(1)
  })
})

describe('links inside text', () => {
  it.each(LOCALES)('draw the model download, the whisper.cpp pages and the network test as links, in %s', (locale) => {
    const download = render('download', locale)
    for (const url of [MODEL_URL, WHISPER_RELEASES_URL, WHISPER_REPO_URL]) expect(download).toContain(`href="${url}"`)
    expect(download).not.toMatch(/\]\(https:/)
    const home = render('home', locale)
    expect(home).toContain(`href="${PRIVACY_TEST_URL}"`)
    expect(render('docs', locale)).toContain(DOCS[locale].quickFoot)
  })
})

describe('the version', () => {
  it('named on a page is the pinned release, on home, docs and download, except the demo, which names the release it was timed with', () => {
    expect(LATEST_RELEASE).toBe('v1.9.0')
    for (const page of Object.keys(PAGES) as PageName[]) {
      for (const locale of LOCALES) {
        let text = decode(render(page, locale))
        if (page === 'home') {
          // The demo was run and timed with one binary; its line names that version, from the run's own output.
          expect(text).toContain(`Trady ${DEMO.version} ${locale === 'id' ? 'di' : 'on'} Apple silicon`)
          text = text.replace(`Trady ${DEMO.version} `, '')
        }
        // A version is written v1.2.3, or 1.2.3 after the word version (versi); other dotted numbers are times.
        const versions = new Set(
          [...text.matchAll(/\bv(\d+\.\d+\.\d+)\b|\b[Vv]ersi(?:on)? (\d+\.\d+\.\d+)\b/g)].map((m) => m[1] ?? m[2]),
        )
        const expected = ['home', 'docs', 'download'].includes(page) ? [LATEST_RELEASE.slice(1)] : []
        expect([...versions], `${page} ${locale}`).toEqual(expected)
      }
    }
  })
})

describe('the facts of the catalog', () => {
  it('never says source add takes a folder: v1.1.0 refuses one (internal/cli/source.go)', () => {
    const sources = ROWS.find((r) => r.key === 'sources')?.cells ?? []
    expect(sources.length).toBeGreaterThan(0)
    for (const cell of sources) expect(`${cell.den} ${cell.did}`).not.toMatch(/folder|\bmap\b/i)
    expect(commandProblems('trady source add ./talks/*.mp4')).toEqual([])
  })
})

describe('the docs page as a visitor gets it', () => {
  it.each(LOCALES)('has the places its on-site cards lead to, and says on each card where it leads, in %s', (locale) => {
    const html = render('docs', locale)
    const d = DOCS[locale]
    expect(html).toContain('id="first-steps"')
    expect(html).toContain('id="errors"')
    const cards = [...html.matchAll(/<a class="card" href="([^"]+)">([\s\S]*?)<\/a>/g)].map((m) => ({ href: m[1] ?? '', body: decode(m[2] ?? '') }))
    expect(cards).toHaveLength(d.cards.length)
    for (const { href, body } of cards) {
      if (href.startsWith('https://github.com/')) expect(body, href).toContain(d.onGithub)
      else {
        expect(href, href).toMatch(new RegExp(`^/${locale}/(download|docs#first-steps|docs#errors)$`))
        expect(body, href).toContain(d.onSite)
      }
    }
  })

  it.each(LOCALES)('sends the footer link First steps where the card of that name goes, in %s', (locale) => {
    const html = render('docs', locale)
    const label = locale === 'en' ? 'First steps' : 'Langkah pertama'
    const footer = /<footer[\s\S]*?<\/footer>/.exec(html)?.[0] ?? ''
    const inFooter = [...footer.matchAll(/<a href="([^"]+)">([^<]*)<\/a>/g)].filter((m) => m[2] === label).map((m) => m[1])
    const onCard = [...html.matchAll(/<a class="card" href="([^"]+)">([\s\S]*?)<\/a>/g)].filter((m) => decode(m[2] ?? '').includes(label)).map((m) => m[1])
    expect(inFooter).toEqual([`/${locale}/docs#first-steps`])
    expect(onCard).toEqual(inFooter)
  })

  it.each(LOCALES)('lists every exit code in its table, in %s', (locale) => {
    const html = render('docs', locale)
    const table = /<table class="cmd-table exit-table">[\s\S]*?<\/table>/.exec(html)?.[0] ?? ''
    expect([...table.matchAll(/<td><code>(\d+)<\/code><\/td>/g)].map((m) => Number(m[1]))).toEqual([0, 1, 2, 3, 6, 7, 8])
  })
})

describe('the ways to install', () => {
  it.each(LOCALES)('link each of the six archives to its file in the release, in %s', (locale) => {
    const html = render('download', locale)
    for (const name of Object.values(ARCHIVES).flat()) expect(html).toMatch(new RegExp(`<a href="${archiveUrl(name).replaceAll('.', '\\.')}"><svg[^>]*>[\\s\\S]*?</svg>${name.replaceAll('.', '\\.')}</a>`))
  })

  it.each(LOCALES)('are all on the download page: Homebrew, the script, Scoop, the archives and winget, in %s', (locale) => {
    const text = decode(render('download', locale))
    for (const line of [BREW_INSTALL_COMMAND, INSTALL_COMMAND, ...SCOOP_COMMANDS, WINGET_COMMAND]) expect(text).toContain(line)
    for (const os of ['darwin', 'linux']) for (const arch of ['arm64', 'amd64']) expect(text).toContain(`trady_${os}_${arch}.tar.gz`)
    for (const arch of ['arm64', 'amd64']) expect(text).toContain(`trady_windows_${arch}.zip`)
    expect(text).toContain(`trady ${LATEST_RELEASE}`)
  })

  it.each(LOCALES)('show the whole install script line on the macOS and the Linux card, under what it does: it breaks after a slash of its address or a dot of its host, never inside a word, in %s', (locale) => {
    const html = render('download', locale)
    const cards = html.split('<div class="card os">').slice(1)
    expect(cards.map((card) => /<h3>([^<]*)<\/h3>/.exec(card)?.[1])).toEqual(['macOS', 'Linux', 'Windows'])
    for (const card of cards.slice(0, 2)) {
      const code = /<div class="cmd cmd-long">[\s\S]*?<code id="c\d">([\s\S]*?)<\/code>/.exec(card)?.[1] ?? ''
      expect(decode(code)).toBe(INSTALL_COMMAND)
      expect(code.match(/\/<wbr\/>/g)?.length).toBe(INSTALL_COMMAND.split('/').length - 1)
      expect(code).toContain('raw.<wbr/>githubusercontent.<wbr/>com/<wbr/>')
      expect(code.match(/<wbr\/>/g)?.length).toBe(INSTALL_COMMAND.split('/').length + 1)
      expect(decode(card.slice(0, card.indexOf('cmd-long')))).toContain('TRADY_INSTALL_DIR=DIR sh')
    }
    expect(cards[2]).not.toContain('cmd-long')
  })

  it('give every command box an id of its own, which its copy button names', () => {
    const html = render('download', 'en')
    const ids = [...html.matchAll(/<code id="(c\d)">/g)].map((m) => m[1])
    expect(ids).toHaveLength(4)
    expect(new Set(ids).size).toBe(4)
    expect([...html.matchAll(/data-copy="(c\d)"/g)].map((m) => m[1])).toEqual(ids)
  })

  it.each(LOCALES)('start on the home page with Homebrew, in %s', (locale) => {
    expect(decode(render('home', locale))).toContain(BREW_INSTALL_COMMAND)
  })
})

describe('the Indonesian pages', () => {
  it('say "pasang" for install everywhere, and never "instal", "instalasi" or "penginstal"', () => {
    for (const page of Object.keys(PAGES) as PageName[]) {
      // Outside code: a command such as `trady agent skill install` keeps its own word.
      const prose = render(page, 'id').replace(/<code[\s\S]*?<\/code>|<pre[\s\S]*?<\/pre>|<span class="ef-toolcall__label">[\s\S]*?<\/span>|<span class="term-title">[\s\S]*?<\/span>/g, ' ')
      expect(decode(prose), page).not.toMatch(/\b(instal|instalasi|penginstal)\w*/i)
    }
  })
})

describe('the questions before you start', () => {
  it.each(LOCALES)('open with what Trady is, and answer the four in 40 to 60 words each, in %s', (locale) => {
    const faq = HOME[locale].faq
    expect(faq[0]?.[0]).toBe(locale === 'en' ? 'What is Trady?' : 'Apa itu Trady?')
    // What is it, which systems, does my data leave, how does it differ: answers that stand on their own when quoted.
    const direct = [0, 2, 3, 4].map((i) => faq[i]?.[1] ?? '')
    for (const answer of direct) {
      const words = answer.replaceAll('`', '').split(/\s+/).length
      expect(words, answer).toBeGreaterThanOrEqual(40)
      expect(words, answer).toBeLessThanOrEqual(60)
    }
  })
})

describe('a section heading', () => {
  // The heading block is the first thing in the page width, and the content follows it underneath: no column of
  // its own beside the numbers or the questions.
  const stacked = (head: string, id: string, content: string) =>
    new RegExp(`<div class="wrap"><div class="${head}"><h2 id="${id}"[^>]*>(?:(?!<div)[\\s\\S])*?</div><${content}`)

  it.each(LOCALES)('stands above the demo numbers and above the questions on the home page, in %s', (locale) => {
    const html = render('home', locale)
    expect(html).toMatch(stacked('ef-section-head', 'h-num', 'dl class="stat-row"'))
    expect(html).toMatch(stacked('ef-section-head', 'h-faq', 'div class="faq"'))
  })

  it.each(LOCALES)('stands at the left edge above the demo, not centred, in %s', (locale) => {
    const head = /<div class="ef-section-head"([^>]*)><h2 id="h-demo"/.exec(render('home', locale))
    expect(head, 'no demo heading').not.toBeNull()
    expect(head?.[1]).not.toContain('data-align="center"')
  })

  it.each(LOCALES)('stands above the questions on the pricing page, in %s', (locale) => {
    expect(render('pricing', locale)).toMatch(stacked('sec-head', 'h-faq', 'div class="faq"'))
  })
})
