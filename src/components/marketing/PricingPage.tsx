import { Icon } from '@efolusi/meridian/icons/Icon.js'
import { circleGlyph } from '@efolusi/meridian/icons/circle.js'
import { checkGlyph } from '@efolusi/meridian/icons/check.js'
import { downloadGlyph } from '@efolusi/meridian/icons/download.js'
import { REPO_URL } from '@/lib/cli-facts'
import type { Dictionary, Locale } from '@/lib/i18n'
import { PAID_ICONS } from '@/lib/icons'
import { ArrowRight } from './ArrowRight'
import { Container } from './Container'
import { FaqSection } from './FaqSection'
import styles from './landing.module.css'
import { MarketingShell } from './MarketingShell'
import { Section } from './Section'
import { StatusLabel } from './StatusLabel'

/**
 * The pricing page: the command line, free and available now, beside the paid plan, coming soon.
 *
 * The paid plan has no price and no sign-up, because neither exists; its card lists what it adds,
 * the same four things as the landing page's paid band, and carries "Coming soon". There is no
 * form to hear when it opens: the site has no mail service and adds none.
 */
export function PricingPage({ t, locale }: { t: Dictionary; locale: Locale }) {
  const p = t.pricing
  return (
    <MarketingShell t={t} locale={locale} current="pricing" path="/pricing">
      <Section className={styles.pricingSection}>
        <Container>
          <div className={styles.pricingHead}>
            <h1 className={styles.headline}>{p.title}</h1>
            <p className={styles.heroLede}>{p.lede}</p>
          </div>
          <div className={styles.plans}>
            <article className={styles.plan} aria-labelledby="plan-free">
              <div className={styles.planHead}>
                <h2 id="plan-free" className={styles.planName}>
                  {p.free.name}
                </h2>
                <StatusLabel status="today" t={t} />
              </div>
              <p className={styles.planPrice}>{p.free.price}</p>
              <p className={styles.planBody}>{p.free.body}</p>
              <ul className={styles.planPoints}>
                {p.free.points.map((point) => (
                  <li key={point}>
                    <span className={styles.planCheck}>
                      <Icon name={checkGlyph} size={16} />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
              <div className={styles.planActions}>
                <a href={`/${locale}#install`} className="mk-btn mk-btn--primary mk-btn--lg">
                  <Icon name={downloadGlyph} size={16} />
                  {p.free.cta}
                </a>
                <a href={REPO_URL} className="mk-textlink">
                  {p.free.source}
                  <ArrowRight />
                </a>
              </div>
            </article>

            <article className={`${styles.plan} ${styles.planSoon}`} aria-labelledby="plan-paid">
              <div className={styles.planHead}>
                <h2 id="plan-paid" className={styles.planName}>
                  {p.paid.name}
                </h2>
                <StatusLabel status="soon" t={t} />
              </div>
              <p className={styles.planBody}>{p.paid.body}</p>
              <ul className={styles.planFeatures}>
                {t.paid.items.map((item, i) => (
                  <li key={item.title}>
                    <span className={styles.itemIcon}>
                      <Icon name={PAID_ICONS[i] ?? circleGlyph} size={20} />
                    </span>
                    <div className={styles.itemCopy}>
                      <h3 className={styles.itemTitle}>{item.title}</h3>
                      <p className={styles.itemBody}>{item.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </Container>
      </Section>
      <FaqSection t={t} />
    </MarketingShell>
  )
}
