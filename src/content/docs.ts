/**
 * The words of the docs page: the first run, install and the exit codes on this site, the guides on GitHub, and every
 * command of the newest release, grouped, each with the short text of internal/cli/table.go. Each row's id is the
 * anchor the home page's rail links to.
 */
import { EXIT_CODES, EXIT_TIMEOUT, LATEST_RELEASE, MCP_COMMAND } from '@/lib/cli-facts'
import type { GlyphName } from '@/lib/glyphs'
import type { Locale } from '@/lib/i18n'

const REPO = 'https://github.com/sgnd/trady'
const DOC = (file: string) => `${REPO}/blob/main/docs/features/${file}`

/** [anchor id, usage line] of each command, in the order of the table. */
export const COMMAND_ROWS = [
  [
    ['list', 'trady list'],
    ['status', 'trady status'],
    ['version', 'trady version'],
    ['schema', 'trady schema [COMMAND...]'],
    ['doctor', 'trady doctor'],
    ['config-get', 'trady config get [KEY]'],
    ['config-set', 'trady config set KEY VALUE'],
  ],
  [
    ['source-add', 'trady source add [NAME] PATH'],
    ['source-list', 'trady source list'],
    ['source-show', 'trady source show NAME'],
    ['source-remove', 'trady source remove NAME'],
  ],
  [
    ['transcript-create', 'trady transcript create NAME'],
    ['transcript-read', 'trady transcript read NAME'],
    ['transcript-remove', 'trady transcript remove NAME'],
  ],
  [
    ['moment-create', 'trady moment create NAME'],
    ['moment-add', 'trady moment add NAME --start SEC --end SEC'],
    ['moment-list', 'trady moment list NAME'],
    ['moment-remove', 'trady moment remove NAME ITEM'],
  ],
  [
    ['clip-create', 'trady clip create NAME --to DIR'],
    ['clip-list', 'trady clip list NAME'],
    ['style-list', 'trady style list'],
    ['style-show', 'trady style show STYLE'],
    ['style-export', 'trady style export STYLE --to FILE'],
  ],
  [
    ['engine-list', 'trady engine list'],
    ['engine-test', 'trady engine test [NAME...]'],
    ['engine-install', 'trady engine install NAME'],
    ['model-list', 'trady model list'],
    ['model-test', 'trady model test [NAME...]'],
    ['model-install', 'trady model install NAME --from FILE'],
    ['agent-skill-install', 'trady agent skill install'],
    ['agent-mcp-start', MCP_COMMAND],
  ],
] as const

/** The number of commands in the table, which the ledes state. */
const COUNT = COMMAND_ROWS.flat().length

/** Where the first-steps card and the footer's link of that name both go: the quick start at the top of this page. */
export const FIRST_STEPS = '/docs#first-steps'

export interface DocsText {
  h1: string
  lede: string
  quick: string
  /** Under the quick start: what clip create does with a run still going after its wait. */
  quickFoot: string
  guidesTitle: string
  /**
   * [glyph, title, text, where it leads]: a path of this site (`/download`, `/docs#errors`) or an https address on
   * GitHub. Each card says which, in onSite or onGithub.
   */
  cards: ReadonlyArray<readonly [GlyphName, string, string, string]>
  onSite: string
  onGithub: string
  commandsTitle: string
  commandsLede: string
  command: string
  what: string
  /** Group names and the text of each command, in COMMAND_ROWS order. */
  groups: ReadonlyArray<readonly [string, readonly string[]]>
  scrollHint: string
  errorsTitle: string
  errorsLede: string
  exitHead: readonly [string, string]
  /** The meaning of each exit code, in EXIT_CODES order. */
  exits: readonly string[]
  agentsTitle: string
  agentsLede: string
  skillComments: readonly [string, string]
  art: string
}

