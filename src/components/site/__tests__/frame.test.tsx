import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { HELP_EMAIL, ISSUES_URL, REPO_URL } from '@/lib/cli-facts'
import { LOCALES } from '@/lib/i18n'

/**
 * The frame every page shares: the header (Meridian's SiteHeader with this site's words and addresses), the two forms
 * of the logo and the footer. How the header behaves and what it looks like is read in a browser (header.test.tsx).
 */
vi.mock('next/navigation', () => ({ usePathname: () => '/en' }))
const { SiteShell } = await import('../SiteShell')

const frame = (locale: 'en' | 'id', path: '' | '/pricing' | '/privacy' | '/terms' | '/docs' = '') =>
  renderToStaticMarkup(
    <SiteShell locale={locale} path={path}>
      <p>page</p>
    </SiteShell>,
  )

/** The header in two parts: the bar, and the phone menu that follows it. */
function header(markup: string) {
  const whole = /<header[\s\S]*?<\/header>/.exec(markup)?.[0] ?? ''
  const at = whole.indexOf('class="ef-site-header__panel"')
  expect(at, 'no phone menu in the header').toBeGreaterThan(0)
  return { bar: whole.slice(0, at), menu: whole.slice(at) }
}

/** The controls of a part of the header, in order: each <a> and <button>, by its visible words, its name and its address. */
const controls = (part: string) =>
  [...part.matchAll(/<(a|button)\b([^>]*)>([\s\S]*?)<\/\1>/g)].map(([, , attrs = '', inner = '']) => {
    const attr = (name: string) => new RegExp(`\\s${name}="([^"]*)"`, 'i').exec(attrs)?.[1]
    // A tooltip is no visible word of its control.
    const words = inner.replace(/<span class="ef-header-tools__tip"[^>]*>[^<]*<\/span>/g, '').replace(/<[^>]*>/g, '')
    return { words, name: attr('aria-label'), href: attr('href'), attr }
  })

// The header every product site shares, by its standard: the words, names and tooltips of each language.
const STANDARD = {
  en: { logo: 'Trady home', lang: ['ID', 'ID, Bahasa Indonesia', 'Bahasa Indonesia'], themes: ['Switch to dark theme', 'Switch to light theme'], download: 'Download', links: ['Product', 'Pricing', 'Compare', 'Docs'], skip: 'Skip to content' },
  id: { logo: 'Beranda Trady', lang: ['EN', 'EN, English', 'English'], themes: ['Ganti ke tema gelap', 'Ganti ke tema terang'], download: 'Unduh', links: ['Produk', 'Harga', 'Perbandingan', 'Dokumentasi'], skip: 'Lewati ke konten' },
} as const

describe('the header', () => {
  it.each(LOCALES)('holds the logo, the four pages, the four tools and the menu button, in that order, in %s', (locale) => {
    const s = STANDARD[locale]
    const other = locale === 'en' ? 'id' : 'en'
    const [logo, ...rest] = controls(header(frame(locale)).bar)
    expect([logo?.words, logo?.name, logo?.href]).toEqual(['Trady', s.logo, `/${locale}`])
    expect(rest.slice(0, 4).map((c) => [c.words, c.href])).toEqual(s.links.map((word, i) => [word, `/${locale}${['', '/pricing', '/compare', '/docs'][i]}`]))
    const [lang, theme, github, download, menu, ...more] = rest.slice(4)
    expect(more).toEqual([])
    expect([lang?.words, lang?.name, lang?.href, lang?.attr('hreflang')]).toEqual([s.lang[0], s.lang[1], `/${other}`, other])
    // Both names in the markup; CSS on data-theme shows one, so the first frame is right before any script.
    expect([theme?.words, theme?.name]).toEqual([s.themes.join(''), undefined])
    expect([github?.words, github?.name, github?.href]).toEqual(['', 'GitHub', REPO_URL])
    expect([download?.words, download?.href]).toEqual([s.download, `/${locale}/download`])
    expect([menu?.words, menu?.name, menu?.attr('aria-expanded')]).toEqual(['', 'Menu', 'false'])
  })

  it.each(LOCALES)('repeats them in the phone menu: the pages, Download, then language, theme and GitHub, in %s', (locale) => {
    const s = STANDARD[locale]
    const menu = controls(header(frame(locale)).menu)
    expect(menu.map((c) => c.words)).toEqual([...s.links, s.download, s.lang[0], s.themes.join(''), ''])
  })

  it.each(LOCALES)('marks the page shown, once in the bar and once in the menu, and none on a page outside the nav, in %s', (locale) => {
    for (const part of Object.values(header(frame(locale, '/docs'))))
      expect(controls(part).filter((c) => c.attr('aria-current') === 'page').map((c) => c.href)).toEqual([`/${locale}/docs`])
    expect(frame(locale, '/terms')).not.toContain('aria-current')
  })

  it.each(['/pricing', '/privacy', '/terms', '/docs'] as const)('keeps the reader on %s in the other language, by a plain link', (path) => {
    for (const part of Object.values(header(frame('en', path))))
      expect(controls(part).find((c) => c.name === STANDARD.en.lang[1])?.href).toBe(`/id${path}`)
  })

  it.each(LOCALES)('names its icons in a tooltip: the language alone, and GitHub, in %s', (locale) => {
    const tips = [...header(frame(locale)).bar.matchAll(/<span class="ef-header-tools__tip"[^>]*>([^<]*)<\/span>/g)].map((m) => m[1])
    expect(tips).toEqual([STANDARD[locale].lang[2], 'GitHub'])
  })

  it('starts the page with a skip link to the content', () => {
    for (const locale of LOCALES) {
      const [first] = controls(frame(locale))
      expect([first?.words, first?.href]).toEqual([STANDARD[locale].skip, '#main'])
    }
  })

  it('folds at 1080px, with the stylesheet of that fold loaded', () => {
    expect(frame('en')).toContain('data-fold="1080"')
    expect(readFileSync('src/components/RootDocument.tsx', 'utf8')).toContain("import '@efolusi/meridian/site-header-folds/1080.css'")
  })

  it('shows the logo with box, from the files of efolusi/efolusi brand/logos, light and dark', () => {
    const { bar } = header(frame('en'))
    expect(bar).toContain('class="logo-mark logo-box"')
    expect(bar).toContain('src="/brand/logos/trady-box-light.svg"')
    expect(bar).toContain('src="/brand/logos/trady-box-dark.svg"')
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
