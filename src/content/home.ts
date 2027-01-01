/**
 * The words of the home page, in both languages. Every number about the demo comes from the run's
 * own output (lib/demo-run.ts), so the page and the clip cannot disagree; every other fact is the
 * released command line's (lib/cli-facts.ts). Text in backticks is drawn as code.
 */
import {
  EXIT_TIMEOUT,
  LATEST_RELEASE,
  LINKS_ON_COMMAND,
  MAX_CLIP_SECONDS,
  MAX_MOMENTS,
  MCP_COMMAND,
  MIN_CLIP_SECONDS,
  MODEL_SIZE_MB,
  momentCount,
  PRIVACY_TEST_URL,
  SECONDS_PER_MOMENT,
  STORE_CIPHER,
} from '@/lib/cli-facts'
import { clock, DEMO, DEMO_RECORDING, pickedMoment } from '@/lib/demo-run'
import type { Locale } from '@/lib/i18n'

const moment = pickedMoment()
const total = clock(DEMO_RECORDING.durationSec)
const end = clock(moment.end_sec)
const clipSeconds = Math.round(moment.end_sec - moment.start_sec)
const size = `${DEMO_RECORDING.width} × ${DEMO_RECORDING.height}`
/** How many moments the scorer looks for in the demo recording: one, at 2:32 (score.go:288). */
const demoMoments = momentCount(DEMO_RECORDING.durationSec)
const minutesPerMoment = SECONDS_PER_MOMENT / 60

