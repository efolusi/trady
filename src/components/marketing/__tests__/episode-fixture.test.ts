import { describe, expect, it } from 'vitest'
import {
  MAX_CLIP_SECONDS,
  MAX_MOMENTS,
  MIN_CLIP_SECONDS,
  momentCount,
} from '@/lib/cli-facts'
import { MOMENT_CATEGORIES } from '@/lib/i18n'
import { EPISODE_DURATION_SECONDS, SELECTED_MOMENTS, SELECTION_SUMMARY } from '../episode-fixture'

/**
 * The example recording is marketing and a figure at the same time, which is
 * exactly the kind of thing that rots: someone adds a moment, the picture
 * changes, and the sentence beside it still says the old number. These tests
 * pin the fixture to the command line's real rules (see cli-facts.ts), so the
 * landing page cannot show a selection trady would never produce.
 */
describe('episode fixture', () => {
  it('is a 16 minute recording', () => {
    expect(EPISODE_DURATION_SECONDS).toBe(960)
    expect(SELECTION_SUMMARY.minutes).toBe(16)
  })

  it('holds the number of moments the program looks for in a recording that long', () => {
    // One for every two minutes of recording, between one and eight.
    expect(momentCount(EPISODE_DURATION_SECONDS)).toBe(8)
    expect(SELECTED_MOMENTS).toHaveLength(momentCount(EPISODE_DURATION_SECONDS))
    expect(SELECTION_SUMMARY.clipCount).toBe(SELECTION_SUMMARY.expectedCount)
  })

  it('never holds more moments than the program ever picks', () => {
    expect(SELECTED_MOMENTS.length).toBeLessThanOrEqual(MAX_MOMENTS)
  })

  it('runs every moment between the shortest and the longest window the scorer builds', () => {
    for (const moment of SELECTED_MOMENTS) {
      expect(moment.durationSeconds).toBeGreaterThanOrEqual(MIN_CLIP_SECONDS)
      expect(moment.durationSeconds).toBeLessThanOrEqual(MAX_CLIP_SECONDS)
    }
  })

  it('scores every moment with a whole number from 1 to 99', () => {
    for (const moment of SELECTED_MOMENTS) {
      expect(Number.isInteger(moment.score)).toBe(true)
      expect(moment.score).toBeGreaterThanOrEqual(1)
      expect(moment.score).toBeLessThanOrEqual(99)
    }
  })

  it('uses only the four categories the scorer labels, and more than one of them', () => {
    const used = new Set(SELECTED_MOMENTS.map((moment) => moment.category))
    for (const category of used) expect(MOMENT_CATEGORIES).toContain(category)
    expect(used.size).toBeGreaterThanOrEqual(3)
  })

  it('titles a moment with the first sentence of it, at most 60 characters', () => {
    for (const moment of SELECTED_MOMENTS) {
      expect([...moment.title].length, moment.title).toBeLessThanOrEqual(60)
      // One sentence: it ends with its punctuation and holds no other.
      expect(moment.title, moment.title).toMatch(/[.?!]$/)
      expect(moment.title.slice(0, -1), moment.title).not.toMatch(/[.?!]/)
    }
  })

  it('runs in order, without overlaps, inside the recording', () => {
    let previousEnd = 0
    for (const moment of SELECTED_MOMENTS) {
      expect(moment.startSeconds).toBeGreaterThanOrEqual(previousEnd)
      previousEnd = moment.startSeconds + moment.durationSeconds
    }
    expect(previousEnd).toBeLessThanOrEqual(EPISODE_DURATION_SECONDS)
  })

  it('gives every moment a unique id, because they are React keys', () => {
    const ids = new Set(SELECTED_MOMENTS.map((moment) => moment.id))
    expect(ids.size).toBe(SELECTED_MOMENTS.length)
  })

  it('derives the numbers of its caption from the moments, not from a second copy', () => {
    const durations = SELECTED_MOMENTS.map((moment) => moment.durationSeconds)
    expect(SELECTION_SUMMARY.shortestSeconds).toBe(Math.min(...durations))
    expect(SELECTION_SUMMARY.longestSeconds).toBe(Math.max(...durations))
  })
})
