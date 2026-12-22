import type { Dictionary } from '@/lib/i18n'
import { Container } from './Container'
import { FaqItem } from './FaqItem'
import styles from './landing.module.css'
import { Section } from './Section'

/**
 * The questions a reader asks first, answered from what the command line does and from its plan.
 *
 * Each question is a native <details> that JavaScript only animates (FaqItem), so it opens without
 * hydration and the browser's own in-page search finds every answer. Every answer about the command
 * line is a claim about its code, checked by cli-facts.test.ts.
 */
export function FaqSection({ t }: { t: Dictionary }) {
  return (
    <Section id="faq" tone="rule" className={styles.anchored}>
      <Container width="text">
        <h2 className={styles.title}>{t.faq.title}</h2>
        <div className={styles.faq}>
          {t.faq.items.map((item) => (
            <FaqItem key={item.question} question={item.question} answer={item.answer} />
          ))}
        </div>
      </Container>
    </Section>
  )
}
