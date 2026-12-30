import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { HELP_EMAIL, ISSUES_URL } from '@/lib/cli-facts'
import { dictionaries, LOCALES } from '@/lib/i18n'

/**
 * The frame every page shares: the header, the language switch, the two forms of the logo and the footer.
 */
vi.mock('next/navigation', () => ({ usePathname: () => '/en' }))
const { SiteShell } = await import('../SiteShell')

const frame = (locale: 'en' | 'id', path: '' | '/pricing' | '/privacy' | '/terms' | '/docs' = '') =>
  renderToStaticMarkup(
    <SiteShell locale={locale} path={path}>
      <p>page</p>
    </SiteShell>,
  )

function langSwitch(markup: string) {
  const match = /<a[^>]*class="lang tip"[^>]*>(.*?)<\/a>/.exec(markup)
  expect(match, 'no language switch in the header').not.toBeNull()
  return { open: match?.[0] ?? '', inner: match?.[1] ?? '' }
}

describe('the language switch', () => {
  it('points at the other language and declares it', () => {
    expect(langSwitch(frame('en')).open).toContain('href="/id"')
    expect(langSwitch(frame('en')).open).toContain('hrefLang="id"')
    expect(langSwitch(frame('id')).open).toContain('href="/en"')
    expect(langSwitch(frame('id')).open).toContain('hrefLang="en"')
  })

  it.each(['/pricing', '/privacy', '/terms', '/docs'] as const)('keeps the reader on %s in the other language', (path) => {
    expect(langSwitch(frame('en', path)).open).toContain(`href="/id${path}"`)
  })

  // The header standard: the globe and the code it switches to; named by the language with the visible code in it
  // (WCAG 2.5.3, label in name: a person using voice control says what they see), the language alone as tooltip.
  // No title: it would repeat the name; the stylesheet shows the tooltip on hover and on focus.
  it.each([
    ['en', 'ID', 'Bahasa Indonesia (ID)', 'Bahasa Indonesia'],
    ['id', 'EN', 'English (EN)', 'English'],
  ] as const)('on the %s page shows the code %s, named by the language, its tooltip the language alone', (locale, code, name, tip) => {
    const { open, inner } = langSwitch(frame(locale))
    expect(inner.replace(/<[^>]*>/g, '')).toBe(code)
    expect(inner).toMatch(/^<svg class="i"/)
    expect(open).toContain(`aria-label="${name}"`)
    expect(open).not.toContain('title=')
    expect(open).toContain(`data-tip="${tip}"`)
  })

  it('is a plain anchor, so the document reloads and re-declares its language', () => {
    expect(langSwitch(frame('id')).open).not.toContain('data-prefetch')
  })
})

describe('the header', () => {
  it.each(LOCALES)('links the four pages in order, marks the one shown, in %s', (locale) => {
    const html = frame(locale, '/docs')
    const nav = /<nav class="nav-links"[^>]*>(.*?)<\/nav>/.exec(html)?.[1] ?? ''
    const links = [...nav.matchAll(/<a href="([^"]*)"([^>]*)>([^<]*)<\/a>/g)]
    expect(links.map((l) => l[1])).toEqual(['', '/pricing', '/compare', '/docs'].map((p) => `/${locale}${p}`))
    expect(links.map((l) => l[3])).toEqual([...dictionaries[locale].nav])
    expect(links.filter((l) => l[2]?.includes('aria-current="page"')).map((l) => l[1])).toEqual([`/${locale}/docs`])
  })

  // One download control in the bar: the filled button, named by what it does, and no Download link in the nav
  // beside it. The phone menu, which takes the bar's place under 1080px, has one too, and no link either.
  it.each([
    ['en', 'Download'],
    ['id', 'Unduh'],
  ] as const)('has one download control, the filled button, and no Download link in either nav, in %s', (locale, word) => {
    const html = frame(locale)
    const bar = /<div class="wrap bar">[\s\S]*?<div class="mnav"/.exec(html)?.[0] ?? ''
    const menu = /<div class="mnav"[\s\S]*?<\/header>/.exec(html)?.[0] ?? ''
    for (const [where, part] of [
      ['bar', bar],
      ['phone menu', menu],
    ] as const) {
      const controls = [...part.matchAll(new RegExp(`<a class="([^"]*)" href="/${locale}/download">([\\s\\S]*?)</a>`, 'g'))]
      expect(controls.length, `${where}: download controls`).toBe(1)
      expect(controls[0]?.[1], where).toContain('btn-primary')
      expect(controls[0]?.[2]?.replace(/<[^>]*>/g, ''), where).toBe(word)
      expect([...part.matchAll(/<nav[\s\S]*?<\/nav>/g)].map((m) => m[0]).join(''), where).not.toContain('/download')
    }
  })

  it('shows the logo with box, from the files of efolusi/efolusi brand/logos, light and dark', () => {
    const header = /<header[\s\S]*?<\/header>/.exec(frame('en'))?.[0] ?? ''
    const logo = /<a class="logo"[^>]*>([\s\S]*?)<\/a>/.exec(header)?.[1] ?? ''
    expect(logo).toContain('class="logo-mark logo-box"')
    expect(logo).toContain('src="/brand/logos/trady-box-light.svg"')
    expect(logo).toContain('src="/brand/logos/trady-box-dark.svg"')
  })

  it('has a status region from the start, where the copy button says whether it copied', () => {
    expect(frame('en')).toMatch(/<p class="visually-hidden" id="copy-status" role="status" aria-live="polite"><\/p>/)
  })

  it('has no button that starts or pauses motion, on any page', () => {
    for (const locale of LOCALES) {
      const html = frame(locale)
      expect(html).not.toMatch(/class="[^"]*\bpause\b|aria-pressed/)
    }
  })
})

