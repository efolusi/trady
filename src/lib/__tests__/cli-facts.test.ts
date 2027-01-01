import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import {
  AGENT_ENV,
  ARCHIVES,
  archiveUrl,
  CHECKED_COMMIT,
  EXIT_CODES,
  CLIP_NAME_CHARS,
  DEFAULT_MODEL_FILE,
  DOCS_INSTALL_URL,
  DOCS_LARGER_MODEL_URL,
  LATEST_RELEASE,
  LATEST_RELEASE_DATE,
  LINKS_ON_COMMAND,
  LANGUAGE_FLAG,
  MCP_COMMAND,
  releaseDay,
  VERTICAL_HEIGHT,
  VERTICAL_WIDTH,
  FALLBACK_CLIP_SECONDS,
  BREW_COMMAND,
  EXIT_TIMEOUT,
  FFMPEG_PATH_LINE,
  HELP_EMAIL,
  ISSUES_URL,
  PRIVACY_TEST_FILE,
  PRIVACY_TEST_URL,
  RUN_WAIT_MINUTES,
  WHISPER_RELEASES_URL,
  WHISPER_REPO_URL,
  WHISPER_WINDOWS_ZIP,
  YTDLP_COMMANDS,
  CAPTION_STYLES,
  CHAT_FLAG,
  SIGNAL_NAMES,
  SIGNALS_FLAG,
  INSTALL_COMMAND,
  INSTALL_DIR_ENV,
  INSTALL_DIRS,
  LARGER_MODELS,
  MAX_CLIP_SECONDS,
  MAX_MOMENTS,
  MIN_CLIP_SECONDS,
  MIN_MOMENTS,
  MODEL_BYTES,
  MODEL_COMMANDS,
  MODEL_ENV,
  MODEL_NAME,
  MODEL_SIZE_MB,
  MODEL_URL,
  momentCount,
  NETWORK_LINE,
  SECONDS_PER_MOMENT,
  STORE_CIPHER,
  UNQUARANTINE_COMMAND,
} from '../cli-facts'
import { dictionaries, MOMENT_CATEGORIES } from '../i18n'
import { ROWS } from '@/content/catalog'
import { COMMAND_ROWS, DOCS, FIRST_STEPS } from '@/content/docs'
import { DOWNLOAD } from '@/content/download'
import { HOME } from '@/content/home'
import { PRICING } from '@/content/pricing'
import { DEMO_RECORDING } from '../demo-run'
import { LEGAL } from '../legal'
import { CI_WORKFLOW_NAME, cliDir, cliHead, cliRequired, commandProblems, goLine, goSource, USAGE } from './cli-source'

/**
 * Every number, name and address the page states, held to the command line.
 *
 * The first block pins each value to a literal, so a change to cli-facts.ts is a
 * visible decision in the diff. The second block reads the Go source at the file
 * and line each value names, so a change in the command line is seen the next
 * time the tests run with TRADY_CLI_DIR set. CI sets it (see ci.yml).
 */
describe('the facts of the command line, as the page states them', () => {
  it('is checked against one commit of the command line, named by its short SHA', () => {
    // Which commit is held by the ci.yml checkout and the Go source below; this only refuses a value those would accept too widely.
    expect(CHECKED_COMMIT).toMatch(/^[0-9a-f]{7}$/)
  })

  it('offers the release whose tag is on that commit', () => {
    expect(LATEST_RELEASE).toBe('v1.9.0')
    expect(LATEST_RELEASE_DATE).toBe('2027-01-01')
    expect([releaseDay('en'), releaseDay('id')]).toEqual(['1 January 2027', '1 Januari 2027'])
  })

  it('cuts vertical clips at 1080 by 1920 and serves MCP with one command', () => {
    expect([VERTICAL_WIDTH, VERTICAL_HEIGHT]).toEqual([1080, 1920])
    expect(MCP_COMMAND).toBe('trady agent mcp start')
    expect(LANGUAGE_FLAG).toBe('--language')
    expect([SIGNALS_FLAG, CHAT_FLAG]).toEqual(['--signals', '--chat'])
    expect(SIGNAL_NAMES).toEqual(['words', 'loudness', 'chat', 'scene'])
    expect(CAPTION_STYLES).toEqual(['highlight', 'karaoke', 'boxed', 'lower-third', 'minimal'])
  })

  it('has the clip window and the moment count the scorer has', () => {
    expect([MIN_CLIP_SECONDS, MAX_CLIP_SECONDS]).toEqual([15, 60])
    expect([SECONDS_PER_MOMENT, MIN_MOMENTS, MAX_MOMENTS]).toEqual([120, 1, 8])
  })

  it('counts moments the way score.go does: one for every 2 minutes, from 1 to 8', () => {
    expect(momentCount(0)).toBe(1)
    expect(momentCount(119)).toBe(1)
    expect(momentCount(120)).toBe(1)
    expect(momentCount(239)).toBe(1)
    expect(momentCount(240)).toBe(2)
    expect(momentCount(960)).toBe(8)
    expect(momentCount(961)).toBe(8)
    expect(momentCount(86400)).toBe(8)
  })

  it('names the model, its variable, its size and the other files the docs name', () => {
    expect(DEFAULT_MODEL_FILE).toBe('ggml-base.bin')
    expect(MODEL_ENV).toBe('TRADY_WHISPER_MODEL')
    expect(MODEL_BYTES).toBe(147951465)
    expect(MODEL_SIZE_MB).toBe(148)
    expect(MODEL_NAME).toBe('base')
    expect(LARGER_MODELS).toEqual(['ggml-small.bin', 'ggml-medium.bin'])
    expect(MODEL_URL).toBe('https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin')
  })

  it('states the network rule exactly as trady doctor prints it', () => {
    expect(NETWORK_LINE).toBe(
      'network: none: Trady has no network code and links are off; ffmpeg, ffprobe and whisper-cli run on local files',
    )
  })

  it('makes a placeholder moment of 45 seconds when there is no transcript', () => {
    expect(FALLBACK_CLIP_SECONDS).toBe(45)
  })

  it('names the cipher, the agent variable and the clip file name length', () => {
    expect(STORE_CIPHER).toBe('AES-256-GCM')
    expect(AGENT_ENV).toBe('TRADY_AGENT=1')
    expect(CLIP_NAME_CHARS).toBe(8)
  })

  it('installs from the one address the command line documents, over https only', () => {
    expect(INSTALL_COMMAND).toBe(
      "curl --proto '=https' --tlsv1.2 -fsSL https://raw.githubusercontent.com/sgnd/trady/main/install.sh | sh",
    )
  })

  it('has the four categories the scorer labels', () => {
    expect([...MOMENT_CATEGORIES]).toEqual(['hot_take', 'informational', 'story', 'quotable'])
  })

  it('waits one minute for a run and exits 7 when it is still going', () => {
    expect(RUN_WAIT_MINUTES).toBe(1)
    expect(EXIT_TIMEOUT).toBe(7)
  })

  it('names the install steps of the guides: the PATH line of ffmpeg-full, the Windows whisper zip, yt-dlp', () => {
    expect(FFMPEG_PATH_LINE).toBe('export PATH="$(brew --prefix ffmpeg-full)/bin:$PATH"')
    expect(WHISPER_WINDOWS_ZIP).toBe('whisper-bin-x64.zip')
    expect(WHISPER_RELEASES_URL).toBe('https://github.com/ggml-org/whisper.cpp/releases')
    expect(WHISPER_REPO_URL).toBe('https://github.com/ggml-org/whisper.cpp')
    expect([...YTDLP_COMMANDS]).toEqual(['brew install yt-dlp', 'pipx install yt-dlp', 'winget install yt-dlp.yt-dlp'])
  })

  it('sends help to the issues and one email address, and links the network test at the release', () => {
    expect(ISSUES_URL).toBe('https://github.com/sgnd/trady/issues')
    expect(HELP_EMAIL).toBe('hi@efolusi.com')
    expect(PRIVACY_TEST_FILE).toBe('cmd/trady/privacy_test.go')
    expect(PRIVACY_TEST_URL).toBe('https://github.com/sgnd/trady/blob/v1.9.0/cmd/trady/privacy_test.go')
  })
})

