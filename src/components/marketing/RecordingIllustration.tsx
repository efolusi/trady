import styles from './landing.module.css'

/**
 * What one recording becomes, drawn as the released command line does it: the long recording as
 * a strip of sound with three picked moments marked on it (`moment create`), and a line from each
 * moment to its own clip (`clip create` renders one clip for each moment). The clips keep the
 * picture size of the recording, so they are landscape (16:9), as the demo clip is (1280 by 720);
 * upright clips are "Coming soon" and are not drawn. No part here is one the command line does
 * not have. Decorative: the section's text says the same thing.
 *
 * The lines pulse twice on load and again on hover, and rest under reduced motion
 * (landing.module.css, "The drawing").
 */

/** Heights of the bars of the sound strip, left to right: a talk with pauses. */
const BARS = [10, 18, 26, 14, 30, 22, 8, 16, 34, 28, 20, 36, 24, 30, 12, 6, 18, 26, 22, 14, 28, 10, 20, 16, 30, 24, 12, 32, 18, 26, 14]
const BAR_X = 22
const BAR_STEP = 7.3

/** The three picked moments, as ranges of bars, and the clip each becomes. */
const MOMENTS = [
  { from: 3, to: 8, clipY: 20 },
  { from: 24, to: 31, clipY: 83 },
  { from: 12, to: 17, clipY: 146 },
]
const CLIP = { x: 384, w: 96, h: 54 }

const barX = (i: number) => BAR_X + i * BAR_STEP
const picked = (i: number) => MOMENTS.some((m) => i >= m.from && i < m.to)

/** The line from a moment to its clip: up from the strip, down from it, or straight out of its end. */
function route(m: (typeof MOMENTS)[number]): string {
  const centre = (barX(m.from) + barX(m.to - 1)) / 2
  const y = m.clipY + CLIP.h / 2
  if (y < 76) return `M${centre} 76 V${y} H${CLIP.x}`
  if (y > 144) return `M${centre} 144 V${y} H${CLIP.x}`
  return `M254 ${y} H${CLIP.x}`
}

export function RecordingIllustration() {
  return (
    <svg className={styles.drawing} viewBox="0 0 500 220" role="presentation" aria-hidden="true" focusable="false">
      {/* The recording, with its three picked moments */}
      <rect className={styles.drawFrame} x="10" y="76" width="244" height="68" rx="12" />
      {MOMENTS.map((m) => (
        <rect
          key={m.from}
          className={styles.drawPickBg}
          x={barX(m.from) - 4}
          y="82"
          width={(m.to - m.from - 1) * BAR_STEP + 8}
          height="56"
          rx="6"
        />
      ))}
      {BARS.map((h, i) => (
        <line
          // biome-ignore lint/suspicious/noArrayIndexKey: a fixed drawing
          key={i}
          className={picked(i) ? styles.drawBarPick : styles.drawBar}
          x1={barX(i)}
          x2={barX(i)}
          y1={110 - h / 2}
          y2={110 + h / 2}
        />
      ))}

      {/* One line from each moment to its own clip */}
      {MOMENTS.map((m) => (
        <g key={m.from}>
          <path className={styles.drawLine} d={route(m)} />
          <path className={styles.drawPulse} d={route(m)} pathLength="100" />
        </g>
      ))}

      {/* Three landscape clips, each with its caption */}
      {MOMENTS.map((m, i) => (
        <g key={m.clipY}>
          <rect className={styles.drawClip} x={CLIP.x} y={m.clipY} width={CLIP.w} height={CLIP.h} rx="8" />
          <line className={styles.drawCaption} x1={CLIP.x + 22} x2={CLIP.x + 74} y1={m.clipY + 42} y2={m.clipY + 42} />
          <line className={styles.drawCaptionWord} x1={CLIP.x + 22} x2={CLIP.x + 38 + i * 6} y1={m.clipY + 42} y2={m.clipY + 42} />
          {i === 0 ? <path className={styles.drawPlay} d={`M${CLIP.x + 42} ${m.clipY + 12} v18 l14 -9 z`} /> : null}
        </g>
      ))}
    </svg>
  )
}
