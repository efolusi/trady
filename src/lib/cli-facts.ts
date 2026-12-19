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

/** The command line's main branch the page was checked against. */
export const CHECKED_COMMIT = '5e18fa1'

/**
 * The newest release at that commit. Its command-line code is the same as main's:
 * `git diff v0.0.1..5e18fa1 -- cmd internal` changes one CI test and nothing else.
 */
export const LATEST_RELEASE = 'v0.0.1'

export const REPO_URL = 'https://github.com/sgnd/trady'
export const RELEASES_URL = `${REPO_URL}/releases`
export const LICENSE_URL = `${REPO_URL}/blob/main/LICENSE`
export const COMMERCIAL_LICENSE_URL = `${REPO_URL}/blob/main/COMMERCIAL-LICENSE.md`
export const DOCS_CAPTIONS_URL = `${REPO_URL}/blob/main/docs/features/captions.md`
export const DOCS_INSTALL_URL = `${REPO_URL}/blob/main/docs/features/install.md`
export const LICENSE_NAME = 'AGPL-3.0'

/** internal/media/score.go:13 and :14 */
export const MIN_CLIP_SECONDS = 15
export const MAX_CLIP_SECONDS = 60

/** internal/media/score.go:169, `clamp(int(durationSec/120), 1, 8)` */
export const SECONDS_PER_MOMENT = 120
export const MIN_MOMENTS = 1
export const MAX_MOMENTS = 8

/** The number of moments trady looks for in a recording of this length (score.go:169). */
export function momentCount(durationSeconds: number): number {
  return Math.max(MIN_MOMENTS, Math.min(Math.floor(durationSeconds / SECONDS_PER_MOMENT), MAX_MOMENTS))
}

/**
 * With no transcript the moments are evenly spaced placeholders of this length
 * (internal/media/probe.go:126, `const clipLen = 45.0`). With no ffprobe the
 * recording's length is unknown (probe.go:40), which the placeholders read as
 * 60 seconds (probe.go:124), so there is one moment.
 */
export const FALLBACK_CLIP_SECONDS = 45

/** internal/media/transcribe.go:18 */
export const DEFAULT_MODEL_FILE = 'ggml-base.bin'
/** internal/media/transcribe.go:33, the variable that points at another model file. */
export const MODEL_ENV = 'TRADY_WHISPER_MODEL'
/** The folder the default model goes in, under trady's home (transcribe.go:39). */
export const MODEL_DIR = '~/.trady/models'
/** From docs/features/captions.md in the command line's repository. */
export const MODEL_URL = `https://huggingface.co/ggerganov/whisper.cpp/resolve/main/${DEFAULT_MODEL_FILE}`
/** The base model's size in megabytes, "about 150 MB" in docs/features/captions.md. */
export const MODEL_SIZE_MB = 150
export const LARGER_MODELS = ['ggml-small.bin', 'ggml-medium.bin'] as const

/** A clip file is named after this many characters of its moment's id (internal/cli/project.go:166). */
export const CLIP_NAME_CHARS = 8

/** internal/cli/doctor.go:112, what `trady doctor` prints on its network line. */
export const NETWORK_LINE =
  'network: none: trady makes no network calls; ffmpeg, ffprobe and whisper-cli run on local files'

/** internal/cli/cli.go:73, the cipher of the store. */
export const STORE_CIPHER = 'AES-256-GCM'

/** The variable that tells trady to never prompt (internal/out/out.go:149). */
export const AGENT_ENV = 'TRADY_AGENT=1'

/** README.md of the command line, "Install". */
export const INSTALL_COMMAND = `curl --proto '=https' --tlsv1.2 -fsSL https://raw.githubusercontent.com/sgnd/trady/main/install.sh | sh`

export const MODEL_COMMANDS = [
  `mkdir -p ${MODEL_DIR}`,
  `curl -fL -o ${MODEL_DIR}/${DEFAULT_MODEL_FILE} ${MODEL_URL}`,
] as const

export const BREW_COMMAND = 'brew install ffmpeg whisper-cpp'
