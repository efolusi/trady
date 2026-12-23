/**
 * The words of the home page, in both languages. Every number about the demo comes from the run's
 * own output (lib/demo-run.ts), so the page and the clip cannot disagree; every other fact is the
 * released command line's (lib/cli-facts.ts). Text in backticks is drawn as code.
 */
import { MAX_CLIP_SECONDS, MIN_CLIP_SECONDS, MODEL_SIZE_MB, STORE_CIPHER } from '@/lib/cli-facts'
import { clock, DEMO, DEMO_RECORDING, pickedMoment } from '@/lib/demo-run'
import type { Locale } from '@/lib/i18n'

const moment = pickedMoment()
const total = clock(DEMO_RECORDING.durationSec)
const end = clock(moment.end_sec)
const clipSeconds = Math.round(moment.end_sec - moment.start_sec)
const size = `${DEMO_RECORDING.width} × ${DEMO_RECORDING.height}`

export interface HomeText {
  h1: string
  lede: string
  install: string
  watch: string
  proofFree: string
  marqueeLabel: string
  numbersTitle: string
  numbersLede: string
  stats: ReadonlyArray<readonly [label: string, hint: string]>
  demoTitle: string
  demoLede: string
  clipLabel: string
  playClip: string
  pauseClip: string
  lookingTitle: string
  lookingBody: string
  styleFact: string
  termTitle: string
  termFoot: string
  catalogTitle: string
  catalogLede: string
  shareTitle: string
  shareLede: string
  meetKongkow: string
  fromTrady: string
  kongkowText: string
  kongkowPosts: string
  flowTitle: string
  flowLede: string
  steps: readonly [string, string, string, string]
  agentTitle: string
  agentLede: string
  mcp: string
  threadLabel: string
  you: string
  yourAgent: string
  ask: string
  privateTitle: string
  privateLede: string
  points: ReadonlyArray<readonly [title: string, body: string]>
  faqTitle: string
  faqLede: string
  readDocs: string
  faq: ReadonlyArray<readonly [question: string, answer: string]>
  closeTitle: string
  closeLede: string
  getTrady: string
  readSource: string
  sceneAlt: string
  score: string
}

