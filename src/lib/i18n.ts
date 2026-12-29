/**
 * The words every page shares, in the two languages the site is written in: the header, the
 * footer, the controls, the page titles and descriptions, and the 404. The words of each page are
 * in src/content/<page>.ts, typed the same way, so both languages have the same keys.
 *
 * The site shows the whole product as it ships: what the released command line does (LATEST_RELEASE
 * at CHECKED_COMMIT in ./cli-facts), and the rest labelled "Coming soon". There is no price, no date
 * and no sign-up, because none exists; no visitor-facing string says sample, example, placeholder or
 * planned (src/__tests__/visitor-words.test.tsx).
 */

import { COMMAND_ROWS } from '@/content/docs'
import { HELP_EMAIL, ISSUES_URL, LATEST_RELEASE, LICENSE_NAME } from './cli-facts'

const COMMAND_COUNT = COMMAND_ROWS.flat().length

export const LOCALES = ['en', 'id'] as const
export type Locale = (typeof LOCALES)[number]

export function isLocale(value: string | undefined | null): value is Locale {
  return value === 'en' || value === 'id'
}

/** The four kinds of moment the command line labels (internal/media/language.go:70 to 73). */
export const MOMENT_CATEGORIES = ['hot_take', 'informational', 'story', 'quotable'] as const
export type MomentCategory = (typeof MOMENT_CATEGORIES)[number]

/** Whether a capability runs in the released command line, or is coming soon. */
export type Status = 'today' | 'soon'

/** The pages of the site, by the part of the address after the language. */
export const PAGES = ['', '/pricing', '/compare', '/docs', '/download', '/privacy', '/terms'] as const
export type SitePath = (typeof PAGES)[number]
/** The four pages the header links to, in its order; the download page is the header's Download button. */
export const NAV_PAGES = ['', '/pricing', '/compare', '/docs'] as const

export interface Dictionary {
  htmlLang: string
  /** The name of this language, in itself: the tooltip of the other language's switch, and the start of its name. */
  languageName: string
  /** The code of the other language, the visible text of the switch to it. */
  otherShort: string
  skipToContent: string
  /** The name of the logo link to the home page. */
  logoHome: string
  /** The name and tooltip of the phone menu button, closed and open. */
  menu: { open: string; close: string }
  /** Accessible name of the main navigation. */
  mainNav: string
  theme: { toDark: string; toLight: string }
  copy: { label: string; done: string; failed: string; aria: string }
  status: Record<Status, string>
  demo: string
  /** The names of the four pages in the header, in NAV_PAGES order. */
  nav: readonly [string, string, string, string]
  /** The header's one download control, which is also the name of the download page. */
  download: string
  /** The name and tooltip of the header's GitHub icon, which shows no word. */
  githubSource: string
  footer: {
    tag: string
    /** Columns of links: a heading, then [address, label]. An address that starts with "/" is a page of this site; one that starts with "mailto:" opens an email. */
    cols: ReadonlyArray<readonly [string, ReadonlyArray<readonly [string, string]>]>
    rights: string
    made: string
  }
  /** Title and description of each page, for the browser, search results and a shared link. */
  meta: Record<Exclude<SitePath, '/privacy' | '/terms'>, { title: string; description: string }> & {
    imageAlt: string
    card: { line: string; foot: string }
  }
  /**
   * The page for an address that matches nothing. It sits under no language, so
   * it is one English document with the Indonesian line beside it.
   */
  notFound: { documentTitle: string; eyebrow: string; title: string; body: string; home: string }
}

const REPO = 'https://github.com/sgnd/trady'
const DOC = (file: string) => `${REPO}/blob/main/docs/features/${file}`

