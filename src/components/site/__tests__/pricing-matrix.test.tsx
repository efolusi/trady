import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { ROWS } from '@/content/catalog'
import { PRICING } from '@/content/pricing'
import { dictionaries, LOCALES, type Locale } from '@/lib/i18n'

/**
 * The plan matrix of the pricing page, from Meridian's FeatureMatrix: both plans across, every catalog cell down,
 * grouped by its part of the product, each cell said in words. Under 40rem of its own width the matrix shows one
 * plan at a time, switched by native radio buttons that Meridian's stylesheet reads (no JavaScript); a unit test has
 * no layout, so it holds the markup and the installed rule, and the browser walk holds what a phone shows.
 */
vi.mock('next/navigation', () => ({ usePathname: () => '/en' }))

const { PricingPage } = await import('../PricingPage')

const WORDS: Record<Locale, { yes: string; no: string }> = {
  en: { yes: 'Included', no: 'Not included' },
  id: { yes: 'Termasuk', no: 'Tidak termasuk' },
}

const decode = (s: string) => s.replace(/<[^>]+>/g, '').replaceAll('&amp;', '&').replaceAll('&#x27;', "'").trim()

function matrix(locale: Locale): string {
  const html = renderToStaticMarkup(<PricingPage locale={locale} />)
  const start = html.indexOf('data-slot="feature-matrix"')
  expect(start, 'no FeatureMatrix on the pricing page').toBeGreaterThan(-1)
  return html.slice(start, html.indexOf('</table>', start))
}

