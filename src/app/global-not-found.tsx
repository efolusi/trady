import type { Metadata } from 'next'
import { Container } from '@/components/marketing/Container'
import { MarketingShell } from '@/components/marketing/MarketingShell'
import { Section } from '@/components/marketing/Section'
import { RootDocument } from '@/components/RootDocument'
import { dictionaries } from '@/lib/i18n'
import { viewport as siteViewport } from '@/lib/metadata'

/**
 * The 404 page.
 *
 * The site has two root layouts (src/app/en, src/app/id), so an address that
 * matches no route sits under neither: there is no layout above it. This file is
 * therefore a whole document, prerendered, and it needs `experimental.globalNotFound`
 * in next.config.ts (a test pins that). It is English with one Indonesian line,
 * because nothing in the address says which language the reader wanted.
 */
const en = dictionaries.en
const id = dictionaries.id

export const metadata: Metadata = {
  // Absolute, because there is no layout above this page to hold a title template.
  title: { absolute: en.notFound.documentTitle },
  // Next marks a 404 noindex on its own; stating it keeps the page out of the
  // index even if that default ever changes.
  robots: { index: false, follow: true },
}

export const viewport = siteViewport

export default function GlobalNotFound() {
  return (
    <RootDocument locale="en">
      <MarketingShell t={en} locale="en">
        <Section>
          <Container>
            <div className="mk-notfound">
              <span className="mk-eyebrow">{en.notFound.eyebrow}</span>
              <h1 className="mk-display-lg">{en.notFound.title}</h1>
              <p className="mk-prose">{en.notFound.body}</p>
              <div className="mk-notfound__actions">
                <a href="/en" className="mk-btn mk-btn--primary mk-btn--lg">
                  {en.notFound.home}
                </a>
                <a href="/id" lang="id" hrefLang="id" className="mk-btn mk-btn--outline mk-btn--lg">
                  {id.notFound.home}
                </a>
              </div>
              <p className="mk-prose" lang="id">
                {id.notFound.title}
              </p>
            </div>
          </Container>
        </Section>
      </MarketingShell>
    </RootDocument>
  )
}
