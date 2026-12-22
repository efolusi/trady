import styles from './landing.module.css'

/**
 * What one recording becomes, drawn: the long recording as a strip of sound, the stretch Trady
 * picks marked on it, and the line from there to three captioned clips. It is what the command
 * line does (`moment create`, then `clip create` renders one clip for each moment), with no part
 * it does not have. Decorative: the section's text says the same thing.
 *
 * The line pulses twice on load and again on hover, and rests under reduced motion
 * (landing.module.css, "The drawing").
 */

/** Heights of the bars of the sound strip, left to right: a talk with pauses. */
const BARS = [10, 18, 26, 14, 30, 22, 8, 16, 34, 28, 20, 36, 24, 30, 12, 6, 18, 26, 22, 14, 28, 10, 20, 16]
const BAR_X = 22
const BAR_STEP = 7.6
/** The picked stretch covers these bars. */
const PICK = { from: 8, to: 14 }

const CLIPS = [300, 370, 440]

export function RecordingIllustration() {
  const pickX = BAR_X + PICK.from * BAR_STEP - 4
  const pickW = (PICK.to - PICK.from) * BAR_STEP + 2
  return (
    <svg className={styles.drawing} viewBox="0 0 520 220" role="presentation" aria-hidden="true" focusable="false">
      {/* The recording */}
      <rect className={styles.drawFrame} x="10" y="76" width="200" height="68" rx="12" />
      <rect className={styles.drawPickBg} x={pickX} y="82" width={pickW} height="56" rx="6" />
      {BARS.map((h, i) => (
        <line
          // biome-ignore lint/suspicious/noArrayIndexKey: a fixed drawing
          key={i}
          className={i >= PICK.from && i < PICK.to ? styles.drawBarPick : styles.drawBar}
          x1={BAR_X + i * BAR_STEP}
          x2={BAR_X + i * BAR_STEP}
          y1={110 - h / 2}
          y2={110 + h / 2}
        />
      ))}

      {/* From the picked stretch to each clip */}
      <path className={styles.drawLine} d="M210 110 H255 V190 H470" />
      <path className={styles.drawLine} d="M330 190 V166 M400 190 V166 M470 190 V166" />
      <path className={styles.drawPulse} d="M210 110 H255 V190 H470" pathLength="100" />
      <circle className={styles.drawHub} cx="255" cy="110" r="7" />

      {/* Three clips, upright, each with its caption */}
      {CLIPS.map((x, i) => (
        <g key={x}>
          <rect className={styles.drawClip} x={x} y="40" width="60" height="126" rx="10" />
          <line className={styles.drawCaption} x1={x + 12} x2={x + 48} y1="140" y2="140" />
          <line className={styles.drawCaptionWord} x1={x + 12} x2={x + 26 + i * 4} y1="140" y2="140" />
          <line className={styles.drawCaption} x1={x + 16} x2={x + 44} y1="150" y2="150" />
          {i === 0 ? <path className={styles.drawPlay} d={`M${x + 25} 86 v20 l16 -10 z`} /> : null}
        </g>
      ))}
    </svg>
  )
}