/** The text of one catalog cell, found by its English title, in one language. */
function cell(title: string, lang: 'en' | 'id'): string {
  const found = ROWS.flatMap((r) => r.cells).find((c) => c.en === title)
  if (!found) throw new Error(`no catalog cell ${title}`)
  return lang === 'en' ? found.den : found.did
}

describe('the features of the release the page shows beside the cards and guides', () => {
  it('says a clip never goes over a file, and --overwrite replaces only clips Trady made, in both languages', () => {
    expect(cell('A folder you choose', 'en')).toContain('never goes over a file that is there; `--overwrite` replaces only clips Trady made')
    expect(cell('A folder you choose', 'id')).toContain('tidak pernah menimpa file yang sudah ada; `--overwrite` hanya mengganti klip buatan Trady')
  })

  it('says --keep-info keeps the subtitles and a short info file of a link, in both languages', () => {
    expect(cell('A link from YouTube', 'en')).toContain('`--keep-info` also keeps its subtitles and a short info file')
    expect(cell('A link from YouTube', 'id')).toContain('`--keep-info` juga menyimpan subtitelnya dan file info yang ringkas')
  })

  it('names the build provenance check beside the checksums on the download page, in both languages', () => {
    for (const lang of ['en', 'id'] as const) {
      expect(DOWNLOAD[lang].lede).toContain('`gh attestation verify FILE --repo sgnd/trady`')
      expect(DOWNLOAD[lang].lede).toMatch(/checksum/)
    }
  })

  it('shows long runs in the background on the home page: --wait 0, --attach, --stop, one at a time', () => {
    for (const lang of ['en', 'id'] as const) {
      for (const span of ['`--wait 0`', '`--attach ID`', '`--stop`']) expect(HOME[lang].flowLede).toContain(span)
    }
    expect(HOME.en.flowLede).toContain('one transcript or cut works at a time')
    expect(HOME.id.flowLede).toContain('hanya satu transkripsi atau pemotongan yang berjalan pada satu waktu')
  })

  it('says where the store key lives on the home page: keychain, store.key or a generated passphrase', () => {
    const sealed = (lang: 'en' | 'id') => HOME[lang].points[0]?.[1] ?? ''
    expect(sealed('en')).toContain('The key is in the macOS keychain, in store.key, or comes from a generated passphrase in TRADY_VAULT_PASS.')
    expect(sealed('id')).toContain('Kuncinya ada di rantai kunci macOS, di store.key, atau berasal dari passphrase acak di TRADY_VAULT_PASS.')
  })

  it('calls the Keychain "rantai kunci" on every Indonesian page that names it, with its own name beside it once', () => {
    const pages = [HOME.id, DOCS.id, LEGAL.id.privacy].map((page) => JSON.stringify(page))
    for (const page of pages) expect(page).toContain('rantai kunci')
    const all = [...pages, JSON.stringify([DOWNLOAD.id, PRICING.id, LEGAL.id.terms, dictionaries.id])].join(' ')
    expect(all).not.toContain('Rantai kunci')
    expect(all.match(/keychain/gi)?.filter((name) => name !== 'KEYCHAIN')).toEqual(['Keychain'])
    expect(DOCS.id.lede).toContain('di rantai kunci login Anda (Keychain)')
  })
})

/** Every [text](address) link of one string. */
const links = (text: string) => [...text.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)].map((m) => m[2])

describe('the install steps on the download page, held to the facts', () => {
  const how = (lang: 'en' | 'id', program: string) => DOWNLOAD[lang].needs.find(([p]) => p === program)?.[2] ?? ''

  it('lists one set of programs, in both languages: what clips, captions and links need', () => {
    for (const lang of ['en', 'id'] as const) expect(DOWNLOAD[lang].needs.map(([p]) => p)).toEqual(['ffmpeg', 'whisper-cli', DEFAULT_MODEL_FILE, 'yt-dlp'])
    expect(DOWNLOAD.en.needsLede).toContain('Clips need ffmpeg. Captions and scored moments need whisper-cli and the speech model. Links need yt-dlp.')
    expect(DOWNLOAD.id.needsLede).toContain('Klip membutuhkan ffmpeg. Caption dan momen bernilai membutuhkan whisper-cli dan model ucapan. Tautan membutuhkan yt-dlp.')
  })

  it('says where the model comes from: a link to its address, the download command and the install that checks it', () => {
    for (const lang of ['en', 'id'] as const) {
      expect(links(how(lang, DEFAULT_MODEL_FILE))).toEqual([MODEL_URL, 'https://github.com/sgnd/trady/blob/main/docs/features/captions.md#a-larger-model'])
      for (const command of MODEL_COMMANDS) expect(how(lang, DEFAULT_MODEL_FILE)).toContain(`\`${command}\``)
      expect(how(lang, DEFAULT_MODEL_FILE)).toContain('`curl.exe`')
    }
  })

  it('says where a larger model comes from: the captions guide, before the variable that names its file, in both languages', () => {
    expect(how('en', DEFAULT_MODEL_FILE)).toContain(`download it as the [captions guide](${DOCS_LARGER_MODEL_URL}) shows and set \`${MODEL_ENV}\` to the full path of its file`)
    expect(how('id', DEFAULT_MODEL_FILE)).toContain(`unduh filenya seperti di [panduan caption](${DOCS_LARGER_MODEL_URL}), lalu isi \`${MODEL_ENV}\` dengan path lengkapnya`)
  })

  it('says what the install script checks, where it installs, how to choose another folder and what to do when trady is not found, in both languages', () => {
    expect(INSTALL_DIR_ENV).toBe('TRADY_INSTALL_DIR')
    expect(DOWNLOAD.en.script).toBe(
      'The script below installs the newest release only when the download matches checksums.txt. It goes into `/usr/local/bin`, or into `~/.local/bin` when it cannot write there. For another folder, end the line with `TRADY_INSTALL_DIR=DIR sh` in place of `sh`. If the terminal then does not find Trady, put the folder it went into on your `PATH`.',
    )
    expect(DOWNLOAD.id.script).toBe(
      'Skrip di bawah memasang rilis terbaru hanya jika unduhan cocok dengan checksums.txt. Tujuannya `/usr/local/bin`, atau `~/.local/bin` jika folder pertama tidak bisa ditulisi. Untuk folder lain, akhiri barisnya dengan `TRADY_INSTALL_DIR=DIR sh` sebagai pengganti `sh`. Jika terminal lalu tidak menemukan Trady, tambahkan folder tempatnya dipasang ke `PATH` Anda.',
    )
    // The sentence ends the line with `sh`: the variable has to reach sh, not curl.
    expect(INSTALL_COMMAND).toMatch(/ \| sh$/)
  })

  it('gives ffmpeg-full its PATH line, and whisper-cli a link for every system, in both languages', () => {
    for (const lang of ['en', 'id'] as const) {
      expect(how(lang, 'ffmpeg')).toContain(`\`brew install ffmpeg-full\``)
      expect(how(lang, 'ffmpeg')).toContain(`\`${FFMPEG_PATH_LINE}\``)
      expect(links(how(lang, 'whisper-cli'))).toEqual([WHISPER_REPO_URL, 'https://github.com/sgnd/trady/blob/main/docs/features/captions.md', WHISPER_RELEASES_URL])
      expect(how(lang, 'whisper-cli')).toContain(`\`${WHISPER_WINDOWS_ZIP}\``)
      for (const command of YTDLP_COMMANDS) expect(how(lang, 'yt-dlp')).toContain(`\`${command}\``)
    }
    expect(how('en', 'whisper-cli')).toContain('an x64 build; the guide names none for arm64')
    expect(how('id', 'whisper-cli')).toContain('versi x64; panduannya tidak menyebut versi untuk arm64')
  })

  /** The commands and file names of one cell, in the order it gives them. */
  const spans = (text: string) => [...text.matchAll(/`([^`]+)`/g)].map((m) => m[1])
  const does = (lang: 'en' | 'id', program: string) => DOWNLOAD[lang].needs.find(([p]) => p === program)?.[1] ?? ''

  it('gives ffmpeg and whisper-cli system by system, with the commands of the captions guide, in both languages', () => {
    for (const lang of ['en', 'id'] as const) {
      for (const program of ['ffmpeg', 'whisper-cli']) {
        expect(how(lang, program).split(' · ').map((part) => part.split(':')[0]), `${lang} ${program}`).toEqual(['macOS', 'Linux', 'Windows'])
      }
      expect(spans(how(lang, 'ffmpeg'))).toEqual([
        'brew install ffmpeg-full',
        'export PATH="$(brew --prefix ffmpeg-full)/bin:$PATH"',
        'sudo apt install ffmpeg',
        'winget install Gyan.FFmpeg',
      ])
      expect(spans(how(lang, 'whisper-cli'))).toEqual(['brew install whisper-cpp', 'whisper-bin-x64.zip'])
    }
  })

  it('says to keep the PATH line in the shell profile, in both languages', () => {
    expect(how('en', 'ffmpeg')).toContain('$PATH"` (add it to your shell profile to keep it)')
    expect(how('id', 'ffmpeg')).toContain('$PATH"` (tambahkan ke profil shell agar tetap berlaku)')
  })

  it('says what each program is for and when it is needed, in both languages', () => {
    expect(does('en', 'ffmpeg')).toBe('Reads the recording, finds its pauses, cuts the clips and burns in the captions (with libass). Needed for every clip.')
    expect(does('id', 'ffmpeg')).toBe('Membaca rekaman, mencari jedanya, memotong klip, dan menyatukan caption (dengan libass). Dibutuhkan untuk setiap klip.')
    expect(does('en', 'whisper-cli')).toBe('Turns speech into timed text. Needed for captions and scored moments.')
    expect(does('id', 'whisper-cli')).toBe('Mengubah ucapan menjadi teks berpenanda waktu. Dibutuhkan untuk caption dan momen bernilai.')
    expect(does('en', DEFAULT_MODEL_FILE)).toBe('The base speech model, about 148 MB. Needed with whisper-cli.')
    expect(does('id', DEFAULT_MODEL_FILE)).toBe('Model ucapan dasar, sekitar 148 MB. Dibutuhkan bersama whisper-cli.')
    expect(does('en', 'yt-dlp')).toBe('Fetches a YouTube or TikTok video, only when links are on. Needed for links only.')
    expect(does('id', 'yt-dlp')).toBe('Mengambil video YouTube atau TikTok, hanya jika tautan menyala. Dibutuhkan untuk tautan saja.')
  })

  it('names the three systems of the release in the title of the download page, in both languages', () => {
    expect(dictionaries.en.meta['/download'].title).toMatch(/ for macOS, Linux and Windows$/)
    expect(dictionaries.id.meta['/download'].title).toMatch(/ untuk macOS, Linux, dan Windows$/)
    expect(Object.keys(ARCHIVES)).toEqual(['darwin', 'linux', 'windows'])
  })

  it('says at the Windows download what is tested on Linux only', () => {
    expect(DOWNLOAD.en.windows).toContain('cutting with ffmpeg and transcribing with whisper-cli are tested on Linux only')
    expect(DOWNLOAD.id.windows).toContain('pemotongan dengan ffmpeg dan transkripsi dengan whisper-cli hanya diuji di Linux')
  })
})

