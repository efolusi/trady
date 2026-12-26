import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { GET as llmsFullTxt } from '@/app/llms-full.txt/route'
import { GET as llmsTxt } from '@/app/llms.txt/route'
import { ROWS } from '@/content/catalog'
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

/**
 * Indonesian words the site does not use: the audience says file, folder, browser, backup, restore, offline, database,
 * plugin, invoice, email, podcast and error, and "ubah" for edit. One word per thing. "Pemberitahuan" stays for a notice.
 */
export const WORD_FAULT =
  /\b(berkas\w*|map|peramban|penjelajah|luring|pemakai|peladen|basis data|pangkalan data|pengaya|cadangan\w*|bekap|pulihkan|dipulihkan|memulihkan|faktur|surel|imel|\w*(?:s|ny)unting\w*|frasa sandi|siniar\w*|galat\w*|baris perintah)\b/i

/**
 * A claim that Trady takes a live stream. v1.0.0 takes a recording file; a live source is coming soon. So a stream is
 * "a recorded stream" ("rekaman siaran"), and a stream or "siaran langsung" appears only in a sentence that says it
 * comes later, or in a catalog cell marked Coming soon.
 */
export const LIVE_STREAM = /\blive[- ]?stream|(?<!recorded )\bstreams?\b(?! recording)|siaran langsung|(?<!rekaman )\bsiaran\b/i
export const LATER = /coming soon|come next|segera hadir|menyusul/i

/** The words of the catalog cells marked Coming soon, as the page shows them (code marks dropped). */
const SOON_CELLS = ROWS.flatMap((row) => row.cells.filter((cell) => cell.s === 'soon'))
  .flatMap((cell) => [cell.en, cell.id, cell.den, cell.did])
  .map((text) => text.replaceAll('`', ''))

/** Each sentence of `text` that says Trady takes a stream today. */
function liveClaims(text: string): string[] {
  let rest = text
  for (const cell of SOON_CELLS) rest = rest.replaceAll(cell, ' ')
  return rest.split(/(?<=[.!?])\s+|\n+/).filter((sentence) => LIVE_STREAM.test(sentence) && !LATER.test(sentence))
}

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

// Legal text changes only with an explicit yes, so its older "baris perintah" is not held to the word list yet.
const LEGAL_WAIT = /baris perintah/gi

function expectReady(where: string, text: string, locale?: Locale, legal = false) {
  if (legal) text = text.replace(LEGAL_WAIT, '')
  expect(text, where).not.toMatch(NOT_READY)
  expect(text, where).not.toMatch(PRICE)
  expect(liveClaims(text), where).toEqual([])
  if (locale === 'id') expect(text, where).not.toMatch(WORD_FAULT)
}

