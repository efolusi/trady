import type { Metadata } from 'next'
import { RootDocument } from '@/components/RootDocument'
import { SiteShell } from '@/components/site/SiteShell'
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
      <SiteShell locale="en" path="">
        <section className="page-head">
          <div className="wrap">
            <div className="sec-head">
              <p className="t-small">{en.notFound.eyebrow}</p>
              <h1>{en.notFound.title}</h1>
              <p className="t-lead">{en.notFound.body}</p>
              <div className="btn-row">
                <a href="/en" className="btn btn-primary">
                  {en.notFound.home}
                </a>
                <a href="/id" lang="id" hrefLang="id" className="btn btn-secondary">
                  {id.notFound.home}
                </a>
              </div>
              <p className="t-lead" lang="id">
                {id.notFound.title}
              </p>
            </div>
          </div>
        </section>
      </SiteShell>
    </RootDocument>
  )
}
