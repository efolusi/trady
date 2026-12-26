/**
 * The terms of service and the privacy notice of the site: the base text of PT Efolusi Dunia Teknologi
 * (legal-base-*.js, copied unchanged from efolusi/efolusi) with Trady's own part placed in it
 * (legal-en.ts, legal-id.ts). The part does not list the base's googleAnalytics item: the site runs no
 * Google Analytics. How a part is written is in docs/legal-base.md of efolusi/efolusi.
 */

import type { Locale } from './i18n'
import * as en from './legal-en'
import * as id from './legal-id'

/**
 * A paragraph, a list, or a sub-heading. Inside the text: [label](href), **strong** (legal-inline.js),
 * and `code` for a file name, a variable or a storage key.
 */
export type LegalBlock = string | { ul: string[] } | { h3: string; id: string }
export type LegalSection = { id: string; head: string; blocks: LegalBlock[] }

/** Trady's own part of one document, in one language. */
export type LegalPart = {
  /** Where this site serves the two documents; `{lang}` becomes the language of the page. */
  links: { terms: string; privacy: string }
  /** The page's title (the layout adds "· Trady") and description, for the browser and for a shared link. */
  meta: { title: string; description: string }
  title: string
  /** Added to the end of the base section "scope". */
  scope: LegalBlock[]
  /** Placed between the base sections `before` and `after`. */
  sections: LegalSection[]
  /** The day this part last changed, YYYY-MM-DD. The page shows the later of it and the base's date. */
  updated: string
}

/** One page, as composeLegal builds it from the base and a part. */
export type LegalDocument = {
  /** The holder, the base's version and the later of the base's and the part's date, in the language of the page. */
  metaLine: string
  /** That date, YYYY-MM-DD. */
  updated: string
  contentsHead: string
  intro: LegalBlock[]
  meta: LegalPart['meta']
  title: string
  sections: LegalSection[]
}

export type LegalKind = 'terms' | 'privacy'

export const PARTS: Record<Locale, Record<LegalKind, LegalPart>> = {
  en: { terms: en.termsPart, privacy: en.privacyPart },
  id: { terms: id.termsPart, privacy: id.privacyPart },
}

export const LEGAL: Record<Locale, Record<LegalKind, LegalDocument>> = {
  en: { terms: en.terms, privacy: en.privacy },
  id: { terms: id.terms, privacy: id.privacy },
}