describe('the home page and the docs, held to the facts', () => {
  it('says where one command takes a recording to clips that it waits one minute and exits 7 with the run ID', () => {
    expect(HOME.en.flowLede).toContain(`The command waits one minute for it; a run still going then exits ${EXIT_TIMEOUT} and prints its run ID`)
    expect(HOME.id.flowLede).toContain(`Perintah itu menunggunya satu menit; proses yang masih berjalan lalu keluar dengan kode ${EXIT_TIMEOUT} dan mencetak ID prosesnya`)
    expect(DOCS.en.quickFoot).toBe(`clip create waits one minute; a run still going exits ${EXIT_TIMEOUT} with its run ID, and clip create ep1 --attach ID reads on`)
    expect(DOCS.id.quickFoot).toContain(`keluar dengan kode ${EXIT_TIMEOUT} beserta ID prosesnya`)
  })

  it('counts the downloads once: Trady and the three programs of the download table, yt-dlp only for links', () => {
    const programs = DOWNLOAD.en.needs.filter(([p]) => p !== 'yt-dlp').map(([p]) => p)
    expect(programs).toHaveLength(3)
    const [enTitle, enBody] = HOME.en.points[1] ?? ['', '']
    const [idTitle, idBody] = HOME.id.points[1] ?? ['', '']
    expect(enTitle).toMatch(/^Four downloads/)
    expect(idTitle).toMatch(/^Empat unduhan/)
    expect(enBody).toBe('Trady, ffmpeg, whisper-cli and the speech model; for links, also yt-dlp. Trady downloads none of them by itself.')
    expect(idBody).toBe('Trady, ffmpeg, whisper-cli, dan model ucapan; untuk tautan, juga yt-dlp. Trady tidak mengunduh satu pun sendiri.')
    expect(HOME.en.faq.find(([q]) => q === 'What else do I install?')?.[1]).toMatch(/^Three more downloads: /)
    expect(HOME.id.faq.find(([q]) => q === 'Apa lagi yang perlu dipasang?')?.[1]).toMatch(/^Tiga unduhan lagi: /)
  })

  it('links the network test it names, and tells the links once: off until turned on, then yt-dlp fetches', () => {
    for (const lang of ['en', 'id'] as const) expect(links(HOME[lang].privateLede)).toEqual([PRIVACY_TEST_URL])
    expect(HOME.en.privateLede).toContain('Links are off until you turn them on. Then Trady starts the yt-dlp you installed')
    expect(HOME.id.privateLede).toContain('Tautan mati sampai Anda menyalakannya. Setelah itu, Trady menjalankan yt-dlp yang Anda pasang')
  })

  it('tells what a short recording gives: one moment per 2 minutes, up to 8, so the 2:32 demo gave one', () => {
    expect(momentCount(152)).toBe(1)
    expect(HOME.en.lookingBody).toContain('Trady looks for one moment in every 2 minutes of a recording, up to 8, so this 2:32 file gave one.')
    expect(HOME.id.lookingBody).toContain('Trady mencari satu momen dalam setiap 2 menit rekaman, paling banyak 8, jadi file 2:32 ini menghasilkan satu.')
  })

  it('claims no proof it does not have: no clips "worth posting", no people asking', () => {
    for (const lang of ['en', 'id'] as const) {
      const words = JSON.stringify([HOME[lang], PRICING[lang], dictionaries[lang].footer, dictionaries[lang].meta])
      expect(words).not.toMatch(/worth (posting|sharing)|layak (diunggah|dibagikan)|people ask|sering ditanyakan|any recording|rekaman apa pun/i)
    }
  })
})

describe('the headline, held to the demo', () => {
  // The one recording the site shows is the 2:32 demo; nothing shows a longer one, so no headline may promise one.
  const LENGTH = /\b(long|longer|lengthy|hours?)\b|panjang|berjam/i

  it('names no length the demo does not show: the headline, the titles, the descriptions and llms.txt', async () => {
    expect(DEMO_RECORDING.durationSec).toBeLessThan(10 * 60)
    expect(HOME.en.h1).toBe('Turn recordings into captioned clips')
    expect(HOME.id.h1).toBe('Ubah rekaman jadi klip ber-caption')
    for (const lang of ['en', 'id'] as const) {
      const t = dictionaries[lang]
      const claims = [HOME[lang].h1, HOME[lang].lede, HOME[lang].faq[0]?.[1] ?? '', PRICING[lang].cliBody, t.footer.tag, t.meta[''].title, t.meta[''].description, t.meta.imageAlt, t.meta.card.line]
      for (const claim of claims) expect(claim, `${lang}: ${claim}`).not.toMatch(LENGTH)
    }
    const { GET } = await import('@/app/llms.txt/route')
    const summary = (await GET().text()).split('\n').filter((line) => line.startsWith('>'))
    expect(summary.length).toBeGreaterThan(0)
    for (const line of summary) expect(line).not.toMatch(LENGTH)
  })
})

