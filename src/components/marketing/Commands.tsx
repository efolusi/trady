import { Words } from './Inline'
import styles from './landing.module.css'

/**
 * A box of commands, one command to a line.
 *
 * A line longer than the box wraps between words under a hanging indent, never inside a flag
 * or at the hyphen of `-o`. No part of it is hidden, and the rest of it never reads as a second
 * command: each command starts at the `$`, and what wraps starts further in. The wrap is soft, so a copied command is still one line. Nothing scrolls,
 * so the box is not a Tab stop.
 *
 * The `$` is hidden from screen readers and cannot be selected, so a copied command has no `$`.
 */
export function Commands({ lines, label }: { lines: readonly string[]; label: string }) {
  return (
    <div className={styles.cmd} role="group" aria-label={label}>
      {lines.map((line, index) => (
        // The place is the key: two equal lines in one box must not share one.
        // biome-ignore lint/suspicious/noArrayIndexKey: the lines are in a fixed order and may repeat
        <div className={styles.cmdLine} key={index}>
          <span className={styles.prompt} aria-hidden="true">
            $
          </span>
          <code>
            <Words text={line} />
          </code>
        </div>
      ))}
    </div>
  )
}

/**
 * What a command printed, with no prompt, set apart from the commands above it.
 *
 * Same rule as a command box: a long line wraps under a hanging indent.
 */
export function Output({ lines, label }: { lines: readonly string[]; label: string }) {
  return (
    <div className={styles.output} role="group" aria-label={label}>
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