const en: DocsText = {
  h1: 'Trady docs',
  lede: 'Install, the first run and what an exit code means are on this site. The longer guides live beside the code on GitHub, in English, so they change in the same pull request as the command they describe. On macOS, the first command puts the key of Trady’s store in your login Keychain, which may ask for your password; set `TRADY_KEYCHAIN=off` before it to keep the key in a file instead.',
  quick: 'quick start',
  quickFoot: `clip create waits one minute; a run still going exits ${EXIT_TIMEOUT} with its run ID, and clip create ep1 --attach ID reads on`,
  guidesTitle: 'The guides',
  cards: [
    ['rocket', 'First steps', 'Add a recording, cut its clips and list them, in three commands.', FIRST_STEPS],
    ['download', 'Install', 'Homebrew, Scoop, the script or the archives, and the programs Trady needs.', '/download'],
    ['list-checks', 'Exit codes', 'What each exit code means, and where a failed command says what to do next.', '/docs#errors'],
    ['scissors', 'Clips', 'Moments, signals, picks, long runs and where the files go.', DOC('clips.md')],
    ['captions', 'Captions', 'whisper.cpp, the model, the spoken language, libass, the caption styles and style files.', DOC('captions.md')],
    ['link', 'Links', 'Turning links on, YouTube and TikTok videos fetched by your yt-dlp, and `--keep-info`.', DOC('links.md')],
    ['plug', 'MCP server', `\`${MCP_COMMAND}\` in your MCP client: the commands as tools on stdin and stdout.`, DOC('mcp.md')],
    ['lock', 'Store', '~/.trady, AES-256-GCM, and where the key lives.', DOC('store.md')],
    ['wifi-off', 'Privacy', 'No network code, what links send, and the test.', DOC('privacy.md')],
    ['code', 'Output', 'Text for people, JSON for agents, exit and error codes.', DOC('output.md')],
    ['bot', 'For AI agents', 'What an agent reads when it reads no skills.', `${REPO}/blob/main/AGENTS.md`],
    ['list-todo', 'Changelog', 'What changed in each release.', `${REPO}/blob/main/CHANGELOG.md`],
  ],
  onSite: 'On this site',
  onGithub: 'On GitHub, in English',
  commandsTitle: 'Which commands does Trady have?',
  commandsLede: `Trady ${LATEST_RELEASE} has the ${COUNT} commands below. Most are \`trady TYPE VERB NAME\`; a few general ones are one word, such as \`trady doctor\`. Every command takes \`-o json|text\` and \`--help\`; every command that changes something takes \`--dry-run\`.`,
  command: 'Command',
  what: 'What it does',
  groups: [
    ['General', ['List the recordings in Trady’s list: the same list as `trady source list`, in one word', 'Show the runs that go now and how the last ones ended', 'Show the version of Trady', 'Show every command, exit code and error code as data', 'Check the store, the engines and the models, with what to do next', 'Show the settings: links, and when and how it was set', 'Turn links on (a person, at a terminal) or off']],
    ['Recordings', ['Add a recording to Trady’s list, from a file or a YouTube or TikTok link (links on, with yt-dlp); without NAME, each file goes in under its own name, and several files go in at once; before any file is added, one that is no video or audio stops with `FILE_UNSUPPORTED` (exit 2), one Trady may not open or that is no regular file with `FILE_NOT_FOUND` (exit 3), and an ffprobe that does not start or crashes with `ENGINE_FAILED` (exit 1); without ffprobe, a file goes in with its length unknown; `--keep-info` also keeps a link’s subtitles and info file', 'List the recordings in Trady’s list; `trady list` prints the same list', 'Show a recording with its transcript, moments and clips', 'Take a recording and its records out of Trady’s list; a fetched one loses its folder too']],
    ['Transcript', ['Make the timed text of a recording with whisper.cpp; `--language CODE` names the spoken language, auto by default; a larger model is used when `TRADY_WHISPER_MODEL` names its file', 'Print the transcript of a recording', 'Remove the transcript of a recording']],
    ['Moments', ['Score the transcript and save the best moments; `--signals words,loudness,chat,scene` adds loud peaks, chat spikes and scene changes, `--chat FILE` a chat file', 'Pick a moment of a recording yourself', 'List the moments of a recording', 'Remove one moment, the picked moments or every moment']],
    ['Clips and styles', ['Cut the moments of a recording into captioned clips, and name every file it wrote by its full path (`files` in JSON); without `--to`, they go into a folder under `~/.trady/exports`. `--style` takes a built-in style or a style file; `--captions burn|file|off`; `--frame original|crop|blur`, crop and blur for vertical 9:16; `--heading on`, `--heading-text TEXT` and `--heading-for SEC` put a title at the top; `--teaser on` plays the moment’s highest-scored 2 to 3 seconds first; `--loudness on` brings the sound to one level; `--sidecar off` leaves out the .json beside each clip; `--overwrite` replaces a clip Trady made; `--wait 0` returns at once, `--attach ID` reads a run on and `--stop` ends it', 'List the clips of a recording', 'List the caption styles', 'Show how a caption style looks: font, size, colours, place, heading; a built-in name or a style file', 'Write a caption style to a new file that you can change']],
    ['Engines, models and agents', ['List the programs Trady needs, found or missing', 'Run each program once to see that it works', 'Show the command that installs a program; Trady installs nothing itself', 'List the whisper models, found or missing', 'Check that each whisper model has its SHA-256', 'Check the size and SHA-256 of a downloaded whisper model and copy it in', 'Teach Claude Code, Codex, Cursor and Gemini CLI to use Trady', 'Serve the commands as MCP tools on stdin and stdout, for an AI agent']],
  ],
  scrollHint: 'Scroll the table sideways',
  errorsTitle: 'What does a failed command tell you?',
  errorsLede: 'Every command ends with an exit code. A failed one also prints `error.code`, what failed, and `error.hint`, what to do next. A missing program or model stops a command with `ENGINE_MISSING` or `MODEL_MISSING` (exit 3), and `trady doctor` prints the command that installs it. `trady schema` lists every exit code and error code.',
  exitHead: ['Exit', 'What it means'],
  exits: EXIT_CODES.map(([, , meaning]) => meaning),
  agentsTitle: 'How does an AI agent use Trady?',
  agentsLede: 'An agent runs the same commands as you. Set `TRADY_AGENT=1`, prefer `-o json`, start with `trady doctor` and `trady schema`, and read `error.hint` when a command fails. An MCP client can start `trady agent mcp start` instead.',
  skillComments: ['only the folder you are in', 'show where it would write'],
  art: 'A terminal with trady schema linked to the guides in docs/features.',
}

