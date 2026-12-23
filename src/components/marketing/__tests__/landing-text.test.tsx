import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { allFlags, cliDir, commandExists, commandProblems, goLine, goSource } from '@/lib/__tests__/cli-source'
import {
  AGENT_ENV,
  BREW_COMMAND,
  FALLBACK_CLIP_SECONDS,
  INSTALL_COMMAND,
  MAX_CLIP_SECONDS,
  MAX_MOMENTS,
  MIN_CLIP_SECONDS,
  MIN_MOMENTS,
  MODEL_COMMANDS,
} from '@/lib/cli-facts'
import { type Capability, type Dictionary, dictionaries, LOCALES, type Locale } from '@/lib/i18n'
import { CAPABILITY_ICONS, PAID_ICONS } from '@/lib/icons'

/**
 * What the landing page says, held to what the command line does and to what it does not do yet.
 *
 * What can go wrong, and the tests for it:
 *   - a command or flag on the page that the command line does not have
 *   - a number in a sentence that is not the one in the code
 *   - something not built yet written as a present fact: every capability carries a label, and
 *     the words of one coming soon never appear in what the page says is available now
 *   - a price, a date, a sign-up, or something the old site sold coming back
 *   - the Indonesian page drifting from the English one, or keeping English by accident
 */
vi.mock('next/navigation', () => ({ usePathname: () => '/en' }))
vi.mock('@/components/marketing/ThemeCycle', () => ({ ThemeCycle: () => null }))
vi.mock('@/components/BrandMark', () => ({ BrandMark: () => null }))

const { LandingPage } = await import('../LandingPage')

/** The copy of the landing page: everything in the dictionary. The legal documents live in lib/legal.ts. */
function copyOf(t: Dictionary): Array<[string, string]> {
  const out: Array<[string, string]> = []
  const walk = (value: unknown, path: string) => {
    if (typeof value === 'string') out.push([path, value])
    else if (Array.isArray(value)) value.forEach((v, i) => walk(v, `${path}[${i}]`))
    else if (value && typeof value === 'object') {
      for (const [k, v] of Object.entries(value)) walk(v, path ? `${path}.${k}` : k)
    }
  }
  walk(t, '')
  return out
}

function pageHtml(locale: Locale): string {
  return renderToStaticMarkup(<LandingPage t={dictionaries[locale]} locale={locale} />)
}