export interface HomeText {
  h1: string
  lede: string
  install: string
  watch: string
  proofFree: string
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
  h1: 'Turn recordings into captioned clips',
  lede: `Give Trady a talk, a podcast or a recorded stream, on your own computer. It transcribes it, scores every ${MIN_CLIP_SECONDS} to ${MAX_CLIP_SECONDS} second stretch, and cuts the best with captions that light up word by word. The file never leaves your disk, and your AI agent can run every step.`,
  install: 'Install Trady',
  watch: `Watch the ${clipSeconds} s clip`,
  proofFree: 'Free and open source, AGPL-3.0',
  numbersTitle: 'The demo, timed on a laptop',
  numbersLede: `Timed with Trady ${DEMO.version} on Apple silicon, from the file to a finished clip. The newest release is ${LATEST_RELEASE}.`,
  stats: [
    ['The recording', `${DEMO_RECORDING.file}, ${size}`],
    ['Seconds to transcribe', 'whisper.cpp, base model'],
    ['Seconds to cut and caption', 'ffmpeg with libass'],
    ['Network calls', `no network code in ${LATEST_RELEASE}`],
  ],
  demoTitle: `The ${clipSeconds} second clip Trady cut from a ${total} recording`,
  demoLede: `Trady scored the stretch from 0:00 to ${end} at ${moment.score}, cut it, and burned in captions that fill with yellow as each word is spoken. This is that file.`,
  clipLabel: `The demo clip, ${clipSeconds} seconds, captions burned in`,
  playClip: 'Play the clip',
  pauseClip: 'Pause the clip',
  lookingTitle: 'What you are looking at',
  lookingBody: `A talk we wrote and a synthetic voice read, run through the released command line. Every line beside this is what it printed. Trady looks for one moment in every ${minutesPerMoment} minutes of a recording, up to ${MAX_MOMENTS}, so this ${total} file gave ${demoMoments === 1 ? 'one' : demoMoments}.`,
  styleFact: 'up to four words a line',
  termTitle: 'four commands, output trimmed',
  termFoot: 'Run on a laptop with Apple silicon',
  catalogTitle: 'From a recording to captioned clips',
  catalogLede: 'Start from a file, or a YouTube or TikTok link with links on. Streams and meetings come next. Each card says whether it works today.',
  shareTitle: 'Trady cuts the clips. Kongkow posts them.',
  shareLede: 'Kongkow is our command line for social media. It already posts to Telegram, Mastodon and Bluesky from your own computer. Once Trady hands it the clips, one agent can take a recording all the way to a post.',
  meetKongkow: 'Meet Kongkow',
  fromTrady: 'From Trady: coming soon',
  kongkowText: 'One command posts the clip to every channel you keep in Kongkow.',
  kongkowPosts: 'Kongkow posts today to',
  flowTitle: 'Four commands, or only the last one',
  flowLede: `\`trady clip create\` runs whatever step is missing, so one command takes a new recording all the way to clips. A long run goes on in the background. The command waits one minute for it; a run still going then exits ${EXIT_TIMEOUT} and prints its run ID, and \`--attach ID\` reads on. \`--wait 0\` returns at once, \`--stop\` ends a run, and one transcript or cut works at a time.`,
  steps: [
    'ffprobe reads the length, the size and the codec.',
    'whisper.cpp writes every word with its time, on your computer.',
    `Every ${MIN_CLIP_SECONDS} to ${MAX_CLIP_SECONDS} s stretch is scored; the best here scored ${moment.score}.`,
    `ffmpeg cuts ${DEMO.clipFile} and burns in the captions.`,
  ],
  agentTitle: 'Your agent runs the same commands',
  agentLede: '`-o json` on any command, `TRADY_AGENT=1` so it never waits for a yes, and `trady schema` to learn the rest. One `trady agent skill install` teaches it.',
  mcp: `A local MCP server for the commands an agent may run: \`${MCP_COMMAND}\`.`,
  threadLabel: 'An agent cuts a clip with Trady',
  you: 'You',
  yourAgent: 'Your agent',
  ask: `Cut the best moment out of ${DEMO_RECORDING.file}.`,
  privateTitle: 'The recording stays on your disk',
  privateLede: `Cutting, transcripts and captions never touch the network. Trady has no network code, and [a test in its repository](${PRIVACY_TEST_URL}) fails if any gets in. Links are off until you turn them on. Then Trady starts the yt-dlp you installed, and yt-dlp fetches the link you gave, so that site sees the link and your IP address. Ask it:`,
  points: [
    ['Sealed records', `Transcripts, moments and runs are kept in ~/.trady, sealed with ${STORE_CIPHER}. The key is in the macOS keychain, in store.key, or comes from a generated passphrase in TRADY_VAULT_PASS. A chat file you give is read here, and only message counts per second are used.`],
    ['Four downloads, each yours to run', 'Trady, ffmpeg, whisper-cli and the speech model; for links, also yt-dlp. Trady downloads none of them by itself.'],
    ['The cloud, only if you choose it', 'Rendering on our computers is coming soon, and nothing is sent unless you send it.'],
  ],
  faqTitle: 'Questions before you start',
  faqLede: 'The guides on GitHub hold the long answers.',
  readDocs: 'Read the docs',
  faq: [
    ['What is Trady?', `Trady is a free, open-source command line that turns a recording into short captioned clips on your own computer. It transcribes the talk with whisper.cpp, scores every ${MIN_CLIP_SECONDS} to ${MAX_CLIP_SECONDS} second stretch, and cuts the best ones with ffmpeg, burning in captions word by word. You or your AI agent run it.`],
    ['Does it cost anything, or need an account?', 'The command line is free, needs no account, and is open source under AGPL-3.0. For use AGPL-3.0 does not allow there is a commercial licence: see `COMMERCIAL_LICENSE.md` in the repository.'],
    ['Which systems does it run on?', `Trady is one file for macOS, Linux and Windows, each on amd64 and arm64. Install it with Homebrew, Scoop, the install script or a release archive. Clips need ffmpeg with libass; captions and scored moments also need whisper-cli and a speech model of about ${MODEL_SIZE_MB} MB. \`trady doctor\` names what is missing.`],
    ['Does my recording leave my computer?', `No. Trady cuts, transcribes and captions on your computer, and has no network code; \`trady doctor\` prints network: none while links are off. With links on, your yt-dlp sends the video site the link and your IP address. Its records of transcripts, moments and runs stay in ~/.trady, sealed with ${STORE_CIPHER}. Nothing is uploaded, and no account is needed.`],
    ['How is it different from a web clipping service?', 'A web clipping service asks you to upload the recording to its servers and finds moments its own way. Trady keeps the file on your computer, scores the transcript by cue words, questions, numbers and pace, can add loud peaks, chat spikes and scene changes, lets you or your agent pick instead, and costs nothing under AGPL-3.0.'],
    ['What else do I install?', `Three more downloads: ffmpeg (with libass to burn in captions) for every clip, and whisper-cli with the base model of about ${MODEL_SIZE_MB} MB for captions and scored moments. For links, also yt-dlp. Trady downloads none of them; \`trady doctor\` prints the command for each one missing.`],
    ['Does it work with Indonesian recordings?', 'Yes. whisper.cpp finds the language by itself, or `trady transcript create NAME --language id` names it. A larger model, used when `TRADY_WHISPER_MODEL` names its file, is more accurate and slower. Moments are scored with Indonesian cue words, as well as questions, numbers and speech pace.'],
    ['Can it cut a video from YouTube or TikTok?', `Yes. A person turns links on once with \`${LINKS_ON_COMMAND}\`; then \`trady source add LINK\` has the yt-dlp you installed fetch that one video. For videos you own or may use.`],
    ['How do the clips reach social media?', 'Today they land in a folder you choose. Handing them to Kongkow, our command line for social media, is coming soon.'],
  ],
  closeTitle: 'Install Trady and cut tonight’s recording',
  closeLede: 'One file, free and open source. `trady doctor` then names what else to install.',
  getTrady: 'Get Trady',
  readSource: 'Read the source',
  sceneAlt: `A frame of the demo clip: someone at a kitchen table with a loaf of bread and a microphone, and the burned-in caption So what changed, honestly, its spoken words yellow.`,
  score: 'score',
}

