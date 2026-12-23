import Link from 'next/link'
import { Icon } from '@efolusi/meridian/icons/Icon.js'
import { githubGlyph } from '@efolusi/meridian/icons/github.js'
import { downloadGlyph } from '@efolusi/meridian/icons/download.js'
import { BrandMark } from '@/components/BrandMark'
import { REPO_URL } from '@/lib/cli-facts'
import type { Dictionary, Locale } from '@/lib/i18n'
import type { SitePath } from '@/lib/metadata'
import { Container } from './Container'
import { ThemeCycle } from './ThemeCycle'

/**
 * The header a visitor sees.
 *
 * This is NOT Meridian's TopNav, and it must not become it. TopNav is the
 * signed-in app frame: it carries the credit balance, the tenant badge, sign out
 * and the theme control. There is no app and no sign-in any more, so the header
 * holds the wordmark, three links that each jump to a section of the landing
 * page and one to the pricing page, the language and theme switches, and the
 * site's one primary action, which is to install.
 *
 * Both actions navigate, so both are anchors rather than Meridian Buttons; see
 * `.mk-btn` in globals.css for why.
 */
export function MarketingHeader({
  t,
  locale,
  current,
  path = '',
}: {
  t: Dictionary
  locale: Locale
  current?: 'pricing' | undefined
  /** This page's address after the language, so the switch leads to the same page in the other language. */
  path?: SitePath
}) {
  const home = `/${locale}`
  const otherLocale = locale === 'id' ? 'en' : 'id'
  const other = `/${otherLocale}${path}`
  return (
    <header className="mk-header">
      <Container>
        <div className="mk-header__inner">
          <Link href={home} className="mk-wordmark">
            <BrandMark size={24} />
            Trady
          </Link>
          <nav className="mk-header__nav" aria-label={t.nav.label}>
            {/* Three sections of the landing page, from any page, and the pricing page. */}
            <a href={`${home}#what-it-makes`}>{t.nav.makes}</a>
            <a href={`${home}#run`}>{t.nav.run}</a>
            <a href={`${home}#install`}>{t.nav.install}</a>
            <a href={`${home}/pricing`} aria-current={current === 'pricing' ? 'page' : undefined}>
              {t.nav.pricing}
            </a>
          </nav>
          <div className="mk-header__actions">
            {/* The other language, named in ITS own language: a reader who
                cannot read this page can still recognise the way out.

                A plain <a>, never next/link: `<html lang>` lives in the root
                layout of each language, so crossing languages has to be a full
                document load.

                Its name starts with the code it shows (WCAG 2.5.3), so a
                voice-control user can say "ID"; the sentence after it is for a
                screen reader. An aria-label would replace the code as the name. */}
            <a className="mk-header__lang" href={other} hrefLang={otherLocale} lang={otherLocale}>
              {otherLocale.toUpperCase()}
              <span className="sr-only">, {t.switchTo}</span>
            </a>
            <ThemeCycle labels={t.theme} />
            <a href={REPO_URL} className="mk-btn mk-btn--quiet hide-xs">
              <Icon name={githubGlyph} size={16} />
              {t.nav.github}
            </a>
            <a href={`${home}#install`} className="mk-btn mk-btn--primary">
              <Icon name={downloadGlyph} size={16} />
              {t.nav.install}
            </a>
          </div>
        </div>
      </Container>
    </header>
  )
}
