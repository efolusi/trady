import type { Dictionary } from '@/lib/i18n'
import { Container } from './Container'
import { Inline } from './Inline'
import styles from './landing.module.css'
import { Section } from './Section'

/**
 * The questions a reader asks first, answered from what the command line does and from its plan.
 *
 * Native <details>, not a JS accordion: it opens without hydration, it is
 * findable by the browser's own in-page search, and it needs no ARIA. Every
 * answer about the command line is a claim about its code, checked by cli-facts.test.ts.
 */
export function FaqSection({ t }: { t: Dictionary }) {
  return (
    <Section id="faq" tone="rule" className={styles.anchored}>
      <Container width="text">
        <h2 className={styles.title}>{t.faq.title}</h2>
        <div className={styles.faq}>
          {t.faq.items.map((item) => (
            <details key={item.question} className={styles.faqItem}>
              <summary className={styles.faqQuestion}>{item.question}</summary>
              <p className={styles.faqAnswer}>
                <Inline text={item.answer} />
              </p>
            </details>
          ))}
        </div>
      </Container>
    </Section>
  )
}
