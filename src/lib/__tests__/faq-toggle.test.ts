import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { FaqItem } from '@/components/marketing/FaqItem'
import { CLOSE_MS, OPEN_MS, type ToggleState, toggleAnswer } from '../faq-toggle'

/**
 * One question of the FAQ, as the click drives it. The test suite has no DOM (no jsdom), so the
 * <details>, its summary and its answer are stand-ins with the fields the toggle reads; the walk
 * checks the real element in a browser (fix-site-production-ready-walk.md).
 *
 * What can go wrong, and the test for it:
 *   - the label a screen reader hears (`aria-expanded`) disagrees with where the answer is going
 *   - reduced motion still animates
 *   - a browser without the Web Animations API cannot open the answer at all
 *   - a click while the answer closes starts the close again instead of reopening it
 */
function fakeAnimation() {
  const animation = { cancel: vi.fn(), onfinish: null as null | (() => void) }
  return animation as unknown as Animation & { cancel: ReturnType<typeof vi.fn> }
}

function stage(open = false, withAnimate = true) {
  const calls: Array<{ keyframes: unknown; options: KeyframeAnimationOptions; animation: Animation }> = []
  const animate = vi.fn((keyframes: unknown, options: KeyframeAnimationOptions) => {
    const animation = fakeAnimation()
    calls.push({ keyframes, options, animation })
    return animation
  })
  const details = {
    open,
    scrollHeight: 160,
    getBoundingClientRect: () => ({ height: details.open ? 160 : 56 }),
    ...(withAnimate ? { animate } : {}),
  }
  const summary = { getBoundingClientRect: () => ({ height: 56 }) }
  const body = { getBoundingClientRect: () => ({ height: 104 }), ...(withAnimate ? { animate } : {}) }
  const state: ToggleState = { target: null, running: [] }
  return { details, summary, body, state, calls, animate }
}

describe('a question of the FAQ', () => {
  it('starts closed and says so to a screen reader', () => {
    const html = renderToStaticMarkup(createElement(FaqItem, { question: 'Q?', answer: 'A.' }))
    expect(html).toMatch(/<details[^>]*><summary[^>]*aria-expanded="false"/)
    expect(html).not.toMatch(/<details[^>]* open/)
    expect(html).toContain('A.')
  })

  it('opens with a 180 ms height and opacity change, and reports open at once', () => {
    const s = stage()
    expect(toggleAnswer(s.details, s.summary, s.body, false, s.state)).toBe(true)
    expect(s.details.open).toBe(true)
    expect(s.calls.map((c) => c.options.duration)).toEqual([OPEN_MS, OPEN_MS])
    expect(s.calls[0]?.keyframes).toEqual({ height: ['56px', '160px'] })
    expect(s.calls[1]?.keyframes).toEqual({ opacity: [0, 1] })
  })

  it('closes in 150 ms, reports closed at once, and shuts the element when the height lands', () => {
    const s = stage(true)
    expect(toggleAnswer(s.details, s.summary, s.body, false, s.state)).toBe(false)
    expect(s.details.open).toBe(true)
    expect(s.calls[0]?.options.duration).toBe(CLOSE_MS)
    s.calls[0]?.animation.onfinish?.(new Event('finish') as AnimationPlaybackEvent)
    expect(s.details.open).toBe(false)
    expect(s.state).toEqual({ target: null, running: [] })
  })

  it('reopens when clicked again while it closes, and cancels both running animations', () => {
    const s = stage(true)
    toggleAnswer(s.details, s.summary, s.body, false, s.state)
    const [height, fade] = s.calls.map((c) => c.animation)
    expect(toggleAnswer(s.details, s.summary, s.body, false, s.state)).toBe(true)
    expect(height?.cancel).toHaveBeenCalled()
    expect(fade?.cancel).toHaveBeenCalled()
    expect(s.details.open).toBe(true)
    expect(s.calls[2]?.options.duration).toBe(OPEN_MS)
  })

  it('opens and closes at once under reduced motion, with no animation', () => {
    const s = stage()
    expect(toggleAnswer(s.details, s.summary, s.body, true, s.state)).toBe(true)
    expect(s.details.open).toBe(true)
    expect(toggleAnswer(s.details, s.summary, s.body, true, s.state)).toBe(false)
    expect(s.details.open).toBe(false)
    expect(s.animate).not.toHaveBeenCalled()
  })

  it('still opens and closes where the Web Animations API is missing', () => {
    const s = stage(false, false)
    expect(toggleAnswer(s.details, s.summary, s.body, false, s.state)).toBe(true)
    expect(s.details.open).toBe(true)
    expect(toggleAnswer(s.details, s.summary, s.body, false, s.state)).toBe(false)
    expect(s.details.open).toBe(false)
  })
})
