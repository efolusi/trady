/**
 * Marketing copy in the two languages Trady is written in.
 *
 * The whole text of the site is in this one file, typed so that both languages
 * have the same keys. Every number, address and file name a sentence states
 * comes from ./cli-facts, which pins each of them to the command line's source;
 * none is typed into a sentence by hand.
 *
 * The page shows the whole product as it ships: what the released command line does
 * (LATEST_RELEASE at CHECKED_COMMIT in ./cli-facts), and the rest labelled "Coming soon". Every
 * capability carries a `status`. One marked `today` is a claim about the code and is held to it by
 * the tests; one marked `soon` carries the "Coming soon" label and is never written as a present
 * fact. There is no price, no date and no sign-up, because none exists; no visitor-facing string
 * says sample, example, placeholder or planned (src/__tests__/visitor-words.test.tsx).
 */

import {
  AGENT_ENV,
  DEFAULT_MODEL_FILE,
  FALLBACK_CLIP_SECONDS,
  LARGER_MODELS,
  LATEST_RELEASE,
  LICENSE_NAME,
  MAX_CLIP_SECONDS,
  MAX_MOMENTS,
  MIN_CLIP_SECONDS,
  MIN_MOMENTS,
  MODEL_DIR,
  MODEL_ENV,
  MODEL_SIZE_MB,
  NETWORK_LINE,
  STORE_CIPHER,
} from './cli-facts'

export const LOCALES = ['en', 'id'] as const
export type Locale = (typeof LOCALES)[number]

export function isLocale(value: string | undefined | null): value is Locale {
  return value === 'en' || value === 'id'
}

/** The four kinds of moment the command line labels (internal/media/score.go:29 to 32). */
export const MOMENT_CATEGORIES = ['hot_take', 'informational', 'story', 'quotable'] as const
export type MomentCategory = (typeof MOMENT_CATEGORIES)[number]

/** Whether a capability runs in the released command line, or is coming soon. */
export type Status = 'today' | 'soon'

/** One thing Trady makes or does, labelled. */
export interface Capability {
  status: Status
  title: string
  body: string
}

/** The outputs of the demo run the page shows (lib/demo-run.ts). */
export type DemoOutput = 'clipCreate' | 'agent'

/** One step of the demo run: a title, a sentence or two, the commands, and what they printed. */
export interface RunStep {
  title: string
  body: string
  commands: readonly string[]
  output: DemoOutput
}

export interface Dictionary {
  htmlLang: string
  /** The skip link, the first thing a keyboard user reaches on every page. */
  skipToContent: string
  nav: {
    /** Accessible name of the header's links. */
    label: string
    makes: string
    run: string
    install: string
    pricing: string
    github: string
  }
  hero: {
    /** One sentence, no accent word and no full stop: the page's own headline, not the family formula. */
    headline: string
    lede: string
    ctaPrimary: string
    ctaSecondary: string
    /** Alt text of the frame of the demo clip. */
    clipLabel: string
    /** The length of the clip, beside the link that plays it, for a screen reader. `{seconds}`. */
    clipLength: string
    /** The heading over the moment the command line picked. */
    momentLabel: string
    /** The picked stretch on the recording bar. `{start} {end}` as m:ss. */
    range: string
    /** The bar in one sentence for a screen reader. `{start} {end} {total}` as m:ss. */
    rangeSpoken: string
  }
  /** The demo recording: the label on the clip, the link that plays it, and how it was made. */
  demo: { badge: string; action: string; note: string }
  /** The two labels every capability carries. What is not built yet carries `soon`, never a present-tense claim. */
  status: Record<Status, string>
  /** The light and dark switch in the header. `{theme}` is the name of the theme now shown. */
  theme: { aria: string; title: string; light: string; dark: string }
  /** What search results and share cards say about the landing page. */
  meta: {
    title: string
    description: string
    /** Alt text of the social card. */
    imageAlt: string
    /** The two lines on the social card. */
    card: { line: string; foot: string }
  }
  /** The whole product, grouped by what it does for a person, each item labelled as available now or coming soon. */
  makes: {
    title: string
    lede: string
    groups: Array<{ title: string; items: Capability[] }>
  }
  /** The demo run: what the command line did, with the output it printed. */
  run: {
    title: string
    lede: string
    /** The name of the step list in the page's structured data. */
    howTo: string
    commandLabel: string
    outputLabel: string
    steps: RunStep[]
  }
  /** What the apps and the hosted service add. All of it is coming soon. */
  paid: { title: string; lede: string; link: string; items: Array<{ title: string; body: string }> }
  /** The pricing page: the free command line, and the paid plan with no price. */
  pricing: {
    meta: { title: string; description: string }
    title: string
    lede: string
    free: { name: string; price: string; body: string; points: string[]; cta: string; source: string }
    paid: { name: string; body: string }
  }
  data: { title: string; lede: string; quote: string; downloads: string }
  install: {
    title: string
    lede: string
    macLinux: { title: string; body: string; homebrew: string }
    windows: { title: string; scoop: string; body: string; link: string }
    /** Said and shown in the macOS and Linux block, after the installer. */
    check: { body: string; commands: readonly string[] }
    fromSource: { body: string; link: string }
    /** The programs it runs, folded into a details block. */
    needs: {
      summary: string
      lede: string
      columns: { tool: string; job: string; without: string }
      rows: Array<{ tool: string; job: string; without: string }>
      get: {
        mac: { title: string; body: string }
        linux: { title: string; body: string }
        windows: { title: string; body: string }
        model: { title: string; body: string; link: string }
      }
    }
  }
  faq: { title: string; items: Array<{ question: string; answer: string }> }
  footer: {
    /** Accessible name of the footer's links. */
    label: string
    tagline: string
    privacy: string
    terms: string
    license: string
    rights: string
  }
  languageName: string
  switchTo: string
  /**
   * The page for an address that matches nothing. It sits under no language, so
   * it is one English document with the Indonesian line beside it.
   */
  notFound: { documentTitle: string; eyebrow: string; title: string; body: string; home: string }
}

