import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { MAX_CLIP_SECONDS, MIN_CLIP_SECONDS, momentCount } from '../cli-facts'
import { MOMENT_CATEGORIES } from '../i18n'
import { at, clock, DEMO, DEMO_CLIP, DEMO_RECORDING, MOMENT_FIELDS, pick, pickedMoment, RAW, seconds } from '../demo-run'

/** The kind of each track of an MP4 file: the handler type in every moov > trak > mdia > hdlr box. */
function trackKinds(box: Buffer): string[] {
  const kinds: string[] = []
  for (let at = 0; at + 8 <= box.length; ) {
    const size = box.readUInt32BE(at)
    const type = box.toString('latin1', at + 4, at + 8)
    // Sizes 0 (to the end) and 1 (64-bit) are not used by this small file: fail loudly, never skip a track.
    if (size < 8) throw new Error(`box ${type} of size ${size}`)
    const body = box.subarray(at + 8, at + size)
    if (type === 'hdlr') kinds.push(body.toString('latin1', 8, 12))
    else if (type === 'moov' || type === 'trak' || type === 'mdia') kinds.push(...trackKinds(body))
    at += size
  }
  return kinds
}

/**
 * The outputs on the page are what the released command line printed, held to the files it
 * printed them into and to the rules of the command line. A field the page shows that the file
 * does not have, a moment the scorer could not have picked, or a private path in a file, fails
 * here.
 */
const DIR = join(process.cwd(), 'src/lib/demo-run')
const files = readdirSync(DIR).filter((f) => f.endsWith('.json'))

