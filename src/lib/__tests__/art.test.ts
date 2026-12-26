import { describe, expect, it } from 'vitest'

import { ROWS } from '@/content/catalog'
import { ART } from '../art'

/**
 * The pictures say Coming soon only for what is coming soon. A label such as "9:16 · Coming soon" names a subject
 * before the dot; every word of it must be in a catalog cell that is coming soon, and the subject must not also fit a
 * cell that is available now (as "9:16" fit the vertical clips v1.1.0 ships). A bare "Coming soon" names its part by
 * the drawing beside it and is not read here.
 */
const SOON = { en: 'Coming soon', id: 'Segera hadir' } as const
type Lang = keyof typeof SOON

const cellText = (lang: Lang, s: 'today' | 'soon') =>
  ROWS.flatMap((r) => r.cells)
    .filter((c) => c.s === s)
    .map((c) => (lang === 'id' ? `${c.id} ${c.did}` : `${c.en} ${c.den}`).toLowerCase())

const fits = (subject: string, text: string) => subject.toLowerCase().split(/\s+/).every((word) => text.includes(word))

function soonSubjects(lang: Lang): string[] {
  const labels = Object.entries(ART)
    .filter(([key]) => key.endsWith(`-${lang}`))
    .flatMap(([, svg]) => [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1] ?? ''))
  return labels.filter((label) => label.endsWith(` · ${SOON[lang]}`)).map((label) => label.slice(0, -` · ${SOON[lang]}`.length))
}

describe('the pictures', () => {
  it.each(['en', 'id'] as const)('label as Coming soon only what the catalog has coming soon, in %s', (lang) => {
    const subjects = soonSubjects(lang)
    expect(subjects.length).toBeGreaterThan(0)
    for (const subject of subjects) {
      expect(cellText(lang, 'soon').some((text) => fits(subject, text)), `${lang}: ${subject}`).toBe(true)
      expect(cellText(lang, 'today').some((text) => fits(subject, text)), `${lang}: ${subject} is available now`).toBe(false)
    }
  })

  it('would catch the old label: 9:16 alone fits the vertical clips available now', () => {
    expect(cellText('en', 'today').some((text) => fits('9:16', text))).toBe(true)
    expect(cellText('id', 'today').some((text) => fits('9:16', text))).toBe(true)
  })
})
