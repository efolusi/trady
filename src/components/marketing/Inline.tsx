import { Fragment } from 'react'
import styles from './landing.module.css'

/**
 * A sentence of copy with its `code spans` drawn as code.
 *
 * Copy marks a command, a flag, a file or a variable with backticks. Each word
 * of a span is one unbreakable piece, so a line can wrap between the words of
 * `trady doctor` but never inside `--out` or at the hyphen of `-o`. That is the
 * mistake the sibling sites made first: a flag cut in two reads as two flags.
 */
export function Inline({ text }: { text: string }) {
  return (
    <>
      {text.split('`').map((part, index) =>
        index % 2 === 1 ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: the parts are in a fixed order and never reorder
          <code className={styles.code} key={index}>
            <Words text={part} />
          </code>
        ) : (
          // biome-ignore lint/suspicious/noArrayIndexKey: the parts are in a fixed order and never reorder
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  )
}

/** Words longer than this may break inside themselves, because no box is wide enough for them at 320px. */
const LONG_WORD = 30

/** The words of a command, each as one unbreakable span, with a plain space between. */
export function Words({ text }: { text: string }) {
  const words = text.split(' ')
  return (
    <>
      {words.map((word, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the words are in a fixed order and may repeat
        <Fragment key={index}>
          {index > 0 ? ' ' : null}
          <span className={word.length > LONG_WORD ? styles.wordLong : styles.word}>{word}</span>
        </Fragment>
      ))}
    </>
  )
}

/** The same copy without its markup, for places that take plain text (page descriptions, structured data). */
export function plain(text: string): string {
  return text.replaceAll('`', '')
}