const en: HomeText = {
  h1: 'Turn long recordings into captioned clips',
  lede: `Give Trady a talk, a podcast or a stream, on your own computer. It transcribes it, scores every ${MIN_CLIP_SECONDS} to ${MAX_CLIP_SECONDS} second stretch, and cuts the best with captions that light up word by word. The file never leaves your disk, and your AI agent can run every step.`,
  install: 'Install Trady',
  watch: `Watch the ${clipSeconds} s clip`,
  proofFree: 'Free and open source, AGPL-3.0',
  marqueeLabel: 'Commands of trady v1.0.0',
  numbersTitle: 'The demo, timed on a laptop',
  numbersLede: 'Trady v1.0.0 on Apple silicon, from the file to a finished clip.',
  stats: [
    ['The recording', `${DEMO_RECORDING.file}, ${size}`],
    ['Seconds to transcribe', 'whisper.cpp, base model'],
    ['Seconds to cut and caption', 'ffmpeg with libass'],
    ['Network calls', 'no network code in v1.0.0'],
  ],
  demoTitle: `The ${clipSeconds} second clip Trady cut from a ${total} recording`,
  demoLede: `Trady scored the stretch from 0:00 to ${end} at ${moment.score}, cut it, and burned in captions that fill with yellow as each word is spoken. This is that file.`,
  clipLabel: `The demo clip, ${clipSeconds} seconds, captions burned in`,
  playClip: 'Play the clip',
  pauseClip: 'Pause the clip',
  lookingTitle: 'What you are looking at',
  lookingBody: 'A talk we wrote and a synthetic voice read, run through the released command line. Every line beside this is what it printed.',
  styleFact: 'up to four words a line',
  termTitle: 'four commands, output trimmed',
  termFoot: 'Run on a laptop with Apple silicon',
  catalogTitle: 'From any recording to clips worth posting',
  catalogLede: 'Start from a file you already have. Links from YouTube and TikTok, streams and meetings come next. Each card says whether it works today.',
  shareTitle: 'Trady cuts the clips. kongkow posts them.',
  shareLede: 'kongkow is our command line for social media. It already posts to Telegram, Mastodon and Bluesky from your own computer. Handing it Trady’s clips is coming soon, so one agent can take a recording all the way to a post.',
  meetKongkow: 'Meet kongkow',
  fromTrady: 'From Trady: coming soon',
  kongkowText: 'One command posts the clip to every channel you keep in kongkow.',
  kongkowPosts: 'kongkow posts today to',
  flowTitle: 'Four commands, or only the last one',
  flowLede: '`trady clip create` runs whatever step is missing, so one command takes a new recording all the way to clips.',
  steps: [
    'ffprobe reads the length, the size and the codec.',
    'whisper.cpp writes every word with its time, on your computer.',
    `Every ${MIN_CLIP_SECONDS} to ${MAX_CLIP_SECONDS} s stretch is scored; the best here scored ${moment.score}.`,
    `ffmpeg cuts ${DEMO.clipFile} and burns in the captions.`,
  ],
  agentTitle: 'Your agent runs the same commands',
  agentLede: '`-o json` on any command, `TRADY_AGENT=1` so it never waits for a yes, and `trady schema` to learn the rest. One `trady agent skill install` teaches it.',
  mcp: 'A local MCP server over the same commands.',
  threadLabel: 'An agent cuts a clip with Trady',
  you: 'You',
  yourAgent: 'Your agent',
  ask: `Cut the best moment out of ${DEMO_RECORDING.file}.`,
  privateTitle: 'The recording stays on your disk',
  privateLede: 'Cutting, transcripts and captions never touch the network. In v1.0.0 there is no network code at all, and a test in the repository keeps it out. When links arrive, a link is fetched only when you give one. Ask it:',
  points: [
    ['Sealed records', `Transcripts, moments and runs are kept in ~/.trady, sealed with ${STORE_CIPHER}.`],
    ['Two downloads, both yours to run', 'The installer and the speech model. Trady installs nothing by itself.'],
    ['The cloud, only if you choose it', 'Rendering on our computers is coming soon, and nothing is sent unless you send it.'],
  ],
  faqTitle: 'Questions people ask first',
  faqLede: 'The guides on GitHub hold the long answers.',
  readDocs: 'Read the docs',
  faq: [
    ['What is Trady?', `Trady is a free, open-source command line that turns a long recording into short captioned clips on your own computer. It transcribes the talk with whisper.cpp, scores every ${MIN_CLIP_SECONDS} to ${MAX_CLIP_SECONDS} second stretch, and cuts the best ones with ffmpeg, burning in captions word by word. You or your AI agent run it.`],
    ['Does it cost anything, or need an account?', 'The command line is free, needs no account, and is open source under AGPL-3.0. For use AGPL-3.0 does not allow there is a commercial licence: see `COMMERCIAL_LICENSE.md` in the repository.'],
    ['Which systems does it run on?', `Trady is one file for macOS, Linux and Windows, each on amd64 and arm64. Install it with Homebrew, Scoop, the install script or a release archive. It also needs ffmpeg with libass, whisper-cli and a speech model of about ${MODEL_SIZE_MB} MB, which \`trady doctor\` names when one is missing.`],
    ['Does my recording leave my computer?', `No. Trady cuts, transcribes and captions on your computer, and version 1.0.0 has no network code at all; \`trady doctor\` prints network: none. Its records of transcripts, moments and runs stay in ~/.trady, sealed with ${STORE_CIPHER}. Nothing is uploaded, and no account is needed.`],
    ['How is it different from a web clipping service?', 'A web clipping service asks you to upload the recording to its servers and finds moments its own way. Trady keeps the file on your computer, scores the transcript by cue words, questions, numbers and pace, lets you or your agent pick instead, and costs nothing under AGPL-3.0.'],
    ['What else do I install?', `ffmpeg (with libass to burn in captions), whisper-cli and the base model of about ${MODEL_SIZE_MB} MB. Trady downloads none of them; \`trady doctor\` prints the command for each one missing.`],
    ['Does it work with Indonesian recordings?', 'Yes. whisper.cpp detects the language by itself, and larger models are more accurate. The cue words of the moment scoring are English, but questions, numbers and speech pace still count.'],
    ['Can it cut a video from YouTube or TikTok?', 'Today Trady cuts recordings on your disk. Links from YouTube and TikTok are coming soon.'],
    ['How do the clips reach social media?', 'Today they land in a folder you choose. Handing them to kongkow, our command line for social media, is coming soon.'],
  ],
  closeTitle: 'Install Trady and cut tonight’s recording',
  closeLede: 'One file, free and open source. `trady doctor` then names what else to install.',
  getTrady: 'Get Trady',
  readSource: 'Read the source',
  sceneAlt: `A frame of the demo clip: someone at a kitchen table with a loaf of bread and a microphone, and the burned-in caption So what changed, honestly, its spoken words yellow.`,
  score: 'score',
}

