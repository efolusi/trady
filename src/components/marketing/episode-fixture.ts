import { momentCount } from '@/lib/cli-facts'
import type { MomentCategory } from '@/lib/i18n'

/**
 * One made-up recording, as `trady moment list` would show it.
 *
 * This is an example, not live data and not a run anyone made: the numbers are
 * baked in so the page renders the same thing for everyone, and the page says
 * so wherever the figure appears. The shape obeys the command line's real
 * rules, so the picture does not show a result trady cannot produce:
 *
 *   - a recording gets one moment for every two minutes of speech, between one
 *     and eight (momentCount, internal/media/score.go:169), so 16 minutes gets 8
 *   - every moment runs 15 to 60 seconds (score.go:13 and :14)
 *   - the four categories are the ones the scorer labels (score.go:18)
 *   - scores are whole numbers from 1 to 99 (score.go:80)
 *   - a title is the first sentence of the moment, cut at 60 characters
 *     (score.go:151)
 *   - no two moments overlap, and none runs past the end of the recording
 *
 * The rules are asserted in __tests__/episode-fixture.test.ts, so editing a row
 * that breaks one of them fails the suite rather than shipping a figure that
 * disagrees with the program.
 */

export interface SelectedMoment {
  id: string
  /** Offset from the start of the recording, in seconds. */
  startSeconds: number
  /** 15 to 60, the scorer's window. */
  durationSeconds: number
  category: MomentCategory
  /** 1 to 99. */
  score: number
  /** The first sentence of the moment, which is what the program uses as its title. */
  title: string
}

/** 16:00 of recording, which is the length that gets exactly the largest number of moments. */
export const EPISODE_DURATION_SECONDS = 960

export const SELECTED_MOMENTS: readonly SelectedMoment[] = [
  {
    id: 'm1',
    startSeconds: 38,
    durationSeconds: 52,
    category: 'story',
    score: 71,
    title: 'I was fired on a Tuesday and told no one for a week.',
  },
  {
    id: 'm2',
    startSeconds: 150,
    durationSeconds: 41,
    category: 'hot_take',
    score: 64,
    title: 'Honestly, most growth advice is wrong for small teams.',
  },
  {
    id: 'm3',
    startSeconds: 262,
    durationSeconds: 58,
    category: 'informational',
    score: 78,
    title: 'Here is how the pricing model actually works.',
  },
  {
    id: 'm4',
    startSeconds: 371,
    durationSeconds: 27,
    category: 'quotable',
    score: 55,
    title: 'The best feature is the one nobody has to learn.',
  },
  {
    id: 'm5',
    startSeconds: 468,
    durationSeconds: 47,
    category: 'story',
    score: 83,
    title: 'When I started, we had four customers and one server.',
  },
  {
    id: 'm6',
    startSeconds: 590,
    durationSeconds: 36,
    category: 'hot_take',
    score: 69,
    title: 'Why did we never hire a sales team?',
  },
  {
    id: 'm7',
    startSeconds: 702,
    durationSeconds: 60,
    category: 'informational',
    score: 74,
    title: 'Step one is to read the first ten support tickets.',
  },
  {
    id: 'm8',
    startSeconds: 836,
    durationSeconds: 44,
    category: 'quotable',
    score: 61,
    title: 'Nobody remembers the launch, everyone remembers the fix.',
  },
]

const durations = SELECTED_MOMENTS.map((moment) => moment.durationSeconds)

/**
 * Every number the copy may say about this recording. Derived, never typed
 * twice: if a moment is added above, the sentence changes with the picture.
 */
export const SELECTION_SUMMARY = {
  episodeDurationSeconds: EPISODE_DURATION_SECONDS,
  /** Whole minutes of recording. */
  minutes: Math.floor(EPISODE_DURATION_SECONDS / 60),
  clipCount: SELECTED_MOMENTS.length,
  shortestSeconds: Math.min(...durations),
  longestSeconds: Math.max(...durations),
  /** What the program would look for in a recording this long. */
  expectedCount: momentCount(EPISODE_DURATION_SECONDS),
} as const
