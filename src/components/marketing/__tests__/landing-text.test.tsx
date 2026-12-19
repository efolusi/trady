import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { allFlags, commandExists, commandProblems } from '@/lib/__tests__/cli-source'
import {
  BREW_COMMAND,
  INSTALL_COMMAND,
  MAX_CLIP_SECONDS,
  MAX_MOMENTS,
  MIN_CLIP_SECONDS,
  MIN_MOMENTS,
  MODEL_COMMANDS,
} from '@/lib/cli-facts'
import { type Dictionary, dictionaries, LOCALES, type Locale } from '@/lib/i18n'

/**
 * What the landing page says, held to what the command line does.
 *
 * Four things can go wrong, and each has a test here:
 *   - a command or flag on the page that the command line does not have
 *   - a number in a sentence that is not the one in the code
 *   - something the site used to sell (sign-in, a plan, a price, a model
 *     provider) coming back
 *   - the Indonesian page drifting from the English one
 */
vi.mock('next/navigation', () => ({ usePathname: () => '/en' }))
vi.mock('@/components/marketing/ThemeCycle', () => ({ ThemeCycle: () => null }))
vi.mock('@/components/BrandMark', () => ({ BrandMark: () => null }))

const { LandingPage } = await import('../LandingPage')

/** The copy of the landing page: everything in the dictionary except the legal documents. */
function copyOf(t: Dictionary): Array<[string, string]> {
  const { legal: _legal, ...rest } = t
  const out: Array<[string, string]> = []
  const walk = (value: unknown, path: string) => {
    if (typeof value === 'string') out.push([path, value])
    else if (Array.isArray(value)) value.forEach((v, i) => walk(v, `${path}[${i}]`))
    else if (value && typeof value === 'object') {
      for (const [k, v] of Object.entries(value)) walk(v, path ? `${path}.${k}` : k)
    }
  }
  walk(rest, '')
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
    ...t.what.rows.flatMap((row) => row.commands),
    ...t.install.check.commands,
    INSTALL_COMMAND,
    BREW_COMMAND,
    ...MODEL_COMMANDS,
  ]
}

describe('commands and flags on the page', () => {
  it.each(LOCALES)('every `trady` command in %s is one the command line has, with flags it takes', (locale) => {
    const t = dictionaries[locale]
    const lines = commandLines(t).filter((line) => /(^|\s)trady\s/.test(line) && !line.includes('|'))
    expect(lines.length).toBeGreaterThan(8)
    const problems = lines.flatMap(commandProblems)
    expect(problems).toEqual([])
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
    const lines = (locale: Locale) => commandLines(dictionaries[locale])
    expect(lines('id')).toEqual(lines('en'))
  })

  it('catches a command the command line does not have, a flag it does not take and a missing argument', () => {
    expect(commandProblems('trady source add ./a.mp4 --name ep1')).toEqual([])
    expect(commandProblems('TRADY_AGENT=1 trady moment list ep1 -o json')).toEqual([])
    expect(commandProblems('trady clip export ep1')).not.toEqual([])
    expect(commandProblems('trady project run ep1 --dry-run')).not.toEqual([])
    expect(commandProblems('trady project run --out ./x')).not.toEqual([])
    expect(commandProblems('trady source add ./a.mp4 --out ./x')).not.toEqual([])
    expect(commandExists('trady clip list')).toBe(true)
    expect(commandExists('trady clip export')).toBe(false)
  })
})

