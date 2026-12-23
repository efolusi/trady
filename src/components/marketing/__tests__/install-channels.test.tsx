import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { GET as llms } from '@/app/llms.txt/route'
import { dictionaries, LOCALES, type Locale } from '@/lib/i18n'
import { LandingPage } from '../LandingPage'
import { PricingPage } from '../PricingPage'

vi.mock('@efolusi/meridian/base.css', () => ({}))
vi.mock('next/navigation', () => ({ usePathname: () => '/en' }))
vi.mock('@/components/marketing/ThemeCycle', () => ({ ThemeCycle: () => null }))
vi.mock('@/components/BrandMark', () => ({ BrandMark: () => null }))

/**
 * Every way to install that ships, held to the literal lines of the command line's README.
 * A channel that drops off a page, or a command typed differently, fails here.
 */
const HOMEBREW = 'brew install sgnd/tap/trady'
const SCOOP = ['scoop bucket add sgnd https://github.com/sgnd/scoop-bucket', 'scoop install sgnd/trady']
const SCRIPT = 'https://raw.githubusercontent.com/sgnd/trady/main/install.sh'

/** What a visitor reads and copies: the markup without its tags. */
const textOf = (html: string) => html.replace(/<[^>]*>/g, '').replaceAll('&#x27;', "'")

const home = (locale: Locale) => renderToStaticMarkup(<LandingPage t={dictionaries[locale]} locale={locale} />)
const pricing = (locale: Locale) => renderToStaticMarkup(<PricingPage t={dictionaries[locale]} locale={locale} />)

describe.each(LOCALES)('the install channels in %s', (locale) => {
  it('are on the home page: Homebrew, Scoop, the install script and the archives', () => {
    const html = home(locale)
    const text = textOf(html)
    for (const line of [HOMEBREW, ...SCOOP, SCRIPT]) expect(text).toContain(line)
    expect(text).toContain('trady_windows_amd64.zip')
    expect(html).toContain('href="https://github.com/sgnd/trady/releases"')
  })

  it('give the Windows commands for what else it needs', () => {
    const text = textOf(home(locale))
    expect(text).toContain('winget install Gyan.FFmpeg')
    expect(text).toContain('whisper-bin-x64.zip')
  })

  it('are named on the pricing card of the command line', () => {
    const card = pricing(locale).split('</article>')[0] as string
    const archives = { en: 'a release archive', id: 'arsip rilis' }[locale]
    const script = { en: 'the install script', id: 'skrip pemasangan' }[locale]
    for (const name of ['Homebrew', 'Scoop', script, archives]) expect(textOf(card)).toContain(name)
  })
})

describe('/llms.txt', () => {
  it('names the same channels and no longer promises a Homebrew formula', async () => {
    const text = await llms().text()
    for (const line of [HOMEBREW, ...SCOOP, SCRIPT, 'https://github.com/sgnd/trady/releases']) {
      expect(text).toContain(line)
    }
    expect(text).not.toMatch(/Homebrew\s+formula that brings/)
  })
})
