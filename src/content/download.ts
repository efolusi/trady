/** The words of the download page: the four ways to install the newest release and what else it needs. */
import {
  DOCS_CAPTIONS_URL,
  DOCS_INSTALL_URL,
  DOCS_LARGER_MODEL_URL,
  FFMPEG_PATH_LINE,
  INSTALL_DIR_ENV,
  INSTALL_DIRS,
  LARGER_MODELS,
  LATEST_RELEASE,
  MODEL_COMMANDS,
  MODEL_ENV,
  MODEL_SIZE_MB,
  MODEL_URL,
  releaseDay,
  UNQUARANTINE_COMMAND,
  WHISPER_RELEASES_URL,
  WHISPER_REPO_URL,
  WHISPER_WINDOWS_ZIP,
  WINGET_COMMAND,
  YTDLP_COMMANDS,
} from '@/lib/cli-facts'
import type { Locale } from '@/lib/i18n'

export interface DownloadText {
  h1: string
  lede: string
  osTitle: string
  mac: string
  /** Over the install script, on the macOS and the Linux card: what it checks, where it installs, and the PATH. */
  script: string
  windows: string
  releases: string
  needsTitle: string
  needsLede: string
  needsHead: readonly [string, string, string]
  /** [program, what it does, how to get it]; text in backticks is drawn as code, [text](https://…) as a link. */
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
  mac: `Homebrew installs the release archive and checks its SHA-256. The macOS build is not notarized, so macOS blocks a copy that a browser downloaded until \`${UNQUARANTINE_COMMAND}\` has run once in the folder you unpacked it in. The [install guide](${DOCS_INSTALL_URL}#macos-or-linux-by-hand) has every step.`,
  script: `The script below installs the newest release only when the download matches checksums.txt. It goes into \`${INSTALL_DIRS[0]}\`, or into \`${INSTALL_DIRS[1]}\` when it cannot write there. For another folder, end the line with \`${INSTALL_DIR_ENV}=DIR sh\` in place of \`sh\`. If the terminal then does not find Trady, put the folder it went into on your \`PATH\`.`,
  windows: 'Scoop installs the release zip for your processor and checks its SHA-256. On Windows, Trady’s own tests run; cutting with ffmpeg and transcribing with whisper-cli are tested on Linux only.',
  releases: 'Releases on GitHub',
  needsTitle: 'What else it needs',
  needsLede: 'Clips need ffmpeg. Captions and scored moments need whisper-cli and the speech model. Links need yt-dlp. Trady downloads none of them, and a command that lacks the one it needs stops with ENGINE_MISSING or MODEL_MISSING and starts nothing.',
  needsHead: ['Program', 'What it does for Trady', 'How to get it'],
  needs: [
    ['ffmpeg', 'Reads the recording, finds its pauses, cuts the clips and burns in the captions (with libass). Needed for every clip.', `macOS: \`brew install ffmpeg-full\`, then \`${FFMPEG_PATH_LINE}\` (add it to your shell profile to keep it) · Linux: \`sudo apt install ffmpeg\` · Windows: \`${WINGET_COMMAND}\``],
    ['whisper-cli', 'Turns speech into timed text. Needed for captions and scored moments.', `macOS: \`brew install whisper-cpp\` · Linux: build it from [its repository](${WHISPER_REPO_URL}), as the [captions guide](${DOCS_CAPTIONS_URL}) shows · Windows: \`${WHISPER_WINDOWS_ZIP}\` from the [whisper.cpp releases](${WHISPER_RELEASES_URL}), an x64 build; the guide names none for arm64`],
    ['ggml-base.bin', `The base speech model, about ${MODEL_SIZE_MB} MB. Needed with whisper-cli.`, `[Download it from Hugging Face](${MODEL_URL}) or run \`${MODEL_COMMANDS[0]}\` (\`curl.exe\` on Windows), then \`${MODEL_COMMANDS[1]}\`, which checks its SHA-256 and copies it in. For a larger model, such as \`${LARGER_MODELS[0]}\`, download it as the [captions guide](${DOCS_LARGER_MODEL_URL}) shows and set \`${MODEL_ENV}\` to the full path of its file; Trady does not check that one`],
    ['yt-dlp', 'Fetches a YouTube or TikTok video, only when links are on. Needed for links only.', YTDLP_COMMANDS.map((c) => `\`${c}\``).join(' · ')],
  ],
  checkTitle: 'Check that it works',
  checkLede: `\`trady doctor\` lists each program it found and the model it will use, and prints the command for anything missing. To remove Trady later, follow [the uninstall steps](${DOCS_INSTALL_URL}#uninstall): deleting \`~/.trady\` deletes your records and the clips in \`~/.trady/exports\`.`,
  firstRun: 'first run',
  firstRunFoot: 'Lines in between depend on your computer',
  art: 'An archive, checked against checksums.txt, becomes one file: trady.',
}