/** The text between backticks, in every string of the copy. */
function codeSpans(t: Dictionary): string[] {
  return copyOf(t).flatMap(([, text]) => [...text.matchAll(/`([^`]+)`/g)].map((m) => m[1] as string))
}

/** The command lines the page shows in boxes. */
function commandLines(t: Dictionary): string[] {
  return [
    ...t.run.steps.flatMap((step) => step.commands),
    ...t.install.check.commands,
    INSTALL_COMMAND,
    BREW_COMMAND,
    ...MODEL_COMMANDS,
  ]
}

const capabilities = (t: Dictionary): Capability[] => t.makes.groups.flatMap((g) => g.items)

describe('commands and flags on the page', () => {
  it.each(LOCALES)('every `trady` command in %s is one the command line has, with flags it takes', (locale) => {
    const t = dictionaries[locale]
    const lines = commandLines(t).filter((line) => /(^|\s)trady\s/.test(line) && !line.includes('|'))
    expect(lines.length).toBeGreaterThan(6)
    expect(lines.flatMap(commandProblems)).toEqual([])
  })

  it.each(LOCALES)('every code span in %s that looks like a command or a flag is real', (locale) => {
    const flags = allFlags()
    for (const span of codeSpans(dictionaries[locale])) {
      if (span.startsWith('trady ')) expect(commandExists(span), `${span} is not a command`).toBe(true)
      const flag = /^(--?[a-z][a-z-]*)(\s|$)/.exec(span)?.[1]
      if (flag) expect(flags.has(flag), `${flag} in "${span}"`).toBe(true)
    }
  })

  it('shows the same commands, flags and files in both languages', () => {
    const spans = (locale: Locale) => [...new Set(codeSpans(dictionaries[locale]))].sort()
    expect(spans('id')).toEqual(spans('en'))
    expect(commandLines(dictionaries.id)).toEqual(commandLines(dictionaries.en))
  })

  it('catches a command the command line does not have, a flag it does not take and a missing argument', () => {
    expect(commandProblems('trady source add ep1 ./a.mp4')).toEqual([])
    expect(commandProblems('trady source add ./a.mp4 ./b.mp4 --dry-run')).toEqual([])
    expect(commandProblems('TRADY_AGENT=1 trady moment list ep1 -o json')).toEqual([])
    expect(commandProblems('trady clip create ep1 --attach 3t2i --stop')).toEqual([])
    expect(commandProblems('trady schema moment add')).toEqual([])
    expect(commandProblems('trady source add ./a.mp4 --name ep1')).not.toEqual([])
    expect(commandProblems('trady clip export ep1')).not.toEqual([])
    expect(commandProblems('trady project run ep1')).not.toEqual([])
    expect(commandProblems('trady clip create --to ./x')).not.toEqual([])
    expect(commandProblems('trady moment list ep1 extra')).not.toEqual([])
    expect(commandExists('trady clip list')).toBe(true)
    expect(commandExists('trady agent skill install')).toBe(true)
    expect(commandExists('trady clip export')).toBe(false)
    expect(commandExists('trady guide')).toBe(false)
  })
})

describe('numbers in sentences', () => {
  it('states the clip window, the moment count and the two minutes in both languages', () => {
    const en = dictionaries.en.makes.groups[0]?.items[0]?.body ?? ''
    const id = dictionaries.id.makes.groups[0]?.items[0]?.body ?? ''
    expect(en).toContain(`windows of ${MIN_CLIP_SECONDS} to ${MAX_CLIP_SECONDS} seconds`)
    expect(en).toContain(`one moment for every 2 minutes of recording, between ${MIN_MOMENTS} and ${MAX_MOMENTS}`)
    expect(id).toContain(`jendela waktu ${MIN_CLIP_SECONDS} sampai ${MAX_CLIP_SECONDS} detik`)
    expect(id).toContain(`satu momen untuk setiap 2 menit rekaman, antara ${MIN_MOMENTS} dan ${MAX_MOMENTS}`)
  })

  it('has no percentage, no currency, no count of users and no year in the copy', () => {
    for (const locale of LOCALES) {
      for (const [path, text] of copyOf(dictionaries[locale])) {
        expect(text, `${locale} ${path}`).not.toMatch(/\d\s?%|[$€£]|\bRp\s?\d|\d+\s?(users|pengguna)|\d+\+/i)
        // A date is a promise; the only year on the page is the copyright, filled in at render.
        expect(text, `${locale} ${path}`).not.toMatch(/\b20\d\d\b/)
      }
    }
  })
})

describe('a goal is never written as a present fact', () => {
  it.each(LOCALES)('labels every capability in %s, and renders the label beside it', (locale) => {
    const t = dictionaries[locale]
    const html = pageHtml(locale)
    const items = capabilities(t)
    expect(items.filter((i) => i.status === 'today').length).toBeGreaterThan(0)
    expect(items.filter((i) => i.status === 'soon').length).toBeGreaterThan(0)
    for (const item of items) {
      // The row's glyph, then its label and its title, inside the same <li>.
      const li = new RegExp(
        `<li[^>]*data-status="${item.status}"[^>]*>(?:(?!<li)[\\s\\S])*?<span[^>]*data-status="${item.status}">${t.status[item.status]}</span><h4[^>]*>${item.title}</h4>`,
      )
      expect(html, `${locale}: ${item.title}`).toMatch(li)
    }
  })

  it.each(LOCALES)('labels the paid plan as coming soon in %s, all of it, and links its pricing page', (locale) => {
    const t = dictionaries[locale]
    const paid = /<section id="paid"[\s\S]*?<\/section>/.exec(pageHtml(locale))?.[0] ?? ''
    expect(paid).toContain(`data-status="soon">${t.status.soon}</span>`)
    expect(paid).not.toContain('data-status="today"')
    expect(paid).toContain(`href="/${locale}/pricing"`)
  })

  // The words that name a capability coming soon. None of them may appear where the page says what
  // works today: the today items, the hero, the run, the privacy section and the install section.
  const PLANNED_WORDS = {
    en: ['measured accuracy', 'hook', 'hashtag', '9:16', 'MCP', 'Homebrew', 'motion graphic', 'template', 'script', 'audio piece', 'app', 'hosted'],
    id: ['ketepatan terukur', 'pembuka', 'tagar', '9:16', 'MCP', 'Homebrew', 'grafik gerak', 'templat', 'naskah', 'potongan audio', 'aplikasi', 'layanan terkelola'],
  } as const

  it.each(LOCALES)('keeps the words of a capability coming soon out of what is available now, in %s', (locale) => {
    const t = dictionaries[locale]
    const today = [
      ...capabilities(t)
        .filter((i) => i.status === 'today')
        .flatMap((i) => [i.title, i.body]),
      t.hero.headline,
      t.hero.lede,
      t.run.title,
      t.run.lede,
      ...t.run.steps.flatMap((s) => [s.title, s.body]),
      t.data.title,
      t.data.lede,
      t.install.title,
      t.install.lede,
    ].join('\n')
    for (const word of PLANNED_WORDS[locale]) {
      // Whole words only: "script" must not be found inside "transcript".
      expect(today, `${locale}: "${word}"`).not.toMatch(new RegExp(`(?<![A-Za-z])${word}s?(?![A-Za-z])`, 'i'))
    }
  })

  it('names in an item coming soon each thing the page promises later, so the list above is not empty talk', () => {
    const planned = capabilities(dictionaries.en)
      .filter((i) => i.status === 'soon')
      .map((i) => `${i.title} ${i.body}`)
      .join(' ')
    for (const word of ['measured accuracy', 'hashtags', '9:16', 'MCP', 'Homebrew', 'Motion graphics', 'Scripts']) {
      expect(planned).toContain(word)
    }
  })
})

describe('what the site used to sell does not come back', () => {
  const RETIRED = [
    'Start free',
    'Mulai gratis',
    'Sign in',
    'Sign up',
    'Masuk',
    'Daftar',
    'OpenRouter',
    'Postgres',
    'trady-api.efolusi.com',
    'app.trady.efolusi.com',
    'trady-api',
    'app.trady',
    'my.efolusi',
    'Pro and Business',
    'per minute of source',
    'word-timed',
    'Cloud',
    'workspace',
    'credit',
  ]

  it.each(LOCALES)('names none of it in the copy or on the %s page', (locale) => {
    const text = [...copyOf(dictionaries[locale]).map(([, v]) => v), pageHtml(locale)].join('\n')
    for (const word of RETIRED) {
      // Word-ish match, so "Cloud" is not found inside "Cloudflare" and "credit" not in "accredited".
      expect(text, `${locale}: "${word}"`).not.toMatch(new RegExp(`(?<![A-Za-z])${word}(?![A-Za-z])`))
    }
  })

  it('claims no growth, views or earnings', () => {
    for (const locale of LOCALES) {
      const text = copyOf(dictionaries[locale])
        .map(([, v]) => v)
        .join('\n')
        .toLowerCase()
      for (const word of ['viral', 'views', 'followers', 'earn', 'revenue', 'penghasilan', 'tayangan', 'pengikut']) {
        expect(text, `${locale}: ${word}`).not.toContain(word)
      }
    }
  })

  it('links only to the page itself, the language pages, the demo clip and the command line on GitHub', () => {
    for (const locale of LOCALES) {
      const hrefs = [...pageHtml(locale).matchAll(/href="([^"]*)"/g)].map((m) => m[1] as string)
      for (const href of hrefs) {
        expect(href, `${locale}: ${href}`).toMatch(/^(#|\/en|\/id|\/brand\/demo\/|https:\/\/github\.com\/sgnd\/trady)/)
      }
    }
  })

  it('has a link to GitHub, the releases and the licence somewhere on the page', () => {
    const html = pageHtml('en')
    expect(html).toContain('href="https://github.com/sgnd/trady"')
    expect(html).toContain('href="https://github.com/sgnd/trady/releases"')
    expect(html).toContain('href="https://github.com/sgnd/trady/blob/main/LICENSE"')
  })
})

describe('the demo', () => {
  it.each(LOCALES)('offers the poster at each width and says how wide it is drawn, in %s', (locale) => {
    // Without srcset and sizes a phone downloads the 1280px frame to draw it about 358px wide.
    const img = /<img[^>]*class="[^"]*poster[^"]*"[^>]*>/.exec(pageHtml(locale))?.[0] ?? ''
    expect(img, 'no poster').not.toBe('')
    expect(img).toContain('srcSet="/brand/demo/kitchen-notes-clip-640.jpg 640w, /brand/demo/kitchen-notes-clip-960.jpg 960w, /brand/demo/kitchen-notes-clip.jpg 1280w"')
    expect(img).toContain('sizes="(max-width: 960px) calc(100vw - 2 * clamp(16px, 4vw, 32px)), 600px"')
    expect(img).toContain('src="/brand/demo/kitchen-notes-clip.jpg"')
  })

  it.each(LOCALES)('is marked as the demo on the clip, played by its action, and explained beside the run, in %s', (locale) => {
    const t = dictionaries[locale]
    const html = pageHtml(locale)
    expect(html).toMatch(new RegExp(`<span class="[^"]*">${t.demo.badge}</span><img`))
    expect(html).toMatch(new RegExp(`type="video/mp4"><svg[\\s\\S]*?</svg>${t.demo.action}<span`))
    expect(html).toContain(t.demo.note)
  })

  it('says the demo is a talk we wrote and had a synthetic voice read, with the action to see it', () => {
    expect(dictionaries.en.demo).toMatchObject({ badge: 'Demo', action: 'See how it works' })
    expect(dictionaries.id.demo).toMatchObject({ badge: 'Demo', action: 'Lihat cara kerjanya' })
    expect(dictionaries.en.demo.note).toContain('The demo is a talk we wrote and had a synthetic voice read.')
    expect(dictionaries.id.demo.note).toContain('Demo ini ceramah yang kami tulis dan bacakan dengan suara sintetis.')
  })

  it('shows a real frame of the clip at once and plays the clip only when asked', () => {
    const html = pageHtml('en')
    const img = /<img[^>]*src="\/brand\/demo\/kitchen-notes-clip\.jpg"[^>]*>/.exec(html)?.[0] ?? ''
    expect(img).toMatch(/width="\d+"/)
    expect(img).toMatch(/height="\d+"/)
    expect(img).toContain('fetchPriority="high"')
    expect(img).not.toContain('loading="lazy"')
    expect(html).toMatch(/<a class="[^"]*" href="\/brand\/demo\/kitchen-notes-clip\.mp4" type="video\/mp4">/)
    expect(html).not.toMatch(/<video|autoplay/i)
  })
})

