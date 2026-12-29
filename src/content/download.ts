/** The words of the download page: the four ways to install the newest release and what else it needs. */
import { LATEST_RELEASE, MODEL_SIZE_MB, releaseDay } from '@/lib/cli-facts'
import type { Locale } from '@/lib/i18n'

export interface DownloadText {
  h1: string
  lede: string
  osTitle: string
  mac: string
  linux: string
  windows: string
  releases: string
  needsTitle: string
  needsLede: string
  needsHead: readonly [string, string, string]
  /** [program, what it does, how to get it]; text in backticks is drawn as code. */
  needs: ReadonlyArray<readonly [string, string, string]>
  checkTitle: string
  checkLede: string
  firstRun: string
  firstRunFoot: string
  art: string
}

const en: DownloadText = {
  h1: 'Download Trady',
  lede: `One file, free and open source under AGPL-3.0. Version ${LATEST_RELEASE.slice(1)}, released on ${releaseDay('en')}, checked against its checksums before it is installed. Each archive also carries build provenance, which \`gh attestation verify FILE --repo sgnd/trady\` checks.`,
  osTitle: 'Pick your system',
  mac: 'Homebrew installs the release archive and checks its SHA-256.',
  linux: 'The script installs the newest release only when the download matches checksums.txt.',
  windows: 'Scoop installs the release zip for your processor and checks its SHA-256.',
  releases: 'Releases on GitHub',
  needsTitle: 'What else it needs',
  needsLede: 'Trady runs these programs and downloads none of them. A command that lacks one stops with ENGINE_MISSING or MODEL_MISSING and starts nothing.',
  needsHead: ['Program', 'What it does for Trady', 'How to get it'],
  needs: [
    ['ffmpeg', 'Reads the recording, finds its pauses, cuts the clips and burns in the captions (with libass).', '`brew install ffmpeg-full` · `sudo apt install ffmpeg` · `winget install Gyan.FFmpeg`'],
    ['whisper-cli', 'Turns speech into timed text.', '`brew install whisper-cpp` · Linux: build it from its repository · Windows: `whisper-bin-x64.zip`'],
    ['ggml-base.bin', `The base speech model, about ${MODEL_SIZE_MB} MB.`, '`trady model install base --from ggml-base.bin`'],
  ],
  checkTitle: 'Check that it works',
  checkLede: '`trady doctor` lists each program it found and the model it will use, and prints the command for anything missing.',
  firstRun: 'first run',
  firstRunFoot: 'Lines in between depend on your computer',
  art: 'An archive, checked against checksums.txt, becomes one file: trady.',
}

const id: DownloadText = {
  h1: 'Unduh Trady',
  lede: `Satu file, gratis dan bersumber terbuka di bawah AGPL-3.0. Versi ${LATEST_RELEASE.slice(1)}, dirilis ${releaseDay('id')}, diperiksa dengan checksum-nya sebelum dipasang. Setiap arsip juga membawa bukti asal pembuatannya, yang diperiksa dengan \`gh attestation verify FILE --repo sgnd/trady\`.`,
  osTitle: 'Pilih sistem Anda',
  mac: 'Homebrew memasang arsip rilis dan memeriksa SHA-256-nya.',
  linux: 'Skrip memasang rilis terbaru hanya jika unduhan cocok dengan checksums.txt.',
  windows: 'Scoop memasang zip rilis untuk prosesor Anda dan memeriksa SHA-256-nya.',
  releases: 'Rilis di GitHub',
  needsTitle: 'Kebutuhan lainnya',
  needsLede: 'Trady menjalankan program ini dan tidak mengunduh satu pun. Perintah yang kekurangan salah satunya berhenti dengan ENGINE_MISSING atau MODEL_MISSING tanpa memulai apa pun.',
  needsHead: ['Program', 'Fungsinya bagi Trady', 'Cara mendapatkannya'],
  needs: [
    ['ffmpeg', 'Membaca rekaman, mencari jedanya, memotong klip, dan menyatukan caption (dengan libass).', '`brew install ffmpeg-full` · `sudo apt install ffmpeg` · `winget install Gyan.FFmpeg`'],
    ['whisper-cli', 'Mengubah ucapan menjadi teks berpenanda waktu.', '`brew install whisper-cpp` · Linux: bangun dari repositorinya · Windows: `whisper-bin-x64.zip`'],
    ['ggml-base.bin', `Model ucapan dasar, sekitar ${MODEL_SIZE_MB} MB.`, '`trady model install base --from ggml-base.bin`'],
  ],
  checkTitle: 'Periksa hasilnya',
  checkLede: '`trady doctor` menampilkan setiap program yang ditemukan dan model yang dipakai, serta mencetak perintah untuk yang kurang.',
  firstRun: 'jalankan pertama',
  firstRunFoot: 'Baris di antaranya bergantung pada komputer Anda',
  art: 'Satu arsip, diperiksa dengan checksums.txt, menjadi satu file: trady.',
}

export const DOWNLOAD: Record<Locale, DownloadText> = { en, id }
