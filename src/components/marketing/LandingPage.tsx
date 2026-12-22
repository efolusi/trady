import {
  BREW_COMMAND,
  DOCS_CAPTIONS_URL,
  DOCS_INSTALL_URL,
  INSTALL_COMMAND,
  MODEL_COMMANDS,
  REPO_URL,
  RELEASES_URL,
} from '@/lib/cli-facts'
import type { Capability, Dictionary, Locale } from '@/lib/i18n'
import { outputLines, pickedMoment, SAMPLE_CLIP, SAMPLE_RECORDING } from '@/lib/sample-run'
import { Commands, Output } from './Commands'
import { Container } from './Container'
import { FaqSection } from './FaqSection'
import { Inline, plain } from './Inline'
import styles from './landing.module.css'
import { MarketingShell } from './MarketingShell'
import { Section } from './Section'

/**
 * The page a visitor lands on: what Trady is for, what one recording becomes, a real run of the
 * released command line, what the paid plan adds, what stays on the machine, and how to install.
 *
 * Every sentence is in lib/i18n.ts. A capability marked `today` is a claim about the command line
 * at the commit named in lib/cli-facts.ts; one marked `planned` is a goal and is shown with its
 * label. Every output on the page is what the released command line printed for the sample
 * recording (lib/sample-run.ts).
 *
 * A server component with no client code: the clip opens in the browser's own player, and the
 * questions open as native <details>.
 */

/**
 * HowTo structured data for the steps of the run, taken from the same rows the page shows, so the
 * two cannot disagree.
 */
function howToJsonLd(t: Dictionary): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: t.run.howTo,
    step: t.run.steps.map((step, index) => ({
      '@type': 'HowToStep',
      position: index + 1,
      name: step.title,
      text: plain(step.body),
    })),
  })
}