describe('the Indonesian page', () => {
  it('keeps English labels out of it', () => {
    const html = pageHtml('id')
    const labels = [...html.matchAll(/aria-label="([^"]*)"/g)].map((m) => m[1] as string)
    for (const english of ['Site', 'More', 'Command', 'Output, trimmed', 'Skip to content', 'Why it picked this minute']) {
      expect(labels, english).not.toContain(english)
    }
    expect(html).toContain('aria-label="Situs"')
    expect(html).toContain('aria-label="Perintah"')
    // The one label that is English is the link that leads to the English page, and it says so.
    expect(html).toMatch(/<a[^>]*lang="en"[^>]*>EN<span class="sr-only">, Switch to English<\/span><\/a>/)
  })

  it('writes the picked stretch in Indonesian', () => {
    expect(pageHtml('id')).toMatch(/\d:\d\d sampai \d:\d\d/)
    expect(pageHtml('id')).not.toMatch(/\d:\d\d to \d:\d\d/)
  })

  it('says in one sentence to a screen reader which stretch was picked and how long the whole recording is', () => {
    // The demo: the moment runs 0 to 51.72 s of a 151.84 s recording.
    const en = pageHtml('en')
    expect(en).toContain('<p class="sr-only">Trady picked 0:00 to 0:51 of a 2:31 recording.</p>')
    expect(en).toMatch(/<p class="[^"]*" aria-hidden="true"><span>0:00 to 0:51<\/span><span>2:31<\/span><\/p>/)
    expect(pageHtml('id')).toContain('<p class="sr-only">Trady memilih 0:00 sampai 0:51 dari rekaman sepanjang 2:31.</p>')
  })

  it('uses the shared word list: berkas, map, peladen and the standard words', () => {
    const text = copyOf(dictionaries.id)
      .map(([, v]) => v)
      .join('\n')
    expect(text).not.toMatch(/\b(file|folder|server|password|link)\b/i)
    expect(text).not.toMatch(/\bharus\b/)
    // The voice prefers no pronoun.
    expect(text.match(/\bAnda\b/g)?.length ?? 0).toBe(0)
  })

  it('says "pasang" for install everywhere, and never "instal", "instalasi" or "penginstal"', () => {
    const text = copyOf(dictionaries.id)
      .map(([, v]) => v)
      .join('\n')
    expect(text).not.toMatch(/\b(men|peng)?instal(asi)?\b/i)
    expect(text).toMatch(/\bPasang program baris perintahnya\b/)
    expect(text).toMatch(/\bSkrip pemasangan\b/)
  })
})

