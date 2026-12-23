import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { GET as llmsFullTxt } from '@/app/llms-full.txt/route'
import { GET as llmsTxt } from '@/app/llms.txt/route'
import { dictionaries, LOCALES, type Locale } from '@/lib/i18n'
import { LEGAL, PARTS } from '@/lib/legal'
import { webAnalytics as baseWebAnalyticsEn } from '@/lib/legal-base-en.js'
import { webAnalytics as baseWebAnalyticsId } from '@/lib/legal-base-id.js'

const BASE_IN_PART: Record<Locale, string[]> = { en: [baseWebAnalyticsEn], id: [baseWebAnalyticsId] }

/**
 * The site shows the product as it ships. A visitor never reads that something is a sample, an
 * example, a placeholder or planned, and never sees a price: what is not open yet says "Coming
 * soon" and nothing else.
 *
 * What is read: every string of the dictionary in both languages, every page rendered (its text,
 * its alt text, its labels and its title, not its JSON-LD), /llms.txt and /llms-full.txt. The legal pages are read as Trady's own
 * part: the base text around it is PT Efolusi Dunia Teknologi's, copied unchanged under its licence
 * and pinned by hash in legal.test.ts, and changes only in efolusi/efolusi. So is the base's Web
 * Analytics paragraph that the part places in its list as it is ("a sample of about 10 percent" is
 * Cloudflare's statistics, not a sample of the product).
 */
vi.mock('@efolusi/meridian/base.css', () => ({}))
vi.mock('next/navigation', () => ({ usePathname: () => '/en' }))
vi.mock('@/components/BrandMark', () => ({ BrandMark: () => null }))

/**
 * The words that say a thing is not real or not built, with their other forms: "Contohnya",
 * "sampel", "rencananya", "direncanakan", "perencanaan". Any case.
 */
export const NOT_READY = /\b(planned|sample[sd]?|samples|sampel\w*|contoh\w*|example[sd]?|placeholders?|\w*rencana\w*)\b/i

/** A price: a currency before or after an amount, or an amount by the month, the year or the user. */
export const PRICE =
  /[$€£]\s?\d|\d\s?[$€£]|\b(Rp|IDR|USD|EUR)\.?\s?\d|\d\s?(Rp|IDR|USD|EUR|rupiah|dollars?|euros?)\b|\d\s?(\/|per |a |sebulan|setahun)\s?(mo|month|year|user|bulan|tahun|pengguna)\b|\bper (bulan|tahun)\b/i

function strings(value: unknown, path = ''): Array<[string, string]> {
  if (typeof value === 'string') return [[path, value]]
  if (Array.isArray(value)) return value.flatMap((v, i) => strings(v, `${path}[${i}]`))
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([k, v]) => strings(v, path ? `${path}.${k}` : k))
  }
  return []
}

/** What a visitor reads on a rendered page: the text, and the alt, title, label and meta texts. */
function visible(html: string): string {
  const attrs = [...html.matchAll(/\s(?:alt|title|aria-label|content)="([^"]*)"/g)].map((m) => m[1])
  const text = html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ')
  return [text, ...attrs].join('\n').replaceAll('&#x27;', "'").replaceAll('&amp;', '&')
}

const PAGES = {
  '': { en: () => import('@/app/en/page'), id: () => import('@/app/id/page') },
  '/pricing': { en: () => import('@/app/en/pricing/page'), id: () => import('@/app/id/pricing/page') },
  '/compare': { en: () => import('@/app/en/compare/page'), id: () => import('@/app/id/compare/page') },
  '/docs': { en: () => import('@/app/en/docs/page'), id: () => import('@/app/id/docs/page') },
  '/download': { en: () => import('@/app/en/download/page'), id: () => import('@/app/id/download/page') },
} as const

async function rendered(path: keyof typeof PAGES, locale: Locale) {
  const page = await PAGES[path][locale]()
  const title = page.metadata.title
  const html = renderToStaticMarkup(<page.default />)
  return { html, title: typeof title === 'string' ? title : JSON.stringify(title) }
}

function expectReady(where: string, text: string) {
  expect(text, where).not.toMatch(NOT_READY)
  expect(text, where).not.toMatch(PRICE)
}

describe('words a visitor reads', () => {
  it.each(LOCALES)('the dictionary in %s says nothing is a sample or planned, and names no price', (locale) => {
    for (const [path, text] of strings(dictionaries[locale])) expectReady(`${locale} ${path}`, text)
  })

  it.each(LOCALES)('every page in %s, with its title and alt text, says it neither', async (locale) => {
    for (const path of Object.keys(PAGES) as Array<keyof typeof PAGES>) {
      const { html, title } = await rendered(path, locale)
      expectReady(`${locale} ${path || '/'}`, `${title}\n${visible(html)}`)
    }
  })

  it.each(LOCALES)('Trady’s own part of the legal pages in %s says it neither', (locale) => {
    for (const kind of ['terms', 'privacy'] as const) {
      for (const [path, text] of strings(PARTS[locale][kind])) {
        if (!BASE_IN_PART[locale].includes(text)) expectReady(`${locale} ${kind} ${path}`, text)
      }
      expectReady(`${locale} ${kind} title`, LEGAL[locale][kind].meta.title)
    }
  })

  it('/llms.txt and /llms-full.txt say it neither', async () => {
    expectReady('llms.txt', await llmsTxt().text())
    expectReady('llms-full.txt', await llmsFullTxt().text())
  })

  it('catches each word and each price it is meant to catch, and lets the rest through', () => {
    for (const bad of ['Planned', 'a Sample', 'Contoh', 'Contohnya', 'for example', 'placeholder', 'Direncanakan', 'samples', 'sampel', 'rencananya', 'perencanaan']) {
      expect(bad).toMatch(NOT_READY)
    }
    for (const price of ['$9', '$ 15', 'Rp 50.000', 'Rp50.000', 'IDR 100', '9 a month', '15 per user', '10/month', 'Rp 9 per bulan', '9 USD', '50.000 rupiah', '15 dollars', '9$', '9 €']) {
      expect(price).toMatch(PRICE)
    }
    for (const fine of ['Coming soon', 'Segera hadir', 'Demo', 'free and open source', 'needs no account', '52 second clip', 'AES-256-GCM']) {
      expect(fine).not.toMatch(NOT_READY)
      expect(fine).not.toMatch(PRICE)
    }
  })
})
