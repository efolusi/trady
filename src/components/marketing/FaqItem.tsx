'use client'

import { Icon } from '@efolusi/meridian'
import { type MouseEvent, useRef, useState } from 'react'
import { Inline } from './Inline'
import styles from './landing.module.css'

/** Open in 180 ms, close in 150 ms, as an exit runs shorter than its enter. */
const OPEN_MS = 180
const CLOSE_MS = 150
const EASE = 'cubic-bezier(0.2, 0, 0, 1)'

/**
 * One question. A native <details>, so without JavaScript it still opens and closes, the browser's
 * own find-in-page opens it, and the keyboard works as for any button: Tab reaches the question,
 * Enter and Space open and close it.
 *
 * With JavaScript the click is taken over to animate the height and the answer's opacity, and the
 * summary carries `aria-expanded` in step with the element. Under reduced motion it opens at once.
 * The Web Animations API writes no style attribute, so the Content-Security-Policy (`style-src
 * 'self'`) has nothing to refuse.
 */
export function FaqItem({ question, answer }: { question: string; answer: string }) {
  const ref = useRef<HTMLDetailsElement>(null)
  const [open, setOpen] = useState(false)
  const running = useRef<Animation | null>(null)

  function toggle(event: MouseEvent<HTMLElement>) {
    const details = ref.current
    if (!details) return
    event.preventDefault()
    const summary = details.querySelector('summary')
    const body = details.querySelector<HTMLElement>(`.${styles.faqAnswer}`)
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const closing = details.open
    running.current?.cancel()
    if (still || !summary || !body || typeof details.animate !== 'function') {
      details.open = !closing
      return
    }
    const from = details.getBoundingClientRect().height
    if (!closing) details.open = true
    const to = closing ? summary.getBoundingClientRect().height : details.scrollHeight
    const duration = closing ? CLOSE_MS : OPEN_MS
    const height = details.animate({ height: [`${from}px`, `${to}px`] }, { duration, easing: EASE })
    body.animate({ opacity: closing ? [1, 0] : [0, 1] }, { duration, easing: EASE })
    running.current = height
    height.onfinish = () => {
      if (closing) details.open = false
      running.current = null
    }
  }

  return (
    <details ref={ref} className={styles.faqItem} onToggle={() => setOpen(ref.current?.open ?? false)}>
      <summary className={styles.faqQuestion} aria-expanded={open} onClick={toggle}>
        <span>{question}</span>
        <span className={styles.faqMark} aria-hidden="true">
          <Icon name="chevron-down" size={16} />
        </span>
      </summary>
      <p className={styles.faqAnswer}>
        <Inline text={answer} />
      </p>
    </details>
  )
}