describe('the agent step', () => {
  // `trady agent skill install` stops with NEEDS_PERSON when TRADY_AGENT=1 is set or there is no
  // terminal, unless --project or --dry-run is given (internal/cli/agent.go:64, pinned in
  // cli-facts.test.ts), so a person runs it, once.
  const agentStep = (locale: Locale) => {
    const step = dictionaries[locale].run.steps.find((s) => s.commands.some((c) => c.startsWith(AGENT_ENV)))
    if (!step) throw new Error(`no agent step in ${locale}`)
    return step
  }

  it.each(LOCALES)('does not put `trady agent skill install` in the commands an agent runs, in %s', (locale) => {
    expect(agentStep(locale).commands.filter((c) => c.includes('skill install'))).toEqual([])
  })

  it.each([
    ['en', 'A person runs `trady agent skill install` once'],
    ['id', 'seseorang menjalankan `trady agent skill install` di terminalnya sendiri'],
  ] as const)('says a person runs it once, in %s', (locale, sentence) => {
    expect(agentStep(locale).body).toContain(sentence)
  })
})

describe('claims the command line only half supports', () => {
  it('does not say it ranks "the moments most likely to be worth sharing", or that every moment is labelled story', () => {
    for (const locale of LOCALES) {
      const text = copyOf(dictionaries[locale])
        .map(([, v]) => v)
        .join('\n')
      expect(text, locale).not.toMatch(/most likely to be worth sharing|ranks the (best )?moments|paling layak dibagikan/i)
      expect(text, locale).not.toMatch(/every moment is labelled|setiap momen diberi label/i)
    }
    expect(dictionaries.en.faq.items[1]?.answer).toContain('most moments are labelled story')
    expect(dictionaries.id.faq.items[1]?.answer).toContain('sebagian besar momen diberi label cerita')
  })

  it.each([
    ['en', 'cue words, questions, numbers and speech pace', 'No transcript can be made'],
    ['id', 'kata kunci, pertanyaan, angka, dan kecepatan bicara', 'Transkrip tidak bisa dibuat'],
  ] as const)('names what the scorer looks at, and that ffmpeg is also needed to transcribe, in %s', (locale, rules, noTranscript) => {
    const t = dictionaries[locale]
    expect(t.makes.groups[0]?.items[0]?.body).toContain(rules)
    const ffmpeg = t.install.needs.rows[0]?.without ?? ''
    expect(ffmpeg).toContain(noTranscript)
    expect(ffmpeg).toContain('ffprobe')
    expect(ffmpeg).toContain(String(FALLBACK_CLIP_SECONDS))
  })
})