describe('words a visitor reads', () => {
  it.each(LOCALES)('the dictionary in %s says nothing is a sample or planned, and names no price', (locale) => {
    for (const [path, text] of strings(dictionaries[locale])) expectReady(`${locale} ${path}`, text, locale)
  })

  it.each(LOCALES)('every page in %s, with its title and alt text, says it neither', async (locale) => {
    for (const path of Object.keys(PAGES) as Array<keyof typeof PAGES>) {
      const { html, title } = await rendered(path, locale)
      expectReady(`${locale} ${path || '/'}`, `${title}\n${visible(html)}`, locale)
    }
  })

  it.each(LOCALES)('Trady’s own part of the legal pages in %s says it neither', (locale) => {
    for (const kind of ['terms', 'privacy'] as const) {
      for (const [path, text] of strings(PARTS[locale][kind])) {
        if (!BASE_IN_PART[locale].includes(text)) expectReady(`${locale} ${kind} ${path}`, text, locale, true)
      }
      expectReady(`${locale} ${kind} title`, LEGAL[locale][kind].meta.title, locale, true)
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

  it('catches a live stream claimed for today, and lets a recorded stream or one that comes later through', () => {
    for (const claim of [
      'Give Trady a talk, a podcast or a stream, on your own computer.',
      'Berikan ceramah, podcast, atau siaran langsung ke Trady.',
      'Trady clips your live stream.',
      'Trady memotong siaran Anda.',
    ]) {
      expect(liveClaims(claim), claim).toEqual([claim])
    }
    for (const fine of [
      'Give Trady a talk, a podcast or a recorded stream, on your own computer.',
      'Berikan ceramah, podcast, atau rekaman siaran ke Trady.',
      'Trady cuts a stream recording.',
      'Links from YouTube and TikTok, streams and meetings come next.',
      'Siaran langsung segera hadir.',
      'Streams, meetings, screen and camera',
      'Siaran, rapat, layar, dan kamera',
      'upstream and downstream',
    ]) {
      expect(liveClaims(fine), fine).toEqual([])
    }
  })

  it('catches each Indonesian word the site does not use, and lets the right one and a notice through', () => {
    for (const fault of ['berkas', 'Berkasnya', 'map pilihan', 'peramban', 'luring', 'basis data', 'pengaya', 'cadangan', 'pulihkan', 'faktur', 'surel', 'menyunting', 'frasa sandi', 'pemakai', 'siniar', 'galat', 'Galat 404', 'galatnya', 'baris perintah', 'Program baris perintah']) {
      expect(fault).toMatch(WORD_FAULT)
    }
    for (const fine of ['file', 'filenya', 'folder', 'browser', 'backup', 'restore', 'offline', 'database', 'plugin', 'invoice', 'email', 'ubah', 'passphrase', 'Pemberitahuan privasi', 'pengguna', 'mapan', 'peta', 'podcast', 'error', 'kode error', 'kesalahan']) {
      expect(fine).not.toMatch(WORD_FAULT)
    }
  })
})

/**
 * A product name in prose starts with a capital. Lower case stays where it is the code form: a command, a host, an
 * address, a path, a file name. A name inside a host, address or path is let through by what stands around it.
 */
const LOWER_NAME = /(?<![\w./@~-])(trady|kongkow|efolusi)(?![\w-]|\.(?:com|efolusi))/g
const COMMAND = /\btrady (?:source|transcript|moment|clip|style|engine|model|agent|schema|doctor|status)\b/g

/** The page without its code: code spans, terminals, tool calls and the strip of commands. */
function prose(html: string): string {
  return visible(html.replace(/<(code|pre)\b[\s\S]*?<\/\1>|<span class="(?:ef-toolcall__label|ef-marquee__item)">[\s\S]*?<\/span>|<ul class="ef-marquee__list"[^>]*>[\s\S]*?<\/ul>/g, ' '))
}

// A code span and a link's target are not read as prose.
const lowerNames = (text: string) => text.replace(/`[^`]*`|\]\([^)]*\)/g, ' ').replace(COMMAND, ' ').match(LOWER_NAME) ?? []

describe('product names a visitor reads', () => {
  it.each(LOCALES)('start with a capital in the dictionary and in Trady’s own legal text, in %s', (locale) => {
    for (const [path, text] of [...strings(dictionaries[locale]), ...strings(PARTS[locale])]) {
      // A section id is the anchor in the address, not text.
      if (!path.endsWith('.id')) expect(lowerNames(text), `${locale} ${path}: ${text}`).toEqual([])
    }
  })

  it.each(LOCALES)('start with a capital on every page, with its title, alt texts and pictures, in %s', async (locale) => {
    for (const path of Object.keys(PAGES) as Array<keyof typeof PAGES>) {
      const { html, title } = await rendered(path, locale)
      // The download picture names the one file the archive becomes: the program's file name, on its chip and in its title.
      const page = path === '/download' ? html.replace(/>trady<\/text>/g, '></text>').replace(/(file|menjadi satu file): trady\./g, '$1.') : html
      expect(lowerNames(`${title}\n${prose(page)}`), `${locale} ${path || '/'}`).toEqual([])
    }
  })
})
