import { languageCookie } from '@efolusi/meridian/lang'
import { THEME_STORAGE_KEY, writeThemeCookie } from '@efolusi/meridian/theme'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { LICENSE_NAME, STORE_CIPHER } from '../cli-facts'
import { LOCALES } from '../i18n'
import { LEGAL, PARTS } from '../legal'
import { webAnalytics as baseWebAnalyticsEn } from '../legal-base-en.js'
import { webAnalytics as baseWebAnalyticsId } from '../legal-base-id.js'
import { legalLinks } from '../legal-inline.js'

/**
 * The terms and the privacy notice: the base text of PT Efolusi Dunia Teknologi, copied unchanged,
 * and Trady's own part. The base says how a product site takes it (docs/legal-base.md of
 * efolusi/efolusi): copy four files at one commit with a header, write a part per language, and test
 * that both languages have the same section ids and the same facts.
 */

const BASE_COMMIT = '36a5e1210f00e1951cd7ae3181dc38491539212c'

/**
 * SHA-256 of each file as efolusi/efolusi has it at BASE_COMMIT, without our header. Taken from the
 * files fetched from that commit, not from the copies here, so a copy that was edited or reformatted
 * fails. A new base commit changes these together with BASE_COMMIT.
 */
const BASE_SHA256: Record<string, string> = {
  'legal-base-en.js': 'b9a2fc988d360612fd38016d72a311527740893c969548fbc3b1e319e40f4155',
  'legal-base-id.js': '4c1974dad13f95bf1024a9c1535152831ae5cdbc67ad8c086680952cf2d824d6',
  'legal-compose.js': '2ba0085d8ab918555c37c781f7d9f71135dd963a508d1b509e69688121f53596',
  'legal-inline.js': 'a03aba067fe9df78873d2e5d7513aa3454235ed44658cc420bc71068d92a5deb',
}
const COPIES = Object.keys(BASE_SHA256)
const HEADER_LINES = 7

describe('the copies of the base text', () => {
  it.each(COPIES)('%s starts with the licence header naming the commit it was copied from', (file) => {
    const head = readFileSync(`src/lib/${file}`, 'utf8').split('\n').slice(0, HEADER_LINES).join('\n')
    expect(head).toContain('SPDX-License-Identifier: LicenseRef-Efolusi-Reference-License')
    expect(head).toContain(`Copied from efolusi/efolusi at ${BASE_COMMIT}. Copyright (c) 2026 PT Efolusi Dunia Teknologi.`)
    expect(head).toContain(`https://github.com/efolusi/efolusi/blob/${BASE_COMMIT}/LICENSE`)
    expect(head).toContain('it may not be used for another product, site or service.')
  })

  it.each(COPIES)('%s is the file of that commit, unchanged, under the header', (file) => {
    const body = readFileSync(`src/lib/${file}`, 'utf8').split('\n').slice(HEADER_LINES).join('\n')
    expect(createHash('sha256').update(body).digest('hex')).toBe(BASE_SHA256[file])
  })

  it('the README names every copy, the licence that covers it, and where a change is made', () => {
    const readme = readFileSync('README.md', 'utf8').replace(/\s+/g, ' ')
    for (const file of COPIES) expect(readme).toContain(`\`src/lib/${file}\``)
    expect(readme).toContain(
      'are copied from efolusi/efolusi and stay under the Efolusi Reference License of that repository. They may stay, unchanged, in this repository and its forks, and may not be used for another product, site or service.',
    )
    expect(readme).toContain('A change to these four files is made in efolusi/efolusi')
  })
})

/** Every string in a value, markup included. */
function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value]
  if (Array.isArray(value)) return value.flatMap(strings)
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings)
  return []
}

const partText = (lang: 'en' | 'id', kind: 'terms' | 'privacy') => strings(PARTS[lang][kind]).join('\n')

