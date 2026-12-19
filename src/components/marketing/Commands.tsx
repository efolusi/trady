import { Words } from './Inline'
import styles from './landing.module.css'

/**
 * A box of commands, one command to a block.
 *
 * Every line is its own block with a hanging indent, so a command that wraps on
 * a phone is not read as a second command. The `$` is the prompt of the hero
 * board's form: it is hidden from screen readers and not selectable, so a
 * copied command has no `$` in it. There is no `aria-label` on the box: it is
 * plain text, and a label on a non-interactive block is read out and says
 * nothing the text does not.
 */
export function Commands({ lines }: { lines: readonly string[] }) {
  return (
    <div className={styles.cmd}>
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
