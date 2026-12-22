/** Open in 180 ms, close in 150 ms, as an exit runs shorter than its enter. */
export const OPEN_MS = 180
export const CLOSE_MS = 150
const EASE = 'cubic-bezier(0.2, 0, 0, 1)'

/** The parts of a <details> the toggle uses, so a test can hand it a stand-in. */
export interface DetailsLike {
  open: boolean
  scrollHeight: number
  getBoundingClientRect(): { height: number }
  animate?: (keyframes: Keyframe[] | PropertyIndexedKeyframes, options: KeyframeAnimationOptions) => Animation
}

export interface PartLike {
  getBoundingClientRect(): { height: number }
  animate?: DetailsLike['animate']
}

/** What one question remembers between clicks: where it is going, and what is still running. */
export interface ToggleState {
  target: boolean | null
  running: Animation[]
}

/**
 * Opens or closes one answer and returns where it is going, which the caller shows as
 * `aria-expanded` at once.
 *
 * Under reduced motion, or where the Web Animations API is missing, the element flips at once.
 * Otherwise the height runs from where it is now, so a click while it is closing reopens it from
 * that point instead of starting the close again.
 */
export function toggleAnswer(
  details: DetailsLike,
  summary: PartLike,
  body: PartLike,
  still: boolean,
  state: ToggleState,
): boolean {
  const opening = !(state.target ?? details.open)
  for (const animation of state.running) animation.cancel()
  state.running = []
  state.target = opening
  if (still || typeof details.animate !== 'function' || typeof body.animate !== 'function') {
    details.open = opening
    state.target = null
    return opening
  }
  const from = details.getBoundingClientRect().height
  if (opening) details.open = true
  const to = opening ? details.scrollHeight : summary.getBoundingClientRect().height
  const duration = opening ? OPEN_MS : CLOSE_MS
  const height = details.animate({ height: [`${from}px`, `${to}px`] }, { duration, easing: EASE })
  const fade = body.animate({ opacity: opening ? [0, 1] : [1, 0] }, { duration, easing: EASE })
  state.running = [height, fade]
  height.onfinish = () => {
    if (!opening) details.open = false
    state.running = []
    state.target = null
  }
  return opening
}