describe('what works today, held to the command line at the pinned commit', () => {
  // A sentence the page labels "works today" is pinned here word for word, and the lines of the
  // Go source that make it true are read when TRADY_CLI_DIR names the checkout (CI sets it).
  const dir = cliDir()

  it.each([
    ['en', 'renders one clip for each moment, captions burned in word by word'],
    ['id', 'merender satu klip untuk tiap momen, dengan caption yang menyatu kata demi kata'],
  ] as const)('says the run renders one clip for each moment, in %s', (locale, sentence) => {
    expect(dictionaries[locale].run.steps[0]?.body).toContain(sentence)
  })

  it.skipIf(!dir)('renders one clip for each moment: one Cut call inside the loop over the moments (clip.go lines 274 and 304)', () => {
    expect(goLine('internal/cli/clip.go', 274)).toContain('for i, m := range moments {')
    expect(goLine('internal/cli/clip.go', 304)).toContain('media.Cut(pctx, src.Path, m.StartSec, m.EndSec, path, caps,')
  })

  it.each([
    ['en', `With \`${AGENT_ENV}\` it never stops to ask`],
    ['id', `Dengan \`${AGENT_ENV}\` Trady tidak pernah bertanya`],
  ] as const)('says the agent variable stops every prompt, in %s', (locale, sentence) => {
    const agent = capabilities(dictionaries[locale]).find((i) => i.status === 'today' && i.body.includes(AGENT_ENV))
    expect(agent?.body).toContain(sentence)
  })

  it.skipIf(!dir)('never prompts: nothing in the program reads what a person types, and os.Stdin only tells an agent from a terminal (out.go lines 212 to 217)', () => {
    expect(goLine('internal/out/out.go', 212)).toContain('IsAgent is true when prompts must not run')
    expect(goLine('internal/out/out.go', 214)).toContain('if os.Getenv("TRADY_AGENT") == "1" {')
    expect(goLine('internal/out/out.go', 217)).toContain('return !term.IsTerminal(int(os.Stdin.Fd()))')
    const root = dir as string
    const readers = ['internal', 'cmd'].flatMap((top) =>
      readdirSync(join(root, top), { recursive: true, encoding: 'utf8' })
        .filter((f) => f.endsWith('.go') && !f.endsWith('_test.go'))
        .filter((f) => readFileSync(join(root, top, f), 'utf8').includes('os.Stdin'))
        .map((f) => `${top}/${f}`),
    )
    expect(readers).toEqual(['internal/out/out.go'])
    expect(goSource('internal/out/out.go').match(/os\.Stdin/g)).toHaveLength(1)
  })
})

