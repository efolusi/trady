/**
 * The demo run the site shows: what the released command line printed for one recording.
 *
 * The recording is a talk written for this site, over a still of the drawn kitchen-table scene of the
 * approved round-2 design (its art/scene.svg),
 * so it holds no person's face or voice and no music. The run used the released v1.0.0 binary for
 * macOS on Apple silicon from GitHub, checked against the release's checksums.txt and its build
 * attestation (signed by sgnd/trady at refs/tags/v1.0.0, 942e2dd): `source add`, `transcript create`,
 * `moment create`, `clip create`, `clip list` and `moment list`, with Homebrew's ffmpeg-full (it has
 * libass, so the captions are burned in), whisper-cli and ggml-base.bin, in a scratch home with
 * TRADY_KEYCHAIN=off and a passphrase from the environment. Everything ran under
 * /Users/Shared/trady-sample, so the paths it printed name no person. The clip under /brand/demo is
 * the file `clip create` wrote with its audio track removed (the video stream copied, not re-encoded),
 * so it is shown without sound. Its poster is the frame 19 seconds in, while "changed," is filling
 * with colour.
 *
 * The files under ./demo-run are the JSON the command line printed, byte for byte. The site shows a
 * few fields of each; demo-run.test.ts holds every field and time it shows to the file it came from
 * and to the rules of the command line.
 */
import clipCreate from './demo-run/clip-create.json'
import clipList from './demo-run/clip-list.json'
import momentCreate from './demo-run/moment-create.json'
import momentList from './demo-run/moment-list.json'
import sourceAdd from './demo-run/source-add.json'
import transcriptCreate from './demo-run/transcript-create.json'

/** The raw outputs, by the step that printed them. */
export const RAW = {
  sourceAdd,
  transcriptCreate,
  momentCreate,
  clipCreate,
  clipList,
  moments: momentList,
} as const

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

/** The moment the run picked, and the fields of it the pages show. */
export const MOMENT_FIELDS = ['id', 'title', 'category', 'score', 'start_sec', 'end_sec'] as const
export type PickedMoment = { id: string; title: string; category: string; score: number; start_sec: number; end_sec: number }

export function pickedMoment(): PickedMoment {
  return pick(
    at(RAW.moments, ['data', 'moments', 0]),
    MOMENT_FIELDS.map((f) => [f]),
  ) as PickedMoment
}

/** The first item of a list the run printed; a missing one stops the build rather than drawing an empty page. */
function first<T>(list: readonly T[], what: string): T {
  const item = list[0]
  if (item === undefined) throw new Error(`The demo run printed no ${what}`)
  return item
}
const source = first(RAW.sourceAdd.data.sources, 'recording')
const clip = first(RAW.clipList.data.clips, 'clip')

/** Seconds as m:ss, the way a player shows a time. */
export function clock(seconds: number): string {
  const whole = Math.round(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

/** A command's time as the rail shows it: one decimal under 2 s, whole seconds from there. */
export function seconds(ms: number): string {
  const s = ms / 1000
  return s < 2 ? `${s.toFixed(1)} s` : `${Math.round(s)} s`
}

/** The recording, as ffprobe measured it in `source add`. */
export const DEMO_RECORDING = {
  file: source.path.split('/').at(-1) as string,
  name: source.name,
  durationSec: source.duration_sec,
  width: source.width,
  height: source.height,
  codec: source.codec,
} as const

/** The facts of the run the pages state, each read from the output that printed it. */
export const DEMO = {
  /** The clip file `clip create` wrote, named after the first 8 characters of its moment. */
  clipFile: clip.path.split('/').at(-1) as string,
  /** The log line where ffmpeg cuts the clip. */
  cutLine: RAW.clipCreate.data.log.split('\n').find((line) => line.startsWith('cutting')) as string,
  style: RAW.clipCreate.data.result.style,
  rendered: RAW.clipCreate.data.result.rendered,
  captions: RAW.clipCreate.data.result.captions,
  /** Whole seconds each long run took, from its own `duration_ms`. */
  transcribeSec: Math.round(RAW.transcriptCreate.meta.duration_ms / 1000),
  cutSec: Math.round(RAW.clipCreate.meta.duration_ms / 1000),
  /** The time of each of the four commands, as the rail shows it. */
  stepTimes: [
    seconds(RAW.sourceAdd.meta.duration_ms),
    seconds(RAW.transcriptCreate.meta.duration_ms),
    seconds(RAW.momentCreate.meta.duration_ms),
    seconds(RAW.clipCreate.meta.duration_ms),
  ],
  clipCreateMs: RAW.clipCreate.meta.duration_ms,
  momentListMs: RAW.moments.meta.duration_ms,
  version: RAW.clipCreate.meta.version,
} as const

/** The frame at each width the page offers: the same frame, 19 seconds into the clip. */
const POSTER_SIZES = [
  { width: 640, file: '/brand/demo/kitchen-notes-clip-640.jpg' },
  { width: 960, file: '/brand/demo/kitchen-notes-clip-960.jpg' },
  { width: 1280, file: '/brand/demo/kitchen-notes-clip.jpg' },
] as const

/**
 * The caption line burned into the clip around the poster: each word and the seconds of the clip between which
 * it fills with colour, read from the frames of the clip file (25 a second, so to about 0.04 s).
 */
export const DEMO_CAPTION = [
  { word: 'So', from: 18.32, to: 18.48 },
  { word: 'what', from: 18.48, to: 18.8 },
  { word: 'changed,', from: 18.8, to: 19.48 },
  { word: 'honestly,', from: 19.52, to: 20.32 },
] as const

/** The clip the run rendered, and a frame of it, as published under /brand/demo. */
export const DEMO_CLIP = {
  video: '/brand/demo/kitchen-notes-clip.mp4',
  poster: '/brand/demo/kitchen-notes-clip.jpg',
  posterSizes: POSTER_SIZES,
  posterSec: 19,
  srcSet: POSTER_SIZES.map((s) => `${s.file} ${s.width}w`).join(', '),
  width: 1280,
  height: 720,
} as const
