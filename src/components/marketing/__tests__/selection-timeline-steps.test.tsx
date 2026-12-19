import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { dictionaries } from '@/lib/i18n'
import { SELECTED_MOMENTS } from '../episode-fixture'
import { SelectionTimeline } from '../SelectionTimeline'

/**
 * The blocks are a few pixels wide, so the finger-sized way to move between
 * them is a pair of step buttons. These pin that the buttons exist, are named
 * in the page's language, that the blocks are no longer pointer targets (the
 * band maps every tap by time instead), and that nothing the figure shows or
 * reads out is left in English on the Indonesian page. Sizes are measured in a
 * browser; see the PR.
 */
function render(locale: 'en' | 'id'): string {
  return renderToStaticMarkup(<SelectionTimeline copy={dictionaries[locale].timeline} />)
}

describe('selection timeline step buttons', () => {
  it.each(['en', 'id'] as const)('are labelled in %s', (locale) => {
    const html = render(locale)
    const t = dictionaries[locale].timeline
    expect(html).toContain(`aria-label="${t.previous}"`)
    expect(html).toContain(`aria-label="${t.next}"`)
  })

  it('come before the band, so they are reached before the blocks', () => {
    const html = render('en')
    expect(html.indexOf('mk-timeline__step')).toBeLessThan(html.indexOf('mk-timeline__band'))
  })

  it('are never disabled, which would drop focus to the page', () => {
    expect(render('en')).not.toMatch(/<button[^>]*mk-timeline__step[^>]*disabled=""/)
  })
})

describe('selection timeline words', () => {
  it('speaks Indonesian on the Indonesian page: the figure, the list and every moment', () => {
    const html = render('id')
    const t = dictionaries.id.timeline
    expect(html).toContain(t.label)
    expect(html).toContain('aria-label="8 momen dalam contoh ini')
    expect(html).toContain('Momen 1 dari 8.')
    expect(html).toContain('Kategori: Cerita.')
    expect(html).toContain('Skor 71 dari 99.')
    expect(html).toContain('16 menit rekaman, 8 momen terpilih')
    expect(html).not.toMatch(/Moment \d of|Category:|Scored |moments in this example/)
  })

  it('marks every moment title as English, on both pages, because the made-up recording is in English', () => {
    for (const locale of ['en', 'id'] as const) {
      const html = render(locale)
      // Each of the 8 titles shows up in the label of its block; the readout adds it only while one is active.
      const titles = [...html.matchAll(/<span lang="en">([^<]+)<\/span>/g)].map((m) => m[1])
      expect(titles, locale).toHaveLength(SELECTED_MOMENTS.length)
      expect(titles.map((t) => t?.replaceAll('&#x27;', "'")), locale).toEqual(SELECTED_MOMENTS.map((m) => m.title))
      // And the Indonesian words around a title are not inside the English span.
      expect(html).not.toMatch(/<span lang="en">[^<]*(Kategori|Mulai pada|Skor)/)
    }
  })

  it('says in English that the recording is made up, and what the numbers are', () => {
    const html = render('en')
    expect(html).toContain('made-up recording')
    expect(html).toContain('aria-label="8 moments in this example')
    expect(html).toContain('Moment 1 of 8.')
    expect(html).toContain('16 minutes in, 8 moments picked, 27 to 60 seconds each')
  })
})
