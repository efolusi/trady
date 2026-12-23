/**
 * A legal document in the site's frame: the base text of PT Efolusi Dunia Teknologi with Trady's part placed
 * in it (lib/legal.ts), a contents list beside it and the text in one column. The text marks links and strong
 * words the way lib/legal-inline.js reads them, and `code` the way the rest of the site does.
 */
import { Fragment } from 'react'
import type { Locale } from '@/lib/i18n'
import { pageHref } from '@/lib/i18n'
import type { LegalBlock, LegalDocument } from '@/lib/legal'
import { parseInline } from '@/lib/legal-inline.js'
import { Glyph, Text } from './parts'
import { SiteShell } from './SiteShell'

function Inline({ text, locale }: { text: string; locale: Locale }) {
  return parseInline(text, locale).map((part: { type: string; text: string; href?: string }, i: number) => {
    // biome-ignore lint/suspicious/noArrayIndexKey: the parts of one string never reorder
    if (part.type === 'strong') return <strong key={i}>{part.text}</strong>
    if (part.type === 'link')
      return (
        // biome-ignore lint/suspicious/noArrayIndexKey: the parts of one string never reorder
        <a href={part.href} key={i}>
          {part.text}
        </a>
      )
    return (
      // biome-ignore lint/suspicious/noArrayIndexKey: the parts of one string never reorder
      <Fragment key={i}>
        <Text text={part.text} />
      </Fragment>
    )
  })
}

/** A paragraph, a list or a sub-heading. A block of another shape stops the build instead of leaving a hole. */
function Block({ block, locale }: { block: LegalBlock; locale: Locale }) {
  if (typeof block === 'string')
    return (
      <p>
        <Inline text={block} locale={locale} />
      </p>
    )
  if ('ul' in block)
    return (
      <ul>
        {block.ul.map((item) => (
          <li key={item}>
            <Inline text={item} locale={locale} />
          </li>
        ))}
      </ul>
    )
  if ('h3' in block)
    return (
      <h3 id={block.id}>
        <Inline text={block.h3} locale={locale} />
      </h3>
    )
  throw new Error(`The legal page cannot draw this block: ${JSON.stringify(block)}`)
}

export function LegalPage({ doc, locale, path }: { doc: LegalDocument; locale: Locale; path: '/privacy' | '/terms' }) {
  return (
    <SiteShell locale={locale} path={path} title={doc.meta.title}>
      <section className="page-head" aria-labelledby="h1">
        <div className="wrap">
          <div className="sec-head">
            <p className="crumb">
              <a href={pageHref(locale, '')}>Trady</a>
              <Glyph name="chevron-right" className="i-16" />
              <span>{doc.meta.title}</span>
            </p>
            <h1 id="h1">{doc.title}</h1>
            <p className="t-small"><Text text={doc.metaLine} /></p>
          </div>
        </div>
      </section>
      <section aria-label={doc.title}>
        <div className="wrap legal">
          <nav className="toc" aria-label={doc.contentsHead}>
            <b>{doc.contentsHead}</b>
            {doc.sections.map((s) => (
              <a href={`#${s.id}`} key={s.id}>
                {s.head}
              </a>
            ))}
          </nav>
          <div className="prose">
            {doc.intro.map((block, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: the blocks of a document never reorder
              <Block block={block} key={i} locale={locale} />
            ))}
            {doc.sections.map((s) => (
              <Fragment key={s.id}>
                <h2 id={s.id}>{s.head}</h2>
                {s.blocks.map((block, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: the blocks of a document never reorder
                  <Block block={block} key={i} locale={locale} />
                ))}
              </Fragment>
            ))}
          </div>
        </div>
      </section>
    </SiteShell>
  )
}