/** The cells of the row whose header is `name`, as their words. */
function row(html: string, name: string): string[] {
  const rows = [...html.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((m) => m[1] ?? '')
  const found = rows.find((r) => decode(/<th scope="row">([\s\S]*?)<\/th>/.exec(r)?.[1] ?? '') === name)
  expect(found, `no row ${name}`).toBeDefined()
  return [...(found ?? '').matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => decode(m[1] ?? ''))
}

describe('the plan matrix on the pricing page', () => {
  it.each(LOCALES)('has both plans as column headers and every catalog cell as a row, in %s', (locale) => {
    const html = matrix(locale)
    const p = PRICING[locale]
    expect(html).toContain(`<caption class="ef-matrix__sr">${p.matrixTitle}</caption>`)
    const plans = [...html.matchAll(/<th scope="col" data-plan="\d"><span class="ef-matrix__name">([^<]*)<\/span>/g)].map((m) => m[1])
    expect(plans).toEqual([p.cli, p.paid])
    const names = [...html.matchAll(/<th scope="row"><span class="ef-matrix__name">([^<]*)<\/span>/g)].map((m) => decode(m[1] ?? ''))
    expect(names).toEqual(ROWS.flatMap((r) => r.cells.map((c) => (locale === 'id' ? c.id : c.en))))
    const groups = [...html.matchAll(/<th scope="rowgroup"[^>]*><span class="ef-matrix__group">([^<]*)<\/span>/g)].map((m) => decode(m[1] ?? ''))
    expect(groups).toEqual(ROWS.map((r) => (locale === 'id' ? r.id : r.en)))
  })

  it.each(LOCALES)('says each cell in words: the command line has what ships, the paid plan gets no tick while it does not exist, in %s', (locale) => {
    const html = matrix(locale)
    const { yes, no } = WORDS[locale]
    const soon = dictionaries[locale].status.soon
    const L = locale === 'id'
    expect(row(html, L ? 'Komputer Anda' : 'Your computer')).toEqual([yes, soon])
    expect(row(html, L ? 'Momen bernilai' : 'Scored moments')).toEqual([yes, soon])
    expect(row(html, L ? 'Aplikasi Mac, iPhone, dan iPad' : 'Mac, iPhone and iPad apps')).toEqual([no, soon])
    expect(row(html, L ? 'Render di komputer kami' : 'Rendering on our computers')).toEqual([no, soon])
    expect(row(html, L ? 'Server MCP lokal' : 'A local MCP server')).toEqual([yes, soon])
    expect(row(html, L ? 'File JSON di samping tiap klip' : 'A JSON file beside each clip')).toEqual([yes, soon])
    expect(row(html, L ? 'Vertikal 9:16 yang mengikuti pembicara' : 'Vertical 9:16 that follows the speaker')).toEqual([soon, soon])
    expect(row(html, L ? 'Tautan dari YouTube' : 'A link from YouTube')).toEqual([yes, soon])
    // Under the paid plan: no tick and no badge in any row, only the words a screen reader hears.
    const paid = [...html.matchAll(/<td data-plan="1"[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1] ?? '')
    expect(paid.length).toBe(ROWS.flatMap((r) => r.cells).length)
    expect(new Set(paid)).toEqual(new Set([`<span class="visually-hidden">${soon}</span>`]))
  })

  it.each(LOCALES)('says Coming soon once on the paid plan card, at its heading, with no price and no link, in %s', (locale) => {
    const html = renderToStaticMarkup(<PricingPage locale={locale} />)
    const card = /<div class="card plan plan-paid">([\s\S]*?)<\/ul>\s*<\/div>/.exec(html)?.[0] ?? ''
    expect(card.length).toBeGreaterThan(0)
    const soon = dictionaries[locale].status.soon
    expect(decode(card).split(soon).length - 1).toBe(1)
    expect(/<div class="card-head">[\s\S]*?<\/div>/.exec(card)?.[0]).toContain(soon)
    expect(decode(card)).toContain(PRICING[locale].noPrice)
    expect(card).not.toContain('<a ')
  })

  it.each(LOCALES)('on a phone shows one plan at a time, with a radio per plan and the first checked, in %s', (locale) => {
    const html = matrix(locale)
    const p = PRICING[locale]
    const radios = [...html.matchAll(/<input[^>]*type="radio"[^>]*>/g)].map((m) => m[0])
    expect(radios).toHaveLength(2)
    expect(radios.filter((r) => r.includes('checked'))).toEqual([radios[0]])
    expect(new Set(radios.map((r) => /name="([^"]*)"/.exec(r)?.[1])).size).toBe(1)
    expect(decode(/<fieldset[^>]*role="radiogroup"[\s\S]*?<\/fieldset>/.exec(html)?.[0] ?? '')).toBe(
      `${locale === 'id' ? 'Tampilkan paket' : 'Show plan'}${p.cli}${p.paid}`,
    )
    // Every plan cell carries its plan's place, which the stylesheet hides unless that radio is checked.
    const cells = [...html.matchAll(/<td data-plan="(\d)"/g)].map((m) => m[1])
    expect(cells.length).toBe(2 * ROWS.flatMap((r) => r.cells).length)
    expect(new Set(cells)).toEqual(new Set(['0', '1']))
  })

  it('takes the narrow layout from the installed Meridian stylesheet, which the page imports', () => {
    const css = readFileSync(join(process.cwd(), 'node_modules/@efolusi/meridian/marketing/FeatureMatrix.css'), 'utf8')
    const narrow = css.slice(css.indexOf('@container ef-matrix (max-width:40rem)'))
    expect(narrow.length).toBeGreaterThan(0)
    for (const i of ['0', '1']) {
      expect(narrow).toContain(`input[value="${i}"]:checked) .ef-matrix__table [data-plan]:not([data-plan="${i}"]){display:none}`)
    }
    const page = readFileSync(join(process.cwd(), 'src/components/site/PricingPage.tsx'), 'utf8')
    expect(page).toContain("import '@efolusi/meridian/marketing/FeatureMatrix.css'")
  })

  it.each(LOCALES)('can be reached by keyboard: native radios, none taken out of the tab order, in %s', (locale) => {
    const html = matrix(locale)
    for (const radio of html.matchAll(/<input[^>]*>/g)) {
      expect(radio[0]).toContain('type="radio"')
      expect(radio[0]).not.toMatch(/disabled|tabindex="-1"|aria-hidden/)
    }
    // Each radio sits in the label that names it, so its name is the plan.
    expect(html.match(/<label class="ef-matrix__chip"><input/g)).toHaveLength(2)
    expect(html).not.toMatch(/tabindex="-1"/)
  })
})

describe('the gaps between the sections of the pricing page', () => {
  it.each(LOCALES)('give the plans and the matrix one section gap, not the padding of both, in %s', (locale) => {
    const html = renderToStaticMarkup(<PricingPage locale={locale} />)
    // Two sections on the page background, one after the other: each pads 128px, which doubles the gap.
    const sections = [...html.matchAll(/<section(?: class="([^"]*)")?/g)].map((m) => m[1] ?? '')
    const plans = sections.indexOf('plans-sec')
    expect(plans, 'no plans section').toBeGreaterThan(-1)
    expect(sections[plans + 1]).toBe('matrix-sec')
    const base = readFileSync(join(process.cwd(), 'src/app/styles/base.css'), 'utf8')
    expect(base).toMatch(/^\.plans-sec\+\.matrix-sec\{padding-top:0\}$/m)
    // The matrix still pads below it, so the FAQ band keeps the gap every band edge has.
    expect(base).toMatch(/^main>section\{padding-block:var\(--sec\)\}$/m)
  })
})
