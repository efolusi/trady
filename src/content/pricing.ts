/** The words of the pricing page. There is no price: the command line is free and the paid plan is coming soon. */
import type { CatalogCell } from '@/content/catalog'
import { HELP_EMAIL, LICENSE_NAME } from '@/lib/cli-facts'
import type { Locale } from '@/lib/i18n'

export interface PricingText {
  h1: string
  lede: string
  plans: string
  cli: string
  free: string
  noAccount: string
  cliBody: string
  points: readonly string[]
  install: string
  readSource: string
  paid: string
  /** The paid plan's price line: it has none yet. */
  noPrice: string
  paidBody: string
  matrixTitle: string
  faqTitle: string
  faq: ReadonlyArray<readonly [string, string]>
  art: string
}

const en: PricingText = {
  h1: 'The command line is free',
  lede: `Free and open source under ${LICENSE_NAME}, with no account. The paid plan will add the Mac, iPhone and iPad apps and rendering on our computers.`,
  plans: 'Plans',
  cli: 'Command line',
  free: 'Free',
  noAccount: 'no account',
  cliBody: 'Scores every stretch of a long recording, cuts the highest-scored ones and captions them on your computer.',
  points: [
    'Moments picked from the transcript, with English or Indonesian cue words and optional loudness, chat and scene signals, or by you or your agent',
    'Clips with captions timed word by word, in five built-in styles or your own style file, wide or vertical 9:16',
    'JSON for your AI agent, a local MCP server, and a skill for Claude Code, Codex, Cursor and Gemini CLI',
    'Nothing is uploaded, no account',
  ],
  install: 'Install Trady',
  readSource: 'Read the source',
  paid: 'Paid plan',
  noPrice: 'No price yet',
  paidBody: 'Everything in the command line, plus:',
  matrixTitle: 'What each plan holds',
  faqTitle: 'Questions about the price',
  faq: [
    ['Does the command line stay free?', `Yes. The command line is free and open source under ${LICENSE_NAME}, and the paid plan takes none of its features away.`],
    ['What is the commercial licence?', `It is for use that ${LICENSE_NAME} does not allow. Its terms are in \`COMMERCIAL_LICENSE.md\` in the repository.`],
    ['When does the paid plan open?', `It has no date and no price yet. Questions about it go to [${HELP_EMAIL}](mailto:${HELP_EMAIL}).`],
  ],
  art: 'The free command line on your computer, linked to a see-through server marked Coming soon.',
}

const id: PricingText = {
  h1: 'Program command line Trady gratis',
  lede: `Gratis dan bersumber terbuka di bawah ${LICENSE_NAME}, tanpa akun. Paket berbayar akan menambahkan aplikasi Mac, iPhone, dan iPad serta render di komputer kami.`,
  plans: 'Paket',
  cli: 'Program command line',
  free: 'Gratis',
  noAccount: 'tanpa akun',
  cliBody: 'Menilai setiap bagian rekaman panjang, memotong bagian dengan skor tertinggi, dan memberinya caption di komputer Anda.',
  points: [
    'Momen dipilih dari transkrip, dengan kata kunci Inggris atau Indonesia serta sinyal suara, obrolan, dan adegan yang opsional, atau oleh Anda dan agen Anda',
    'Klip dengan caption kata demi kata, dalam lima gaya bawaan atau file gaya Anda sendiri, lebar atau vertikal 9:16',
    'JSON untuk agen AI, server MCP lokal, dan skill untuk Claude Code, Codex, Cursor, dan Gemini CLI',
    'Tidak ada yang diunggah, tanpa akun',
  ],
  install: 'Pasang Trady',
  readSource: 'Baca kode sumbernya',
  paid: 'Paket berbayar',
  noPrice: 'Belum ada harga',
  paidBody: 'Semua yang ada di program command line, ditambah:',
  matrixTitle: 'Isi setiap paket',
  faqTitle: 'Pertanyaan soal harga',
  faq: [
    ['Apakah program command line Trady tetap gratis?', `Ya. Program command line Trady gratis dan bersumber terbuka di bawah ${LICENSE_NAME}, dan paket berbayar tidak mengambil satu pun fiturnya.`],
    ['Apa itu lisensi komersial?', `Untuk penggunaan yang tidak diizinkan ${LICENSE_NAME}. Ketentuannya ada di \`COMMERCIAL_LICENSE.md\` di repositori.`],
    ['Kapan paket berbayar tersedia?', `Belum ada tanggal dan harganya. Pertanyaan tentang paket ini bisa dikirim ke [${HELP_EMAIL}](mailto:${HELP_EMAIL}).`],
  ],
  art: 'Program command line gratis di komputer Anda, tersambung ke server tembus pandang bertanda Segera hadir.',
}

export const PRICING: Record<Locale, PricingText> = { en, id }

/**
 * What the command line holds of one catalog cell: what ships, Coming soon for what comes to it later, and not a cell
 * the plan (docs/plan.md) puts in the paid plan. The paid plan does not exist yet, so its column holds no tick and no
 * badge: its heading says Coming soon once (PricingPage).
 */
export function cliValue(cell: CatalogCell): boolean | 'soon' {
  if (cell.s === 'today') return true
  if (cell.src.startsWith('plan:Paid plan')) return false
  return 'soon'
}
