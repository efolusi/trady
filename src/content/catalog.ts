/**
 * The trady catalog, as a matrix: each row is a part of the product, each cell one thing in it, each with its state:
 * `today` (in the released command line, LATEST_RELEASE in lib/cli-facts, "Available now") or `soon` ("Coming
 * soon"). A change of scope is one edit here: the home page and the pricing page read this file.
 *
 * `src` names where a cell available now is held to: `plan:<part>` is docs/plan.md of sgnd/trady on main,
 * `cli:<file>` the released code of sgnd/trady at CHECKED_COMMIT, `release` its release assets; a cell coming soon
 * names the part of the plan, or the product scope of 2026-12-23, it rests on.
 */
import { LATEST_RELEASE, MCP_COMMAND, VERTICAL_HEIGHT, VERTICAL_WIDTH } from '@/lib/cli-facts'
import type { GlyphName } from '@/lib/glyphs'
import type { Status } from '@/lib/i18n'

export type CatalogCell = { s: Status; icon: GlyphName; tone: '' | 'sand' | 'cocoa'; en: string; id: string; den: string; did: string; src: string }
export type CatalogRow = { key: string; icon: GlyphName; en: string; id: string; cells: CatalogCell[] }

export const ROWS: CatalogRow[] = [
  {
    key: 'sources', icon: 'file', en: 'What goes in', id: 'Yang masuk',
    cells: [
      { s: 'today', icon: 'video', tone: '', en: 'A recording you already have', id: 'Rekaman yang sudah Anda punya', den: 'Any video file ffprobe can read, or several at once, such as `trady source add ./talks/*.mp4`.', did: 'File video apa pun yang terbaca ffprobe, atau beberapa sekaligus, misalnya `trady source add ./talks/*.mp4`.', src: 'plan:Works today; cli:internal/cli/table.go (source add PATH...), internal/cli/source.go (a folder is refused)' },
      { s: 'today', icon: 'link', tone: '', en: 'A link from YouTube', id: 'Tautan dari YouTube', den: 'Turn links on and your own yt-dlp fetches that one video. For videos you own or may use. `--keep-info` also keeps its subtitles and a short info file.', did: 'Nyalakan tautan, lalu yt-dlp Anda mengambil video itu saja. Untuk video milik Anda atau yang boleh Anda pakai. `--keep-info` juga menyimpan subtitelnya dan file info yang ringkas.', src: 'plan:Works today; cli:internal/link/link.go, internal/link/info.go (--keep-info), internal/cli/source.go (source add LINK), internal/cli/config.go (links)' },
      { s: 'today', icon: 'link', tone: '', en: 'A link from TikTok', id: 'Tautan dari TikTok', den: 'The same for a TikTok video. For videos you own or may use.', did: 'Sama untuk video TikTok. Untuk video milik Anda atau yang boleh Anda pakai.', src: 'plan:Works today; cli:internal/link/link.go, internal/cli/source.go (source add LINK), internal/cli/config.go (links)' },
      { s: 'soon', icon: 'monitor', tone: 'sand', en: 'Streams, meetings, screen and camera', id: 'Siaran, rapat, layar, dan kamera', den: 'Recorded straight into Trady in the Mac, iPhone and iPad apps.', did: 'Direkam langsung ke Trady di aplikasi Mac, iPhone, dan iPad.', src: 'plan:Paid plan' },
    ],
  },
  {
    key: 'picks', icon: 'search', en: 'How it picks', id: 'Cara memilih',
    cells: [
      { s: 'today', icon: 'list-checks', tone: '', en: 'Scored moments', id: 'Momen bernilai', den: 'Every 15 to 60 s stretch that ends on a sentence, scored by cue words (English or Indonesian), questions, numbers and pace; edges moved into the pauses. `--language id` names the language; auto by default. `--signals` and `--chat` add loud peaks, chat spikes and scene changes, read on your computer.', did: 'Setiap bagian 15 sampai 60 detik yang berakhir di akhir kalimat, dinilai dari kata kunci (Inggris atau Indonesia), pertanyaan, angka, dan tempo; tepinya digeser ke jeda. `--language id` menyebut bahasanya; standarnya auto. `--signals` dan `--chat` menambah suara keras, lonjakan obrolan, dan pergantian adegan, dibaca di komputer Anda.', src: 'plan:Works today; cli:internal/media/score.go, internal/media/signals.go, internal/media/chat.go' },
      { s: 'today', icon: 'hand', tone: '', en: 'Moments you or your agent pick', id: 'Momen pilihan Anda atau agen', den: '`trady moment add` keeps the stretch you marked, and clip create cuts exactly that.', did: '`trady moment add` menyimpan bagian yang Anda tandai, dan clip create memotong tepat bagian itu.', src: 'plan:Works today' },
    ],
  },
  {
    key: 'clips', icon: 'film', en: 'The clips it makes', id: 'Klip yang dibuat',
    cells: [
      { s: 'today', icon: 'captions', tone: '', en: 'Horizontal 16:9, captions word by word', id: 'Horizontal 16:9, caption kata demi kata', den: 'One MP4 per moment at the recording\u2019s own size; each word fills with yellow as it is spoken.', did: 'Satu MP4 per momen dengan ukuran rekamannya; tiap kata terisi kuning saat diucapkan.', src: 'plan:Works today; cli:internal/media/style.go' },
      { s: 'today', icon: 'file-text', tone: '', en: 'Captions as a file', id: 'Caption sebagai file', den: '`--captions file` writes an .srt beside each clip instead of burning it in.', did: '`--captions file` menulis .srt di samping tiap klip, tidak disatukan.', src: 'cli:internal/cli/table.go (clip create --captions burn|file|off)' },
      { s: 'soon', icon: 'smartphone', tone: 'sand', en: 'Vertical 9:16 that follows the speaker', id: 'Vertikal 9:16 yang mengikuti pembicara', den: 'A crop that tracks the face of the person talking, on your computer.', did: 'Potongan yang mengikuti wajah orang yang sedang bicara, di komputer Anda.', src: 'plan:Comes next' },
      { s: 'today', icon: 'sliders-horizontal', tone: '', en: 'Caption styles and style files', id: 'Gaya caption dan file gaya', den: 'Five built-in styles, or your own style file via `style export`.', did: 'Lima gaya bawaan, atau file gaya Anda sendiri dari `style export`.', src: 'plan:Works today; cli:internal/media/style.go, internal/media/styles, internal/cli/table.go (style export, clip create --style)' },
      { s: 'soon', icon: 'layers', tone: 'sand', en: 'Motion graphics', id: 'Grafik gerak', den: 'Title card, quote, name bar, audiogram, list and counter, as your templates.', did: 'Kartu judul, kutipan, name bar, audiogram, daftar, dan penghitung, sebagai templat Anda.', src: 'plan:Comes next' },
      { s: 'today', icon: 'smartphone', tone: '', en: 'Vertical 9:16, from the middle or over a blur', id: 'Vertikal 9:16, dari bagian tengah atau di atas latar buram', den: `\`--frame crop\` fills ${VERTICAL_WIDTH} × ${VERTICAL_HEIGHT} from the middle of the picture; \`--frame blur\` puts the whole picture over a blurred copy of itself.`, did: `\`--frame crop\` mengisi ${VERTICAL_WIDTH} × ${VERTICAL_HEIGHT} dari bagian tengah gambar; \`--frame blur\` menaruh seluruh gambar di atas salinannya yang diburamkan.`, src: 'cli:internal/media/frame.go (crop, blur, 1080x1920), internal/cli/table.go (clip create --frame original|crop|blur)' },
      { s: 'today', icon: 'code', tone: '', en: 'A JSON file beside each clip', id: 'File JSON di samping tiap klip', den: 'It says what the clip is: the recording, the times, the moment, the frame, the captions and the words spoken. `--sidecar off` writes none.', did: 'Isinya menjelaskan klip itu: rekaman, waktu, momen, bingkai, caption, dan kata yang diucapkan. `--sidecar off` tidak menulisnya.', src: 'cli:internal/cli/table.go (clip create --sidecar on|off)' },
      { s: 'today', icon: 'book-open', tone: '', en: 'A heading at the top', id: 'Judul di bagian atas', den: '`--heading on` shows the moment\u2019s title at the top of the clip for the first 3 seconds of the moment, after a teaser when there is one, in the default style; `--heading-text` sets other words, `--heading-for` how long it stays.', did: '`--heading on` menampilkan judul momen di bagian atas klip selama 3 detik pertama momen itu, setelah cuplikan bila ada, pada gaya standar; `--heading-text` mengganti teksnya, `--heading-for` mengatur lamanya.', src: 'cli:internal/cli/table.go (clip create --heading, --heading-text, --heading-for)' },
      { s: 'today', icon: 'play', tone: '', en: 'A teaser, and one loudness level', id: 'Cuplikan dan satu tingkat kenyaringan', den: '`--teaser on` first plays the moment\u2019s strongest 2 to 3 seconds of speech; `--loudness on` brings each clip\u2019s sound to one level.', did: '`--teaser on` lebih dulu memutar 2 sampai 3 detik ucapan terkuat dari momen itu; `--loudness on` menyamakan kenyaringan suara tiap klip.', src: 'cli:internal/cli/table.go (clip create --teaser, --loudness)' },
    ],
  },
  {
    key: 'share', icon: 'send', en: 'Where clips go', id: 'Ke mana klip pergi',
    cells: [
      { s: 'today', icon: 'folder', tone: '', en: 'A folder you choose', id: 'Folder pilihan Anda', den: '`--to DIR`, each clip named after its moment. A clip never goes over a file that is there; `--overwrite` replaces only clips Trady made.', did: '`--to DIR`, tiap klip dinamai sesuai momennya. Klip tidak pernah menimpa file yang sudah ada; `--overwrite` hanya mengganti klip buatan Trady.', src: 'cli:internal/cli/table.go (clip create --to DIR, --overwrite), internal/cli/clip.go (checkTargets, FILE_EXISTS)' },
      { s: 'soon', icon: 'send', tone: 'cocoa', en: 'Posted with Kongkow', id: 'Diunggah dengan Kongkow', den: 'Kongkow, our command line for social media, takes the clips and posts them to your channels.', did: 'Kongkow, program command line kami untuk media sosial, menerima klip lalu mengunggahnya ke kanal Anda.', src: 'plan:Comes next' },
    ],
  },
  {
    key: 'runs', icon: 'laptop', en: 'Where it runs', id: 'Tempat berjalan',
    cells: [
      { s: 'today', icon: 'laptop', tone: '', en: 'Your computer', id: 'Komputer Anda', den: 'One file for macOS, Linux and Windows, each on amd64 and arm64, from Homebrew, Scoop, the install script or the archives. No account.', did: 'Satu file untuk macOS, Linux, dan Windows, masing-masing untuk amd64 dan arm64, lewat Homebrew, Scoop, skrip pemasangan, atau arsip. Tanpa akun.', src: `plan:Works today; release ${LATEST_RELEASE} assets: darwin, linux and windows, each amd64 and arm64` },
      { s: 'soon', icon: 'monitor', tone: 'sand', en: 'Mac, iPhone and iPad apps', id: 'Aplikasi Mac, iPhone, dan iPad', den: 'Pick moments while you watch and drag captions into place.', did: 'Pilih momen sambil menonton dan geser caption ke tempatnya.', src: 'plan:Paid plan' },
      { s: 'soon', icon: 'cloud', tone: 'sand', en: 'Rendering on our computers', id: 'Render di komputer kami', den: 'For a laptop too slow for a long recording. Nothing is sent unless you send it.', did: 'Untuk laptop yang terlalu lambat untuk rekaman panjang. Tidak ada yang terkirim kecuali Anda mengirimnya.', src: 'plan:Paid plan' },
    ],
  },
  {
    key: 'agents', icon: 'bot', en: 'For your AI agent', id: 'Untuk agen AI Anda',
    cells: [
      { s: 'today', icon: 'code', tone: '', en: 'JSON on every command', id: 'JSON di setiap perintah', den: '`-o json`, `TRADY_AGENT=1` and `trady schema` with every exit and error code.', did: '`-o json`, `TRADY_AGENT=1`, dan `trady schema` dengan semua kode keluar dan kode error.', src: 'plan:Works today' },
      { s: 'today', icon: 'bot', tone: '', en: 'A skill for four agents', id: 'Skill untuk empat agen', den: '`trady agent skill install` teaches Claude Code, Codex, Cursor and Gemini CLI.', did: '`trady agent skill install` mengajari Claude Code, Codex, Cursor, dan Gemini CLI.', src: 'plan:Works today' },
      { s: 'today', icon: 'plug', tone: '', en: 'A local MCP server', id: 'Server MCP lokal', den: `\`${MCP_COMMAND}\` serves the commands an agent may run as MCP tools on stdin and stdout, with no port.`, did: `\`${MCP_COMMAND}\` menyajikan perintah yang boleh dijalankan agen sebagai tool MCP lewat stdin dan stdout, tanpa port.`, src: 'plan:Works today; cli:internal/cli/table.go (agent mcp start)' },
    ],
  },
];