/** The `code spans` of a text: file names, variables and storage keys, which no translation changes. */
const codeSpans = (text: string) => [...text.matchAll(/`([^`]+)`/g)].map((m) => m[1]).sort()

describe.each(['terms', 'privacy'] as const)('the %s in both languages', (kind) => {
  it('have the same section ids, in the same order', () => {
    expect(LEGAL.id[kind].sections.map((s) => s.id)).toEqual(LEGAL.en[kind].sections.map((s) => s.id))
  })

  it('link to the same places', () => {
    expect(legalLinks(LEGAL.id[kind], 'en')).toEqual(legalLinks(LEGAL.en[kind], 'en'))
  })

  it("name the same files, variables and keys in Trady's part", () => {
    expect(codeSpans(partText('id', kind))).toEqual(codeSpans(partText('en', kind)))
  })

  it('add two sections of their own, Trady and the website, between the base sections', () => {
    const ids = LEGAL.en[kind].sections.map((s) => s.id)
    expect(PARTS.en[kind].sections.map((s) => s.id)).toEqual(['trady', 'site'])
    expect(ids.indexOf('trady')).toBeGreaterThan(ids.indexOf('device'))
    expect(ids.indexOf('site')).toBeLessThan(ids.indexOf('contact'))
  })

  it('every link inside the page points at a section the page has', () => {
    for (const lang of LOCALES) {
      const ids = new Set(LEGAL[lang][kind].sections.map((s) => s.id))
      const anchors = legalLinks(LEGAL[lang][kind], lang).filter((href) => href.startsWith('#'))
      expect(anchors.length).toBeGreaterThan(0)
      for (const href of anchors) expect(ids, href).toContain(href.slice(1))
    }
  })
})

// The sentences approved on 2026-12-27 for the moment signals, the chat file and links, as approved.
const APPROVED = {
  en: {
    picked: 'Trady picks moments with simple rules on the words of the transcript and, if you ask, on loud peaks in the sound, spikes in a chat file you give it and scene changes in the picture. A speech model can mishear words. Check a clip and its captions before you publish it (see [Output and advice](#output)).',
    chat: 'A chat file you give Trady is read on your computer. Only the number of messages per second is used, with no name and no message text. A moment keeps a score from it, not the messages; the score is also written in the JSON file Trady saves beside each clip.',
    network: 'Trady has no network code. It gives ffmpeg and whisper.cpp only files on your computer, and it sends nothing to us or to an AI service. If you turn links on, the yt-dlp you installed fetches a video from the site you link to; that site then receives the link and your IP address, as it would from your browser, and nothing goes to us. So we receive no recording, transcript, clip or usage data from Trady, and we hold no personal data from it.',
    programs: 'To make transcripts and clips, Trady runs programs that others made: ffmpeg, which reads and cuts the recording, and whisper.cpp, which turns speech into text with a speech model; if you turn links on, also yt-dlp, which fetches a video from a link. You install these programs and download the model yourself; Trady installs nothing. Each comes under its own licence, as [Open-source licences](#licences) says.',
    rights: 'What you record, and the transcripts, moments and clips Trady makes from it, stay yours (see [Your content](#content)). You are responsible for having the right to record and use what you put into Trady, to download a video you fetch by a link under that site\'s terms, and to publish the clips you make from it.',
  },
  id: {
    picked: 'Trady memilih momen dengan aturan sederhana pada kata-kata dalam transkrip dan, jika Anda minta, pada puncak suara keras, lonjakan dalam file chat yang Anda berikan, dan pergantian adegan dalam gambar. Model ucapan bisa salah mendengar kata. Periksa klip beserta caption sebelum Anda menerbitkannya (lihat [Hasil produk dan nasihat](#output)).',
    chat: 'File chat yang Anda berikan ke Trady dibaca di komputer Anda. Hanya jumlah pesan per detik yang dipakai, tanpa nama dan tanpa isi pesan. Sebuah momen menyimpan skor darinya, bukan pesannya; skor itu juga ditulis di file JSON yang disimpan Trady di samping setiap klip.',
    network: 'Trady tidak memiliki kode jaringan. Trady hanya memberikan file di komputer Anda kepada ffmpeg dan whisper.cpp, dan tidak mengirim apa pun kepada kami atau ke layanan AI. Jika Anda menyalakan tautan, yt-dlp yang Anda pasang mengambil video dari situs yang Anda tautkan; situs itu lalu menerima tautan dan alamat IP Anda, sama seperti dari browser Anda, dan tidak ada yang dikirim kepada kami. Jadi kami tidak menerima rekaman, transkrip, klip, atau data pemakaian apa pun dari Trady, dan kami tidak memegang data pribadi apa pun darinya.',
    programs: 'Untuk membuat transkrip dan klip, Trady menjalankan program buatan pihak lain: ffmpeg, yang membaca dan memotong rekaman, dan whisper.cpp, yang mengubah ucapan menjadi teks dengan model ucapan; jika Anda menyalakan tautan, juga yt-dlp, yang mengambil video dari tautan. Anda sendiri yang memasang program itu dan mengunduh modelnya; Trady tidak memasang apa pun. Masing-masing berada di bawah lisensinya sendiri, seperti yang dijelaskan di bagian [Lisensi open source](#licences).',
    rights: 'Rekaman Anda, serta transkrip, momen, dan klip yang dibuat Trady darinya, tetap milik Anda (lihat [Konten Anda](#content)). Anda bertanggung jawab untuk memiliki hak merekam dan memakai apa yang Anda masukkan ke Trady, hak mengunduh video yang Anda ambil lewat tautan sesuai ketentuan situs itu, serta hak menerbitkan klip yang Anda buat darinya.',
  },
}

describe.each(LOCALES)('the approved sentences (%s)', (lang) => {
  const blocks = (kind: 'terms' | 'privacy') => PARTS[lang][kind].sections.find((s) => s.id === 'trady')?.blocks as string[]

  it('says in the terms how moments are picked', () => {
    expect(blocks('terms')).toContain(APPROVED[lang].picked)
  })

  it('says in the privacy notice what leaves the computer with links on', () => {
    expect(blocks('privacy')).toContain(APPROVED[lang].network)
  })

  it('says in the terms which programs Trady runs, yt-dlp only with links on', () => {
    expect(blocks('terms')).toContain(APPROVED[lang].programs)
  })

  it('says in the terms that downloading a video by a link needs the right to', () => {
    expect(blocks('terms')).toContain(APPROVED[lang].rights)
  })

  it('says in the privacy notice what is read from a chat file, after the network line', () => {
    const privacy = blocks('privacy')
    const network = privacy.indexOf(APPROVED[lang].network)
    expect(network).toBeGreaterThanOrEqual(0)
    expect(privacy[network + 1]).toBe(APPROVED[lang].chat)
  })
})

describe.each(LOCALES)("Trady's part (%s)", (lang) => {
  it('says the command line runs on the computer and points at the base section for that', () => {
    expect(partText(lang, 'terms')).toContain('](#device)')
    expect(partText(lang, 'privacy')).toContain('](#device)')
  })

  it('names who holds the command line and who holds the site', () => {
    const terms = partText(lang, 'terms')
    expect(terms).toContain('Sugeng Agung Suganda')
    expect(terms).toContain('PT Efolusi Dunia Teknologi')
  })

  it('names the licence of the command line and the licence of this site, each with its repository', () => {
    const terms = partText(lang, 'terms')
    expect(terms).toContain('[github.com/sgnd/trady](https://github.com/sgnd/trady)')
    expect(terms).toContain(`(${LICENSE_NAME})`)
    expect(terms).toContain('[github.com/efolusi/trady](https://github.com/efolusi/trady)')
    // The first line of the site's own LICENSE is the name of its licence.
    expect(terms).toContain(readFileSync('LICENSE', 'utf8').split('\n')[0]?.trim())
  })

  it('names the programs by others that Trady runs', () => {
    for (const program of ['ffmpeg', 'whisper.cpp', 'yt-dlp']) expect(partText(lang, 'terms')).toContain(program)
  })

  it('names the folder, the variable that moves it, and the cipher of the records', () => {
    // internal/home/home.go and internal/sealrow of sgnd/trady (internal/cli/route.go on main).
    const privacy = partText(lang, 'privacy')
    expect(privacy).toContain('`~/.trady`')
    expect(privacy).toContain('`TRADY_HOME`')
    expect(privacy).toContain(STORE_CIPHER)
  })

  it('gives the name and the period of the language cookie that src/lib/language.ts sets', () => {
    const language = readFileSync('src/lib/language.ts', 'utf8')
    expect(language).toContain("from '@efolusi/meridian/lang'")
    expect(language).toContain('page.cookie = languageCookie(lang)')
    // Meridian's cookie: named lang, kept one year.
    const cookie = languageCookie('en')
    expect(cookie).toMatch(/^lang=en;/)
    expect(cookie).toMatch(/Max-Age=31536000/i)
    const privacy = partText(lang, 'privacy')
    expect(privacy).toContain('`lang`')
    expect(privacy).toContain(lang === 'en' ? 'one year' : 'satu tahun')
  })

  it("gives the storage key and the cookie of the header's theme button, and how long the cookie lasts", () => {
    const page = { cookie: '', location: { hostname: 'trady.efolusi.com', protocol: 'https:' } }
    writeThemeCookie('dark', page as unknown as Document)
    expect(page.cookie).toMatch(/^efolusi_theme=dark; Domain=\.efolusi\.com;.* Max-Age=31536000;/)
    const privacy = partText(lang, 'privacy')
    expect(privacy).toContain(`\`${THEME_STORAGE_KEY}\``)
    expect(privacy).toContain(lang === 'en' ? 'a cookie named `efolusi_theme` on efolusi.com' : 'cookie bernama `efolusi_theme` pada efolusi.com')
    expect(privacy).toContain(lang === 'en' ? 'The `efolusi_theme` cookie: one year.' : 'Cookie `efolusi_theme`: satu tahun.')
  })

  it("names Cloudflare Web Analytics with the base text's own paragraph, and the config comment agrees", () => {
    // Web Analytics is switched on for the zone in the Cloudflare dashboard, outside this code, and
    // Cloudflare adds its beacon to every page it serves (seen in the live HTML on 2026-12-23). No test
    // here can see that switch. This one keeps the notice and the comment in next.config.ts in step.
    expect(readFileSync('next.config.ts', 'utf8')).toMatch(/It is on\./)
    // The base's paragraph, as it is, in the list of what the site processes (docs/legal-base.md of
    // efolusi/efolusi, "Cloudflare Web Analytics"), and no paragraph of Trady's own beside it.
    const base = lang === 'en' ? baseWebAnalyticsEn : baseWebAnalyticsId
    expect(base).toMatch(lang === 'en' ? /^\*\*Visit statistics:\*\* Cloudflare Web Analytics/ : /^\*\*Statistik kunjungan:\*\* Web Analytics milik Cloudflare/)
    const site = PARTS[lang].privacy.sections.find((s) => s.id === 'site')
    const list = site?.blocks.find((b): b is { ul: string[] } => typeof b === 'object' && 'ul' in b)
    expect(list?.ul).toContain(base)
    const privacy = partText(lang, 'privacy')
    expect(privacy.split(lang === 'en' ? '**Visit statistics:**' : '**Statistik kunjungan:**')).toHaveLength(2)
    // The one script that does not come from the site itself is named as such.
    expect(privacy).toContain(lang === 'en' ? 'apart from the Web Analytics script' : 'kecuali skrip Web Analytics')
    expect(privacy).toContain(lang === 'en' ? 'Cloudflare (delivery, protection and visit statistics)' : 'Cloudflare (penyajian, perlindungan, dan statistik kunjungan)')
  })

  it('says the site keeps no request log of its own while wrangler.jsonc has observability off', () => {
    // wrangler.jsonc allows whole-line // comments only, so dropping those lines leaves plain JSON.
    const config = JSON.parse(
      readFileSync('wrangler.jsonc', 'utf8')
        .split('\n')
        .filter((line) => !line.trim().startsWith('//'))
        .join('\n'),
    ) as { observability?: { enabled?: boolean } }
    expect(config.observability?.enabled, 'Workers observability keeps a request log').toBe(false)
    const privacy = partText(lang, 'privacy')
    expect(privacy).toContain(lang === 'en' ? 'The site keeps no request log of its own.' : 'Situs ini sendiri tidak menyimpan log permintaan.')
    expect(privacy).not.toMatch(/request logs?\b(?! of its own)|log of the requests|log permintaan yang|dan log permintaan/i)
  })

  it('describes nothing that is not built: no account, payment, price or paid licence', () => {
    const text = `${partText(lang, 'terms')}\n${partText(lang, 'privacy')}`
    expect(text).not.toMatch(/subscription|langganan|price|harga|invoice|commercial|komersial|trademark|merek dagang/i)
  })
})