const id: HomeText = {
  h1: 'Ubah rekaman panjang jadi klip ber-caption',
  lede: `Berikan ceramah, siniar, atau siaran langsung ke Trady, di komputer Anda sendiri. Trady mentranskripsinya, menilai setiap bagian ${MIN_CLIP_SECONDS} sampai ${MAX_CLIP_SECONDS} detik, lalu memotong yang terbaik dengan caption yang menyala kata demi kata. Berkasnya tidak pernah keluar dari disk Anda, dan agen AI Anda bisa menjalankan setiap langkah.`,
  install: 'Pasang Trady',
  watch: `Tonton klip ${clipSeconds} detik`,
  proofFree: 'Gratis dan bersumber terbuka, AGPL-3.0',
  marqueeLabel: 'Perintah trady v1.0.0',
  numbersTitle: 'Demonya, diukur di laptop',
  numbersLede: 'Trady v1.0.0 di Apple silicon, dari berkas sampai klip jadi.',
  stats: [
    ['Rekamannya', `${DEMO_RECORDING.file}, ${size}`],
    ['Detik untuk transkripsi', 'whisper.cpp, model dasar'],
    ['Detik untuk memotong dan caption', 'ffmpeg dengan libass'],
    ['Panggilan jaringan', 'tanpa kode jaringan di v1.0.0'],
  ],
  demoTitle: `Klip ${clipSeconds} detik yang dipotong Trady dari rekaman ${total}`,
  demoLede: `Trady memberi skor ${moment.score} pada bagian 0:00 sampai ${end}, memotongnya, lalu menyatukan caption yang terisi kuning saat tiap kata diucapkan. Inilah berkasnya.`,
  clipLabel: `Klip demo, ${clipSeconds} detik, caption menyatu`,
  playClip: 'Putar klipnya',
  pauseClip: 'Jeda klipnya',
  lookingTitle: 'Yang Anda lihat',
  lookingBody: 'Ceramah yang kami tulis dan dibacakan suara sintetis, dijalankan dengan program versi rilis. Setiap baris di sampingnya adalah cetakannya.',
  styleFact: 'sampai empat kata per baris',
  termTitle: 'empat perintah, keluaran dipangkas',
  termFoot: 'Dijalankan di laptop Apple silicon',
  catalogTitle: 'Dari rekaman apa pun sampai klip yang layak diunggah',
  catalogLede: 'Mulai dari berkas yang sudah Anda punya. Tautan dari YouTube dan TikTok, siaran, dan rapat menyusul. Setiap kartu menyebut apakah sudah berjalan hari ini.',
  shareTitle: 'Trady memotong klipnya. kongkow mengunggahnya.',
  shareLede: 'kongkow adalah program baris perintah kami untuk media sosial. kongkow sudah bisa mengunggah ke Telegram, Mastodon, dan Bluesky dari komputer Anda sendiri. Menyerahkan klip Trady ke kongkow segera hadir, jadi satu agen bisa membawa rekaman sampai menjadi unggahan.',
  meetKongkow: 'Kenali kongkow',
  fromTrady: 'Dari Trady: segera hadir',
  kongkowText: 'Satu perintah mengunggah klip ke setiap kanal yang Anda simpan di kongkow.',
  kongkowPosts: 'kongkow mengunggah hari ini ke',
  flowTitle: 'Empat perintah, atau cukup yang terakhir',
  flowLede: '`trady clip create` menjalankan langkah yang belum ada, jadi satu perintah membawa rekaman baru sampai menjadi klip.',
  steps: [
    'ffprobe membaca panjang, ukuran, dan codec.',
    'whisper.cpp menulis setiap kata beserta waktunya, di komputer Anda.',
    `Setiap bagian ${MIN_CLIP_SECONDS} sampai ${MAX_CLIP_SECONDS} detik dinilai; yang terbaik di sini mendapat ${moment.score}.`,
    `ffmpeg memotong ${DEMO.clipFile} dan menyatukan caption.`,
  ],
  agentTitle: 'Agen Anda menjalankan perintah yang sama',
  agentLede: '`-o json` di perintah mana pun, `TRADY_AGENT=1` agar tidak menunggu konfirmasi, dan `trady schema` untuk mempelajari sisanya. Satu kali `trady agent skill install` sudah mengajarinya.',
  mcp: 'Server MCP lokal untuk perintah yang sama.',
  threadLabel: 'Agen memotong klip dengan Trady',
  you: 'Anda',
  yourAgent: 'Agen Anda',
  ask: `Potong momen terbaik dari ${DEMO_RECORDING.file}.`,
  privateTitle: 'Rekaman tetap di disk Anda',
  privateLede: 'Pemotongan, transkrip, dan caption tidak pernah memakai jaringan. Di v1.0.0 sama sekali tidak ada kode jaringan, dan pengujian di repositori menjaganya tetap di luar. Saat tautan hadir, tautan hanya diambil jika Anda memberikannya. Tanyakan saja:',
  points: [
    ['Catatan tersegel', `Transkrip, momen, dan proses disimpan di ~/.trady, tersegel dengan ${STORE_CIPHER}.`],
    ['Dua unduhan, keduanya Anda jalankan sendiri', 'Skrip pemasangan dan model ucapan. Trady tidak memasang apa pun sendiri.'],
    ['Cloud, hanya jika Anda memilihnya', 'Render di komputer kami segera hadir, dan tidak ada yang terkirim kecuali Anda mengirimnya.'],
  ],
  faqTitle: 'Yang sering ditanyakan',
  faqLede: 'Panduan di GitHub memuat jawaban lengkapnya.',
  readDocs: 'Baca dokumentasi',
  faq: [
    ['Apa itu Trady?', `Trady adalah program baris perintah gratis dan bersumber terbuka yang mengubah rekaman panjang menjadi klip pendek ber-caption di komputer Anda sendiri. Trady mentranskripsi ucapan dengan whisper.cpp, menilai setiap bagian ${MIN_CLIP_SECONDS} sampai ${MAX_CLIP_SECONDS} detik, lalu memotong yang terbaik dengan ffmpeg dan menyatukan caption kata demi kata. Anda atau agen AI Anda yang menjalankannya.`],
    ['Apakah Trady berbayar atau perlu akun?', 'Program baris perintahnya gratis, tanpa akun, dan bersumber terbuka di bawah AGPL-3.0. Untuk penggunaan yang tidak diizinkan AGPL-3.0 ada lisensi komersial: lihat `COMMERCIAL_LICENSE.md` di repositori.'],
    ['Di sistem apa Trady berjalan?', `Trady adalah satu berkas untuk macOS, Linux, dan Windows, masing-masing untuk amd64 dan arm64. Pasang lewat Homebrew, Scoop, skrip pemasangan, atau arsip rilis. Trady juga membutuhkan ffmpeg dengan libass, whisper-cli, dan model ucapan sekitar ${MODEL_SIZE_MB} MB; \`trady doctor\` menyebut yang belum ada.`],
    ['Apakah rekaman saya keluar dari komputer?', `Tidak. Trady memotong, mentranskripsi, dan memberi caption di komputer Anda, dan versi 1.0.0 sama sekali tidak punya kode jaringan; \`trady doctor\` mencetak network: none. Catatan transkrip, momen, dan proses tetap di ~/.trady, tersegel dengan ${STORE_CIPHER}. Tidak ada yang diunggah, dan tidak perlu akun.`],
    ['Apa bedanya dengan layanan klip berbasis web?', 'Layanan klip berbasis web meminta Anda mengunggah rekaman ke servernya dan mencari momen dengan caranya sendiri. Trady menyimpan berkas di komputer Anda, menilai transkrip dari kata kunci, pertanyaan, angka, dan tempo, membiarkan Anda atau agen Anda memilih sendiri, dan gratis di bawah AGPL-3.0.'],
    ['Apa lagi yang perlu dipasang?', `ffmpeg (dengan libass agar caption menyatu), whisper-cli, dan model dasar sekitar ${MODEL_SIZE_MB} MB. Trady tidak mengunduh satu pun; \`trady doctor\` menulis perintah untuk tiap yang kurang.`],
    ['Apakah rekaman berbahasa Indonesia bisa?', 'Bisa. whisper.cpp mengenali bahasanya sendiri, dan model yang lebih besar lebih akurat. Kata kunci penilaian momen masih berbahasa Inggris, tetapi pertanyaan, angka, dan tempo bicara tetap dihitung.'],
    ['Bisakah memotong video dari YouTube atau TikTok?', 'Hari ini Trady memotong rekaman yang ada di disk Anda. Tautan dari YouTube dan TikTok segera hadir.'],
    ['Bagaimana klipnya sampai ke media sosial?', 'Hari ini klip tersimpan di map pilihan Anda. Menyerahkannya ke kongkow, program baris perintah kami untuk media sosial, segera hadir.'],
  ],
  closeTitle: 'Pasang Trady dan potong rekaman malam ini',
  closeLede: 'Satu berkas, gratis dan bersumber terbuka. Lalu `trady doctor` menyebut apa lagi yang perlu dipasang.',
  getTrady: 'Dapatkan Trady',
  readSource: 'Baca kode sumbernya',
  sceneAlt: 'Satu bingkai klip demo: seseorang di meja dapur dengan roti dan mikrofon, dan caption menyatu So what changed, honestly, kata yang sudah diucapkan berwarna kuning.',
  score: 'skor',
}

export const HOME: Record<Locale, HomeText> = { en, id }

/** The commands of v1.0.0 the marquee runs past. */
export const MARQUEE_COMMANDS = [
  'source add', 'source list', 'source show', 'transcript create', 'transcript read', 'moment create', 'moment add',
  'moment list', 'clip create', 'clip list', 'style list', 'style show', 'engine list', 'engine test', 'model install',
  'model test', 'agent skill install', 'schema', 'doctor', 'status',
] as const

/** The four commands of the rail, each with the anchor of its row in the docs' command table. */
export const FLOW_COMMANDS = [
  ['source-add', `trady source add ${DEMO_RECORDING.name} ./${DEMO_RECORDING.file}`],
  ['transcript-create', `trady transcript create ${DEMO_RECORDING.name}`],
  ['moment-create', `trady moment create ${DEMO_RECORDING.name}`],
  ['clip-create', `trady clip create ${DEMO_RECORDING.name} --to ./clips`],
] as const

/** The burned-in caption line the drawing shows, and how many of its words are spoken in the frame. */
export const CAPTION_WORDS = ['So', 'what', 'changed,', 'honestly,'] as const