describe('the files of the demo run', () => {
  it('are JSON the command line printed: ok, its command, and the release that printed it', () => {
    expect(files.sort()).toEqual([
      'clip-create.json',
      'clip-list.json',
      'moment-create.json',
      'moment-list.json',
      'source-add.json',
      'transcript-create.json',
    ])
    for (const file of files) {
      const json = JSON.parse(readFileSync(join(DIR, file), 'utf8')) as { ok: boolean; meta: { version: string; contract: number } }
      expect(json.ok, file).toBe(true)
      expect(json.meta, file).toMatchObject({ contract: 1, version: 'v1.0.0' })
    }
  })

  it('name no person: every path is under the shared folder of the run', () => {
    for (const file of files) {
      const text = readFileSync(join(DIR, file), 'utf8')
      for (const path of text.match(/"\/[^"]*"/g) ?? []) {
        expect(path, file).toMatch(/^"\/Users\/Shared\/trady-sample\//)
      }
    }
  })
})

describe('what the pages show of them', () => {
  it('trims without changing a value', () => {
    const raw = { a: 1, b: { c: [{ d: 'x', e: 'y' }], f: 2 } }
    expect(pick(raw, [['a'], ['b', 'c', 0, 'd']])).toEqual({ a: 1, b: { c: [{ d: 'x' }] } })
    expect(pick(raw, [['missing']])).toBeUndefined()
  })

  it('shows the moment the run picked, with the fields the pages name', () => {
    const moment = pickedMoment()
    expect(Object.keys(moment)).toEqual([...MOMENT_FIELDS])
    expect(moment).toEqual(pick(at(RAW.moments, ['data', 'moments', 0]), MOMENT_FIELDS.map((f) => [f])))
  })

  it('states each time and name as the run printed it', () => {
    // The figures the home page shows: 9 s to transcribe and 7 s to cut, 2:32 and 0:52, a3f1c884.mp4.
    expect(DEMO.transcribeSec).toBe(Math.round(RAW.transcriptCreate.meta.duration_ms / 1000))
    expect(DEMO.cutSec).toBe(Math.round(RAW.clipCreate.meta.duration_ms / 1000))
    expect(DEMO.stepTimes).toEqual([
      seconds(RAW.sourceAdd.meta.duration_ms),
      seconds(RAW.transcriptCreate.meta.duration_ms),
      seconds(RAW.momentCreate.meta.duration_ms),
      seconds(RAW.clipCreate.meta.duration_ms),
    ])
    expect(clock(DEMO_RECORDING.durationSec)).toBe('2:32')
    expect(clock(pickedMoment().end_sec)).toBe('0:52')
    // A clip is named after the first 8 characters of its moment (moment.go lines 267 and 268).
    expect(DEMO.clipFile).toBe(`${pickedMoment().id.slice(0, 8)}.mp4`)
    expect(DEMO.cutLine).toContain(`moment ${pickedMoment().id.slice(0, 8)}`)
  })

  it('writes a short time with one decimal and a longer one in whole seconds', () => {
    expect(seconds(376)).toBe('0.4 s')
    expect(seconds(1788)).toBe('1.8 s')
    expect(seconds(9029)).toBe('9 s')
    expect(seconds(25614)).toBe('26 s')
  })
})

describe('the run agrees with the command line', () => {
  const moments = at(RAW.moments, ['data', 'moments']) as Array<{ start_sec: number; end_sec: number; score: number; category: string }>

  it('measured the recording the page says it measured', () => {
    const source = ['data', 'sources', 0]
    expect(at(RAW.sourceAdd, ['data', 'count'])).toBe(1)
    expect(at(RAW.sourceAdd, [...source, 'path'])).toBe(`/Users/Shared/trady-sample/${DEMO_RECORDING.file}`)
    expect(at(RAW.sourceAdd, [...source, 'duration_sec'])).toBe(DEMO_RECORDING.durationSec)
    expect(at(RAW.sourceAdd, [...source, 'width'])).toBe(DEMO_CLIP.width)
    expect(at(RAW.sourceAdd, [...source, 'height'])).toBe(DEMO_CLIP.height)
  })

  it('picked as many moments as the scorer looks for in a recording that long (score.go line 264)', () => {
    expect(moments).toHaveLength(momentCount(DEMO_RECORDING.durationSec))
    expect(at(RAW.clipCreate, ['data', 'result', 'moment_count'])).toBe(moments.length)
  })

  it('picked a stretch of 15 to 60 seconds, scored 1 to 99, in one of the four categories', () => {
    for (const m of moments) {
      expect(m.end_sec - m.start_sec).toBeGreaterThanOrEqual(MIN_CLIP_SECONDS)
      expect(m.end_sec - m.start_sec).toBeLessThanOrEqual(MAX_CLIP_SECONDS)
      expect(m.score).toBeGreaterThanOrEqual(1)
      expect(m.score).toBeLessThanOrEqual(99)
      expect(MOMENT_CATEGORIES.map((c) => c.replace('_', ' '))).toContain(m.category)
    }
  })

  it('rendered every clip in a run that ended done, with the captions burned in word by word from the transcript', () => {
    expect(at(RAW.clipCreate, ['data', 'status'])).toBe('done')
    expect(at(RAW.clipCreate, ['data', 'exit_code'])).toBe(0)
    expect(at(RAW.clipCreate, ['data', 'result', 'rendered'])).toBe(moments.length)
    expect(String(at(RAW.clipCreate, ['data', 'result', 'captions']))).toMatch(/^burned in word by word, from the saved transcript/)
    const clips = at(RAW.clipList, ['data', 'clips']) as Array<{ status: string; moment_id: string }>
    expect(clips.map((c) => c.status)).toEqual(moments.map(() => 'rendered'))
    expect(clips.map((c) => c.moment_id)).toEqual(moments.map((m) => (m as unknown as { id: string }).id))
  })

  it('publishes the clip and a frame of it beside the page', () => {
    for (const file of [DEMO_CLIP.video, DEMO_CLIP.poster, ...DEMO_CLIP.posterSizes.map((s) => s.file)]) {
      expect(existsSync(join(process.cwd(), 'public', file)), file).toBe(true)
    }
  })

  // The clip is shown without sound, so its file holds one track and that track is the picture.
  it('publishes the clip with a video track and no audio track', () => {
    expect(trackKinds(readFileSync(join(process.cwd(), 'public', DEMO_CLIP.video)))).toEqual(['vide'])
  })

  it('offers the frame at the widths it is drawn at, up to the full 1280 for a phone at 3x', () => {
    // A phone draws it about 364px wide (1092px at 3x); a wide screen about 600px.
    expect(DEMO_CLIP.posterSizes.map((s) => s.width)).toEqual([640, 960, 1280])
    expect(DEMO_CLIP.posterSizes.at(-1)?.file).toBe(DEMO_CLIP.poster)
    expect(DEMO_CLIP.srcSet).toBe(
      '/brand/demo/kitchen-notes-clip-640.jpg 640w, /brand/demo/kitchen-notes-clip-960.jpg 960w, /brand/demo/kitchen-notes-clip.jpg 1280w',
    )
  })
})