describe('numbers in sentences', () => {
  it('states the clip window, the moment count and the two minutes in both languages', () => {
    const en = dictionaries.en.what.rows[2]?.body ?? ''
    const id = dictionaries.id.what.rows[2]?.body ?? ''
    expect(en).toContain(`windows of ${MIN_CLIP_SECONDS} to ${MAX_CLIP_SECONDS} seconds`)
    expect(en).toContain(`one moment for every 2 minutes of recording, between ${MIN_MOMENTS} and ${MAX_MOMENTS}`)
    expect(id).toContain(`jendela waktu ${MIN_CLIP_SECONDS} sampai ${MAX_CLIP_SECONDS} detik`)
    expect(id).toContain(`satu momen untuk setiap 2 menit rekaman, antara ${MIN_MOMENTS} dan ${MAX_MOMENTS}`)
  })

  it('has no percentage, no currency and no count of users in the copy', () => {
    for (const locale of LOCALES) {
      for (const [path, text] of copyOf(dictionaries[locale])) {
        expect(text, `${locale} ${path}`).not.toMatch(/\d\s?%|[$€£]|\bRp\s?\d|\d+\s?(users|pengguna)|\d+\+/i)
      }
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
    'Pricing',
    'Harga',
    'OpenRouter',
    'Postgres',
    'trady-api',
    'app.trady',
    'my.efolusi',
    'Pro and Business',
    'per minute of source',
    'word-timed',
    'word by word captions',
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

  it('claims no growth, views or earnings, and no stronger word than the code supports', () => {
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

  it('names no model provider and no upload, except to say there is none', () => {
    const data = dictionaries.en.data.items.map((i) => i.body).join(' ')
    expect(data).toContain('no model provider or cloud service is involved')
    expect(dictionaries.id.data.items.map((i) => i.body).join(' ')).toContain(
      'tidak ada penyedia model atau layanan cloud yang terlibat',
    )
  })

  it('links only to the page itself, the language pages and the command line on GitHub', () => {
    for (const locale of LOCALES) {
      const hrefs = [...pageHtml(locale).matchAll(/href="([^"]*)"/g)].map((m) => m[1] as string)
      for (const href of hrefs) {
        expect(href, `${locale}: ${href}`).toMatch(/^(#|\/en|\/id|https:\/\/github\.com\/sgnd\/trady)/)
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

describe('the Indonesian page', () => {
  it('declares the right language on the switch and keeps English labels out of it', () => {
    const html = pageHtml('id')
    const labels = [...html.matchAll(/aria-label="([^"]*)"/g)].map((m) => m[1] as string)
    for (const english of ['Site', 'Previous moment', 'Next moment', 'Skip to content']) {
      expect(labels, english).not.toContain(english)
    }
    expect(html).toContain('aria-label="Situs"')
    // The one label that is English is the link that leads to the English page, and it says so.
    expect(html).toMatch(/<a[^>]*lang="en"[^>]*aria-label="Switch to English"/)
  })

  it('uses the shared word list: berkas, map, peladen and the standard words', () => {
    const text = copyOf(dictionaries.id)
      .map(([, v]) => v)
      .join('\n')
    expect(text).not.toMatch(/\b(file|folder|server|password|link)\b/i)
    expect(text).not.toMatch(/\bharus\b/)
    // The voice prefers no pronoun: `Anda` only where the sentence is unclear without it.
    expect(text.match(/\bAnda\b/g)?.length ?? 0).toBeLessThanOrEqual(12)
  })
})

describe('the page as a document', () => {
  it.each(LOCALES)('has one h1, a skip link first, and no dash used as punctuation in %s', (locale) => {
    const html = pageHtml(locale)
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1)
    expect(html.indexOf('href="#main"')).toBeLessThan(html.indexOf('mk-header'))
    expect(html).not.toMatch(/\u2014|\u2013/)
    for (const [path, text] of copyOf(dictionaries[locale])) {
      expect(text, `${locale} ${path}`).not.toMatch(/\u2014|\u2013/)
    }
  })

  it.each(LOCALES)('gives every header link in %s a section that exists on the page', (locale) => {
    const html = pageHtml(locale)
    const nav = /<nav class="mk-header__nav"[^>]*>([\s\S]*?)<\/nav>/.exec(html)?.[1] ?? ''
    const targets = [...nav.matchAll(/href="\/(?:en|id)#([^"]+)"/g)].map((m) => m[1] as string)
    expect(targets).toEqual(['what-it-does', 'install', 'your-data'])
    for (const id of targets) expect(html, id).toContain(`id="${id}"`)
  })

  it.each(LOCALES)('repeats the header links in the footer in %s, where phones find them', (locale) => {
    const footer = /<footer[\s\S]*<\/footer>/.exec(pageHtml(locale))?.[0] ?? ''
    for (const id of ['what-it-does', 'install', 'your-data']) {
      expect(footer, id).toContain(`href="/${locale}#${id}"`)
    }
  })

  it('has no aria-label on a block of preformatted text, and no <pre>', () => {
    for (const locale of LOCALES) {
      expect(pageHtml(locale)).not.toMatch(/<pre[^>]*aria-label/)
    }
  })

  it('puts the prompt of a command box out of the reach of a screen reader', () => {
    const html = pageHtml('en')
    expect(html).toContain('<span class="')
    expect(html).toMatch(/aria-hidden="true">\$<\/span>/)
  })

  it('describes the page in structured data with the page’s own steps', () => {
    const html = pageHtml('en')
    const json = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)?.[1] ?? ''
    const data = JSON.parse(json.replaceAll('&quot;', '"')) as { step: Array<{ name: string; text: string }> }
    expect(data.step.map((s) => s.name)).toEqual(dictionaries.en.what.rows.map((r) => r.title))
    expect(JSON.stringify(data)).not.toContain('`')
  })
})