describe('the docs page, held to the command line', () => {
  const groups: ReadonlyArray<ReadonlyArray<readonly [string, string]>> = COMMAND_ROWS
  const text = (lang: 'en' | 'id', anchor: string) => {
    const g = groups.findIndex((rows) => rows.some(([a]) => a === anchor))
    const i = (groups[g] ?? []).findIndex(([a]) => a === anchor)
    return DOCS[lang].groups[g]?.[1][i] ?? ''
  }
  const usage = (anchor: string) => groups.flat().find(([a]) => a === anchor)?.[1] ?? ''

  it('says trady list and trady source list print the same list, in both languages (source.go lines 222 and 224)', () => {
    expect(text('en', 'list')).toContain('the same list as `trady source list`')
    expect(text('en', 'source-list')).toContain('`trady list` prints the same list')
    expect(text('id', 'list')).toContain('daftar yang sama dengan `trady source list`')
    expect(text('id', 'source-list')).toContain('`trady list` mencetak daftar yang sama')
  })

  it('writes source add as [NAME] PATH, which takes both forms of table.go, and says that several files go in at once', () => {
    expect(usage('source-add')).toBe('trady source add [NAME] PATH')
    expect(USAGE['source add']).toEqual(expect.arrayContaining(['trady source add NAME PATH [--dry-run]', 'trady source add PATH... [--dry-run]']))
    for (const line of ['trady source add ep1 ./episode.mp4', 'trady source add ./episode.mp4', 'trady source add ./talks/*.mp4']) expect(commandProblems(line)).toEqual([])
    // The example on the home page's card leaves NAME out, as the docs row allows.
    expect(cell('A recording you already have', 'en')).toContain('`trady source add ./talks/*.mp4`')
    expect(text('en', 'source-add')).toContain('without NAME, each file goes in under its own name, and several files go in at once')
    expect(text('id', 'source-add')).toContain('tanpa NAME, setiap file masuk dengan namanya sendiri, dan beberapa file bisa masuk sekaligus')
    for (const lang of ['en', 'id'] as const)
      expect([...text(lang, 'source-add').matchAll(/`([A-Z_]+)` \((?:exit|kode keluar) (\d)\)/g)].map((m) => [m[1], m[2]])).toEqual([
        ['FILE_UNSUPPORTED', '2'],
        ['FILE_NOT_FOUND', '3'],
        ['ENGINE_FAILED', '1'],
      ])
    expect(text('en', 'source-add')).toContain('without ffprobe, a file goes in with its length unknown')
    expect(text('id', 'source-add')).toContain('tanpa ffprobe, file masuk dengan panjang yang tidak diketahui')
  })

  it('names every flag of clip create that shapes a clip in its row (not --to, --offset, --remove or --dry-run), in both languages, and every flag the home page sells', () => {
    const flags = (line: string) => [...line.matchAll(/--[a-z][a-z-]*/g)].map((m) => m[0])
    const own = flags((USAGE['clip create'] ?? []).join(' ')).filter((f) => !['--to', '--dry-run', '--offset', '--remove'].includes(f))
    expect(own).toEqual(expect.arrayContaining(['--style', '--captions', '--frame', '--heading', '--heading-text', '--heading-for', '--teaser', '--loudness', '--sidecar', '--overwrite']))
    for (const lang of ['en', 'id'] as const) {
      for (const flag of own) expect(text(lang, 'clip-create'), `${lang} ${flag}`).toContain(`\`${flag}`)
      const docs = JSON.stringify([COMMAND_ROWS, DOCS[lang]])
      const sold = new Set(flags(JSON.stringify([ROWS, HOME[lang]])))
      for (const flag of sold) expect(docs, `${lang}: the home page sells ${flag}`).toContain(flag)
    }
  })

  it('keeps links on for a person and the two installs for anyone, says where the clips go and how a larger model is used, in both languages', () => {
    for (const lang of ['en', 'id'] as const) {
      for (const anchor of ['engine-install', 'model-install']) expect(text(lang, anchor)).not.toMatch(/person|manusia/)
      expect(text(lang, 'config-set')).toMatch(/person|manusia/)
      expect(text(lang, 'clip-create')).toContain('`files`')
      expect(text(lang, 'clip-create')).toContain('`~/.trady/exports`')
      expect(text(lang, 'transcript-create')).toContain(`\`${MODEL_ENV}\``)
      expect(DOWNLOAD[lang].needs.find(([p]) => p === DEFAULT_MODEL_FILE)?.[2]).toContain(`\`${MODEL_ENV}\``)
    }
  })

  it('says how a browser download runs on macOS, and links the steps by hand and to uninstall, in both languages', () => {
    for (const lang of ['en', 'id'] as const) {
      expect(DOWNLOAD[lang].mac).toContain(`\`${UNQUARANTINE_COMMAND}\``)
      expect(links(DOWNLOAD[lang].mac)).toEqual([`${DOCS_INSTALL_URL}#macos-or-linux-by-hand`])
      expect(links(DOWNLOAD[lang].checkLede)).toEqual([`${DOCS_INSTALL_URL}#uninstall`])
      // Deleting the home folder deletes the clips in it too; the page says so.
      expect(DOWNLOAD[lang].checkLede).toContain('`~/.trady/exports`')
      // The first command on macOS uses the Keychain; the page with the quick start says so, with the way around it.
      expect(DOCS[lang].lede).toContain('Keychain')
      expect(DOCS[lang].lede).toContain('`TRADY_KEYCHAIN=off`')
    }
  })

  it('lists every exit code trady schema prints, with its meaning, in both languages', () => {
    expect(EXIT_CODES.map(([, code]) => code)).toEqual([0, 1, 2, 3, 6, 7, 8])
    expect(EXIT_CODES.find(([, code]) => code === EXIT_TIMEOUT)?.[0]).toBe('ExitTimeout')
    expect(DOCS.en.exits).toEqual(EXIT_CODES.map(([, , meaning]) => meaning))
    expect(DOCS.id.exits).toHaveLength(EXIT_CODES.length)
    for (const lang of ['en', 'id'] as const) expect(DOCS[lang].errorsLede).toMatch(/`ENGINE_MISSING`.*`MODEL_MISSING`.*3\)/)
  })

  it('has a guide card for each thing the home page sells that has a guide: links and the MCP server', () => {
    for (const lang of ['en', 'id'] as const) {
      const targets = DOCS[lang].cards.map(([, , , to]) => to)
      expect(targets).toEqual(expect.arrayContaining(['https://github.com/sgnd/trady/blob/main/docs/features/links.md', 'https://github.com/sgnd/trady/blob/main/docs/features/mcp.md']))
    }
  })

  it('says where each card leads: install, the first run and the exit codes on this site, the guides on GitHub in English', () => {
    for (const lang of ['en', 'id'] as const) {
      const d = DOCS[lang]
      expect(d.cards.map(([, , , to]) => to)).toEqual(DOCS.en.cards.map(([, , , to]) => to))
      for (const [, , , to] of d.cards) expect(to).toMatch(/^(https:\/\/github\.com\/sgnd\/trady[/#]|\/(download|docs#first-steps|docs#errors)$)/)
      expect(d.cards.slice(0, 3).map(([, , , to]) => to)).toEqual([FIRST_STEPS, '/download', '/docs#errors'])
    }
    expect(DOCS.en.onGithub).toBe('On GitHub, in English')
    expect(DOCS.id.onGithub).toBe('Di GitHub, dalam bahasa Inggris')
    expect(DOCS.en.lede).toContain('on GitHub, in English')
    expect(DOCS.id.lede).toContain('di GitHub, dalam bahasa Inggris')
  })

  it('sends the footer link First steps and the card of that name to one place, in both languages', () => {
    for (const lang of ['en', 'id'] as const) {
      const label = lang === 'en' ? 'First steps' : 'Langkah pertama'
      const footer = dictionaries[lang].footer.cols.flatMap(([, links]) => links).filter(([, l]) => l === label)
      expect(footer.map(([to]) => to)).toEqual([FIRST_STEPS])
      expect(DOCS[lang].cards.filter(([, h]) => h === label).map(([, , , to]) => to)).toEqual([FIRST_STEPS])
    }
  })

  it('links each archive to its file in the release, six of them', () => {
    expect(Object.values(ARCHIVES).flat().sort()).toEqual([
      'trady_darwin_amd64.tar.gz',
      'trady_darwin_arm64.tar.gz',
      'trady_linux_amd64.tar.gz',
      'trady_linux_arm64.tar.gz',
      'trady_windows_amd64.zip',
      'trady_windows_arm64.zip',
    ])
    expect(archiveUrl('trady_linux_arm64.tar.gz')).toBe('https://github.com/sgnd/trady/releases/download/v1.9.0/trady_linux_arm64.tar.gz')
  })
})

describe('help and contact', () => {
  it('sends a question about the paid plan to the help address, in both languages', () => {
    for (const lang of ['en', 'id'] as const) expect(links(PRICING[lang].faq.at(-1)?.[1] ?? '')).toEqual([`mailto:${HELP_EMAIL}`])
  })
})

describe('CI reads the Go source at the commit the page was checked against', () => {
  const ci = readFileSync(join(process.cwd(), '.github/workflows/ci.yml'), 'utf8')

  it('checks out sgnd/trady at a full commit that starts with CHECKED_COMMIT', () => {
    const sha = /repository: sgnd\/trady[\s\S]*?ref: ([0-9a-f]{40})/.exec(ci)?.[1]
    expect(sha, 'ci.yml has no checkout of sgnd/trady at a full commit').toBeDefined()
    expect(sha?.startsWith(CHECKED_COMMIT)).toBe(true)
  })

  it('runs the tests with the checkout named', () => {
    expect(ci).toMatch(/TRADY_CLI_DIR: \$\{\{ github\.workspace \}\}\/trady-cli/)
    expect(ci).toMatch(/path: trady-cli/)
  })

  it('is the workflow the guard names, so the Go tests cannot be skipped there', () => {
    // The guard is GITHUB_WORKFLOW === CI_WORKFLOW_NAME. If the name: line moved, the guard would never fire.
    expect(/^name: (.+)$/m.exec(ci)?.[1]).toBe(CI_WORKFLOW_NAME)
  })

  it('does not make the Deploy workflow need a checkout it does not have', () => {
    const deploy = readFileSync(join(process.cwd(), '.github/workflows/deploy.yml'), 'utf8')
    expect(/^name: (.+)$/m.exec(deploy)?.[1]).not.toBe(CI_WORKFLOW_NAME)
    expect(deploy).not.toContain('TRADY_CLI')
  })
})

const dir = cliDir()
if (cliRequired() && !dir) {
  describe('the Go source', () => {
    it('is checked out, because the CI workflow requires it', () => {
      expect(dir, 'running in the CI workflow but TRADY_CLI_DIR is not set').toBeDefined()
    })
  })
}

/** The usage lines of internal/cli/table.go, by path, with runUsage expanded as table.go does it. */
function tableUsage(source: string): Record<string, string[]> {
  const found: Record<string, string[]> = {}
  const entry = /\{Path: "([^"]+)", Usage: (?:\[\]string\{([^}]*)\}|runUsage\("([^"]*)"\))/g
  for (const [, path, list, run] of source.matchAll(entry)) {
    if (run !== undefined) {
      const cmd = `${run.split(/\s+/).slice(0, 3).join(' ')} NAME --attach ID`
      found[path as string] = [run, `${cmd} [--offset N] [--wait DURATION]`, `${cmd} --stop [--dry-run]`, `${cmd} --remove [--dry-run]`]
    } else {
      found[path as string] = [...(list ?? '').matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1] as string)
    }
  }
  return found
}