/** Seconds as m:ss, the way a player shows a time. */
function clock(seconds: number): string {
  const whole = Math.floor(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

/** A play triangle for the link that opens the clip. Decorative. */
function PlayIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5Z" />
    </svg>
  )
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

/** The label every capability carries. The word says it; the shape only repeats it. */
function StatusLabel({ status, t }: { status: Capability['status']; t: Dictionary }) {
  return (
    <span className={status === 'today' ? styles.today : styles.planned} data-status={status}>
      {t.status[status]}
    </span>
  )
}

/**
 * The whole recording as a bar, with the stretch the command line picked marked on it. The times
 * are the sample's own: the recording's length from `source add`, the moment's from `moment list`.
 */
function RecordingBar({ start, end, t }: { start: number; end: number; t: Dictionary['hero'] }) {
  const total = SAMPLE_RECORDING.durationSec
  const fill = (text: string) =>
    text.replace('{start}', clock(start)).replace('{end}', clock(end)).replace('{total}', clock(total))
  // An SVG rather than a styled span: the share of the bar comes from the data, and the
  // Content-Security-Policy refuses inline style attributes. Time runs left to right in every
  // language, as it does in a player.
  return (
    <div className={styles.bar} dir="ltr">
      <svg className={styles.barTrack} viewBox={`0 0 ${total} 1`} preserveAspectRatio="none" aria-hidden="true">
        <rect className={styles.barAll} x="0" y="0" width={total} height="1" />
        <rect className={styles.barPick} x={start} y="0" width={end - start} height="1" />
      </svg>
      {/* The two times mean something only beside the bar, so a screen reader gets one sentence instead. */}
      <p className={styles.barTimes} aria-hidden="true">
        <span>{fill(t.range)}</span>
        <span>{clock(total)}</span>
      </p>
      <p className="sr-only">{fill(t.rangeSpoken)}</p>
    </div>
  )
}

export function LandingPage({ t, locale }: { t: Dictionary; locale: Locale }) {
  const moment = pickedMoment()
  const momentLines = JSON.stringify(moment, null, 2).split('\n')
  return (
    <MarketingShell t={t} locale={locale}>
      <Section className={styles.heroSection}>
        <Container>
          <div className={styles.hero}>
            <div className={styles.heroCopy}>
              <h1 className={styles.headline}>{t.hero.headline}</h1>
              <p className={styles.heroLede}>{t.hero.lede}</p>
              <div className={styles.actions}>
                <a href="#install" className="mk-btn mk-btn--primary mk-btn--lg">
                  {t.hero.ctaPrimary}
                </a>
                <a href={REPO_URL} className="mk-textlink">
                  {t.hero.ctaSecondary}
                  <ArrowRight />
                </a>
              </div>
            </div>

            <figure className={styles.clip}>
              <div className={styles.frame}>
                <span className={styles.badge}>{t.sample.badge}</span>
                {/* A frame of the clip with its caption burned in, drawn at once. The clip itself
                    opens in the browser's own player from the link below, so nothing covers the
                    caption and nothing loads before someone asks for it. */}
                <img
                  className={styles.poster}
                  src={SAMPLE_CLIP.poster}
                  width={SAMPLE_CLIP.width}
                  height={SAMPLE_CLIP.height}
                  alt={t.hero.clipLabel}
                  fetchPriority="high"
                  decoding="async"
                />
              </div>
              <a className={styles.play} href={SAMPLE_CLIP.video} type="video/mp4">
                <PlayIcon />
                {t.hero.play.replace('{seconds}', String(Math.round(Number(moment.end_sec) - Number(moment.start_sec))))}
              </a>
              <RecordingBar start={Number(moment.start_sec)} end={Number(moment.end_sec)} t={t.hero} />
              <Output lines={momentLines} label={t.hero.momentLabel} />
            </figure>
          </div>
        </Container>
      </Section>

      <Section id="what-it-makes" tone="rule" className={styles.anchored}>
        <Container>
          <div className={styles.head}>
            <h2 className={styles.title}>{t.makes.title}</h2>
            <p className="mk-prose">{t.makes.lede}</p>
          </div>
          <div className={styles.groups}>
            {t.makes.groups.map((group) => (
              <div key={group.title} className={styles.group}>
                <h3 className={styles.groupTitle}>{group.title}</h3>
                <ul className={styles.items}>
                  {group.items.map((item) => (
                    <li key={item.title} className={styles.item} data-status={item.status}>
                      <StatusLabel status={item.status} t={t} />
                      <h4 className={styles.itemTitle}>{item.title}</h4>
                      <p className={styles.itemBody}>
                        <Inline text={item.body} />
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      <Section id="run" tone="rule" className={styles.anchored}>
        <Container>
          <div className={styles.head}>
            <h2 className={styles.title}>{t.run.title}</h2>
            <p className="mk-prose">{t.run.lede}</p>
            <p className={styles.note}>{t.sample.note}</p>
          </div>
          <ol className={styles.steps}>
            {t.run.steps.map((step) => (
              <li key={step.title} className={styles.step}>
                <div className={styles.stepCopy}>
                  <h3 className={styles.stepTitle}>{step.title}</h3>
                  <p className="mk-prose">
                    <Inline text={step.body} />
                  </p>
                </div>
                <div className={styles.stepCode}>
                  <Commands lines={step.commands} label={t.run.commandLabel} />
                  <Output lines={outputLines(step.output)} label={t.run.outputLabel} />
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      <Section id="paid" tone="brand" className={styles.anchored}>
        <Container>
          <div className={styles.paidHead}>
            <h2 className={styles.title}>{t.paid.title}</h2>
            <StatusLabel status="planned" t={t} />
          </div>
          <p className={styles.paidLede}>{t.paid.lede}</p>
          <ul className={styles.paid}>
            {t.paid.items.map((item) => (
              <li key={item.title}>
                <h3 className={styles.paidTitle}>{item.title}</h3>
                <p>{item.body}</p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section id="your-data" className={styles.anchored}>
        <Container width="text" className={styles.data}>
          <h2 className={styles.title}>{t.data.title}</h2>
          <p className="mk-prose">
            <Inline text={t.data.lede} />
          </p>
          <Output lines={[t.data.quote]} label="trady doctor" />
          <p className="mk-prose">{t.data.downloads}</p>
        </Container>
      </Section>

      <Section id="install" tone="rule" className={styles.anchored}>
        <Container>
          <div className={styles.head}>
            <h2 className={styles.title}>{t.install.title}</h2>
            <p className="mk-prose">{t.install.lede}</p>
          </div>
          <div className={styles.installBlocks}>
            <div className={styles.block}>
              <h3 className={styles.blockTitle}>{t.install.macLinux.title}</h3>
              <p className="mk-prose">{t.install.macLinux.body}</p>
              <Commands lines={[INSTALL_COMMAND]} label={t.run.commandLabel} />
              <p className="mk-prose">
                <Inline text={t.install.check.body} />
              </p>
              <Commands lines={t.install.check.commands} label={t.run.commandLabel} />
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
          </div>
          <details className={styles.needs}>
            <summary className={styles.needsSummary}>{t.install.needs.summary}</summary>
            <div className={styles.needsBody}>
              <p className="mk-prose">
                <Inline text={t.install.needs.lede} />
              </p>
              <p className={styles.after}>
                {t.install.fromSource.body}{' '}
                <a href={DOCS_INSTALL_URL} className="mk-textlink">
                  {t.install.fromSource.link}
                  <ArrowRight />
                </a>
              </p>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">{t.install.needs.columns.tool}</th>
                    <th scope="col">{t.install.needs.columns.job}</th>
                    <th scope="col">{t.install.needs.columns.without}</th>
                  </tr>
                </thead>
                <tbody>
                  {t.install.needs.rows.map((row) => (
                    <tr key={row.tool}>
                      <th scope="row" data-label={t.install.needs.columns.tool}>
                        {row.tool}
                      </th>
                      <td data-label={t.install.needs.columns.job}>{row.job}</td>
                      <td data-label={t.install.needs.columns.without}>
                        <Inline text={row.without} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className={styles.blocks}>
                <div className={styles.block}>
                  <h3 className={styles.blockTitle}>{t.install.needs.get.mac.title}</h3>
                  <Commands lines={[BREW_COMMAND]} label={t.run.commandLabel} />
                  <p className="mk-prose">
                    <Inline text={t.install.needs.get.mac.body} />
                  </p>
                </div>
                <div className={styles.block}>
                  <h3 className={styles.blockTitle}>{t.install.needs.get.linux.title}</h3>
                  <p className="mk-prose">
                    <Inline text={t.install.needs.get.linux.body} />
                  </p>
                </div>
                <div className={styles.block}>
                  <h3 className={styles.blockTitle}>{t.install.needs.get.windows.title}</h3>
                  <p className="mk-prose">
                    <Inline text={t.install.needs.get.windows.body} />
                  </p>
                </div>
              </div>
              <div className={styles.block}>
                <h3 className={styles.blockTitle}>{t.install.needs.get.model.title}</h3>
                <p className="mk-prose">
                  <Inline text={t.install.needs.get.model.body} />
                </p>
                <Commands lines={MODEL_COMMANDS} label={t.run.commandLabel} />
                <a href={DOCS_CAPTIONS_URL} className="mk-textlink">
                  {t.install.needs.get.model.link}
                  <ArrowRight />
                </a>
              </div>
            </div>
          </details>
        </Container>
      </Section>

      <FaqSection t={t} />

      {/* HowTo as a script text child: the payload is our own serialised steps of
          plain strings, so React's text escaping leaves it intact. */}
      <script type="application/ld+json">{howToJsonLd(t)}</script>
    </MarketingShell>
  )
}
