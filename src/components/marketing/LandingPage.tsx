import {
  BREW_COMMAND,
  DOCS_CAPTIONS_URL,
  DOCS_INSTALL_URL,
  INSTALL_COMMAND,
  MODEL_COMMANDS,
  REPO_URL,
  RELEASES_URL,
} from '@/lib/cli-facts'
import type { Dictionary, Locale } from '@/lib/i18n'
import { CaptionHeadline } from './CaptionHeadline'
import { Commands } from './Commands'
import { Container } from './Container'
import { cx } from './cx'
import { FaqSection } from './FaqSection'
import { Inline, plain } from './Inline'
import styles from './landing.module.css'
import { MarketingShell } from './MarketingShell'
import { Section } from './Section'
import { SelectionTimeline } from './SelectionTimeline'

/**
 * The page a visitor lands on: what the command line is, how to get it today,
 * what it does with a command for each step, what it needs, what stays on the
 * machine, and where it falls short.
 *
 * Every sentence is in lib/i18n.ts and states what the command line does at the
 * commit named in lib/cli-facts.ts. Nothing here sells a service: there is no
 * sign-in, no plan and no price, because none exists.
 *
 * A server component. Only the selection figure is interactive and it carries
 * its own 'use client'.
 */

/**
 * HowTo structured data for what the person does, taken from the same rows the
 * page shows, so the two cannot disagree. An answer engine repeats these steps
 * verbatim, which is why they are the page's own sentences and nothing more.
 */
function howToJsonLd(t: Dictionary): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: t.what.howTo,
    step: t.what.rows.map((row, index) => ({
      '@type': 'HowToStep',
      position: index + 1,
      name: row.title,
      text: plain(row.body),
    })),
  })
}

/** A 16px arrow for the text-link call to action. Decorative. */
function ArrowRight() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  )
}

