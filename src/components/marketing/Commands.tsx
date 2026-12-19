import styles from './landing.module.css'

/**
 * A box of commands, one command to a line.
 *
 * A line never wraps: a wrapped command reads as a second command, or as output. A line longer
 * than the box scrolls inside it, and the box fades at its right edge while there is more to see.
 * The box is a named region a keyboard can reach, so the hidden part can be scrolled without a
 * pointer.
 *
 * The `$` is hidden from screen readers and cannot be selected, so a copied command has no `$`.
 */
export function Commands({ lines, label }: { lines: readonly string[]; label: string }) {
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling box must be reachable by keyboard (WCAG 2.1.1)
    <div className={styles.cmd} role="region" aria-label={label} tabIndex={0}>
      {lines.map((line, index) => (
        // The place is the key: two equal lines in one box must not share one.
        // biome-ignore lint/suspicious/noArrayIndexKey: the lines are in a fixed order and may repeat
        <div className={styles.cmdLine} key={index}>
          <span className={styles.prompt} aria-hidden="true">
            $
          </span>
          <code>{line}</code>
        </div>
      ))}
    </div>
  )
}

/**
 * What a command printed, with no prompt, set apart from the commands above it.
 *
 * Same rule as a command box: a line never wraps, a long one scrolls inside the box.
 */
export function Output({ lines, label }: { lines: readonly string[]; label: string }) {
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling box must be reachable by keyboard (WCAG 2.1.1)
    <div className={styles.output} role="region" aria-label={label} tabIndex={0}>
      <span className={styles.outputLabel} aria-hidden="true">
        {label}
      </span>
      {lines.map((line, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the lines are in a fixed order and may repeat
        <code className={styles.outputLine} key={index}>
          {line}
        </code>
      ))}
    </div>
  )
}