const id: HomeText = {
  h1: 'Ubah rekaman jadi klip ber-caption',
  lede: `Berikan ceramah, podcast, atau rekaman siaran ke Trady, di komputer Anda sendiri. Trady mentranskripsinya, menilai setiap bagian ${MIN_CLIP_SECONDS} sampai ${MAX_CLIP_SECONDS} detik, lalu memotong yang terbaik dengan caption yang menyala kata demi kata. Filenya tidak pernah keluar dari disk Anda, dan agen AI Anda bisa menjalankan setiap langkah.`,
  install: 'Pasang Trady',
  watch: `Tonton klip ${clipSeconds} detik`,
  proofFree: 'Gratis dan bersumber terbuka, AGPL-3.0',
  numbersTitle: 'Demonya, diukur di laptop',
  numbersLede: `Diukur dengan Trady ${DEMO.version} di Apple silicon, dari file sampai klip jadi. Rilis terbarunya ${LATEST_RELEASE}.`,
  stats: [
    ['Rekamannya', `${DEMO_RECORDING.file}, ${size}`],
    ['Detik untuk transkripsi', 'whisper.cpp, model dasar'],
    ['Detik untuk memotong dan caption', 'ffmpeg dengan libass'],
    ['Panggilan jaringan', `tanpa kode jaringan di ${LATEST_RELEASE}`],
  ],
  demoTitle: `Klip ${clipSeconds} detik yang dipotong Trady dari rekaman ${total}`,
  demoLede: `Trady memberi skor ${moment.score} pada bagian 0:00 sampai ${end}, memotongnya, lalu menyatukan caption yang terisi kuning saat tiap kata diucapkan. Inilah filenya.`,
  clipLabel: `Klip demo, ${clipSeconds} detik, caption menyatu`,
  playClip: 'Putar klipnya',
  pauseClip: 'Jeda klipnya',
  lookingTitle: 'Yang Anda lihat',
  lookingBody: `Ceramah yang kami tulis dan dibacakan suara sintetis, dijalankan dengan program versi rilis. Setiap baris di sampingnya adalah cetakannya. Trady mencari satu momen dalam setiap ${minutesPerMoment} menit rekaman, paling banyak ${MAX_MOMENTS}, jadi file ${total} ini menghasilkan ${demoMoments === 1 ? 'satu' : demoMoments}.`,
  styleFact: 'sampai empat kata per baris',
  termTitle: 'empat perintah, keluaran dipangkas',
  termFoot: 'Dijalankan di laptop Apple silicon',
  catalogTitle: 'Dari rekaman sampai klip ber-caption',
  catalogLede: 'Mulai dari file, atau tautan YouTube atau TikTok setelah tautan dinyalakan. Siaran dan rapat menyusul. Setiap kartu menyebut apakah sudah berjalan hari ini.',
  shareTitle: 'Trady memotong klipnya. Kongkow mengunggahnya.',
  shareLede: 'Kongkow adalah program command line kami untuk media sosial. Kongkow sudah bisa mengunggah ke Telegram, Mastodon, dan Bluesky dari komputer Anda sendiri. Setelah Trady menyerahkan klipnya ke Kongkow, satu agen bisa membawa rekaman sampai menjadi unggahan.',
  meetKongkow: 'Kenali Kongkow',
  fromTrady: 'Dari Trady: segera hadir',
  kongkowText: 'Satu perintah mengunggah klip ke setiap kanal yang Anda simpan di Kongkow.',
  kongkowPosts: 'Kongkow mengunggah hari ini ke',
  flowTitle: 'Empat perintah, atau cukup yang terakhir',
  flowLede: `\`trady clip create\` menjalankan langkah yang belum ada, jadi satu perintah membawa rekaman baru sampai menjadi klip. Proses panjang berjalan di latar belakang. Perintah itu menunggunya satu menit; proses yang masih berjalan lalu keluar dengan kode ${EXIT_TIMEOUT} dan mencetak ID prosesnya, dan \`--attach ID\` membaca lanjutannya. \`--wait 0\` langsung kembali, \`--stop\` menghentikan proses, dan hanya satu transkripsi atau pemotongan yang berjalan pada satu waktu.`,
  steps: [
    'ffprobe membaca panjang, ukuran, dan codec.',
    'whisper.cpp menulis setiap kata beserta waktunya, di komputer Anda.',
    `Setiap bagian ${MIN_CLIP_SECONDS} sampai ${MAX_CLIP_SECONDS} detik dinilai; yang terbaik di sini mendapat ${moment.score}.`,
    `ffmpeg memotong ${DEMO.clipFile} dan menyatukan caption.`,
  ],
  agentTitle: 'Agen Anda menjalankan perintah yang sama',
  agentLede: '`-o json` di perintah mana pun, `TRADY_AGENT=1` agar tidak menunggu konfirmasi, dan `trady schema` untuk mempelajari sisanya. Satu kali `trady agent skill install` sudah mengajarinya.',
  mcp: `Server MCP lokal untuk perintah yang boleh dijalankan agen: \`${MCP_COMMAND}\`.`,
  threadLabel: 'Agen memotong klip dengan Trady',
  you: 'Anda',
  yourAgent: 'Agen Anda',
  ask: `Potong momen terbaik dari ${DEMO_RECORDING.file}.`,
  privateTitle: 'Rekaman tetap di disk Anda',
  privateLede: `Pemotongan, transkrip, dan caption tidak pernah memakai jaringan. Trady tidak memiliki kode jaringan, dan [pengujian di repositorinya](${PRIVACY_TEST_URL}) gagal jika ada yang masuk. Tautan mati sampai Anda menyalakannya. Setelah itu, Trady menjalankan yt-dlp yang Anda pasang, dan yt-dlp mengambil tautan yang Anda berikan, sehingga situs itu melihat tautan dan alamat IP Anda. Tanyakan saja:`,
  points: [
    ['Catatan tersegel', `Transkrip, momen, dan proses disimpan di ~/.trady, tersegel dengan ${STORE_CIPHER}. Kuncinya ada di rantai kunci macOS, di store.key, atau berasal dari passphrase acak di TRADY_VAULT_PASS. File obrolan yang Anda berikan dibaca di sini, dan hanya jumlah pesan per detik yang dipakai.`],
    ['Empat unduhan, semuanya Anda jalankan sendiri', 'Trady, ffmpeg, whisper-cli, dan model ucapan; untuk tautan, juga yt-dlp. Trady tidak mengunduh satu pun sendiri.'],
    ['Cloud, hanya jika Anda memilihnya', 'Render di komputer kami segera hadir, dan tidak ada yang terkirim kecuali Anda mengirimnya.'],
  ],
  faqTitle: 'Pertanyaan sebelum memulai',
  faqLede: 'Panduan di GitHub memuat jawaban lengkapnya.',
  readDocs: 'Baca dokumentasi',
  faq: [
    ['Apa itu Trady?', `Trady adalah program command line gratis dan bersumber terbuka yang mengubah rekaman menjadi klip pendek ber-caption di komputer Anda sendiri. Trady mentranskripsi ucapan dengan whisper.cpp, menilai setiap bagian ${MIN_CLIP_SECONDS} sampai ${MAX_CLIP_SECONDS} detik, lalu memotong yang terbaik dengan ffmpeg dan menyatukan caption kata demi kata. Anda atau agen AI Anda yang menjalankannya.`],
    ['Apakah Trady berbayar atau perlu akun?', 'Program command line Trady gratis, tanpa akun, dan bersumber terbuka di bawah AGPL-3.0. Untuk penggunaan yang tidak diizinkan AGPL-3.0 ada lisensi komersial: lihat `COMMERCIAL_LICENSE.md` di repositori.'],
    ['Di sistem apa Trady berjalan?', `Trady adalah satu file untuk macOS, Linux, dan Windows, masing-masing untuk amd64 dan arm64. Pasang lewat Homebrew, Scoop, skrip pemasangan, atau arsip rilis. Klip membutuhkan ffmpeg dengan libass; caption dan momen bernilai juga membutuhkan whisper-cli dan model ucapan sekitar ${MODEL_SIZE_MB} MB. \`trady doctor\` menyebut yang belum ada.`],
    ['Apakah rekaman saya keluar dari komputer?', `Tidak. Trady memotong, mentranskripsi, dan memberi caption di komputer Anda, dan tidak memiliki kode jaringan; \`trady doctor\` mencetak network: none selama tautan mati. Jika tautan menyala, yt-dlp Anda mengirim tautan dan alamat IP Anda ke situs video. Catatan transkrip, momen, dan proses tetap di ~/.trady, tersegel dengan ${STORE_CIPHER}. Tidak ada yang diunggah, dan tidak perlu akun.`],
    ['Apa bedanya dengan layanan klip berbasis web?', 'Layanan klip berbasis web meminta Anda mengunggah rekaman ke servernya dan mencari momen dengan caranya sendiri. Trady menyimpan file di komputer Anda, menilai transkrip dari kata kunci, pertanyaan, angka, dan tempo, bisa menambahkan suara keras, lonjakan obrolan, dan pergantian adegan, membiarkan Anda atau agen Anda memilih sendiri, dan gratis di bawah AGPL-3.0.'],
    ['Apa lagi yang perlu dipasang?', `Tiga unduhan lagi: ffmpeg (dengan libass agar caption menyatu) untuk setiap klip, serta whisper-cli dan model dasar sekitar ${MODEL_SIZE_MB} MB untuk caption dan momen bernilai. Untuk tautan, juga yt-dlp. Trady tidak mengunduh satu pun; \`trady doctor\` menulis perintah untuk tiap yang kurang.`],
    ['Apakah rekaman berbahasa Indonesia bisa?', 'Bisa. whisper.cpp mengenali bahasanya sendiri, atau `trady transcript create NAME --language id` menyebutkannya. Model yang lebih besar, yang dipakai jika `TRADY_WHISPER_MODEL` menunjuk filenya, lebih akurat dan lebih lambat. Momen dinilai dengan kata kunci bahasa Indonesia, serta pertanyaan, angka, dan tempo bicara.'],
    ['Bisakah memotong video dari YouTube atau TikTok?', `Bisa. Seseorang menyalakan tautan sekali dengan \`${LINKS_ON_COMMAND}\`; lalu \`trady source add LINK\` membuat yt-dlp yang Anda pasang mengambil video itu saja. Untuk video milik Anda atau yang boleh Anda pakai.`],
    ['Bagaimana klipnya sampai ke media sosial?', 'Hari ini klip tersimpan di folder pilihan Anda. Menyerahkannya ke Kongkow, program command line kami untuk media sosial, segera hadir.'],
  ],
  closeTitle: 'Pasang Trady dan potong rekaman malam ini',
  closeLede: 'Satu file, gratis dan bersumber terbuka. Lalu `trady doctor` menyebut apa lagi yang perlu dipasang.',
  getTrady: 'Dapatkan Trady',
  readSource: 'Baca kode sumbernya',
  sceneAlt: 'Satu bingkai klip demo: seseorang di meja dapur dengan roti dan mikrofon, dan caption menyatu So what changed, honestly, kata yang sudah diucapkan berwarna kuning.',
  score: 'skor',
}

export const HOME: Record<Locale, HomeText> = { en, id }

/** The four commands of the rail, each with the anchor of its row in the docs' command table. */
export const FLOW_COMMANDS = [
  ['source-add', `trady source add ${DEMO_RECORDING.name} ./${DEMO_RECORDING.file}`],
  ['transcript-create', `trady transcript create ${DEMO_RECORDING.name}`],
  ['moment-create', `trady moment create ${DEMO_RECORDING.name}`],
  ['clip-create', `trady clip create ${DEMO_RECORDING.name} --to ./clips`],
] as const
