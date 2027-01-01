/**
 * What the page says about the command line, in one place.
 *
 * Every number, address and file name that a sentence on the site states comes
 * from here, so a sentence and the figure beside it cannot drift apart. Each
 * value names the line of the command line's Go source it was read from, and
 * cli-facts.test.ts compares them (the Go source is read when TRADY_CLI_DIR
 * names a checkout of github.com/sgnd/trady; CI sets it, at CHECKED_COMMIT).
 *
 * Moving the page to a newer command line: check out that commit, run the
 * tests with TRADY_CLI_DIR pointing at it, fix what fails, then set
 * CHECKED_COMMIT here and the commit in .github/workflows/ci.yml.
 */

/** The commit of the command line the page was checked against. */
export const CHECKED_COMMIT = 'c0a786e'

/** The newest release: its tag is on CHECKED_COMMIT, so the page describes the released code. */
export const LATEST_RELEASE = 'v1.9.0'

/** The day of that release, from its heading in the command line's CHANGELOG.md (`## v1.9.0 - 2027-01-01`). */
export const LATEST_RELEASE_DATE = '2027-01-01'

/** The release day as a sentence says it, in English or Indonesian: 26 December 2026, 26 Desember 2026. */
export function releaseDay(locale: 'en' | 'id'): string {
  const format = new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  return format.format(new Date(`${LATEST_RELEASE_DATE}T00:00:00Z`))
}

export const REPO_URL = 'https://github.com/sgnd/trady'
export const RELEASES_URL = `${REPO_URL}/releases`
export const LICENSE_URL = `${REPO_URL}/blob/main/LICENSE`
export const COMMERCIAL_LICENSE_URL = `${REPO_URL}/blob/main/COMMERCIAL_LICENSE.md`
export const DOCS_CAPTIONS_URL = `${REPO_URL}/blob/main/docs/features/captions.md`
/** The part of that guide with the download of a larger model. */
export const DOCS_LARGER_MODEL_URL = `${DOCS_CAPTIONS_URL}#a-larger-model`
export const DOCS_INSTALL_URL = `${REPO_URL}/blob/main/docs/features/install.md`
/** The macOS build is not notarized: this takes the mark a browser puts on a download off the file (docs/features/install.md). */
export const UNQUARANTINE_COMMAND = 'xattr -d com.apple.quarantine trady'
/** Where a person asks for help: the issues of the command line, and the address COMMERCIAL_LICENSE.md gives. */
export const ISSUES_URL = `${REPO_URL}/issues`
export const HELP_EMAIL = 'hi@efolusi.com'
/** The test that keeps network code out of the binary (docs/features/privacy.md, "How this stays true"), at the release. */
export const PRIVACY_TEST_FILE = 'cmd/trady/privacy_test.go'
export const PRIVACY_TEST_URL = `${REPO_URL}/blob/${LATEST_RELEASE}/${PRIVACY_TEST_FILE}`
export const LICENSE_NAME = 'AGPL-3.0'

/**
 * A command that starts a run waits this long for it (internal/cli/runs.go:35, `defaultWait = time.Minute`); a run
 * still going then ends the command with this exit code and its run ID (internal/out/out.go:25, `ExitTimeout = 7`).
 */
export const RUN_WAIT_MINUTES = 1
export const EXIT_TIMEOUT = 7

/**
 * Every exit code with its meaning, as `trady schema` prints them (internal/out/out.go, `ExitCodes`, lines 34 to 40),
 * keyed by the name of its constant there (lines 20 to 26).
 */
export const EXIT_CODES = [
  ['ExitOK', 0, 'done'],
  ['ExitError', 1, 'failed on this computer; error.code says what failed'],
  ['ExitUsage', 2, 'a command, flag or argument is wrong'],
  ['ExitNotFound', 3, 'a recording, file, item or program it needs is not there'],
  ['ExitPolicy', 6, "stopped for safety: it needs a person, or a person's yes"],
  ['ExitTimeout', 7, 'a wait ran out'],
  ['ExitConflict', 8, 'the state is not what the command expected (a name is taken)'],
] as const

/** internal/media/score.go:14 and :15 */
export const MIN_CLIP_SECONDS = 15
export const MAX_CLIP_SECONDS = 60

/** internal/media/score.go:288, `clamp(int(durationSec/120), 1, MaxMoments)`, and MaxMoments = 8 at line 284 */
export const SECONDS_PER_MOMENT = 120
export const MIN_MOMENTS = 1
export const MAX_MOMENTS = 8

/** The number of moments trady looks for in a recording of this length (score.go:288). */
export function momentCount(durationSeconds: number): number {
  return Math.max(MIN_MOMENTS, Math.min(Math.floor(durationSeconds / SECONDS_PER_MOMENT), MAX_MOMENTS))
}

/**
 * With no transcript the moments are evenly spaced placeholders, with no score, of this length
 * (internal/media/probe.go:476, `const clipLen = 45.0`). With no ffprobe the
 * recording's length is unknown (probe.go:76), which the placeholders read as
 * 60 seconds (probe.go:473), so there is one moment.
 */
export const FALLBACK_CLIP_SECONDS = 45

/** internal/media/transcribe.go:20 */
export const DEFAULT_MODEL_FILE = 'ggml-base.bin'
/** internal/media/transcribe.go:35, the variable that points at another model file. */
export const MODEL_ENV = 'TRADY_WHISPER_MODEL'
/** The folder the default model goes in, under trady's home (transcribe.go:40). */
export const MODEL_DIR = '~/.trady/models'
/** From docs/features/captions.md in the command line's repository. */
export const MODEL_URL = `https://huggingface.co/ggerganov/whisper.cpp/resolve/main/${DEFAULT_MODEL_FILE}`
/** The base model's size in bytes (internal/cli/model.go:36, and docs/features/captions.md). */
export const MODEL_BYTES = 147951465
/** The same size in megabytes, as a sentence says it: about 148 MB. */
export const MODEL_SIZE_MB = Math.round(MODEL_BYTES / 1_000_000)
export const LARGER_MODELS = ['ggml-small.bin', 'ggml-medium.bin'] as const

