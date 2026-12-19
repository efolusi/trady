import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { dictionaries, LOCALES } from '@/lib/i18n'
import { ThemeCycle } from '../ThemeCycle'

/**
 * The theme switch has two jobs this file pins.
 *
 * It names itself in the language of the page: its label used to be English on
 * the Indonesian page. And the first render must not depend on the device: it
 * used to read `prefers-color-scheme` while rendering, so the server drew the
 * sun and a browser that prefers dark drew the moon, and React reported a
 * hydration mismatch (#418) on every visit from a dark device.
 */
afterEach(() => {
  vi.unstubAllGlobals()
})

describe('theme switch', () => {
  it.each(LOCALES)('is named in %s', (locale) => {
    const t = dictionaries[locale].theme
    const html = renderToStaticMarkup(<ThemeCycle labels={t} />)
    expect(html).toContain(`aria-label="${t.aria.replace('{theme}', t.light)}"`)
    expect(html).toContain(`title="${t.title.replace('{theme}', t.light)}"`)
  })

  it('speaks Indonesian on the Indonesian page', () => {
    const html = renderToStaticMarkup(<ThemeCycle labels={dictionaries.id.theme} />)
    expect(html).toContain('Tema warna: Terang. Ubah.')
    expect(html).not.toContain('Colour theme')
  })

  it('draws the same on a device that prefers dark as on one that does not', () => {
    const light = renderToStaticMarkup(<ThemeCycle labels={dictionaries.en.theme} />)
    vi.stubGlobal('window', { matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }) })
    const dark = renderToStaticMarkup(<ThemeCycle labels={dictionaries.en.theme} />)
    expect(dark).toBe(light)
  })
})
