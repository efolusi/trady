import Link from 'next/link'
import { BrandMark } from '@/components/BrandMark'
import { LICENSE_URL, REPO_URL } from '@/lib/cli-facts'
import type { Dictionary, Locale } from '@/lib/i18n'
import { Container } from './Container'

/**
 * The end of every page, laid out like the last frame of a clip: the name and one line on the
 * left, every link in one row on the right, and the legal entity under them. It is the only place
 * the legal pages are linked from, and it repeats the header's links, which a phone folds away.
 *
 * The links are listed here rather than passed in because a footer whose links are configurable
 * is a footer that can ship with none.
 */
export function MarketingFooter({ t, locale }: { t: Dictionary; locale: Locale }) {
  const home = `/${locale}`
  const links = [
    { href: `${home}#what-it-makes`, label: t.nav.makes, external: false },
    { href: `${home}#run`, label: t.nav.run, external: false },
    { href: `${home}#install`, label: t.nav.install, external: false },
    { href: `${home}/pricing`, label: t.nav.pricing, external: false },
    { href: REPO_URL, label: t.nav.github, external: true },
    { href: `${home}/privacy`, label: t.footer.privacy, external: false },
    { href: `${home}/terms`, label: t.footer.terms, external: false },
    { href: LICENSE_URL, label: t.footer.license, external: true },
  ]
  const year = new Date().getFullYear()

  return (
    <footer className="mk-footer">
      <Container>
        <div className="mk-footer__end">
          <div className="mk-footer__brand">
            <Link href={home} className="mk-wordmark">
              <BrandMark size={20} />
              Trady
            </Link>
            <p className="mk-footer__tagline">{t.footer.tagline}</p>
          </div>
          <nav className="mk-footer__links" aria-label={t.footer.label}>
            <ul>
              {links.map((link) => (
                <li key={link.href}>
                  {link.external ? <a href={link.href}>{link.label}</a> : <Link href={link.href}>{link.label}</Link>}
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <p className="mk-footer__entity">{t.footer.rights.replace('{year}', String(year))}</p>
      </Container>
    </footer>
  )
}