const en: Dictionary = {
  htmlLang: 'en',
  languageName: 'English',
  otherShort: 'ID',
  skipToContent: 'Skip to content',
  logoHome: 'Trady home',
  menu: { open: 'Open menu', close: 'Close menu' },
  mainNav: 'Main',
  theme: { toDark: 'Switch to dark theme', toLight: 'Switch to light theme' },
  copy: { label: 'Copy', done: 'Copied', failed: 'Not copied: select the text', aria: 'Copy the command' },
  status: { today: 'Available now', soon: 'Coming soon' },
  demo: 'Demo',
  nav: ['Product', 'Pricing', 'Compare', 'Docs'],
  download: 'Download',
  githubSource: 'GitHub',
  footer: {
    tag: 'Cuts a long recording into short captioned clips, on your own computer, for you and your AI agent.',
    cols: [
      ['Product', [['', 'Overview'], ['/pricing', 'Pricing'], ['/compare', 'Compare'], ['/download', 'Download']]],
      ['Docs', [['/docs', 'First steps'], ['/docs#commands', 'Commands'], ['/docs#agents', 'For AI agents'], [DOC('captions.md'), 'Captions guide']]],
      ['Source', [[REPO, 'Trady on GitHub'], [`${REPO}/releases`, 'Releases'], [`${REPO}/blob/main/LICENSE`, `Licence (${LICENSE_NAME})`]]],
      ['Help', [[`mailto:${HELP_EMAIL}`, HELP_EMAIL], [ISSUES_URL, 'Open an issue']]],
      ['Legal', [['/privacy', 'Privacy'], ['/terms', 'Terms']]],
    ],
    rights: `© 2026 PT Efolusi Dunia Teknologi. The command line is free software under ${LICENSE_NAME}, © Sugeng Agung Suganda. Product names and logos are trademarks of their owners.`,
    made: 'Built by Efolusi in Indonesia.',
  },
  meta: {
    '': {
      title: 'Trady · Cut a long recording into short captioned clips',
      description:
        'Trady finds the moments in a long recording, cuts them and burns in captions word by word on your own computer. Free, open source, for you and your AI agent.',
    },
    '/pricing': {
      title: 'Pricing: the command line is free',
      description: `The Trady command line is free and open source under ${LICENSE_NAME}, with no account. The paid plan, with the Mac, iPhone and iPad apps and rendering on our computers, is coming soon.`,
    },
    '/compare': {
      title: 'Compared with web clip services and editors',
      description: 'Trady beside a web clipping service and an editor: where the recording goes, who finds the moments, captions, agents and cost.',
    },
    '/docs': {
      title: `Docs: the guides and all ${COMMAND_COUNT} commands`,
      description: `The guides of the Trady command line on GitHub, and every command of ${LATEST_RELEASE} with what each one does, for people and AI agents.`,
    },
    '/download': {
      title: `Download ${LATEST_RELEASE} for macOS, Linux and Windows`,
      description: `Install Trady ${LATEST_RELEASE} on macOS, Linux or Windows: Homebrew, Scoop, the install script or the archives. Each is checked against its checksums.`,
    },
    imageAlt: 'Trady: turn long recordings into captioned clips',
    card: {
      line: 'Turn long recordings into captioned clips.',
      foot: 'Free, open-source command line · nothing uploaded',
    },
  },
  notFound: {
    documentTitle: 'Trady · page not found',
    eyebrow: 'Error 404',
    title: 'This page does not exist.',
    body: 'The link may be old, or the address may have a typo. The home page is one click away.',
    home: 'Go to the home page',
  },
}

