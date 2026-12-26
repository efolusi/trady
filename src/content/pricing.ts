/** The words of the pricing page. There is no price: the command line is free and the paid plan is coming soon. */
import type { CatalogCell } from '@/content/catalog'
import { LICENSE_NAME } from '@/lib/cli-facts'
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
  paidBody: string
  follow: string
  matrixTitle: string
  faqTitle: string
  faq: ReadonlyArray<readonly [string, string]>
  art: string
}

const en: PricingText = {
  h1: 'The command line is free',
  lede: `Free and open source under ${LICENSE_NAME}, with no account. The paid plan adds a screen instead of a terminal, and a faster computer than your own.`,
  plans: 'Plans',
  cli: 'Command line',
  free: 'Free',
  noAccount: 'no account',
  cliBody: 'Finds the minutes worth sharing in a long recording, cuts them and captions them on your computer.',
  points: [
    'Moments picked from the transcript, with English or Indonesian cue words and optional loudness, chat and scene signals, or by you or your agent',
    'Clips with captions timed word by word, in five built-in styles or your own style file, wide or vertical 9:16',
    'JSON for your AI agent, a local MCP server, and a skill for Claude Code, Codex, Cursor and Gemini CLI',
    'Nothing is uploaded, no account',
  ],
  install: 'Install Trady',
  readSource: 'Read the source',
  paid: 'Paid plan',
  paidBody: 'For a screen instead of a terminal, or a faster computer than your own.',
  follow: 'Follow the releases',
  matrixTitle: 'What each plan holds',
  faqTitle: 'Questions about the price',
  faq: [
    ['Does the command line stay free?', `Yes. The command line is free and open source under ${LICENSE_NAME}, and the paid plan takes none of its features away.`],
    ['What is the commercial licence?', `It is for use that ${LICENSE_NAME} does not allow. Its terms are in \`COMMERCIAL_LICENSE.md\` in the repository.`],
    ['When does the paid plan open?', 'The paid plan is coming soon. New releases are announced on the GitHub releases page.'],
  ],
  art: 'The free command line on your computer, linked to a see-through server marked Coming soon.',
}

const id: PricingText = {
  h1: 'Program command line Trady gratis',
  lede: `Gratis dan bersumber terbuka di bawah ${LICENSE_NAME}, tanpa akun. Paket berbayar menambahkan layar sebagai ganti terminal, dan komputer yang lebih cepat dari milik Anda.`,
  plans: 'Paket',
  cli: 'Program command line',
  free: 'Gratis',
  noAccount: 'tanpa akun',
  cliBody: 'Menemukan menit yang layak dibagikan dalam rekaman panjang, memotong, dan memberinya caption di komputer Anda.',
  points: [
    'Momen dipilih dari transkrip, dengan kata kunci Inggris atau Indonesia serta sinyal suara, obrolan, dan adegan yang opsional, atau oleh Anda dan agen Anda',
    'Klip dengan caption kata demi kata, dalam lima gaya bawaan atau file gaya Anda sendiri, lebar atau vertikal 9:16',
    'JSON untuk agen AI, server MCP lokal, dan skill untuk Claude Code, Codex, Cursor, dan Gemini CLI',
    'Tidak ada yang diunggah, tanpa akun',
  ],
  install: 'Pasang Trady',
  readSource: 'Baca kode sumbernya',
  paid: 'Paket berbayar',
  paidBody: 'Untuk layar sebagai ganti terminal, atau komputer yang lebih cepat dari milik Anda.',
  follow: 'Ikuti rilisnya',
  matrixTitle: 'Isi setiap paket',
  faqTitle: 'Pertanyaan soal harga',
  faq: [
    ['Apakah program command line Trady tetap gratis?', `Ya. Program command line Trady gratis dan bersumber terbuka di bawah ${LICENSE_NAME}, dan paket berbayar tidak mengambil satu pun fiturnya.`],
    ['Apa itu lisensi komersial?', `Untuk penggunaan yang tidak diizinkan ${LICENSE_NAME}. Ketentuannya ada di \`COMMERCIAL_LICENSE.md\` di repositori.`],
    ['Kapan paket berbayar tersedia?', 'Paket berbayar segera hadir. Rilis baru diumumkan di halaman rilis GitHub.'],
  ],
  art: 'Program command line gratis di komputer Anda, tersambung ke server tembus pandang bertanda Segera hadir.',
}

export const PRICING: Record<Locale, PricingText> = { en, id }

export type PlanId = 'cli' | 'paid'

/**
 * What each plan holds of one catalog cell. What ships is in both: the paid plan takes nothing away. A cell the
 * plan (docs/plan.md) puts in the paid plan is in it only; every other cell coming soon comes to both.
 */
export function planValues(cell: CatalogCell): Record<PlanId, boolean | 'soon'> {
  if (cell.s === 'today') return { cli: true, paid: true }
  if (cell.src.startsWith('plan:Paid plan')) return { cli: false, paid: 'soon' }
  return { cli: 'soon', paid: 'soon' }
}
