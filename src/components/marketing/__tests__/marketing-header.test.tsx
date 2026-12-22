import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { dictionaries } from '@/lib/i18n'
import { MarketingHeader } from '../MarketingHeader'

/**
 * The language switch has to leave the page the hard way.
 *
 * `<html lang>` is set once, in the root layout, from a request header. A
 * client-side navigation does not re-render that layout, so switching language
 * through next/link swapped the copy to Indonesian while the document still
 * declared lang="en" — the same bug this branch fixes, surviving one click. A
 * plain anchor forces a full document load, so the server sets the attribute
 * again.
 */
vi.mock('../ThemeCycle', () => ({ ThemeCycle: () => null }))
vi.mock('@/components/BrandMark', () => ({ BrandMark: () => null }))

function langSwitch(locale: 'en' | 'id'): string {
  const markup = renderToStaticMarkup(<MarketingHeader t={dictionaries[locale]} locale={locale} />)
  const match = /<a[^>]*class="mk-header__lang"[^>]*>/.exec(markup)
  expect(match, 'no language switch in the header').not.toBeNull()
  return match?.[0] ?? ''
}

describe('marketing header language switch', () => {
  it('points at the other language and declares it', () => {
    expect(langSwitch('en')).toContain('href="/id"')
    // React spells the prop back out as written; HTML attribute names are
    // case-insensitive, so the browser reads it as hreflang either way.
    expect(langSwitch('en')).toContain('hrefLang="id"')
    expect(langSwitch('id')).toContain('href="/en"')
    expect(langSwitch('id')).toContain('hrefLang="en"')
  })

  it.each(['/pricing', '/privacy', '/terms'] as const)('keeps the reader on %s in the other language', (path) => {
    const markup = renderToStaticMarkup(<MarketingHeader t={dictionaries.en} locale="en" path={path} />)
    expect(/<a[^>]*class="mk-header__lang"[^>]*>/.exec(markup)?.[0]).toContain(`href="/id${path}"`)
  })

  // WCAG 2.5.3 (label in name): a person using voice control says what they see, "ID" or "EN".
  // An aria-label of "Ganti ke Bahasa Indonesia" replaced the visible text, so the link had no
  // name that held "ID". The name is the visible code first, then the sentence for a screen reader.
  it.each([
    ['en', 'ID', 'Ganti ke Bahasa Indonesia'],
    ['id', 'EN', 'Switch to English'],
  ] as const)('on the %s page is named by its visible code, then what it does', (locale, code, sentence) => {
    const markup = renderToStaticMarkup(<MarketingHeader t={dictionaries[locale]} locale={locale} />)
    const link = /<a[^>]*class="mk-header__lang"[^>]*>(.*?)<\/a>/.exec(markup)
    expect(link, 'no language switch in the header').not.toBeNull()
    const [open, inner] = [link?.[0] ?? '', link?.[1] ?? '']
    // No aria-label: it would replace the text below as the name.
    expect(open).not.toContain('aria-label')
    const name = inner.replace(/<[^>]*>/g, '')
    expect(name).toBe(`${code}, ${sentence}`)
    // The sentence is hidden from sight only; the code is what shows.
    expect(inner).toMatch(new RegExp(`^${code}<span class="sr-only">, ${sentence}</span>$`))
  })

  it('is a plain anchor, so the document reloads and re-declares its language', () => {
    // next/link renders an <a> too, but with its own router props; what this
    // pins is that the element carries no client-router attributes at all.
    expect(langSwitch('id')).not.toContain('data-prefetch')
  })
})