const id: Dictionary = {
  htmlLang: 'id',
  languageName: 'Bahasa Indonesia',
  otherShort: 'EN',
  skipToContent: 'Lewati ke konten',
  logoHome: 'Beranda Trady',
  menu: { open: 'Buka menu', close: 'Tutup menu' },
  mainNav: 'Utama',
  theme: { toDark: 'Ganti ke tema gelap', toLight: 'Ganti ke tema terang' },
  copy: { label: 'Salin', done: 'Tersalin', failed: 'Gagal disalin: pilih teksnya', aria: 'Salin perintah' },
  status: { today: 'Sudah tersedia', soon: 'Segera hadir' },
  demo: 'Demo',
  nav: ['Produk', 'Harga', 'Perbandingan', 'Dokumentasi'],
  download: 'Unduh',
  githubSource: 'GitHub',
  footer: {
    tag: 'Memotong rekaman panjang menjadi klip pendek ber-caption, di komputer sendiri, untuk Anda dan agen AI Anda.',
    cols: [
      ['Produk', [['', 'Ikhtisar'], ['/pricing', 'Harga'], ['/compare', 'Perbandingan'], ['/download', 'Unduh']]],
      ['Dokumentasi', [['/docs', 'Langkah pertama'], ['/docs#commands', 'Perintah'], ['/docs#agents', 'Untuk agen AI'], [DOC('captions.md'), 'Panduan caption']]],
      ['Kode sumber', [[REPO, 'Trady di GitHub'], [`${REPO}/releases`, 'Rilis'], [`${REPO}/blob/main/LICENSE`, `Lisensi (${LICENSE_NAME})`]]],
      ['Bantuan', [[`mailto:${HELP_EMAIL}`, HELP_EMAIL], [ISSUES_URL, 'Buka isu']]],
      ['Legal', [['/privacy', 'Privasi'], ['/terms', 'Ketentuan']]],
    ],
    rights: `© 2026 PT Efolusi Dunia Teknologi. Program command line Trady adalah perangkat lunak bebas di bawah ${LICENSE_NAME}, © Sugeng Agung Suganda. Nama dan logo produk adalah merek dagang pemiliknya.`,
    made: 'Dibuat oleh Efolusi di Indonesia.',
  },
  meta: {
    '': {
      title: 'Trady · Potong rekaman panjang jadi klip pendek ber-caption',
      description:
        'Trady menemukan momen terbaik dalam rekaman panjang lalu memotongnya menjadi klip ber-caption kata demi kata, di komputer Anda. Gratis dan bersumber terbuka.',
    },
    '/pricing': {
      title: 'Harga: program command line Trady gratis',
      description: `Program command line Trady gratis dan bersumber terbuka di bawah ${LICENSE_NAME}, tanpa akun. Paket berbayar, dengan aplikasi Mac, iPhone, dan iPad serta render di komputer kami, segera hadir.`,
    },
    '/compare': {
      title: 'Dibanding layanan klip web dan editor',
      description: 'Trady dibanding layanan klip berbasis web dan editor: ke mana rekamannya pergi, siapa yang mencari momen, caption, agen, dan biaya.',
    },
    '/docs': {
      title: `Dokumentasi: panduan dan ${COMMAND_COUNT} perintahnya`,
      description: `Panduan program command line Trady di GitHub, dan setiap perintah ${LATEST_RELEASE} beserta fungsinya, untuk manusia dan agen AI.`,
    },
    '/download': {
      title: `Unduh ${LATEST_RELEASE} untuk macOS, Linux, dan Windows`,
      description: `Pasang Trady ${LATEST_RELEASE} di macOS, Linux, atau Windows: Homebrew, Scoop, skrip pemasangan, atau arsip. Masing-masing diperiksa dengan checksum-nya.`,
    },
    imageAlt: 'Trady: ubah rekaman panjang jadi klip ber-caption',
    card: {
      line: 'Ubah rekaman panjang jadi klip ber-caption.',
      foot: 'Program command line bersumber terbuka · tanpa unggahan',
    },
  },
  notFound: {
    documentTitle: 'Trady · halaman tidak ditemukan',
    eyebrow: 'Error 404',
    title: 'Halaman ini tidak ada.',
    body: 'Tautannya mungkin sudah lama, atau alamatnya salah ketik. Halaman utama hanya sekali klik.',
    home: 'Ke halaman utama',
  },
}

export const dictionaries: Record<Locale, Dictionary> = { en, id }

/** The address of a page of this site in one language: `/{locale}` and the path, a hash kept. */
export function pageHref(locale: Locale, path: string): string {
  return `/${locale}${path}`
}