describe.skipIf(!dir)('the Go source (TRADY_CLI_DIR)', () => {
  it('is the commit the page says it was checked against', () => {
    expect(cliHead().startsWith(CHECKED_COMMIT)).toBe(true)
  })

  it('is the release the page names: its changelog has that version as the newest release, with nothing unreleased', () => {
    // CI checks out one commit without tags, so the changelog at that commit is the proof of the version.
    const changelog = goSource('CHANGELOG.md')
    const releases = [...changelog.matchAll(/^## (v\d+\.\d+\.\d+\S*) - \d{4}-\d{2}-\d{2}$/gm)].map((m) => m[1])
    expect(releases[0]).toBe(LATEST_RELEASE)
    expect(changelog).toContain(`## ${LATEST_RELEASE} - ${LATEST_RELEASE_DATE}\n`)
    expect(/^## \[Unreleased\]\n+## v/m.test(changelog)).toBe(true)
  })

  it('holds the clip window at internal/media/score.go lines 14 and 15', () => {
    expect(goLine('internal/media/score.go', 14)).toMatch(new RegExp(`minClip = ${MIN_CLIP_SECONDS}\\.0`))
    expect(goLine('internal/media/score.go', 15)).toMatch(new RegExp(`maxClip = ${MAX_CLIP_SECONDS}\\.0`))
  })

  it('holds the moment count at score.go lines 284 and 288', () => {
    expect(goLine('internal/media/score.go', 284)).toContain(`const MaxMoments = ${MAX_MOMENTS}`)
    expect(goLine('internal/media/score.go', 288)).toContain(
      `clamp(int(durationSec/${SECONDS_PER_MOMENT}), ${MIN_MOMENTS}, MaxMoments)`,
    )
  })

  it('holds the score range at score.go line 116 and the title length at line 269', () => {
    expect(goLine('internal/media/score.go', 116)).toContain('clamp(int(c.score), 1, 99)')
    expect(goLine('internal/media/score.go', 269)).toContain('<= 60')
  })

  it('labels exactly the four categories the page shows, at language.go lines 70 to 73', () => {
    const keys = [70, 71, 72, 73].map((n) => /^\t\t"([^"]+)":/.exec(goLine('internal/media/language.go', n))?.[1])
    expect(keys).toEqual(['hot take', 'informational', 'story', 'quotable'])
    expect(MOMENT_CATEGORIES.map((c) => c.replace('_', ' '))).toEqual(keys)
  })

  it('holds the default model and its variable at transcribe.go lines 20 and 35', () => {
    expect(goLine('internal/media/transcribe.go', 20)).toContain(`"${DEFAULT_MODEL_FILE}"`)
    expect(goLine('internal/media/transcribe.go', 35)).toContain(`"${MODEL_ENV}"`)
  })

  it('detects the spoken language itself unless one is named, and asks for word times, which the page says (language.go lines 37 and 39, transcribe.go line 103)', () => {
    expect(goSource('internal/media/language.go')).toContain('const AutoLanguage = "auto"')
    expect(goLine('internal/media/language.go', 37)).toContain('lang = AutoLanguage')
    expect(goLine('internal/media/language.go', 39)).toContain('"-l", lang, "-ml", "1"')
    expect(goLine('internal/media/transcribe.go', 103)).toContain('whisperArgs(model, wav, lang, base)')
  })

  it('takes the language on transcript create and has English and Indonesian cue words, which the page says works today (table.go lines 43 and 191, language.go lines 69 and 82)', () => {
    expect(goLine('internal/cli/table.go', 43)).toContain(`flag{"${LANGUAGE_FLAG}", "CODE",`)
    expect(goLine('internal/cli/table.go', 191)).toContain(`trady transcript create NAME [${LANGUAGE_FLAG} CODE]`)
    expect(goLine('internal/media/language.go', 69)).toContain('"en": {')
    expect(goLine('internal/media/language.go', 82)).toContain('"id": {')
  })

  it('knows the base model by name and size at model.go line 36', () => {
    expect(goLine('internal/cli/model.go', 36)).toContain(`{Name: "${MODEL_NAME}", File: media.DefaultModel, Size: ${MODEL_BYTES},`)
  })

  it('prints the network rule at doctor.go line 263, word for word', () => {
    expect(goLine('internal/cli/doctor.go', 263)).toContain(`"${NETWORK_LINE.replace('network: ', '')}"`)
    expect(goSource('internal/cli/doctor.go')).toContain('fmt.Fprintf(&b, "network: %s\\n", d.Network)')
  })

  it('names the cipher at route.go line 352', () => {
    expect(goLine('internal/cli/route.go', 352)).toContain(STORE_CIPHER)
  })

  it('scores a window by cue words, questions, numbers and speech pace, as the page lists them (score.go lines 202 to 215)', () => {
    expect(goLine('internal/media/score.go', 202)).toContain('countPhrase(words, cue, cues.endings)')
    expect(goLine('internal/media/score.go', 209)).toContain('strings.Count(text, "?")')
    expect(goLine('internal/media/score.go', 211)).toContain('unicode.IsDigit')
    expect(goLine('internal/media/score.go', 215)).toContain('rate := float64(len(words)) / dur')
  })

  it('labels a window story when no cue word matched, so most moments are story in a language without cue words (score.go line 198)', () => {
    expect(goLine('internal/media/score.go', 198)).toContain('best, bestHits := "story", 0')
    expect(goLine('internal/media/score.go', 205)).toContain('if hits > bestHits {')
  })

  it('moves the edges of a scored moment into the pauses of the recording (score.go lines 105 and 106)', () => {
    expect(goLine('internal/media/score.go', 105)).toContain('c.start = quietStart(segs, c.i, c.start, quiet)')
    expect(goLine('internal/media/score.go', 106)).toContain('c.end = quietEnd(segs, c.j, c.end, quiet)')
  })

  it('writes captions word by word, each word filling with colour as it is spoken (captions.go line 98, style.go line 462, styles/highlight.json)', () => {
    expect(goLine('internal/media/captions.go', 98)).toContain('func ASS(')
    expect(goLine('internal/media/style.go', 462)).toContain('{\\\\kf%d}')
    const highlight = JSON.parse(goSource('internal/media/styles/highlight.json')) as Record<string, unknown>
    expect(highlight).toMatchObject({ name: 'highlight', spoken: '#FFD400', highlight: 'fill', words_per_line: 4, heading: { for_sec: 3 } })
  })

  it('has five built-in caption styles with highlight the default, and style files, which the page says works today (style.go lines 92 and 115)', () => {
    expect(goLine('internal/media/style.go', 92)).toBe(`var builtInOrder = []string{${CAPTION_STYLES.map((n) => `"${n}"`).join(', ')}}`)
    expect(goLine('internal/media/style.go', 115)).toBe('var DefaultStyle = Styles[0]')
    for (const name of CAPTION_STYLES) expect(JSON.parse(goSource(`internal/media/styles/${name}.json`))).toMatchObject({ name })
    expect(goSource('internal/cli/table.go')).toContain('or a style file (a path ending in .json')
  })

  it('stops a transcript with ENGINE_MISSING without whisper-cli and MODEL_MISSING without a model (transcript.go lines 22 to 27)', () => {
    expect(goLine('internal/cli/transcript.go', 22)).toContain('if media.WhisperPath() == "" {')
    expect(goLine('internal/cli/transcript.go', 23)).toContain('codeEngineMissing')
    expect(goLine('internal/cli/transcript.go', 26)).toContain('if media.ModelPath() == "" {')
    expect(goLine('internal/cli/transcript.go', 27)).toContain('codeModelMissing')
    expect(goLine('internal/cli/errcodes.go', 38)).toContain('"ENGINE_MISSING"')
    expect(goLine('internal/cli/errcodes.go', 39)).toContain('"MODEL_MISSING"')
  })

  it('needs ffmpeg to transcribe, and has no duration without ffprobe (transcript.go line 19, probe.go line 76)', () => {
    expect(goLine('internal/cli/transcript.go', 19)).toContain('needs ffmpeg, which is not installed')
    expect(goLine('internal/media/probe.go', 76)).toContain('ffprobe not found; duration unknown')
  })

  it('makes one 45 second placeholder moment when there is no transcript and no duration (probe.go lines 473 to 479)', () => {
    expect(goLine('internal/media/probe.go', 473)).toContain('if durationSec <= 0 {')
    expect(goLine('internal/media/probe.go', 474)).toContain('durationSec = 60')
    expect(goLine('internal/media/probe.go', 476)).toContain(`const clipLen = ${FALLBACK_CLIP_SECONDS}.0`)
    expect(goLine('internal/media/probe.go', 478)).toContain('n := int(durationSec / 90)')
    expect(goLine('internal/media/probe.go', 479)).toContain('if n < 1 {')
    expect(momentCount(0)).toBe(1)
  })

  it('refuses the home-wide `agent skill install` from an agent, so the page cannot tell an agent to run it (agent.go lines 71 and 72, out.go line 303)', () => {
    expect(goLine('internal/cli/agent.go', 71)).toContain('if isAgent() && !dry && !project {')
    expect(goLine('internal/cli/agent.go', 72)).toContain('out.NeedsPerson("agent skill install")')
    expect(goLine('internal/out/out.go', 303)).toContain('func NeedsPerson(')
    expect(goLine('internal/out/out.go', 307)).toContain('"NEEDS_PERSON"')
  })

  // The capabilities the page labels "works today", each held to the line that does it.
  it('cuts a clip with ffmpeg and burns the captions in, which the page says works today (probe.go lines 267, 240, 243, 287)', () => {
    expect(goLine('internal/media/probe.go', 267)).toContain('"-ss"')
    expect(goLine('internal/media/probe.go', 240)).toContain('ass=captions.ass')
    expect(goLine('internal/media/probe.go', 243)).toContain('subtitles=captions.srt')
    expect(goLine('internal/media/probe.go', 287)).toContain('"libx264"')
  })

  it('cuts vertical 9:16 clips by centre crop or over a blurred copy, which the page says works today (frame.go lines 13, 14, 22, 23)', () => {
    expect(goLine('internal/media/frame.go', 13)).toMatch(/FrameCrop\s+Frame = "crop"/)
    expect(goLine('internal/media/frame.go', 14)).toMatch(/FrameBlur\s+Frame = "blur"/)
    expect(goLine('internal/media/frame.go', 22)).toContain(`verticalWidth  = ${VERTICAL_WIDTH}`)
    expect(goLine('internal/media/frame.go', 23)).toContain(`verticalHeight = ${VERTICAL_HEIGHT}`)
    expect(goLine('internal/cli/table.go', 36)).toContain('original when not given')
  })

  it('writes a .json beside each clip unless --sidecar off, which the page says works today (table.go line 39)', () => {
    expect(goLine('internal/cli/table.go', 39)).toContain('a .json beside each clip')
    expect(goLine('internal/cli/table.go', 39)).toContain('on when not given')
  })

  it('draws a heading and plays a teaser on request, which the page says works today (table.go lines 40 to 42 and 47)', () => {
    expect(goLine('internal/cli/table.go', 40)).toMatch(/flagHeading\s+= flag\{"--heading", "MODE", "on \(the moment's title as a line at the top of the clip/)
    expect(goLine('internal/cli/table.go', 41)).toContain('"--heading-text", "TEXT"')
    expect(goLine('internal/cli/table.go', 42)).toContain('"--heading-for", "SEC", "how long the heading stands from where the moment starts (after a teaser, when the clip has one): 1 to 60 seconds, or all for the whole moment; the caption style\'s heading.for_sec when not given (3 in highlight)')
    expect(goLine('internal/cli/table.go', 47)).toContain('"--teaser", "MODE", "on (the moment\'s 2 to 3 seconds of speech that score highest, played before the clip)')
  })

  it('brings the sound of each clip to one level on request, which the page says works today (table.go line 46, probe.go line 185)', () => {
    expect(goLine('internal/cli/table.go', 46)).toContain('"--loudness", "MODE", "on (the sound of each clip brought to one level with ffmpeg\'s loudnorm, -14 LUFS) or off; off when not given"')
    expect(goLine('internal/media/probe.go', 185)).toContain('const Loudnorm = "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000"')
  })

  it('serves the commands as MCP tools on stdin and stdout, which the page says works today (table.go lines 270 and 271)', () => {
    expect(goLine('internal/cli/table.go', 270)).toContain(`Usage: []string{"${MCP_COMMAND} [--dry-run]"}`)
    expect(goLine('internal/cli/table.go', 271)).toContain('MCP tools on stdin and stdout')
  })

  it('names the agent variable at out.go line 240', () => {
    expect(goLine('internal/out/out.go', 240)).toContain(`lookup("${AGENT_ENV.split('=')[0]}"); v == "1"`)
  })

  it('takes local signals and a chat file at moment create, which the page says works today (table.go lines 44 and 45)', () => {
    expect(goLine('internal/cli/table.go', 44)).toContain(`"${SIGNALS_FLAG}", "LIST"`)
    for (const name of SIGNAL_NAMES) expect(goLine('internal/cli/table.go', 44)).toContain(name)
    expect(goLine('internal/cli/table.go', 45)).toContain(`"${CHAT_FLAG}", "FILE"`)
    expect(goLine('internal/cli/table.go', 45)).toContain('only the times are read')
    expect(goSource('docs/features/privacy.md')).toContain('counts per second')
  })

  it('takes one YouTube or TikTok link with the installed yt-dlp once a person turns links on, which the page says works today (docs/features/links.md)', () => {
    const guide = goSource('docs/features/links.md')
    expect(guide).toContain(LINKS_ON_COMMAND)
    expect(guide).toContain('Links are off\nuntil you turn them on')
    expect(guide).toContain('adds the one video of a YouTube or TikTok\nlink')
    expect(guide).toContain('it runs the yt-dlp you installed')
    expect(goSource('internal/cli/table.go')).toContain('"trady source add [NAME] LINK [--keep-info] [--dry-run]"')
  })

  it('names a clip file after 8 characters of the moment id (moment.go lines 516 and 517, clip.go line 488)', () => {
    expect(goLine('internal/cli/moment.go', 516)).toContain(`len(id) > ${CLIP_NAME_CHARS}`)
    expect(goLine('internal/cli/moment.go', 517)).toContain(`id[:${CLIP_NAME_CHARS}]`)
    expect(goLine('internal/cli/clip.go', 488)).toContain('shortID(momentID)+".mp4"')
  })

  it('has the usage lines the page is checked against, command for command (table.go)', () => {
    expect(tableUsage(goSource('internal/cli/table.go'))).toEqual(USAGE)
    expect(goSource('internal/cli/table.go')).toContain('func runUsage(start string) []string {')
    expect(goSource('internal/cli/table.go')).toContain(
      'return []string{start, cmd + " [--offset N] [--wait DURATION]", cmd + " --stop [--dry-run]", cmd + " --remove [--dry-run]"}',
    )
  })

  it('states the model size, the download and the other model files in the captions guide', () => {
    const guide = goSource('docs/features/captions.md')
    expect(guide).toContain(`${MODEL_BYTES} bytes`)
    expect(guide).toContain(MODEL_URL)
    for (const file of LARGER_MODELS) expect(guide).toContain(file)
  })

  it('documents the install command, the model commands and the network rule in its README and privacy guide', () => {
    const readme = goSource('README.md')
    expect(readme).toContain(INSTALL_COMMAND)
    for (const command of MODEL_COMMANDS) expect(readme).toContain(command)
    expect(goSource('docs/features/privacy.md')).toContain('Trady has no network code')
  })

  it('stops a clip with FILE_EXISTS before a cut, and --overwrite replaces only a file Trady made (clip.go lines 542 to 550, table.go line 38, errcodes.go line 59)', () => {
    expect(goLine('internal/cli/clip.go', 542)).toContain('func checkTargets(targets []string, made map[string]bool, overwrite bool, source string) *out.Error {')
    expect(goLine('internal/cli/clip.go', 547)).toContain('if overwrite && made[t] {')
    expect(goLine('internal/cli/clip.go', 550)).toContain('errc(codeFileExists, "%s is there already; no clip was cut"')
    expect(goLine('internal/cli/table.go', 38)).toContain('Trady replaces only a file it made')
    expect(goLine('internal/cli/errcodes.go', 59)).toMatch(/codeFileExists\s+= "FILE_EXISTS"/)
  })

  it('keeps the subtitles and an info file cut to eight fields with --keep-info (table.go line 48, link/info.go lines 16 to 23)', () => {
    expect(goLine('internal/cli/table.go', 48)).toContain('flag{"--keep-info", "", "for a link: also keep yt-dlp\'s info file (cut to title, uploader, date, length, chapters, language and link) and the subtitles beside the video"}')
    const fields = [16, 17, 18, 19, 20, 21, 22, 23].map((n) => /json:"([a-z_]+),omitempty"/.exec(goLine('internal/link/info.go', n))?.[1])
    expect(fields).toEqual(['id', 'title', 'uploader', 'upload_date', 'duration', 'chapters', 'language', 'webpage_url'])
  })

  it('attests the build provenance of each release archive and names the check (release.yml lines 38, 103 and 109)', () => {
    expect(goLine('.github/workflows/release.yml', 38)).toContain('attestations: write')
    expect(goLine('.github/workflows/release.yml', 103)).toContain('gh attestation verify FILE --repo sgnd/trady')
    expect(goLine('.github/workflows/release.yml', 109)).toContain('uses: actions/attest-build-provenance@')
    expect(goSource('docs/features/install.md')).toContain('gh attestation verify trady_linux_amd64.tar.gz --repo sgnd/trady')
  })

  it('runs a transcript or a cut in the background with --wait, --attach and --stop, one heavy run at a time (table.go line 285, run/files.go line 22, worker.go line 129)', () => {
    expect(goLine('internal/cli/table.go', 285)).toContain('cmd + " [--offset N] [--wait DURATION]", cmd + " --stop [--dry-run]"')
    expect(goLine('internal/run/files.go', 22)).toContain('heavyLock = "heavy.lock" // held by the one heavy run that works now')
    expect(goLine('internal/cli/worker.go', 129)).toContain('r.PID, r.Status = os.Getpid(), "queued"')
    expect(goSource('docs/features/clips.md')).toContain('trady clip create ep1 --wait 0          # start it and return at once')
  })

  it('keeps the store key from a generated passphrase, the macOS keychain or store.key, in that order (store.go lines 35, 290, 291, 314 and 321)', () => {
    expect(goLine('internal/store/store.go', 35)).toContain('KeyFile        = "store.key"')
    expect(goLine('internal/store/store.go', 290)).toContain('os.Getenv("TRADY_VAULT_PASS")')
    expect(goLine('internal/store/store.go', 291)).toContain('if !GeneratedForm(p) {')
    expect(goLine('internal/store/store.go', 314)).toContain('"key_mode": "keychain"')
    expect(goLine('internal/store/store.go', 321)).toContain('"key_mode": "keyfile"')
  })

  it('gives `brew install ffmpeg-full` and its PATH line as the ffmpeg command for macOS, as the page says (engine.go line 103)', () => {
    expect(goLine('internal/cli/engine.go', 103)).toContain(`brew install ffmpeg-full && ${FFMPEG_PATH_LINE}`)
    expect(BREW_COMMAND.split(' ').slice(0, 3).join(' ')).toBe('brew install ffmpeg-full')
    expect(goSource('README.md')).toContain('brew install whisper-cpp')
  })

  it('waits one minute for a run (runs.go line 35) and exits 7 when it is still going (out.go line 25), as the README says', () => {
    expect(goLine('internal/cli/runs.go', 35)).toContain('defaultWait = time.Minute')
    expect(goLine('internal/out/out.go', 25)).toMatch(new RegExp(`ExitTimeout\\s+= ${EXIT_TIMEOUT}$`))
    expect(goSource('README.md')).toContain(`a run still going exits ${EXIT_TIMEOUT} with its ID`)
  })

  it('gives the PATH line of ffmpeg-full at captions.md line 29, and the model download beside model install', () => {
    expect(goLine('docs/features/captions.md', 29)).toContain(FFMPEG_PATH_LINE)
    const captions = goSource('docs/features/captions.md')
    for (const command of MODEL_COMMANDS) expect(captions).toContain(command)
    expect(captions).toContain('On Windows the\ndownload is `curl.exe`')
  })

  it('names the Windows whisper zip and its releases, says what Windows tests, and names no arm64 whisper build (README.md)', () => {
    const readme = goSource('README.md')
    const flat = readme.replace(/\s+/g, ' ')
    expect(readme).toContain(`\`${WHISPER_WINDOWS_ZIP}\` from [whisper.cpp releases](${WHISPER_RELEASES_URL})`)
    expect(flat).toContain('the cut with ffmpeg and the transcript with whisper-cli are tested on Linux only')
    expect(readme).not.toMatch(/whisper-bin-arm64/)
    expect(goSource('docs/features/captions.md')).toContain(`git clone ${WHISPER_REPO_URL}`)
  })

  it('installs ffmpeg with the commands captions.md gives per system, and keeps its PATH line as it says', () => {
    const guide = goSource('docs/features/captions.md')
    const flat = guide.replace(/\s+/g, ' ')
    expect(guide).toContain(`\nbrew install ffmpeg-full && ${FFMPEG_PATH_LINE}\n`)
    expect(flat).toContain('add the `export` line to your shell profile to keep it')
    expect(guide).toContain('\nsudo apt install ffmpeg\n')
    expect(guide).toContain('Windows: `winget install Gyan.FFmpeg`')
    expect(flat).toContain('is built without it, so the line installs the formula `ffmpeg-full`, which has it.')
  })

  it('installs yt-dlp with the commands links.md names (lines 144 and 145)', () => {
    const lines = `${goLine('docs/features/links.md', 144)} ${goLine('docs/features/links.md', 145)}`
    for (const command of YTDLP_COMMANDS) expect(lines).toContain(`\`${command}\``)
  })

  it('has the network test the page links, named by the privacy guide, and the help address of COMMERCIAL_LICENSE.md', () => {
    expect(goSource(PRIVACY_TEST_FILE)).toMatch(/^package main/)
    expect(goSource('docs/features/privacy.md')).toContain(`A test (\`${PRIVACY_TEST_FILE}\`)`)
    expect(goSource('COMMERCIAL_LICENSE.md')).toContain(`Email **${HELP_EMAIL}**`)
  })

  it('lets an agent run engine install and model install, and keeps links on for a person, as the docs say (table.go, config.go)', () => {
    const table = goSource('internal/cli/table.go')
    for (const path of ['engine install', 'model install']) {
      const entry = table.slice(table.indexOf(`{Path: "${path}"`)).split('run: ')[0] ?? ''
      expect(entry, path).toContain('Tier: tierChange')
      expect(entry, path).toContain('Agent: agentMayRun')
    }
    expect(goSource('internal/cli/config.go')).toContain('out.NeedsPerson("turning links on")')
  })

  it('names the files of a cut, the default folder, and the larger model, as the docs say (clips.md, captions.md)', () => {
    const clips = goSource('docs/features/clips.md').replace(/\s+/g, ' ')
    expect(clips).toContain('Without `--to`, the clips go into `~/.trady/exports/<recording ID>/`. The result names every file the run wrote by its full path')
    const captions = goSource('docs/features/captions.md').replace(/\s+/g, ' ')
    expect(captions).toContain(`uses the file \`${MODEL_ENV}\` names when it is set`)
    expect(captions).toContain('Trady does not check a custom model\'s checksum')
  })

  it('installs on macOS and Linux with the script, into the folders and by the variable the page names (install.sh, README.md, install.md)', () => {
    const script = goSource('install.sh')
    expect(script).toMatch(/^ {2}linux \| darwin\) ;;$/m)
    expect(goSource('README.md')).toContain(`On macOS or Linux, open a terminal and paste:\n\n\`\`\`bash\n${INSTALL_COMMAND}\n`)
    const [first, second] = INSTALL_DIRS
    expect(script).toContain(`if [ -n "\${${INSTALL_DIR_ENV}:-}" ]; then\n  dir=$${INSTALL_DIR_ENV}\n  mkdir -p "$dir"\n`)
    expect(script).toContain(`[ -w ${first} ]; then\n  dir=${first}\nelse\n  dir=${second.replace('~', '${HOME}')}\n`)
    expect(script).toContain('ver=${TRADY_VERSION:-latest}')
    expect(script).toContain('does not match checksums.txt of $ver; nothing was installed.')
    expect(goSource('docs/features/install.md')).toContain(`| \`${INSTALL_DIR_ENV}=DIR\` | Installs into DIR instead of \`${first}\` or \`${second}\` |`)
    expect(goSource('docs/features/install.md').replace(/\s+/g, ' ')).toContain(`Put \`${second}\` on your \`PATH\` when \`trady version\` is not found.`)
  })

  it('has the download of a larger model under the heading the page links (captions.md)', () => {
    const part = goSource('docs/features/captions.md').split('\n### A larger model\n')[1]?.split('\n## ')[0] ?? ''
    for (const file of LARGER_MODELS) expect(part).toContain(file)
    expect(part).toContain(`\ncurl -fL -o ~/${LARGER_MODELS[0]} https://`)
    expect(part).toContain(`\nexport ${MODEL_ENV}=`)
  })

  it('has the steps by hand, the quarantine line and the uninstall steps the download page links (install.md)', () => {
    const install = goSource('docs/features/install.md')
    expect(install).toContain('\n## macOS or Linux, by hand\n')
    expect(install).toContain('\n## Uninstall\n')
    expect(install).toContain(`\n${UNQUARANTINE_COMMAND} `)
    expect(install).toContain('The macOS build is not notarized')
  })

  it('stops source add with FILE_NOT_FOUND at exit 3 and ENGINE_FAILED at exit 1, as the docs say (errcodes.go, source.go)', () => {
    const codes = goSource('internal/cli/errcodes.go')
    expect(codes).toContain('{codeFileNotFound, out.ExitNotFound, ')
    expect(codes).toContain('{codeEngineFailed, out.ExitError, ')
    const source = goSource('internal/cli/source.go')
    for (const line of ['media.ErrUnreadable) {', 'errc(codeFileNotFound, "Trady cannot open', 'media.ErrProbeFailed) {', 'errc(codeEngineFailed, "ffprobe stopped']) expect(source).toContain(line)
  })

  it('stops source add with FILE_UNSUPPORTED at exit 2, as the docs say (errcodes.go lines 35 and 79, out.go line 22)', () => {
    expect(goLine('internal/cli/errcodes.go', 35)).toMatch(/codeFileUnsupported\s+= "FILE_UNSUPPORTED"/)
    expect(goLine('internal/cli/errcodes.go', 79)).toContain('{codeFileUnsupported, out.ExitUsage, ')
    expect(goLine('internal/out/out.go', 22)).toMatch(/ExitUsage\s+= 2$/)
    expect(goSource('internal/cli/source.go')).toMatch(/errc\(codeFileUnsupported\b/)
  })

  it('lists `trady list` and `trady source list` as the same listing (source.go lines 222 and 224)', () => {
    expect(goLine('internal/cli/source.go', 222)).toBe('func sourceList(c call) int { return listSources(c) }')
    expect(goLine('internal/cli/source.go', 224)).toBe('func cmdList(c call) int { return listSources(c) }')
  })

  it('has the exit codes the docs list, each with its meaning (internal/out/out.go)', () => {
    const out = goSource('internal/out/out.go')
    for (const [name, code, meaning] of EXIT_CODES) {
      expect(out).toMatch(new RegExp(`\\b${name}\\s*=\\s*${code}\\b`))
      expect(out).toContain(`{${name}, ${JSON.stringify(meaning)}}`)
    }
    expect(out.match(/^\t\{Exit\w+, "/gm)).toHaveLength(EXIT_CODES.length)
  })

  it('has the guides the docs cards link: links and the MCP server', () => {
    expect(goLine('docs/features/links.md', 1)).toBe('# Links')
    expect(goLine('docs/features/mcp.md', 1)).toBe('# MCP server')
  })

  it('builds the six archives the download page links (Makefile line 9 and its dist rule)', () => {
    const platforms = goLine('Makefile', 9)
    expect(platforms).toBe('PLATFORMS ?= darwin/amd64 darwin/arm64 linux/amd64 linux/arm64 windows/amd64 windows/arm64')
    const make = goSource('Makefile')
    expect(make).toContain('name=trady_$${os}_$${arch}')
    expect(make).toContain('zip -qX ../$$name.zip')
    expect(make).toContain('tar -czf dist/$$name.tar.gz')
    const built = platforms
      .split(' ')
      .slice(2)
      .map((p) => {
        const [os, arch] = p.split('/')
        return `trady_${os}_${arch}.${os === 'windows' ? 'zip' : 'tar.gz'}`
      })
    expect(built.sort()).toEqual(Object.values(ARCHIVES).flat().sort())
  })
})