describe('burning in captions needs an ffmpeg with libass', () => {
  // The clip step runs ffmpeg's subtitles filter (probe.go line 111), which a build without libass
  // does not have, and Homebrew's ffmpeg formula is built without it. The page says so beside the
  // Homebrew command, and says what it has not proved.
  it.each([
    ['en', 'needs an ffmpeg built with libass'],
    ['id', 'ffmpeg wajib dibangun dengan libass'],
  ] as const)('says it where the page says the captions work today, in %s', (locale, phrase) => {
    const clips = capabilities(dictionaries[locale]).find((i) => i.status === 'today' && i.body.includes('MP4'))
    expect(clips?.body).toContain(phrase)
  })

  it.each([
    ['en', 'Homebrew’s `ffmpeg` formula is built without libass', 'the demo on this page was cut with it'],
    ['id', 'Formula `ffmpeg` dari Homebrew dibangun tanpa libass', 'demo di halaman ini dipotong dengannya'],
  ] as const)('says beside the Homebrew command that its ffmpeg has no libass, and that the demo was cut with ffmpeg-full, in %s', (locale, none, proved) => {
    const html = pageHtml(locale)
    const mac = dictionaries[locale].install.needs.get.mac
    expect(mac.body).toContain(none)
    expect(mac.body).toContain('`ffmpeg-full`')
    expect(mac.body).toContain(proved)
    expect(mac.body).toContain('`brew --prefix ffmpeg-full`')
    // The note follows the Homebrew command in the same block. The text without tags: each word
    // of a command is a span of its own.
    const text = html.replace(/<[^>]+>/g, '')
    expect(text).toContain(BREW_COMMAND)
    const block = text.slice(text.indexOf(BREW_COMMAND))
    expect(block.indexOf('libass')).toBeGreaterThan(-1)
    expect(block.indexOf('libass')).toBeLessThan(block.indexOf(dictionaries[locale].install.needs.get.linux.title))
  })

  it.each(LOCALES)('gives a check anyone can run, and names the Linux package whose data lists libass, in %s', (locale) => {
    const needs = dictionaries[locale].install.needs
    expect(needs.lede).toContain('`ffmpeg -filters`')
    expect(needs.lede).toContain('`subtitles`')
    expect(needs.get.linux.body).toContain('Debian 13')
    expect(needs.get.linux.body).toContain('libass')
  })

  it.skipIf(!cliDir())('is true of the command line: the clip burns with the ass or subtitles filter, writes an .srt without libass, and trady doctor says so (probe.go lines 158 and 163, clip.go line 167, engine.go lines 131 and 141, doctor.go line 123)', () => {
    expect(goLine('internal/media/probe.go', 158)).toContain('"-vf", "ass=captions.ass"')
    expect(goLine('internal/media/probe.go', 163)).toContain('"-vf", "subtitles=captions.srt')
    expect(goLine('internal/cli/clip.go', 167)).toContain('mode == captionsBurn && !media.CanBurnCaptions(ctx)')
    expect(goLine('internal/cli/engine.go', 131)).toContain('case e.Name == "ffmpeg" && !media.CanBurnCaptions(ctx):')
    expect(goLine('internal/cli/engine.go', 141)).toContain('they are saved as an .srt beside each clip')
    expect(goLine('internal/cli/doctor.go', 123)).toContain('Engines: engineRows(ctx)')
  })

  it.each([
    ['en', '`trady doctor` shows which ffmpeg it found, and says when it has no libass'],
    ['id', '`trady doctor` menampilkan ffmpeg yang ditemukan, dan memberi tahu jika ffmpeg itu tidak memiliki libass'],
  ] as const)('says trady doctor names the ffmpeg and checks it for libass, in %s', (locale, sentence) => {
    expect(dictionaries[locale].install.needs.get.mac.body).toContain(sentence)
  })
})