/** A clip file is named after this many characters of its moment's id (internal/cli/moment.go:516 and 517). */
export const CLIP_NAME_CHARS = 8

/** The size of a vertical clip, `--frame crop` or `blur` (internal/media/frame.go:22 and 23). */
export const VERTICAL_WIDTH = 1080
export const VERTICAL_HEIGHT = 1920

/** The flag of `transcript create` that names the spoken language; `auto`, its default, lets whisper.cpp find it (internal/cli/table.go:43). */
export const LANGUAGE_FLAG = '--language'

/** The flags of `moment create` that add local signals to the words, and a chat file (internal/cli/table.go:44 and 45). */
export const SIGNALS_FLAG = '--signals'
export const CHAT_FLAG = '--chat'
/** The values of `--signals` (table.go:44); `words`, the transcript, is the default. */
export const SIGNAL_NAMES = ['words', 'loudness', 'chat', 'scene'] as const

/** The built-in caption styles (internal/media/styles/*.json); the first is the default of `--style`. */
export const CAPTION_STYLES = ['highlight', 'karaoke', 'boxed', 'lower-third', 'minimal'] as const

/** The command that serves Trady's commands as MCP tools on stdin and stdout (internal/cli/table.go:270). */
export const MCP_COMMAND = 'trady agent mcp start'

/** internal/cli/doctor.go:263, what `trady doctor` prints on its network line while links are off (doctor.go:97). */
export const NETWORK_LINE =
  'network: none: Trady has no network code and links are off; ffmpeg, ffprobe and whisper-cli run on local files'

/** The command a person types to turn links on (internal/cli/table.go, `config set`); links are off until then. */
export const LINKS_ON_COMMAND = 'trady config set links on'

/** internal/cli/route.go:352, the cipher of the store, as `trady --help` names it. */
export const STORE_CIPHER = 'AES-256-GCM'

/** The variable that tells trady an agent runs it (internal/out/out.go:240). */
export const AGENT_ENV = 'TRADY_AGENT=1'

/** README.md of the command line, "Install". */
export const INSTALL_COMMAND = `curl --proto '=https' --tlsv1.2 -fsSL https://raw.githubusercontent.com/sgnd/trady/main/install.sh | sh`
/** install.sh: the folder it installs into, in place of the first of these it can write to (docs/features/install.md, its table of settings). */
export const INSTALL_DIR_ENV = 'TRADY_INSTALL_DIR'
export const INSTALL_DIRS = ['/usr/local/bin', '~/.local/bin'] as const

/** README.md of the command line, "Install": download the model, then let trady check it and copy it in. */
export const MODEL_NAME = 'base'
export const MODEL_COMMANDS = [
  `curl -fL -o ${DEFAULT_MODEL_FILE} ${MODEL_URL}`,
  `trady model install ${MODEL_NAME} --from ${DEFAULT_MODEL_FILE}`,
] as const

/**
 * Homebrew's `ffmpeg` has no libass, so its clips get an .srt beside them; `ffmpeg-full` has it
 * (internal/cli/engine.go:103, the command `trady engine install ffmpeg` prints on macOS). The demo run used it.
 */
export const BREW_COMMAND = 'brew install ffmpeg-full whisper-cpp'
/** docs/features/captions.md, line 29: ffmpeg-full is keg-only, so its folder goes first on PATH. */
export const FFMPEG_PATH_LINE = 'export PATH="$(brew --prefix ffmpeg-full)/bin:$PATH"'

/** README.md of the command line, "Install": the other ways to get the same release. */
export const BREW_INSTALL_COMMAND = 'brew install sgnd/tap/trady'

/**
 * The six release archives, per system (Makefile line 9, `PLATFORMS`, and its `dist` rule: trady_OS_ARCH, a .zip on
 * Windows, else a .tar.gz), and the address of one of them in the release.
 */
export const ARCHIVES = {
  darwin: ['trady_darwin_arm64.tar.gz', 'trady_darwin_amd64.tar.gz'],
  linux: ['trady_linux_arm64.tar.gz', 'trady_linux_amd64.tar.gz'],
  windows: ['trady_windows_amd64.zip', 'trady_windows_arm64.zip'],
} as const
export const archiveUrl = (name: string) => `${RELEASES_URL}/download/${LATEST_RELEASE}/${name}`
export const SCOOP_COMMANDS = [
  'scoop bucket add sgnd https://github.com/sgnd/scoop-bucket',
  'scoop install sgnd/trady',
] as const

/** README.md of the command line, "Install": where Windows gets ffmpeg and whisper-cli. */
export const WINGET_COMMAND = 'winget install Gyan.FFmpeg'
/** README.md of the command line, "Install": the Windows build of whisper-cli, and where it is. */
export const WHISPER_WINDOWS_ZIP = 'whisper-bin-x64.zip'
export const WHISPER_RELEASES_URL = 'https://github.com/ggml-org/whisper.cpp/releases'
export const WHISPER_REPO_URL = 'https://github.com/ggml-org/whisper.cpp'
/** docs/features/links.md, lines 144 and 145: the commands that install yt-dlp, which links need. */
export const YTDLP_COMMANDS = ['brew install yt-dlp', 'pipx install yt-dlp', 'winget install yt-dlp.yt-dlp'] as const
