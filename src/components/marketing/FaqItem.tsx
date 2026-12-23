'use client'

import { Icon } from '@efolusi/meridian/icons/Icon.js'
import { chevronDownGlyph } from '@efolusi/meridian/icons/chevron-down.js'
import { type MouseEvent, useRef, useState } from 'react'
import { type ToggleState, toggleAnswer } from '@/lib/faq-toggle'
import { Inline } from './Inline'
import styles from './landing.module.css'

/**
 * One question. A native <details>, so without JavaScript it still opens and closes, the browser's
 * own find-in-page opens it, and the keyboard works as for any button: Tab reaches the question,
 * Enter and Space open and close it.
 *
 * With JavaScript the click is taken over to animate the height and the answer's opacity
 * (lib/faq-toggle.ts), and the summary carries `aria-expanded` for where the answer is going. Under
 * reduced motion it opens at once. The Web Animations API writes no style attribute, so the
 * Content-Security-Policy (`style-src 'self'`) has nothing to refuse.
 */
export function FaqItem({ question, answer }: { question: string; answer: string }) {
  const ref = useRef<HTMLDetailsElement>(null)
  const state = useRef<ToggleState>({ target: null, running: [] })
  const [open, setOpen] = useState(false)

  function toggle(event: MouseEvent<HTMLElement>) {
    const details = ref.current
    const summary = details?.querySelector('summary')
    const body = details?.querySelector<HTMLElement>(`.${styles.faqAnswer}`)
    if (!details || !summary || !body) return
    event.preventDefault()
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setOpen(toggleAnswer(details, summary, body, still, state.current))
  }

  return (
    <details
      ref={ref}
      className={styles.faqItem}
      // Find-in-page and a click before hydration change the element without the handler.
      onToggle={() => {
        if (state.current.target === null) setOpen(ref.current?.open ?? false)
      }}
    >
      <summary className={styles.faqQuestion} aria-expanded={open} onClick={toggle}>
        <span>{question}</span>
        <span className={styles.faqMark} aria-hidden="true">
          <Icon name={chevronDownGlyph} size={16} />
        </span>
      </summary>
      <p className={styles.faqAnswer}>
        <Inline text={answer} />
      </p>
    </details>
  )
}
