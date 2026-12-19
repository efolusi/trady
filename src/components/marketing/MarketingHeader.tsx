import Link from 'next/link'
import { BrandMark } from '@/components/BrandMark'
import { REPO_URL } from '@/lib/cli-facts'
import type { Dictionary, Locale } from '@/lib/i18n'
import { Container } from './Container'
import { ThemeCycle } from './ThemeCycle'

/**
 * The header a visitor sees.
 *
 * This is NOT Meridian's TopNav, and it must not become it. TopNav is the
 * signed-in app frame: it carries the credit balance, the tenant badge, sign out
 * and the theme control. There is no app and no sign-in any more, so the header
 * holds the wordmark, three links that each jump to a section of the landing
 * page, the language and theme switches, and the site's one primary action,
 * which is to install.
 *
 * Both actions navigate, so both are anchors rather than Meridian Buttons; see
 * `.mk-btn` in globals.css for why.
 */
export function MarketingHeader({ t, locale }: { t: Dictionary; locale: Locale }) {
  const home = `/${locale}`
  const other = locale === 'id' ? '/en' : '/id'
  return (
    <header className="mk-header">
      <Container>
        <div className="mk-header__inner">
          <Link href={home} className="mk-wordmark">
            <BrandMark size={24} />
            Trady
          </Link>
          <nav className="mk-header__nav" aria-label={t.nav.label}>
            {/* Every item is a section of the landing page, from any page. */}
            <a href={`${home}#what-it-does`}>{t.nav.whatItDoes}</a>
            <a href={`${home}#install`}>{t.nav.install}</a>
            <a href={`${home}#your-data`}>{t.nav.yourData}</a>
          </nav>
          <div className="mk-header__actions">
            {/* The other language, named in ITS own language: a reader who
                cannot read this page can still recognise the way out.

                A plain <a>, never next/link: `<html lang>` lives in the root
                layout of each language, so crossing languages has to be a full
                document load. */}
            <a
              className="mk-header__lang"
              href={other}
              hrefLang={other.slice(1)}
              lang={other.slice(1)}
              aria-label={t.switchTo}
            >
              {locale === 'id' ? 'EN' : 'ID'}
            </a>
            <ThemeCycle labels={t.theme} />
            <a href={REPO_URL} className="mk-btn mk-btn--quiet hide-xs">
              {t.nav.github}
            </a>
            <a href={`${home}#install`} className="mk-btn mk-btn--primary">
              {t.nav.install}
            </a>
          </div>
        </div>
      </Container>
    </header>
  )
}
