/**
 * The demo run the page shows: what the released command line printed for one recording.
 *
 * The recording is a talk written for this page and read by a synthetic voice (macOS `say`,
 * voice Samantha) over a plain moving background, so it holds no person's voice and no music,
 * and may be published. The run used the released v1.0.0 binary for macOS on Apple silicon from
 * GitHub, checked against the release's checksums.txt and its build attestation: `source add`,
 * `transcript create`, `moment create`, `clip create`, `clip list` and `moment list`, with
 * Homebrew's ffmpeg-full (it has libass, so the captions are burned in) and whisper-cli with
 * ggml-base.bin. Everything ran under /Users/Shared/trady-sample, so the paths it printed name no
 * person. The clip under /brand/demo is the file `clip create` wrote, and its poster is the
 * frame 20.2 seconds in, while the word "honestly" fills with colour.
 *
 * The files under ./demo-run are the JSON the command line printed, byte for byte. The page
 * shows a few fields of each and says so ("trimmed"); demo-run.test.ts holds every field shown
 * to the file it came from and to the rules of the command line.
 */
import clipCreate from './demo-run/clip-create.json'
import clipList from './demo-run/clip-list.json'
import momentList from './demo-run/moment-list.json'
import sourceAdd from './demo-run/source-add.json'
import type { DemoOutput } from './i18n'

/** The recording, as ffprobe measured it in `source add`. */
export const DEMO_RECORDING = {
  file: 'kitchen-notes.mp4',
  durationSec: 151.84,
} as const

/**
 * The frame at each width the page offers. All three are the same frame, cut by
 * `ffmpeg -ss 20.2 -i kitchen-notes-clip.mp4 -frames:v 1 -vf scale=<width>:-2:flags=lanczos -q:v 3`
 * (the full width without the scale), so a phone gets a small file and a phone at 3x the full one.
 */
const POSTER_SIZES = [
  { width: 640, file: '/brand/demo/kitchen-notes-clip-640.jpg' },
  { width: 960, file: '/brand/demo/kitchen-notes-clip-960.jpg' },
  { width: 1280, file: '/brand/demo/kitchen-notes-clip.jpg' },
] as const

/** The clip the run rendered, and a frame of it, as published under /brand/demo. */
export const DEMO_CLIP = {
  video: '/brand/demo/kitchen-notes-clip.mp4',
  poster: '/brand/demo/kitchen-notes-clip.jpg',
  posterSizes: POSTER_SIZES,
  srcSet: POSTER_SIZES.map((s) => `${s.file} ${s.width}w`).join(', '),
  /** How wide the frame is drawn: the page less its two edges (`.mk-container`) below 960px, about 600px above. */
  sizes: '(max-width: 960px) calc(100vw - 2 * clamp(16px, 4vw, 32px)), 600px',
  width: 1280,
  height: 720,
} as const

/** The raw outputs, by the step that printed them. */
export const RAW: Record<DemoOutput | 'moments' | 'sourceAdd' | 'clipList', unknown> = {
  sourceAdd,
  clipCreate,
  clipList,
  agent: momentList,
  moments: momentList,
}

/** The fields of each output the page shows, as paths into the JSON. */
export const SHOWN: Record<DemoOutput, readonly (readonly (string | number)[])[]> = {
  clipCreate: [
    ['data', 'status'],
    ['data', 'result', 'style'],
    ['data', 'result', 'captions'],
    ['data', 'result', 'moment_count'],
    ['data', 'result', 'rendered'],
  ],
  agent: [['ok'], ['command'], ['data', 'count'], ['meta', 'version']],
}

/** The moment the run picked, and the fields of it the hero shows. */
export const MOMENT_FIELDS = ['category', 'score', 'start_sec', 'end_sec', 'title'] as const

/** The value at a path of a JSON value, or undefined. */
export function at(value: unknown, path: readonly (string | number)[]): unknown {
  let here: unknown = value
  for (const key of path) {
    if (here === null || typeof here !== 'object') return undefined
    here = (here as Record<string | number, unknown>)[key]
  }
  return here
}

/**
 * A trimmed copy of a JSON value: only the paths given, in the nesting they have, with an array
 * index kept as an array. A path whose value is missing is left out, and the test names it.
 */
export function pick(value: unknown, paths: readonly (readonly (string | number)[])[]): unknown {
  let out: unknown
  for (const path of paths) {
    const leaf = at(value, path)
    if (leaf === undefined) continue
    if (path.length === 0) return leaf
    out ??= typeof path[0] === 'number' ? [] : {}
    let here = out as Record<string | number, unknown>
    path.forEach((key, index) => {
      if (index === path.length - 1) {
        here[key] = leaf
        return
      }
      const next = path[index + 1]
      here[key] ??= typeof next === 'number' ? [] : {}
      here = here[key] as Record<string | number, unknown>
    })
  }
  return out
}

/**
 * JSON as lines: the top `open` levels of objects one key to a line, anything deeper on the line
 * of its key, the way `jq -c` prints it. Short on a phone, and still JSON.
 */
export function jsonLines(value: unknown, depth = 0, open = 2): string[] {
  const pad = '  '.repeat(depth)
  if (depth >= open || value === null || typeof value !== 'object' || Array.isArray(value)) {
    return [JSON.stringify(value)]
  }
  const entries = Object.entries(value)
  const lines = ['{']
  entries.forEach(([key, inner], index) => {
    const body = jsonLines(inner, depth + 1, open)
    const comma = index < entries.length - 1 ? ',' : ''
    lines.push(`${pad}  ${JSON.stringify(key)}: ${body[0]}`, ...body.slice(1))
    lines[lines.length - 1] += comma
  })
  lines.push(`${pad}}`)
  return lines
}

/** How many levels of each output are opened, one key to a line. */
const OPEN: Record<DemoOutput, number> = { clipCreate: 3, agent: 1 }

/** The lines of a trimmed output. */
export function outputLines(output: DemoOutput): string[] {
  return jsonLines(pick(RAW[output], SHOWN[output]), 0, OPEN[output])
}

/** The one moment the run picked. */
export function pickedMoment(): Record<(typeof MOMENT_FIELDS)[number], string | number> {
  return pick(at(RAW.moments, ['data', 'moments', 0]), MOMENT_FIELDS.map((f) => [f])) as Record<
    (typeof MOMENT_FIELDS)[number],
    string | number
  >
}