describe('the glyphs beside each item', () => {
  it.each(LOCALES)('has one Meridian glyph for every capability and every paid item in %s', (locale) => {
    // The glyphs Meridian ships, read from its generated table of SVGs.
    const svgs = readFileSync(join(process.cwd(), 'node_modules/@efolusi/meridian/icons/_svg.js'), 'utf8')
    const t = dictionaries[locale]
    expect(CAPABILITY_ICONS.map((g) => g.length)).toEqual(t.makes.groups.map((g) => g.items.length))
    expect(PAID_ICONS).toHaveLength(t.paid.items.length)
    for (const glyph of [...CAPABILITY_ICONS.flat(), ...PAID_ICONS]) {
      expect(svgs, glyph.name).toContain(`\n  "${glyph.name}": ${JSON.stringify(glyph.svg)}`)
    }
  })
})

describe('the drawing of what one recording becomes', () => {
  // It draws what v1.0.0 does: one clip for each picked moment, at the recording's own landscape
  // size (the demo clip is 1280 by 720). Upright clips are "Coming soon" and must not be drawn.
  it('draws one landscape 16:9 clip for each picked moment, with one line to each', async () => {
    const { RecordingIllustration } = await import('../RecordingIllustration')
    const svg = renderToStaticMarkup(<RecordingIllustration />)
    const rects = [...svg.matchAll(/<rect class="([^"]*)"[^>]*width="([\d.]+)" height="([\d.]+)"/g)]
    const clips = rects.filter((r) => /drawClip/.test(r[1] ?? ''))
    const moments = rects.filter((r) => /drawPickBg/.test(r[1] ?? ''))
    expect(clips).toHaveLength(3)
    for (const clip of clips) expect(Number(clip[2]) / Number(clip[3])).toBeCloseTo(16 / 9, 1)
    expect(moments).toHaveLength(clips.length)
    expect(svg.match(/class="[^"]*drawLine[^"]*"/g)).toHaveLength(clips.length)
  })
})