const id: DocsText = {
  h1: 'Dokumentasi Trady',
  lede: 'Pemasangan, langkah pertama, dan arti kode keluar ada di situs ini. Panduan yang lebih lengkap berada di samping kode di GitHub, dalam bahasa Inggris, jadi berubah dalam pull request yang sama dengan perintah yang dijelaskannya. Di macOS, perintah pertama menyimpan kunci penyimpanan Trady di Keychain login Anda, yang mungkin meminta kata sandi Anda; atur `TRADY_KEYCHAIN=off` sebelumnya untuk menyimpan kunci itu di file.',
  quick: 'mulai cepat',
  quickFoot: `clip create menunggu satu menit; proses yang masih berjalan keluar dengan kode ${EXIT_TIMEOUT} beserta ID prosesnya, dan clip create ep1 --attach ID membaca lanjutannya`,
  guidesTitle: 'Panduan',
  cards: [
    ['rocket', 'Langkah pertama', 'Tambahkan rekaman, potong klipnya, dan tampilkan daftarnya, dalam tiga perintah.', FIRST_STEPS],
    ['download', 'Pemasangan', 'Homebrew, Scoop, skrip, atau arsip, serta program yang dibutuhkan Trady.', '/download'],
    ['list-checks', 'Kode keluar', 'Arti setiap kode keluar, dan tempat perintah yang gagal menyebut langkah berikutnya.', '/docs#errors'],
    ['scissors', 'Klip', 'Momen, sinyal, pilihan, proses panjang, dan lokasi file.', DOC('clips.md')],
    ['captions', 'Caption', 'whisper.cpp, model, bahasa ucapan, libass, gaya caption, dan file gaya.', DOC('captions.md')],
    ['link', 'Tautan', 'Menyalakan tautan, video YouTube dan TikTok yang diambil yt-dlp Anda, dan `--keep-info`.', DOC('links.md')],
    ['plug', 'Server MCP', `\`${MCP_COMMAND}\` di klien MCP Anda: perintah sebagai tool lewat stdin dan stdout.`, DOC('mcp.md')],
    ['lock', 'Penyimpanan', '~/.trady, AES-256-GCM, dan lokasi kuncinya.', DOC('store.md')],
    ['wifi-off', 'Privasi', 'Tidak ada kode jaringan, apa yang dikirim tautan, dan pengujiannya.', DOC('privacy.md')],
    ['code', 'Keluaran', 'Teks untuk manusia, JSON untuk agen, kode keluar, dan kode error.', DOC('output.md')],
    ['bot', 'Untuk agen AI', 'Yang dibaca agen jika tidak membaca skill.', `${REPO}/blob/main/AGENTS.md`],
    ['list-todo', 'Catatan perubahan', 'Perubahan di setiap rilis.', `${REPO}/blob/main/CHANGELOG.md`],
  ],
  onSite: 'Di situs ini',
  onGithub: 'Di GitHub, dalam bahasa Inggris',
  commandsTitle: 'Perintah apa saja yang dimiliki Trady?',
  commandsLede: `Trady ${LATEST_RELEASE} punya ${COUNT} perintah di bawah ini. Sebagian besar berbentuk \`trady TYPE VERB NAME\`; beberapa perintah umum hanya satu kata, seperti \`trady doctor\`. Setiap perintah menerima \`-o json|text\` dan \`--help\`; setiap perintah yang mengubah sesuatu menerima \`--dry-run\`.`,
  command: 'Perintah',
  what: 'Fungsinya',
  groups: [
    ['Umum', ['Menampilkan rekaman dalam daftar Trady: daftar yang sama dengan `trady source list`, dalam satu kata', 'Menampilkan proses yang berjalan dan hasil proses terakhir', 'Menampilkan versi Trady', 'Menampilkan setiap perintah, kode keluar, dan kode error sebagai data', 'Memeriksa penyimpanan, engine, dan model, beserta langkah berikutnya', 'Menampilkan setelan: tautan, serta kapan dan bagaimana diatur', 'Menyalakan tautan (hanya manusia, di terminal) atau mematikannya']],
    ['Rekaman', ['Menambahkan rekaman ke daftar Trady, dari file atau tautan YouTube atau TikTok (tautan menyala, dengan yt-dlp); tanpa NAME, setiap file masuk dengan namanya sendiri, dan beberapa file bisa masuk sekaligus; sebelum ada file yang ditambahkan, file yang bukan video atau audio menghentikan perintah dengan `FILE_UNSUPPORTED` (kode keluar 2), file yang tidak boleh dibuka Trady atau bukan file biasa dengan `FILE_NOT_FOUND` (kode keluar 3), dan ffprobe yang gagal dijalankan atau berhenti mendadak dengan `ENGINE_FAILED` (kode keluar 1); tanpa ffprobe, file masuk dengan panjang yang tidak diketahui; `--keep-info` juga menyimpan subtitle dan file info sebuah tautan', 'Menampilkan rekaman dalam daftar Trady; `trady list` mencetak daftar yang sama', 'Menampilkan rekaman beserta transkrip, momen, dan klipnya', 'Mengeluarkan rekaman dan catatannya dari daftar Trady; folder unduhan tautan ikut dihapus']],
    ['Transkrip', ['Membuat teks berpenanda waktu dengan whisper.cpp; `--language CODE` menyebut bahasa ucapannya, standarnya auto; model yang lebih besar dipakai jika `TRADY_WHISPER_MODEL` menunjuk filenya', 'Mencetak transkrip rekaman', 'Menghapus transkrip rekaman']],
    ['Momen', ['Menilai transkrip dan menyimpan momen terbaik; `--signals words,loudness,chat,scene` menambah suara keras, lonjakan obrolan, dan pergantian adegan, `--chat FILE` file obrolan', 'Memilih momen rekaman sendiri', 'Menampilkan momen sebuah rekaman', 'Menghapus satu momen, momen pilihan, atau semua momen']],
    ['Klip dan gaya', ['Memotong momen rekaman menjadi klip ber-caption, lalu menyebut setiap file yang ditulis dengan path lengkapnya (`files` di JSON); tanpa `--to`, klip masuk ke folder di bawah `~/.trady/exports`. `--style` menerima gaya bawaan atau file gaya; `--captions burn|file|off`; `--frame original|crop|blur`, crop dan blur untuk vertikal 9:16; `--heading on`, `--heading-text TEXT`, dan `--heading-for SEC` menaruh judul di bagian atas; `--teaser on` memutar 2 sampai 3 detik dengan skor tertinggi dari momen itu lebih dulu; `--loudness on` menyamakan tingkat suara; `--sidecar off` meniadakan file .json di samping tiap klip; `--overwrite` mengganti klip buatan Trady; `--wait 0` langsung kembali, `--attach ID` membaca lanjutan proses, dan `--stop` menghentikannya', 'Menampilkan klip sebuah rekaman', 'Menampilkan gaya caption', 'Menampilkan tampilan gaya caption: huruf, ukuran, warna, posisi, judul; nama bawaan atau file gaya', 'Menulis gaya caption ke file baru yang bisa Anda ubah']],
    ['Engine, model, dan agen', ['Menampilkan program yang dibutuhkan Trady, ada atau tidak', 'Menjalankan tiap program sekali untuk memastikan berfungsi', 'Menampilkan perintah untuk memasang program; Trady sendiri tidak memasang apa pun', 'Menampilkan model whisper, ada atau tidak', 'Memeriksa SHA-256 tiap model whisper', 'Memeriksa ukuran dan SHA-256 model whisper yang diunduh lalu menyalinnya', 'Mengajari Claude Code, Codex, Cursor, dan Gemini CLI memakai Trady', 'Menyajikan perintah sebagai tool MCP lewat stdin dan stdout, untuk agen AI']],
  ],
  scrollHint: 'Geser tabel ke samping',
  errorsTitle: 'Apa yang disampaikan perintah yang gagal?',
  errorsLede: 'Setiap perintah berakhir dengan kode keluar. Perintah yang gagal juga mencetak `error.code`, apa yang gagal, dan `error.hint`, langkah berikutnya. Program atau model yang tidak ada menghentikan perintah dengan `ENGINE_MISSING` atau `MODEL_MISSING` (kode keluar 3), dan `trady doctor` mencetak perintah untuk memasangnya. `trady schema` menampilkan setiap kode keluar dan kode error.',
  exitHead: ['Kode keluar', 'Artinya'],
  exits: [
    'selesai',
    'gagal di komputer ini; error.code menyebut apa yang gagal',
    'perintah, flag, atau argumennya salah',
    'rekaman, file, item, atau program yang dibutuhkan tidak ada',
    'berhenti demi keamanan: butuh manusia, atau persetujuan manusia',
    'waktu tunggu habis',
    'keadaan tidak seperti yang diharapkan perintah (nama sudah dipakai)',
  ],
  agentsTitle: 'Bagaimana agen AI memakai Trady?',
  agentsLede: 'Agen menjalankan perintah yang sama dengan Anda. Setel `TRADY_AGENT=1`, pakai `-o json`, mulai dengan `trady doctor` dan `trady schema`, dan baca `error.hint` saat perintah gagal. Klien MCP bisa menjalankan `trady agent mcp start` sebagai gantinya.',
  skillComments: ['hanya folder saat ini', 'tampilkan lokasi tulisnya'],
  art: 'Terminal dengan trady schema tersambung ke panduan di docs/features.',
}

export const DOCS: Record<Locale, DocsText> = { en, id }