export function LandingPage({ t, locale }: { t: Dictionary; locale: Locale }) {
  return (
    <MarketingShell t={t} locale={locale}>
      <Section className={cx(styles.heroSection)}>
        <Container>
          <div className={styles.hero}>
            <div className={styles.heroCopy}>
              <span className="mk-eyebrow">{t.hero.eyebrow}</span>
              {/* The headline arrives word by word, with one word held in a
                  caption box. That is the page's own styling: Trady's captions
                  are one line for each spoken segment. */}
              <CaptionHeadline words={t.hero.headline} />
              <p className="mk-lede">{t.hero.lede}</p>
              <div className={styles.actions}>
                <a href="#install" className="mk-btn mk-btn--primary mk-btn--lg">
                  {t.hero.ctaPrimary}
                </a>
                <a href={REPO_URL} className="mk-textlink">
                  {t.hero.ctaSecondary}
                  <ArrowRight />
                </a>
              </div>
              <ul className={styles.chips} aria-label={t.hero.eyebrow}>
                {t.hero.chips.map((chip) => (
                  <li key={chip}>{chip}</li>
                ))}
              </ul>
            </div>

            <div className={styles.player}>
              <SelectionTimeline copy={t.timeline} />
            </div>
          </div>
        </Container>
      </Section>

      <Section id="what-it-does" tone="rule" className={cx(styles.anchored)}>
        <Container>
          <div className={styles.head}>
            <h2 className="mk-display-lg">{t.what.title}</h2>
            <p className="mk-prose">
              <Inline text={t.what.lede} />
            </p>
          </div>
          <ol className={styles.rows}>
            {t.what.rows.map((row) => (
              <li key={row.title} className={styles.capability}>
                <div className={styles.capabilityCopy}>
                  <h3 className={styles.capabilityTitle}>{row.title}</h3>
                  <p className="mk-prose">
                    <Inline text={row.body} />
                  </p>
                </div>
                <Commands lines={row.commands} />
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      <Section id="install" tone="rule" className={cx(styles.anchored)}>
        <Container>
          <div className={styles.head}>
            <h2 className="mk-display-lg">{t.install.title}</h2>
            <p className="mk-prose">{t.install.lede}</p>
          </div>
          <div className={styles.blocks}>
            <div className={styles.block}>
              <h3 className={styles.blockTitle}>{t.install.macLinux.title}</h3>
              <p className="mk-prose">{t.install.macLinux.body}</p>
              <Commands lines={[INSTALL_COMMAND]} />
            </div>
            <div className={styles.block}>
              <h3 className={styles.blockTitle}>{t.install.windows.title}</h3>
              <p className="mk-prose">
                <Inline text={t.install.windows.body} />
              </p>
              <a href={RELEASES_URL} className="mk-textlink">
                {t.install.windows.link}
                <ArrowRight />
              </a>
            </div>
            <div className={styles.block}>
              <h3 className={styles.blockTitle}>{t.install.check.title}</h3>
              <p className="mk-prose">
                <Inline text={t.install.check.body} />
              </p>
              <Commands lines={t.install.check.commands} />
            </div>
          </div>
          <p className={styles.after}>
            {t.install.fromSource.body}{' '}
            <a href={DOCS_INSTALL_URL} className="mk-textlink">
              {t.install.fromSource.link}
              <ArrowRight />
            </a>
          </p>
        </Container>
      </Section>

      <Section id="needs" tone="rule" className={cx(styles.anchored)}>
        <Container>
          <div className={styles.head}>
            <h2 className="mk-display-lg">{t.needs.title}</h2>
            <p className="mk-prose">{t.needs.lede}</p>
          </div>
          <table className={styles.needs}>
            <thead>
              <tr>
                <th scope="col">{t.needs.columns.tool}</th>
                <th scope="col">{t.needs.columns.job}</th>
                <th scope="col">{t.needs.columns.without}</th>
              </tr>
            </thead>
            <tbody>
              {t.needs.rows.map((row) => (
                <tr key={row.tool}>
                  <th scope="row" data-label={t.needs.columns.tool}>
                    {row.tool}
                  </th>
                  <td data-label={t.needs.columns.job}>{row.job}</td>
                  <td data-label={t.needs.columns.without}>{row.without}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h3 className={cx(styles.blockTitle, styles.getTitle)}>{t.needs.get.title}</h3>
          <div className={styles.blocks}>
            <div className={styles.block}>
              <h4 className={styles.blockSub}>macOS</h4>
              <Commands lines={[BREW_COMMAND]} />
            </div>
            <div className={styles.block}>
              <h4 className={styles.blockSub}>{t.needs.get.linux.title}</h4>
              <p className="mk-prose">{t.needs.get.linux.body}</p>
            </div>
            <div className={styles.block}>
              <h4 className={styles.blockSub}>{t.needs.get.windows.title}</h4>
              <p className="mk-prose">
                <Inline text={t.needs.get.windows.body} />
              </p>
            </div>
          </div>
          <div className={styles.block}>
            <h4 className={styles.blockSub}>{t.needs.get.model.title}</h4>
            <p className="mk-prose">
              <Inline text={t.needs.get.model.body} />
            </p>
            <Commands lines={MODEL_COMMANDS} />
            <a href={DOCS_CAPTIONS_URL} className="mk-textlink">
              {t.needs.get.model.link}
              <ArrowRight />
            </a>
          </div>
        </Container>
      </Section>

      <Section id="your-data" tone="rule" className={cx(styles.anchored)}>
        <Container>
          <div className={styles.head}>
            <span className="mk-eyebrow">{t.data.eyebrow}</span>
            <h2 className="mk-display-lg">{t.data.title}</h2>
            <p className="mk-prose">{t.data.lede}</p>
          </div>
          <ul className={styles.facts}>
            {t.data.items.map((item) => (
              <li key={item.title} className={styles.fact}>
                <h3 className={styles.blockTitle}>{item.title}</h3>
                <p className="mk-prose">
                  <Inline text={item.body} />
                </p>
                {item.quote ? <Commands lines={[item.quote]} /> : null}
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section id="limits" tone="rule" className={cx(styles.anchored)}>
        <Container width="text">
          <div className={styles.head}>
            <span className="mk-eyebrow">{t.limits.eyebrow}</span>
            <h2 className="mk-display-lg">{t.limits.title}</h2>
          </div>
          <ul className={styles.limits}>
            {t.limits.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Container>
      </Section>

      <FaqSection t={t} />

      <Section tone="brand">
        <Container>
          <div className={styles.close}>
            <h2 className="mk-display-lg">{t.close.title}</h2>
            <p className="mk-prose">
              <Inline text={t.close.body} />
            </p>
            <a href={REPO_URL} className="mk-btn mk-btn--cream mk-btn--lg">
              {t.close.cta}
            </a>
          </div>
        </Container>
      </Section>

      {/* HowTo as a script text child: the payload is our own serialised steps of
          plain strings, so React's text escaping leaves it intact and the
          linter's XSS guard stays meaningful. */}
      <script type="application/ld+json">{howToJsonLd(t)}</script>
    </MarketingShell>
  )
}