const en: Dictionary = {
  htmlLang: 'en',
  skipToContent: 'Skip to content',
  nav: {
    label: 'Site',
    makes: 'What it makes',
    run: 'See it run',
    install: 'Install',
    pricing: 'Pricing',
    github: 'GitHub',
  },
  hero: {
    headline: 'Turn what you said into what you post',
    lede: 'Trady finds the minutes worth sharing in a long recording, cuts them and captions them on your computer. Nothing is uploaded, and your AI agent can run the same commands you do.',
    ctaPrimary: 'Install the command line',
    ctaSecondary: 'Read the source',
    clipLabel: 'A frame of the demo clip Trady cut, with its caption burned in: So what changed, honestly. The words spoken so far are yellow.',
    clipLength: '{seconds} second clip',
    momentLabel: 'Why it picked this minute',
    range: '{start} to {end}',
    rangeSpoken: 'Trady picked {start} to {end} of a {total} recording.',
  },
  demo: {
    badge: 'Demo',
    action: 'See how it works',
    note: 'The demo is a talk we wrote and had a synthetic voice read. Every output here is what the released command line printed for it.',
  },
  status: { today: 'Available now', soon: 'Coming soon' },
  theme: { aria: 'Colour theme: {theme}. Change it.', title: 'Theme: {theme}', light: 'Light', dark: 'Dark' },
  meta: {
    title: 'Trady · Turn what you said into what you post',
    description:
      'Trady finds the minutes worth sharing in a long recording, cuts them and captions them on your computer, with nothing uploaded. A free, open-source command line that you and your AI agent run.',
    imageAlt: 'Trady: turn what you said into what you post',
    card: {
      line: 'Turn what you said into what you post.',
      foot: 'Free, open-source command line · nothing uploaded',
    },
  },
  makes: {
    title: 'What one recording becomes',
    lede: 'A talk, a podcast or a stream already holds the posts. Each line says whether it is available now or coming soon.',
    groups: [
      {
        title: 'Find the minutes worth sharing',
        items: [
          {
            status: 'today',
            title: 'Moments picked from the transcript',
            body: `Trady scores windows of ${MIN_CLIP_SECONDS} to ${MAX_CLIP_SECONDS} seconds that end on a sentence by cue words, questions, numbers and speech pace, and keeps one moment for every 2 minutes of recording, between ${MIN_MOMENTS} and ${MAX_MOMENTS}. Then it moves the edges of each moment into a pause of the recording when one is close by.`,
          },
          {
            status: 'today',
            title: 'Moments you or your agent pick',
            body: 'Read the transcript with `trady transcript read`, mark a stretch with `trady moment add`, and `trady clip create` cuts exactly the stretches you marked.',
          },
          {
            status: 'soon',
            title: 'A title, a hook and hashtags from your agent',
            body: 'A local MCP server, so an agent reads the transcript and writes a title, a hook and hashtags beside each clip.',
          },
        ],
      },
      {
        title: 'Make them ready to post',
        items: [
          {
            status: 'today',
            title: 'Clips with captions timed word by word',
            body: 'ffmpeg cuts each moment to an MP4 and burns in captions from a transcript whisper.cpp writes on your computer. ' +
              LATEST_RELEASE +
              ' has one built-in style, `highlight`: a line holds up to four words, and each word fills with colour as it is spoken. Burning them in needs an ffmpeg built with libass, the subtitle library; without it the captions are saved as an .srt beside each clip.',
          },
          {
            status: 'soon',
            title: 'A speech model chosen by measured accuracy',
            body: 'The model Trady suggests, picked by measured accuracy in Indonesian and English.',
          },
          {
            status: 'soon',
            title: 'Vertical clips that follow the speaker',
            body: 'Cropped to 9:16 and following the face that is talking, tracked on your computer.',
          },
          {
            status: 'soon',
            title: 'Motion graphics from a moment',
            body: 'A title card, quote, lower third, audiogram, list or counter from built-in templates, filled with what was said.',
          },
          {
            status: 'soon',
            title: 'Scripts and audio',
            body: 'Written scripts and audio pieces from the same transcript.',
          },
        ],
      },
      {
        title: 'Run it your way',
        items: [
          {
            status: 'today',
            title: 'Commands an agent can run',
            body: `With \`${AGENT_ENV}\` it never stops to ask, and \`-o json\` gives one JSON result for each command. \`trady agent skill install\` teaches Claude Code, Codex, Cursor and Gemini CLI to use it.`,
          },
          {
            status: 'soon',
            title: 'One install for everything it needs',
            body: 'A Homebrew install that also brings ffmpeg and whisper.cpp along with Trady.',
          },
        ],
      },
    ],
  },
  run: {
    title: 'One recording, start to finish',
    lede: 'Two steps, with the commands and what they printed.',
    howTo: 'How to turn a long recording into short captioned clips with Trady',
    commandLabel: 'Command',
    outputLabel: 'Output, trimmed',
    steps: [
      {
        title: 'Add the recording, transcribe it, let it cut',
        body: 'whisper.cpp writes the transcript on your computer, Trady scores it, and renders one clip for each moment, captions burned in word by word.',
        commands: [
          'trady source add kitchen ./kitchen-notes.mp4 -o json',
          'trady transcript create kitchen -o json',
          'trady moment create kitchen -o json',
          'trady clip create kitchen --to ./clips -o json',
        ],
        output: 'clipCreate',
      },
      {
        title: 'Hand it to an agent',
        body: `An agent sets \`${AGENT_ENV}\` and reads JSON. A person runs \`trady agent skill install\` once, in their own terminal, to teach Claude Code, Codex, Cursor and Gemini CLI the commands; run by an agent, it stops and asks for a person, unless it adds \`--project\` to install for one folder only.`,
        commands: [`${AGENT_ENV} trady moment list kitchen -o json`],
        output: 'agent',
      },
    ],
  },
  paid: {
    title: 'What the paid plan adds',
    lede: 'The command line stays free. The paid plan is for a screen instead of a terminal, or a faster computer than your own.',
    link: 'See pricing',
    items: [
      {
        title: 'Apps for Mac, iPhone and iPad',
        body: 'Review and trim the picked moments, and render long recordings on the device, without uploading.',
      },
      {
        title: 'An editor for motion graphics',
        body: 'Shape a template with keyframes and watch the result as you change it.',
      },
      {
        title: 'Rendering on our computers',
        body: 'For a laptop too slow for a long recording: you choose to send it, and a hosted service renders the clips.',
      },
      {
        title: 'Review links and sync',
        body: 'Share a clip for someone to review, and keep projects in step across your devices.',
      },
    ],
  },
  pricing: {
    meta: {
      title: 'Pricing',
      description: `Trady's command line is free and open source under ${LICENSE_NAME}, with no account. The paid plan, with apps and rendering on our computers, is coming soon.`,
    },
    title: 'The command line is free',
    lede: `Free and open source under ${LICENSE_NAME}, with no account. The paid plan adds a screen instead of a terminal, and a faster computer than your own.`,
    free: {
      name: 'Command line',
      price: 'Free',
      body: 'Finds the minutes worth sharing in a long recording, cuts them and captions them on your computer.',
      points: [
        'Moments picked from the transcript, or by you or your agent',
        'Clips with captions timed word by word',
        'JSON for your AI agent, and a skill for Claude Code, Codex, Cursor and Gemini CLI',
        'Nothing is uploaded',
        'Install with Homebrew, Scoop, the install script or a release archive',
      ],
      cta: 'Install the command line',
      source: 'Read the source',
    },
    paid: {
      name: 'Paid plan',
      body: 'For a screen instead of a terminal, or a faster computer than your own.',
    },
  },
  data: {
    title: 'The command line never uploads your footage',
    lede: `Trady makes no network calls. ffmpeg and whisper.cpp read files on your disk, and Trady’s records are sealed with ${STORE_CIPHER} in \`~/.trady\`. A test in the command line’s repository keeps network code out of the program, and \`trady doctor\` prints the rule:`,
    quote: NETWORK_LINE,
    downloads: 'Trady itself downloads nothing. You fetch it with the install script, Homebrew, Scoop or a release archive, and you download the speech model once.',
  },
  install: {
    title: 'Install the command line',
    lede: `One file, free and open source under ${LICENSE_NAME}.`,
    macLinux: {
      title: 'macOS and Linux',
      body: 'The installer downloads the newest release from GitHub and installs it only when the checksum matches.',
      homebrew: 'Or with Homebrew:',
    },
    windows: {
      title: 'Windows',
      scoop: 'With Scoop:',
      body: 'Or download `trady_windows_amd64.zip` (or arm64) from the releases page and put `trady.exe` in a folder on your `PATH`.',
      link: 'Releases on GitHub',
    },
    check: {
      body: 'Then check it: `trady doctor` lists each program it found and the model it will use, and prints the command for anything missing.',
      commands: ['trady version', 'trady doctor'],
    },
    fromSource: { body: 'Building from source is described in the install guide.', link: 'Install guide on GitHub' },
    needs: {
      summary: 'What else it needs: ffmpeg, whisper.cpp and a speech model',
      lede: 'Trady runs these programs and downloads none of them. To burn in captions, ffmpeg needs libass: `ffmpeg -filters` lists `subtitles` when it has it, and `trady doctor` says so when it does not.',
      columns: { tool: 'Program', job: 'What it does for Trady', without: 'Without it' },
      rows: [
        {
          tool: 'ffmpeg and ffprobe',
          job: 'Read the recording, find its pauses, cut the clips and burn in the captions (with libass).',
          without: `No transcript can be made and no clip is cut: the command stops with ENGINE_MISSING and starts nothing. Without ffprobe the length of the recording is unknown, so Trady looks for one moment (${FALLBACK_CLIP_SECONDS} seconds long when there is no transcript).`,
        },
        {
          tool: 'whisper-cli (whisper.cpp)',
          job: 'Turns speech into timed text.',
          without: '`trady transcript create` stops with ENGINE_MISSING. `trady moment create` and `trady clip create` still work: the moments are evenly spaced windows and the clips have no captions.',
        },
        {
          tool: 'A whisper model file',
          job: 'The speech model whisper-cli uses.',
          without: '`trady transcript create` stops with MODEL_MISSING. The rest is the same as without whisper-cli.',
        },
      ],
      get: {
        mac: {
          title: 'macOS',
          body: 'Homebrew’s `ffmpeg` formula is built without libass, so with it the captions are saved as an .srt beside each clip instead of burned in. `ffmpeg-full` has libass, and the demo on this page was cut with it. That formula is not linked into Homebrew’s own `bin` folder, so put the `bin` folder of `brew --prefix ffmpeg-full` at the front of your `PATH`. `trady doctor` shows which ffmpeg it found, and says when it has no libass.',
        },
        linux: {
          title: 'Linux (Debian, Ubuntu)',
          body: 'Install ffmpeg with apt, then build whisper.cpp from its repository. The `ffmpeg` package of Debian 13 has libass and lists `subtitles`.',
        },
        windows: {
          title: 'Windows',
          body: 'winget installs ffmpeg. For whisper-cli, download `whisper-bin-x64.zip` from the whisper.cpp releases, unzip it and add its folder to your `PATH`.',
        },
        model: {
          title: 'The speech model',
          body: `Download the base model (about ${MODEL_SIZE_MB} MB), then \`trady model install\` checks its SHA-256 and copies it into \`${MODEL_DIR}\`. To use another file, point \`${MODEL_ENV}\` at it. \`${LARGER_MODELS[0]}\` and \`${LARGER_MODELS[1]}\` are more accurate and slower than \`${DEFAULT_MODEL_FILE}\`.`,
          link: 'Captions guide on GitHub',
        },
      },
    },
  },
  faq: {
    title: 'Questions people ask first',
    items: [
      {
        question: 'Why a command line first?',
        answer: 'Because it does the whole job on its own, and an agent can run it as easily as a person. The apps and the hosted service are coming soon.',
      },
      {
        question: 'Which languages does it work with?',
        answer: `whisper.cpp picks the spoken language by itself, so a recording in Indonesian or English is transcribed the same way. How well depends on the model: \`${DEFAULT_MODEL_FILE}\` is small, and larger models are more accurate. The cue words of the moment scoring are English; in other languages questions, numbers and speech pace still count, and most moments are labelled story.`,
      },
      {
        question: 'Does it cost anything, or need an account?',
        answer: `The command line costs nothing and needs no account. Trady is open source under ${LICENSE_NAME}. A commercial licence exists for use that ${LICENSE_NAME} does not allow: see \`COMMERCIAL_LICENSE.md\` in the repository.`,
      },
    ],
  },
  footer: {
    label: 'More',
    tagline: 'Turn what you said into what you post. Built by Efolusi in Indonesia.',
    privacy: 'Privacy',
    terms: 'Terms',
    license: `Licence (${LICENSE_NAME})`,
    rights: '© {year} PT Efolusi Dunia Teknologi',
  },
  languageName: 'English',
  switchTo: 'Ganti ke Bahasa Indonesia',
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
  skipToContent: 'Langsung ke konten',
  nav: {
    label: 'Situs',
    makes: 'Hasilnya',
    run: 'Lihat jalannya',
    install: 'Pasang',
    pricing: 'Harga',
    github: 'GitHub',
  },
  hero: {
    headline: 'Ubah ucapan jadi unggahan',
    lede: 'Trady mencari menit yang layak dibagikan dalam rekaman panjang, lalu memotong dan memberinya caption di komputer sendiri. Tidak ada yang diunggah, dan agen AI bisa menjalankan perintah yang sama.',
    ctaPrimary: 'Pasang program baris perintahnya',
    ctaSecondary: 'Baca kode sumbernya',
    clipLabel: 'Satu bingkai dari klip demo yang dipotong Trady, dengan caption yang menyatu: So what changed, honestly. Kata yang sudah diucapkan berwarna kuning.',
    clipLength: 'klip {seconds} detik',
    momentLabel: 'Alasan menit ini dipilih',
    range: '{start} sampai {end}',
    rangeSpoken: 'Trady memilih {start} sampai {end} dari rekaman sepanjang {total}.',
  },
  demo: {
    badge: 'Demo',
    action: 'Lihat cara kerjanya',
    note: 'Demo ini ceramah yang kami tulis dan bacakan dengan suara sintetis. Setiap keluaran di sini dicetak program versi rilis untuk rekaman itu.',
  },
  status: { today: 'Sudah tersedia', soon: 'Segera hadir' },
  theme: { aria: 'Tema warna: {theme}. Ubah.', title: 'Tema: {theme}', light: 'Terang', dark: 'Gelap' },
  meta: {
    title: 'Trady · Ubah ucapan jadi unggahan',
    description:
      'Trady mencari menit yang layak dibagikan dalam rekaman panjang, lalu memotong dan memberinya caption di komputer sendiri, tanpa mengunggah apa pun. Program baris perintah gratis dan bersumber terbuka untuk manusia dan agen AI.',
    imageAlt: 'Trady: ubah ucapan jadi unggahan',
    card: {
      line: 'Ubah ucapan jadi unggahan.',
      foot: 'Program baris perintah bersumber terbuka · tanpa unggahan',
    },
  },
  makes: {
    title: 'Hasil dari satu rekaman',
    lede: 'Ceramah, siniar, atau siaran langsung sudah berisi bahan unggahan. Setiap baris menyebut apakah sudah tersedia atau segera hadir.',
    groups: [
      {
        title: 'Temukan menit yang layak dibagikan',
        items: [
          {
            status: 'today',
            title: 'Momen dipilih dari transkrip',
            body: `Trady menilai jendela waktu ${MIN_CLIP_SECONDS} sampai ${MAX_CLIP_SECONDS} detik yang berakhir di akhir kalimat. Penilaiannya berdasarkan kata kunci, pertanyaan, angka, dan kecepatan bicara, lalu Trady menyimpan satu momen untuk setiap 2 menit rekaman, antara ${MIN_MOMENTS} dan ${MAX_MOMENTS}. Sesudah itu, tepi setiap momen digeser ke jeda rekaman jika ada jeda di dekatnya.`,
          },
          {
            status: 'today',
            title: 'Momen pilihan sendiri atau pilihan agen',
            body: 'Baca transkrip dengan `trady transcript read`, tandai satu bagian dengan `trady moment add`, lalu `trady clip create` memotong tepat bagian yang ditandai.',
          },
          {
            status: 'soon',
            title: 'Judul, pembuka, dan tagar dari agen',
            body: 'Peladen MCP lokal, agar agen membaca transkrip dan menulis judul, pembuka, dan tagar per klip.',
          },
        ],
      },
      {
        title: 'Siapkan untuk diunggah',
        items: [
          {
            status: 'today',
            title: 'Klip dengan caption kata demi kata',
            body: 'ffmpeg memotong tiap momen menjadi MP4 dengan caption menyatu dari transkrip whisper.cpp di komputer sendiri. ' +
              LATEST_RELEASE +
              ' memiliki satu gaya bawaan, `highlight`: satu baris berisi paling banyak empat kata, dan setiap kata terisi warna saat diucapkan. Untuk menyatukan caption, ffmpeg wajib dibangun dengan libass, pustaka subtitle; tanpa libass, caption disimpan sebagai berkas .srt di samping tiap klip.',
          },
          {
            status: 'soon',
            title: 'Model ucapan yang dipilih dari ketepatan terukur',
            body: 'Model yang disarankan Trady, dipilih dari ketepatan terukur bahasa Indonesia dan Inggris.',
          },
          {
            status: 'soon',
            title: 'Klip tegak yang mengikuti pembicara',
            body: 'Dipangkas ke 9:16 dan mengikuti wajah yang berbicara, dilacak di komputer sendiri.',
          },
          {
            status: 'soon',
            title: 'Grafik gerak dari sebuah momen',
            body: 'Kartu judul, kutipan, keterangan nama, audiogram, daftar, atau penghitung dari templat bawaan, berisi yang diucapkan.',
          },
          {
            status: 'soon',
            title: 'Naskah dan audio',
            body: 'Naskah tertulis dan potongan audio dari transkrip yang sama.',
          },
        ],
      },
      {
        title: 'Jalankan dengan cara sendiri',
        items: [
          {
            status: 'today',
            title: 'Perintah yang bisa dijalankan agen',
            body: `Dengan \`${AGENT_ENV}\` Trady tidak pernah bertanya, dan \`-o json\` memberi satu hasil JSON per perintah. \`trady agent skill install\` mengajari Claude Code, Codex, Cursor, dan Gemini CLI cara memakainya.`,
          },
          {
            status: 'soon',
            title: 'Sekali pasang untuk semua kebutuhannya',
            body: 'Pemasangan lewat Homebrew yang juga membawa ffmpeg dan whisper.cpp bersama Trady.',
          },
        ],
      },
    ],
  },
  run: {
    title: 'Satu rekaman, awal sampai akhir',
    lede: 'Dua langkah, dengan perintah dan cetakannya.',
    howTo: 'Cara mengubah rekaman panjang menjadi klip pendek ber-caption dengan Trady',
    commandLabel: 'Perintah',
    outputLabel: 'Keluaran, dipangkas',
    steps: [
      {
        title: 'Tambah rekaman, transkripsikan, biarkan Trady memotong',
        body: 'whisper.cpp menulis transkrip di komputer sendiri, Trady menilainya, lalu merender satu klip untuk tiap momen, dengan caption yang menyatu kata demi kata.',
        commands: [
          'trady source add kitchen ./kitchen-notes.mp4 -o json',
          'trady transcript create kitchen -o json',
          'trady moment create kitchen -o json',
          'trady clip create kitchen --to ./clips -o json',
        ],
        output: 'clipCreate',
      },
      {
        title: 'Serahkan ke agen',
        body: `Agen menyetel \`${AGENT_ENV}\` dan membaca JSON. Satu kali, seseorang menjalankan \`trady agent skill install\` di terminalnya sendiri untuk mengajari Claude Code, Codex, Cursor, dan Gemini CLI perintah-perintahnya; jika agen yang menjalankannya, perintah itu berhenti dan meminta seseorang menjalankannya, kecuali dengan \`--project\` untuk memasang di satu map saja.`,
        commands: [`${AGENT_ENV} trady moment list kitchen -o json`],
        output: 'agent',
      },
    ],
  },
  paid: {
    title: 'Isi paket berbayar',
    lede: 'Program baris perintahnya tetap gratis. Paket berbayar untuk layar sebagai ganti terminal, atau komputer yang lebih cepat.',
    link: 'Lihat harga',
    items: [
      {
        title: 'Aplikasi untuk Mac, iPhone, dan iPad',
        body: 'Tinjau dan pangkas momen yang terpilih, lalu render rekaman panjang di perangkat, tanpa mengunggah.',
      },
      {
        title: 'Penyunting grafik gerak',
        body: 'Bentuk templat dengan keyframe dan lihat hasilnya selagi diubah.',
      },
      {
        title: 'Render di komputer kami',
        body: 'Untuk laptop yang terlalu lambat bagi rekaman panjang: rekaman dikirim hanya jika dipilih, dan layanan terkelola merender klipnya.',
      },
      {
        title: 'Tautan tinjauan dan sinkronisasi',
        body: 'Bagikan klip untuk ditinjau orang lain, dan jaga proyek tetap sama di semua perangkat.',
      },
    ],
  },
  pricing: {
    meta: {
      title: 'Harga',
      description: `Program baris perintah Trady gratis dan bersumber terbuka di bawah ${LICENSE_NAME}, tanpa akun. Paket berbayar, dengan aplikasi dan render di komputer kami, segera hadir.`,
    },
    title: 'Program baris perintahnya gratis',
    lede: `Gratis dan bersumber terbuka di bawah ${LICENSE_NAME}, tanpa akun. Paket berbayar menambahkan layar sebagai ganti terminal, dan komputer yang lebih cepat.`,
    free: {
      name: 'Program baris perintah',
      price: 'Gratis',
      body: 'Mencari menit yang layak dibagikan dalam rekaman panjang, lalu memotong dan memberinya caption di komputer sendiri.',
      points: [
        'Momen dipilih dari transkrip, atau oleh diri sendiri dan agen',
        'Klip dengan caption kata demi kata',
        'JSON untuk agen AI, dan skill untuk Claude Code, Codex, Cursor, dan Gemini CLI',
        'Tidak ada yang diunggah',
        'Pasang lewat Homebrew, Scoop, skrip pemasangan, atau arsip rilis',
      ],
      cta: 'Pasang gratis',
      source: 'Baca kode sumbernya',
    },
    paid: {
      name: 'Paket berbayar',
      body: 'Untuk layar sebagai ganti terminal, atau komputer yang lebih cepat.',
    },
  },
  data: {
    title: 'Program ini tidak pernah mengunggah rekaman',
    lede: `Trady tidak melakukan panggilan jaringan. ffmpeg dan whisper.cpp membaca berkas di komputer, dan catatan Trady disegel dengan ${STORE_CIPHER} di \`~/.trady\`. Pengujian di repositori program menjaga kode jaringan tetap di luar, dan \`trady doctor\` mencetak aturannya:`,
    quote: NETWORK_LINE,
    downloads: 'Trady sendiri tidak mengunduh apa pun. Program ini diambil lewat skrip pemasangan, Homebrew, Scoop, atau arsip rilis, dan model ucapan diunduh sendiri satu kali.',
  },
  install: {
    title: 'Pasang program baris perintahnya',
    lede: `Satu berkas, gratis dan bersumber terbuka di bawah ${LICENSE_NAME}.`,
    macLinux: {
      title: 'macOS dan Linux',
      body: 'Skrip pemasangan memasang rilis terbaru dari GitHub hanya jika checksum-nya cocok.',
      homebrew: 'Atau lewat Homebrew:',
    },
    windows: {
      title: 'Windows',
      scoop: 'Lewat Scoop:',
      body: 'Atau unduh `trady_windows_amd64.zip` (atau arm64) dari halaman rilis, lalu taruh `trady.exe` di map dalam `PATH`.',
      link: 'Rilis di GitHub',
    },
    check: {
      body: 'Lalu periksa: `trady doctor` menampilkan program yang ditemukan dan model yang dipakai, serta mencetak perintah untuk yang kurang.',
      commands: ['trady version', 'trady doctor'],
    },
    fromSource: { body: 'Cara membangun dari kode sumber ada di panduan pemasangan.', link: 'Panduan pemasangan di GitHub' },
    needs: {
      summary: 'Kebutuhan lainnya: ffmpeg, whisper.cpp, dan model ucapan',
      lede: 'Trady menjalankan program-program ini dan tidak mengunduh satu pun. Untuk menyatukan caption, ffmpeg wajib memiliki libass: `ffmpeg -filters` mencantumkan `subtitles` jika libass ada, dan `trady doctor` memberi tahu jika tidak ada.',
      columns: { tool: 'Program', job: 'Fungsinya bagi Trady', without: 'Jika tidak ada' },
      rows: [
        {
          tool: 'ffmpeg dan ffprobe',
          job: 'Membaca rekaman, mencari jedanya, memotong klip, dan menyatukan caption (dengan libass).',
          without: `Transkrip tidak bisa dibuat dan klip tidak dipotong: perintahnya berhenti dengan ENGINE_MISSING tanpa memulai apa pun. Tanpa ffprobe, panjang rekaman tidak diketahui, sehingga Trady hanya mencari satu momen (berdurasi ${FALLBACK_CLIP_SECONDS} detik jika tidak ada transkrip).`,
        },
        {
          tool: 'whisper-cli (whisper.cpp)',
          job: 'Mengubah ucapan menjadi teks berpenanda waktu.',
          without: '`trady transcript create` berhenti dengan ENGINE_MISSING. `trady moment create` dan `trady clip create` tetap berjalan: momennya berupa jendela waktu berjarak sama dan klipnya tanpa caption.',
        },
        {
          tool: 'Berkas model whisper',
          job: 'Model ucapan yang dipakai whisper-cli.',
          without: '`trady transcript create` berhenti dengan MODEL_MISSING. Selebihnya sama seperti tanpa whisper-cli.',
        },
      ],
      get: {
        mac: {
          title: 'macOS',
          body: 'Formula `ffmpeg` dari Homebrew dibangun tanpa libass. Dengannya, caption disimpan sebagai berkas .srt di samping tiap klip, tidak disatukan. `ffmpeg-full` membawa libass, dan demo di halaman ini dipotong dengannya. Formula itu tidak ditautkan ke map `bin` milik Homebrew, jadi taruh map `bin` dari `brew --prefix ffmpeg-full` paling depan di `PATH`. `trady doctor` menampilkan ffmpeg yang ditemukan, dan memberi tahu jika ffmpeg itu tidak memiliki libass.',
        },
        linux: {
          title: 'Linux (Debian, Ubuntu)',
          body: 'Pasang ffmpeg dengan apt, lalu bangun whisper.cpp dari repositorinya. Paket `ffmpeg` Debian 13 memiliki libass dan mencantumkan `subtitles`.',
        },
        windows: {
          title: 'Windows',
          body: 'winget memasang ffmpeg. Untuk whisper-cli, unduh `whisper-bin-x64.zip` dari rilis whisper.cpp, ekstrak, lalu tambahkan mapnya ke `PATH`.',
        },
        model: {
          title: 'Model ucapan',
          body: `Unduh model dasar (sekitar ${MODEL_SIZE_MB} MB), lalu \`trady model install\` memeriksa SHA-256-nya dan menyalinnya ke \`${MODEL_DIR}\`. Untuk memakai berkas lain, arahkan \`${MODEL_ENV}\` ke berkas itu. \`${LARGER_MODELS[0]}\` dan \`${LARGER_MODELS[1]}\` lebih akurat dan lebih lambat daripada \`${DEFAULT_MODEL_FILE}\`.`,
          link: 'Panduan caption di GitHub',
        },
      },
    },
  },
  faq: {
    title: 'Sering ditanyakan',
    items: [
      {
        question: 'Mengapa baris perintah lebih dulu?',
        answer: 'Karena program ini mengerjakan semuanya sendiri, dan agen bisa menjalankannya semudah manusia. Aplikasi dan layanan terkelola segera hadir.',
      },
      {
        question: 'Bahasa apa saja yang bisa dipakai?',
        answer: `whisper.cpp memilih sendiri bahasa ucapan, jadi rekaman berbahasa Indonesia atau Inggris ditranskripsi dengan cara yang sama. Hasilnya bergantung pada model: \`${DEFAULT_MODEL_FILE}\` berukuran kecil, dan model yang lebih besar lebih akurat. Kata kunci penilaian momen berbahasa Inggris; pada bahasa lain, pertanyaan, angka, dan kecepatan bicara tetap dihitung, dan sebagian besar momen diberi label cerita.`,
      },
      {
        question: 'Apakah berbayar atau perlu akun?',
        answer: `Program baris perintahnya gratis dan tanpa akun. Trady bersumber terbuka di bawah ${LICENSE_NAME}. Ada lisensi komersial untuk penggunaan yang tidak diizinkan ${LICENSE_NAME}: lihat \`COMMERCIAL_LICENSE.md\` di repositori.`,
      },
    ],
  },
  footer: {
    label: 'Lainnya',
    tagline: 'Ubah ucapan jadi unggahan. Dibuat oleh Efolusi di Indonesia.',
    privacy: 'Privasi',
    terms: 'Ketentuan',
    license: `Lisensi (${LICENSE_NAME})`,
    rights: '© {year} PT Efolusi Dunia Teknologi',
  },
  languageName: 'Bahasa Indonesia',
  switchTo: 'Switch to English',
  notFound: {
    documentTitle: 'Trady · halaman tidak ditemukan',
    eyebrow: 'Galat 404',
    title: 'Halaman ini tidak ada.',
    body: 'Tautannya mungkin sudah lama, atau alamatnya salah ketik. Halaman utama hanya sekali klik.',
    home: 'Ke halaman utama',
  },
}

export const dictionaries: Record<Locale, Dictionary> = { en, id }
