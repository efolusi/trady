/** The words of the compare page: Trady beside a web clipping service and cutting by hand in an editor. */
import type { GlyphName } from '@/lib/glyphs'
import type { Locale } from '@/lib/i18n'

/** A cell: `yes` draws a check, `no` a dash. Text in backticks is drawn as code. */
export type CompareCell = readonly ['yes' | 'no', string]

export interface CompareText {
  h1: string
  lede: string
  tableTitle: string
  question: string
  columns: readonly [string, string]
  rows: ReadonlyArray<readonly [string, CompareCell, CompareCell, CompareCell]>
  scrollHint: string
  fitTitle: string
  fits: ReadonlyArray<readonly [GlyphName, string, string]>
  art: string
}

const en: CompareText = {
  h1: 'Trady beside the other ways to get clips',
  lede: 'A web service that wants your upload, or an editor and an evening. Here is what changes when the work stays on your computer.',
  tableTitle: 'Side by side',
  question: 'Question',
  columns: ['A web clipping service', 'Cutting by hand in an editor'],
  rows: [
    ['Where the recording goes', ['yes', 'Stays on your computer'], ['no', 'Uploaded to the service’s servers'], ['yes', 'Stays on your computer']],
    ['Who finds the moments', ['yes', 'Trady scores the transcript, with English or Indonesian cue words, plus loud peaks, chat spikes and scene changes if you ask; you or your agent can pick instead'], ['no', 'The service’s own method'], ['no', 'You, by watching it']],
    ['Captions', ['yes', 'Burned in word by word by default, from a transcript made on your computer; five built-in styles or your own style file'], ['no', 'Depends on the service'], ['no', 'You add them in the editor']],
    ['Your AI agent can run it', ['yes', 'Yes: `-o json`, `TRADY_AGENT=1`, a local MCP server, and a skill for Claude Code, Codex, Cursor and Gemini CLI'], ['no', 'Depends on the service'], ['no', 'As far as the editor allows']],
    ['Account', ['yes', 'None'], ['no', 'As the service asks'], ['no', 'As the editor asks']],
    ['Cost', ['yes', 'Free, AGPL-3.0'], ['no', 'The service’s own plans'], ['no', 'The editor’s own price']],
  ],
  scrollHint: 'Scroll the table sideways',
  fitTitle: 'When another way fits better',
  fits: [
    ['smartphone', 'You need clips that follow the speaker', 'Trady cuts vertical 9:16 clips from the middle of the picture or over a blurred copy of it. 9:16 clips that follow the face are coming soon.'],
    ['link', 'Your link is from another site', 'With links on, your own yt-dlp fetches one YouTube or TikTok video. Trady takes no other site’s link.'],
    ['layers', 'You need motion graphics', 'Title cards, quotes and audiograms from templates are coming soon.'],
  ],
  art: 'The recording and its clip, both inside the dashed outline of your computer.',
}

const id: CompareText = {
  h1: 'Trady dibanding cara lain membuat klip',
  lede: 'Layanan web yang meminta unggahan, atau editor dan satu malam. Inilah bedanya jika pekerjaan tetap di komputer Anda.',
  tableTitle: 'Berdampingan',
  question: 'Pertanyaan',
  columns: ['Layanan klip berbasis web', 'Memotong manual di editor'],
  rows: [
    ['Ke mana rekamannya pergi', ['yes', 'Tetap di komputer Anda'], ['no', 'Diunggah ke server layanan'], ['yes', 'Tetap di komputer Anda']],
    ['Siapa yang mencari momennya', ['yes', 'Trady menilai transkrip, dengan kata kunci Inggris atau Indonesia, ditambah suara keras, lonjakan obrolan, dan pergantian adegan jika diminta; Anda atau agen Anda bisa memilih sendiri'], ['no', 'Cara layanan itu sendiri'], ['no', 'Anda, dengan menontonnya']],
    ['Caption', ['yes', 'Secara standar menyatu kata demi kata, dari transkrip yang dibuat di komputer Anda; lima gaya bawaan atau file gaya Anda sendiri'], ['no', 'Tergantung layanannya'], ['no', 'Anda tambahkan sendiri di editor']],
    ['Agen AI bisa menjalankannya', ['yes', 'Ya: `-o json`, `TRADY_AGENT=1`, server MCP lokal, dan skill untuk Claude Code, Codex, Cursor, dan Gemini CLI'], ['no', 'Tergantung layanannya'], ['no', 'Sebatas yang ditawarkan editornya']],
    ['Akun', ['yes', 'Tidak perlu'], ['no', 'Sesuai permintaan layanan'], ['no', 'Sesuai permintaan editor']],
    ['Biaya', ['yes', 'Gratis, AGPL-3.0'], ['no', 'Paket layanan itu sendiri'], ['no', 'Harga editor itu sendiri']],
  ],
  scrollHint: 'Geser tabel ke samping',
  fitTitle: 'Saat cara lain lebih cocok',
  fits: [
    ['smartphone', 'Butuh klip yang mengikuti pembicara', 'Trady memotong klip vertikal 9:16 dari bagian tengah gambar atau di atas salinannya yang diburamkan. Klip 9:16 yang mengikuti wajah segera hadir.'],
    ['link', 'Tautan Anda dari situs lain', 'Jika tautan menyala, yt-dlp Anda mengambil satu video YouTube atau TikTok. Tautan situs lain tidak diterima Trady.'],
    ['layers', 'Butuh grafik gerak', 'Kartu judul, kutipan, dan audiogram dari templat segera hadir.'],
  ],
  art: 'Rekaman dan klipnya, keduanya di dalam garis putus-putus komputer Anda.',
}

export const COMPARE: Record<Locale, CompareText> = { en, id }
