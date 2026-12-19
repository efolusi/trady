import { describe, expect, it } from 'vitest'
import { EPISODE_DURATION_SECONDS, SELECTED_MOMENTS } from '../episode-fixture'
import { nearestMomentIndex } from '../SelectionTimeline'

/**
 * A tap on the band picks a moment by time. Block width is the clip's duration
 * to scale, so the narrowest block is under 5px on a phone and no finger can
 * hit one; the band itself is the target instead. That makes this mapping the
 * whole correctness of the interaction, and none of it is visible in the
 * markup, so it is tested directly.
 */
describe('nearestMomentIndex', () => {
  it('returns the moment a point falls inside', () => {
    SELECTED_MOMENTS.forEach((moment, index) => {
      const middle = moment.startSeconds + moment.durationSeconds / 2
      expect(nearestMomentIndex(middle)).toBe(index)
    })
  })

  it('returns the nearest moment for a point in a gap between two', () => {
    const [first, second] = SELECTED_MOMENTS
    if (!first || !second) throw new Error('the fixture must hold at least two moments')
    const gapStart = first.startSeconds + first.durationSeconds
    const gap = second.startSeconds - gapStart
    // The gaps are wide enough to have a clear near side; the fixture test
    // guards the ordering this relies on.
    expect(gap).toBeGreaterThan(0)
    expect(nearestMomentIndex(gapStart + gap * 0.1)).toBe(0)
    expect(nearestMomentIndex(gapStart + gap * 0.9)).toBe(1)
  })

  it('clamps to the ends rather than running off them', () => {
    expect(nearestMomentIndex(-600)).toBe(0)
    expect(nearestMomentIndex(EPISODE_DURATION_SECONDS + 600)).toBe(SELECTED_MOMENTS.length - 1)
  })

  it('does not assume the moments are evenly spaced', () => {
    // The even-spacing shortcut `round(fraction * (n - 1))` is wrong wherever
    // the picks bunch up. Prove at least one point where the two disagree, so
    // this test fails if someone simplifies the mapping back to it.
    const disagreements = SELECTED_MOMENTS.filter((moment, index) => {
      const middle = moment.startSeconds + moment.durationSeconds / 2
      const evenly = Math.round((middle / EPISODE_DURATION_SECONDS) * (SELECTED_MOMENTS.length - 1))
      return evenly !== index
    })
    expect(disagreements.length).toBeGreaterThan(0)
  })
})

/**
 * Why the blocks are not tap targets, as a number. At a phone's band width the
 * shortest moment is a block narrower than a 24px target, so a per block target
 * would be smaller than the finger it is for. If the fixture or the layout ever
 * makes every block at least 24px wide on a phone, this fails and the per block
 * targets can come back.
 */
describe('block width', () => {
  it('is under 24px for the shortest moment on a 320px phone', () => {
    // The band is about 272px wide at a 320px viewport (24px gutters).
    const bandWidth = 272
    const widths = SELECTED_MOMENTS.map((m) => (m.durationSeconds / EPISODE_DURATION_SECONDS) * bandWidth)
    expect(Math.min(...widths)).toBeLessThan(24)
  })
})
