import type { ReactNode } from 'react'
import type { Dictionary, Locale } from '@/lib/i18n'
import { Container } from './Container'
import styles from './LegalPage.module.css'
import { MarketingShell } from './MarketingShell'
import { Section } from './Section'

/**
 * The frame both legal documents render inside.
 *
 * It exists so the two pages cannot drift apart: same header shape, same
 * measure, same heading hierarchy, same version line. Everything here is
 * a server component, so neither document ships a byte of JavaScript.
 *
 * The measure is Container's `text` (720px, Meridian's --container-text) with
 * .mk-prose capping the line at 68ch, which is the reading measure the rest of
 * the site already uses for prose.
 */

/** One section of a document: a heading and its prose. `id` is the anchor other pages link to. */
export function LegalSection({
  id,
  title,
  children,
}: {
  id: string
  title: string
  children: ReactNode
}) {
  return (
    <section className={styles.section} id={id} aria-labelledby={`${id}-heading`}>
      <h2 className={styles.heading} id={`${id}-heading`}>
        {title}
      </h2>
      {children}
    </section>
  )
}

/** A sub-heading inside a section, for documents that need a third level. */
export function LegalSubheading({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h3 className={styles.subheading} id={id}>
      {children}
    </h3>
  )
}

/** An unordered list set to the same measure and rhythm as the prose. */
export function LegalList({ children }: { children: ReactNode }) {
  return <ul className={styles.list}>{children}</ul>
}

/** The list of sections under the introduction, each a link to its anchor. */
export function LegalContents({
  head,
  sections,
}: {
  head: string
  sections: ReadonlyArray<{ id: string; head: string }>
}) {
  return (
    <nav className={styles.contents} aria-labelledby="contents-heading">
      <p className={styles.contentsHead} id="contents-heading">
        {head}
      </p>
      <ol className={styles.contentsList}>
        {sections.map((section) => (
          <li key={section.id}>
            <a href={`#${section.id}`}>{section.head}</a>
          </li>
        ))}
      </ol>
    </nav>
  )
}

export function LegalPage({
  title,
  metaLine,
  locale,
  path,
  t,
  children,
}: {
  title: string
  /** The holder, the version and the date of the text, from the base. */
  metaLine: string
  /** Which language the reader asked for; picks the header, footer and chrome. */
  locale: Locale
  /** `/privacy` or `/terms`, so the language switch stays on this document. */
  path: '/privacy' | '/terms'
  t: Dictionary
  children: ReactNode
}) {
  return (
    <MarketingShell t={t} locale={locale} path={path}>
      <Section>
        <Container width="text">
          <header className={styles.header}>
            <h1 className={`mk-display-lg ${styles.title}`}>{title}</h1>
            <p className={styles.updated}>{metaLine}</p>
          </header>
          {children}
        </Container>
      </Section>
    </MarketingShell>
  )
}