/** The controls of a part of the header, in order: each <a> and <button>, by its class, words and attributes. */
const controls = (part: string) =>
  [...part.matchAll(/<(a|button)\b([^>]*)>([\s\S]*?)<\/\1>/g)].map(([, , attrs = '', inner = '']) => ({
    cls: /class="([^"]*)"/.exec(attrs)?.[1] ?? '',
    words: inner.replace(/<[^>]*>/g, ''),
    attr: (name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(attrs)?.[1],
    icon: /^<svg class="i[ "]/.test(inner),
  }))

// The header every product site shares (the standard of 2026-12-26), from its table: texts, names and tooltips.
const STANDARD = {
  en: { logo: 'Trady home', lang: ['ID', 'Bahasa Indonesia (ID)', 'Bahasa Indonesia'], theme: 'Switch to dark theme', themeLight: 'Switch to light theme', download: 'Download', open: 'Open menu', close: 'Close menu', links: ['Product', 'Pricing', 'Compare', 'Docs'] },
  id: { logo: 'Beranda Trady', lang: ['EN', 'English (EN)', 'English'], theme: 'Ganti ke tema gelap', themeLight: 'Ganti ke tema terang', download: 'Unduh', open: 'Buka menu', close: 'Tutup menu', links: ['Produk', 'Harga', 'Perbandingan', 'Dokumentasi'] },
} as const

describe('the header standard', () => {
  it.each(LOCALES)('keeps the logo with its word, named as the way home, in %s', (locale) => {
    const logo = controls(/<div class="wrap bar">[\s\S]*?<nav/.exec(frame(locale))?.[0] ?? '').find((c) => c.cls === 'logo')
    expect(logo?.words).toBe('Trady')
    expect(logo?.attr('aria-label')).toBe(STANDARD[locale].logo)
  })

  it.each(LOCALES)('has the four tools in order, then the menu button, with their names and tooltips, in %s', (locale) => {
    const s = STANDARD[locale]
    const tools = controls(/<div class="head-actions">[\s\S]*?<div class="mnav"/.exec(frame(locale))?.[0] ?? '')
    expect(tools.map((c) => c.cls)).toEqual(['lang tip', 'icon-btn theme-btn tip', 'icon-btn tip', 'btn btn-primary head-download', 'icon-btn menu-btn tip'])
    const [lang, theme, gh, download, menu] = tools
    expect([lang?.words, lang?.attr('aria-label'), lang?.attr('title'), lang?.attr('data-tip')]).toEqual([s.lang[0], s.lang[1], undefined, s.lang[2]])
    // Both names in the markup, no attribute name a script must rewrite: CSS on data-theme shows one of them.
    expect([theme?.words, theme?.attr('aria-label'), theme?.attr('title'), theme?.attr('data-tip')]).toEqual([s.theme + s.themeLight, undefined, undefined, undefined])
    expect([theme?.attr('data-to-dark'), theme?.attr('data-to-light')]).toEqual([s.theme, s.themeLight])
    expect([gh?.words, gh?.attr('aria-label'), gh?.attr('title'), gh?.attr('data-tip')]).toEqual(['', 'GitHub', 'GitHub', 'GitHub'])
    expect([download?.words, download?.icon, download?.attr('href')]).toEqual([s.download, true, `/${locale}/download`])
    expect([menu?.attr('aria-label'), menu?.attr('title'), menu?.attr('data-open'), menu?.attr('data-close')]).toEqual([s.open, s.open, s.open, s.close])
    for (const c of [lang, theme, gh, download]) expect(c?.icon, c?.cls).toBe(true)
  })

  it.each(LOCALES)('opens a phone menu of the four links, Download full width, then language, theme and GitHub, in %s', (locale) => {
    const s = STANDARD[locale]
    const menu = controls(/<div class="mnav"[\s\S]*?<\/header>/.exec(frame(locale))?.[0] ?? '')
    expect(menu.map((c) => c.words)).toEqual([...s.links, s.download, s.lang[0], s.theme + s.themeLight, ''])
    expect(menu.slice(4).map((c) => c.cls)).toEqual(['btn btn-primary mnav-download', 'lang tip', 'icon-btn theme-btn tip', 'icon-btn tip'])
    expect(/<div class="mnav-tools"><a class="lang tip"[\s\S]*?<\/button><a class="icon-btn tip"[^>]*><svg[\s\S]*?<\/a><\/div>/.test(frame(locale)), 'one row of tools').toBe(true)
  })
})

