import Link from 'next/link'
import { Fragment } from 'react'
import { dictionaries, type Locale } from '@/lib/i18n'
import type { LegalBlock, LegalDocument as LegalDoc } from '@/lib/legal'
import { parseInline } from '@/lib/legal-inline.js'
import { Inline } from './Inline'
import { LegalContents, LegalList, LegalPage, LegalSection, LegalSubheading } from './LegalPage'
import styles from './LegalPage.module.css'

/**
 * Renders one legal document, in one language: the base text of PT Efolusi Dunia Teknologi with
 * Trady's part placed in it (lib/legal.ts). The text marks links and strong words the way
 * lib/legal-inline.js reads them, and `code` the way the rest of the site does (Inline).
 *
 * Still a server component, so neither document ships a byte of JavaScript.
 */

/** One string of the document, with its links, strong words and code spans. */
function Text({ text, locale }: { text: string; locale: Locale }) {
  return parseInline(text, locale).map((part, i) => {
    if (part.type === 'strong') return <strong key={i}>{part.text}</strong>
    if (part.type === 'link') {
      // Addresses of this site go through the router; the rest are plain links.
      return part.href.startsWith('/') ? (
        <Link href={part.href} key={i}>
          {part.text}
        </Link>
      ) : (
        <a href={part.href} key={i}>
          {part.text}
        </a>
      )
    }
    return (
      <Fragment key={i}>
        <Inline text={part.text} />
      </Fragment>
    )
  })
}

/**
 * A paragraph, a list or a sub-heading. A block of another shape (the base may add one, such as a
 * table) stops the build instead of leaving a hole in the page.
 */
function Block({ block, locale }: { block: LegalBlock; locale: Locale }) {
  if (typeof block === 'string') {
    return (
      <p className="mk-prose">
        <Text locale={locale} text={block} />
      </p>
    )
  }
  if ('ul' in block) {
    return (
      <LegalList>
        {block.ul.map((item) => (
          <li key={item}>
            <Text locale={locale} text={item} />
          </li>
        ))}
      </LegalList>
    )
  }
  if ('h3' in block) {
    return (
      <LegalSubheading id={block.id}>
        <Text locale={locale} text={block.h3} />
      </LegalSubheading>
    )
  }
  throw new Error(`The legal page cannot draw this block: ${JSON.stringify(block)}`)
}

export function LegalDocument({ doc, locale, path }: { doc: LegalDoc; locale: Locale; path: '/privacy' | '/terms' }) {
  return (
    <LegalPage locale={locale} metaLine={doc.metaLine} path={path} t={dictionaries[locale]} title={doc.title}>
      <div className={styles.intro}>
        {doc.intro.map((block, i) => (
          <Block block={block} key={i} locale={locale} />
        ))}
      </div>
      <LegalContents head={doc.contentsHead} sections={doc.sections} />
      {doc.sections.map((section) => (
        <LegalSection id={section.id} key={section.id} title={section.head}>
          {section.blocks.map((block, i) => (
            <Block block={block} key={i} locale={locale} />
          ))}
        </LegalSection>
      ))}
    </LegalPage>
  )
}