const id: DownloadText = {
  h1: 'Unduh Trady',
  lede: `Satu file, gratis dan bersumber terbuka di bawah AGPL-3.0. Versi ${LATEST_RELEASE.slice(1)}, dirilis ${releaseDay('id')}, diperiksa dengan checksum-nya sebelum dipasang. Setiap arsip juga membawa bukti asal pembuatannya, yang diperiksa dengan \`gh attestation verify FILE --repo sgnd/trady\`.`,
  osTitle: 'Pilih sistem Anda',
  mac: `Homebrew memasang arsip rilis dan memeriksa SHA-256-nya. Versi macOS tidak dinotarisasi, jadi macOS memblokir salinan yang diunduh lewat browser sampai \`${UNQUARANTINE_COMMAND}\` dijalankan sekali di folder hasil ekstraknya. Setiap langkahnya ada di [panduan pemasangan](${DOCS_INSTALL_URL}#macos-or-linux-by-hand).`,
  script: `Skrip di bawah memasang rilis terbaru hanya jika unduhan cocok dengan checksums.txt. Tujuannya \`${INSTALL_DIRS[0]}\`, atau \`${INSTALL_DIRS[1]}\` jika folder pertama tidak bisa ditulisi. Untuk folder lain, akhiri barisnya dengan \`${INSTALL_DIR_ENV}=DIR sh\` sebagai pengganti \`sh\`. Jika terminal lalu tidak menemukan Trady, tambahkan folder tempatnya dipasang ke \`PATH\` Anda.`,
  windows: 'Scoop memasang zip rilis untuk prosesor Anda dan memeriksa SHA-256-nya. Di Windows, pengujian Trady sendiri berjalan; pemotongan dengan ffmpeg dan transkripsi dengan whisper-cli hanya diuji di Linux.',
  releases: 'Rilis di GitHub',
  needsTitle: 'Kebutuhan lainnya',
  needsLede: 'Klip membutuhkan ffmpeg. Caption dan momen bernilai membutuhkan whisper-cli dan model ucapan. Tautan membutuhkan yt-dlp. Trady tidak mengunduh satu pun, dan perintah yang kekurangan program yang dibutuhkannya berhenti dengan ENGINE_MISSING atau MODEL_MISSING tanpa memulai apa pun.',
  needsHead: ['Program', 'Fungsinya bagi Trady', 'Cara mendapatkannya'],
  needs: [
    ['ffmpeg', 'Membaca rekaman, mencari jedanya, memotong klip, dan menyatukan caption (dengan libass). Dibutuhkan untuk setiap klip.', `macOS: \`brew install ffmpeg-full\`, lalu \`${FFMPEG_PATH_LINE}\` (tambahkan ke profil shell agar tetap berlaku) · Linux: \`sudo apt install ffmpeg\` · Windows: \`${WINGET_COMMAND}\``],
    ['whisper-cli', 'Mengubah ucapan menjadi teks berpenanda waktu. Dibutuhkan untuk caption dan momen bernilai.', `macOS: \`brew install whisper-cpp\` · Linux: bangun dari [repositorinya](${WHISPER_REPO_URL}), seperti di [panduan caption](${DOCS_CAPTIONS_URL}) · Windows: \`${WHISPER_WINDOWS_ZIP}\` dari [rilis whisper.cpp](${WHISPER_RELEASES_URL}), versi x64; panduannya tidak menyebut versi untuk arm64`],
    ['ggml-base.bin', `Model ucapan dasar, sekitar ${MODEL_SIZE_MB} MB. Dibutuhkan bersama whisper-cli.`, `[Unduh dari Hugging Face](${MODEL_URL}) atau jalankan \`${MODEL_COMMANDS[0]}\` (\`curl.exe\` di Windows), lalu \`${MODEL_COMMANDS[1]}\`, yang memeriksa SHA-256-nya dan menyalinnya. Untuk model yang lebih besar, misalnya \`${LARGER_MODELS[0]}\`, unduh filenya seperti di [panduan caption](${DOCS_LARGER_MODEL_URL}), lalu isi \`${MODEL_ENV}\` dengan path lengkapnya; Trady tidak memeriksa model itu`],
    ['yt-dlp', 'Mengambil video YouTube atau TikTok, hanya jika tautan menyala. Dibutuhkan untuk tautan saja.', YTDLP_COMMANDS.map((c) => `\`${c}\``).join(' · ')],
  ],
  checkTitle: 'Periksa hasilnya',
  checkLede: `\`trady doctor\` menampilkan setiap program yang ditemukan dan model yang dipakai, serta mencetak perintah untuk yang kurang. Untuk menghapus Trady nanti, ikuti [langkah penghapusannya](${DOCS_INSTALL_URL}#uninstall): menghapus \`~/.trady\` berarti menghapus catatan Anda dan klip di \`~/.trady/exports\`.`,
  firstRun: 'jalankan pertama',
  firstRunFoot: 'Baris di antaranya bergantung pada komputer Anda',
  art: 'Satu arsip, diperiksa dengan checksums.txt, menjadi satu file: trady.',
}

export const DOWNLOAD: Record<Locale, DownloadText> = { en, id }