describe('the page as a document', () => {
  it.each(LOCALES)('shows no raw backtick in %s: every code span is rendered as code', (locale) => {
    const html = pageHtml(locale).replace(/<script[\s\S]*?<\/script>/g, '')
    expect(html).not.toContain('`')
  })

  it.each(LOCALES)('has one h1, a skip link first, and no dash used as punctuation in %s', (locale) => {
    const html = pageHtml(locale)
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1)
    expect(html.indexOf('href="#main"')).toBeLessThan(html.indexOf('mk-header'))
    expect(html).not.toMatch(/\u2014|\u2013/)
    for (const [path, text] of copyOf(dictionaries[locale])) {
      expect(text, `${locale} ${path}`).not.toMatch(/\u2014|\u2013/)
    }
  })

  it.each(LOCALES)('has a headline of its own in %s: one sentence, no boxed word, no full stop', (locale) => {
    const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(pageHtml(locale))?.[1] ?? ''
    expect(h1).toBe(dictionaries[locale].hero.headline)
    expect(h1).not.toMatch(/[.<]/)
  })

  it.each(LOCALES)('ends no section heading with a full stop in %s', (locale) => {
    for (const [, heading] of pageHtml(locale).matchAll(/<h[1-4][^>]*>([^<]*)<\/h[1-4]>/g)) {
      expect(heading).not.toMatch(/\.$/)
    }
  })

  it.each(LOCALES)('gives every header link in %s a section that exists on the page', (locale) => {
    const html = pageHtml(locale)
    const nav = /<nav class="mk-header__nav"[^>]*>([\s\S]*?)<\/nav>/.exec(html)?.[1] ?? ''
    const targets = [...nav.matchAll(/href="\/(?:en|id)#([^"]+)"/g)].map((m) => m[1] as string)
    expect(targets).toEqual(['what-it-makes', 'run', 'install'])
    for (const id of targets) expect(html, id).toContain(`id="${id}"`)
    expect(nav).toContain(`href="/${locale}/pricing"`)
  })

  it.each(LOCALES)('repeats the header links in the footer in %s, where phones find them', (locale) => {
    const footer = /<footer[\s\S]*<\/footer>/.exec(pageHtml(locale))?.[0] ?? ''
    for (const id of ['what-it-makes', 'run', 'install']) {
      expect(footer, id).toContain(`href="/${locale}#${id}"`)
    }
    expect(footer).toContain(`href="/${locale}/pricing"`)
  })

  it.each(LOCALES)('has no inline event-handler attribute in %s, which the policy `script-src-attr none` refuses', (locale) => {
    expect(pageHtml(locale)).not.toMatch(/\s(on[a-z]+)=["']/i)
  })

  it.each(LOCALES)('has no inline style in %s, which the policy `style-src self` refuses', (locale) => {
    expect(pageHtml(locale)).not.toMatch(/\sstyle=["']|<style[\s>]/i)
  })

  it('has no aria-label on a block of preformatted text, and no <pre>', () => {
    for (const locale of LOCALES) {
      expect(pageHtml(locale)).not.toMatch(/<pre[\s>]/)
    }
  })

  it('puts the prompt of a command box out of the reach of a screen reader, and names each box as a group', () => {
    const html = pageHtml('en')
    expect(html).toMatch(/aria-hidden="true">\$<\/span>/)
    expect(html).toMatch(/<div class="[^"]*" role="group" aria-label="Command">/)
    expect(html).toMatch(/<div class="[^"]*" role="group" aria-label="Output, trimmed">/)
  })

  it('wraps a command in a box between words, never at the hyphen of a flag', () => {
    // At 390 px "--to ./clips -o json" broke after the "-" of "-o", which read as a flag "-" and a word "o".
    const boxes = [...pageHtml('en').matchAll(/role="group" aria-label="Command">([\s\S]*?)<\/div><\/div>/g)].map((m) => m[1])
    expect(boxes.length).toBeGreaterThan(2)
    for (const box of boxes) {
      for (const code of [...(box ?? '').matchAll(/<code>([\s\S]*?)<\/code>/g)].map((m) => m[1] ?? '')) {
        expect(code.replace(/<span class="[^"]*">[^<\s]+<\/span>/g, '').trim(), code).toMatch(/^\s*$/)
      }
    }
  })

  it.each(LOCALES)('adds no Tab stop for a code box in %s: no box scrolls, its lines wrap', (locale) => {
    // The only tabindex is -1 on <main>, the skip link's target, which is not a Tab stop.
    expect([...pageHtml(locale).matchAll(/tabindex="([^"]*)"/gi)].map((m) => m[1])).toEqual(['-1'])
  })

  it('describes the page in structured data with the page’s own steps', () => {
    const html = pageHtml('en')
    const json = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)?.[1] ?? ''
    const data = JSON.parse(json.replaceAll('&quot;', '"')) as { step: Array<{ name: string; text: string }> }
    expect(data.step.map((s) => s.name)).toEqual(dictionaries.en.run.steps.map((s) => s.title))
    expect(JSON.stringify(data)).not.toContain('`')
  })
})
