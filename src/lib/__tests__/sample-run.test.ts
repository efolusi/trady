import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { MAX_CLIP_SECONDS, MIN_CLIP_SECONDS, momentCount } from '../cli-facts'
import { MOMENT_CATEGORIES } from '../i18n'
import {
  at,
  jsonLines,
  MOMENT_FIELDS,
  outputLines,
  pick,
  pickedMoment,
  RAW,
  SAMPLE_CLIP,
  SAMPLE_RECORDING,
  SHOWN,
} from '../sample-run'

/**
 * The outputs on the page are what the released command line printed, held to the files it
 * printed them into and to the rules of the command line. A field the page shows that the file
 * does not have, a moment the scorer could not have picked, or a private path in a file, fails
 * here.
 */
const DIR = join(process.cwd(), 'src/lib/sample-run')
const files = readdirSync(DIR).filter((f) => f.endsWith('.json'))

describe('the files of the sample run', () => {
  it('are JSON the command line printed: ok, its command, and the release that printed it', () => {
    expect(files.sort()).toEqual(['clip-create.json', 'clip-list.json', 'moment-list.json', 'source-add.json'])
    for (const file of files) {
      const json = JSON.parse(readFileSync(join(DIR, file), 'utf8')) as { ok: boolean; meta: { version: string; contract: number } }
      expect(json.ok, file).toBe(true)
      expect(json.meta, file).toMatchObject({ contract: 1, version: 'v1.0.0' })
    }
  })

  it('name no person: every path is under the shared sample folder', () => {
    for (const file of files) {
      const text = readFileSync(join(DIR, file), 'utf8')
      for (const path of text.match(/"\/[^"]*"/g) ?? []) {
        expect(path, file).toMatch(/^"\/Users\/Shared\/trady-sample\//)
      }
    }
  })
})

describe('what the page shows of them', () => {
  it.each(Object.keys(SHOWN) as Array<keyof typeof SHOWN>)('has every field it shows for %s', (output) => {
    for (const path of SHOWN[output]) {
      expect(at(RAW[output], path), `${output}: ${path.join('.')}`).toBeDefined()
    }
    expect(outputLines(output).length).toBeGreaterThan(2)
  })

  it('trims without changing a value', () => {
    const raw = { a: 1, b: { c: [{ d: 'x', e: 'y' }], f: 2 } }
    expect(pick(raw, [['a'], ['b', 'c', 0, 'd']])).toEqual({ a: 1, b: { c: [{ d: 'x' }] } })
    expect(pick(raw, [['missing']])).toBeUndefined()
  })

  it('prints JSON that parses back to the trimmed value, two levels deep and compact below', () => {
    const value = { ok: true, data: { model: 'm', segments: [{ text: 'a' }] } }
    const lines = jsonLines(value)
    expect(JSON.parse(lines.join('\n'))).toEqual(value)
    expect(lines).toEqual(['{', '  "ok": true,', '  "data": {', '    "model": "m",', '    "segments": [{"text":"a"}]', '  }', '}'])
    for (const output of Object.keys(SHOWN) as Array<keyof typeof SHOWN>) {
      expect(JSON.parse(outputLines(output).join('\n'))).toEqual(pick(RAW[output], SHOWN[output]))
    }
  })

  it('shows the moment the run picked, with the fields the hero names', () => {
    const moment = pickedMoment()
    expect(Object.keys(moment)).toEqual([...MOMENT_FIELDS])
    expect(moment).toEqual(pick(at(RAW.moments, ['data', 'moments', 0]), MOMENT_FIELDS.map((f) => [f])))
  })
})

describe('the run agrees with the command line', () => {
  const moments = at(RAW.moments, ['data', 'moments']) as Array<{ start_sec: number; end_sec: number; score: number; category: string }>

  it('measured the recording the page says it measured', () => {
    const source = ['data', 'sources', 0]
    expect(at(RAW.sourceAdd, ['data', 'count'])).toBe(1)
    expect(at(RAW.sourceAdd, [...source, 'path'])).toBe(`/Users/Shared/trady-sample/${SAMPLE_RECORDING.file}`)
    expect(at(RAW.sourceAdd, [...source, 'duration_sec'])).toBe(SAMPLE_RECORDING.durationSec)
    expect(at(RAW.sourceAdd, [...source, 'width'])).toBe(SAMPLE_CLIP.width)
    expect(at(RAW.sourceAdd, [...source, 'height'])).toBe(SAMPLE_CLIP.height)
  })

  it('picked as many moments as the scorer looks for in a recording that long (score.go line 264)', () => {
    expect(moments).toHaveLength(momentCount(SAMPLE_RECORDING.durationSec))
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
    for (const file of [SAMPLE_CLIP.video, SAMPLE_CLIP.poster]) {
      expect(existsSync(join(process.cwd(), 'public', file)), file).toBe(true)
    }
  })
})