describe('the GitHub link of the header', () => {
  const gh = (locale: 'en' | 'id') => {
    const header = /<div class="head-actions">[\s\S]*?<div class="mnav"/.exec(frame(locale))?.[0] ?? ''
    const match = /<a([^>]*href="https:\/\/github\.com\/sgnd\/trady"[^>]*)>(.*?)<\/a>/.exec(header)
    expect(match, 'no GitHub link in the header').not.toBeNull()
    return { attrs: match?.[1] ?? '', inner: match?.[2] ?? '' }
  }

  it.each([
    ['en', 'GitHub'],
    ['id', 'GitHub'],
  ] as const)('is the icon alone, named and titled GitHub, in %s', (locale, name) => {
    const { attrs, inner } = gh(locale)
    expect(inner.replace(/<[^>]*>/g, '').trim(), 'a visible word').toBe('')
    expect(inner).toContain('aria-hidden="true"')
    expect(attrs).toContain(`aria-label="${name}"`)
    expect(attrs).toContain(`title="${name}"`)
    expect(attrs).toContain(`data-tip="${name}"`)
  })

  it('takes the box of the theme button and its 20px glyph, and stays at every width', () => {
    const { attrs, inner } = gh('en')
    expect(attrs).toMatch(/class="icon-btn tip"/)
    expect(attrs).not.toContain('hide-s')
    expect(inner).toMatch(/^<svg class="i"/)
  })
})

describe('the footer', () => {
  it('shows the logo without box, from the light and the dark file', () => {
    const footer = /<footer[\s\S]*?<\/footer>/.exec(frame('en'))?.[0] ?? ''
    expect(footer).toContain('class="logo-mark logo-bare"')
    expect(footer).toContain('src="/brand/logos/trady-light.svg"')
    expect(footer).toContain('src="/brand/logos/trady-dark.svg"')
    expect(footer).not.toContain('trady-box')
  })

  it.each(LOCALES)('carries every page of the site, so the site reads without the phone menu, in %s', (locale) => {
    const footer = /<footer[\s\S]*?<\/footer>/.exec(frame(locale))?.[0] ?? ''
    // A page is carried by a link to it or to a part of it (`/docs#first-steps`).
    for (const path of ['', '/pricing', '/compare', '/docs', '/download', '/privacy', '/terms']) {
      expect(footer, path || '/').toMatch(new RegExp(`href="/${locale}${path}(#[a-z-]+)?"`))
    }
  })

  // Help and contact on every page: the frame is every page's, so its footer carries the email address and the issues.
  it.each(LOCALES)('carries a help column with the email address and a link to open an issue, on every page, in %s', (locale) => {
    for (const path of ['', '/pricing', '/privacy', '/terms', '/docs'] as const) {
      const footer = /<footer[\s\S]*?<\/footer>/.exec(frame(locale, path))?.[0] ?? ''
      const help = /<div class="foot-col"><b>(Help|Bantuan)<\/b>([\s\S]*?)<\/div>/.exec(footer)
      expect(help?.[1], path || '/').toBe(locale === 'id' ? 'Bantuan' : 'Help')
      expect(help?.[2]).toContain(`<a href="mailto:${HELP_EMAIL}">${HELP_EMAIL}</a>`)
      expect(help?.[2]).toContain(`<a href="${ISSUES_URL}">${locale === 'id' ? 'Buka isu' : 'Open an issue'}</a>`)
      // One link to the issues on the page's footer, under Help.
      expect(footer.split(`href="${ISSUES_URL}"`).length - 1).toBe(1)
    }
  })
})
