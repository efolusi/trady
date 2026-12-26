import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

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
  const match = /<a[^>]*class="lang"[^>]*>(.*?)<\/a>/.exec(markup)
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

  // WCAG 2.5.3 (label in name): a person using voice control says what they see, "ID" or "EN".
  it.each([
    ['en', 'ID', 'Ganti ke Bahasa Indonesia'],
    ['id', 'EN', 'Switch to English'],
  ] as const)('on the %s page is named by its visible code, then what it does', (locale, code, sentence) => {
    const { open, inner } = langSwitch(frame(locale))
    expect(open).not.toContain('aria-label')
    expect(inner.replace(/<[^>]*>/g, '')).toBe(`${code}, ${sentence}`)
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
      expect(html).not.toMatch(/class="[^"]*\bpause\b|ef-marquee__pause|aria-pressed/)
    }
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
    ['en', 'Source on GitHub'],
    ['id', 'Kode sumber di GitHub'],
  ] as const)('is the icon alone, named and titled in the page language, in %s', (locale, name) => {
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
    for (const path of ['', '/pricing', '/compare', '/docs', '/download', '/privacy', '/terms']) {
      expect(footer, path || '/').toContain(`href="/${locale}${path}"`)
    }
  })
})
