import Link from 'next/link'
import { BrandMark } from '@/components/BrandMark'
import { LICENSE_URL, REPO_URL } from '@/lib/cli-facts'
import type { Dictionary, Locale } from '@/lib/i18n'
import { Container } from './Container'

/**
 * The footer for the site, and the only place the legal pages are linked from.
 *
 * Laid out the way efolusi.com's is: brand and one line on the left, short
 * link columns on the right, and the legal entity on its own row. The entity
 * and its punctuation match the efolusi.com footer exactly.
 *
 * The links are listed here rather than passed in because a footer whose links
 * are configurable is a footer that can ship with none.
 */
export function MarketingFooter({ t, locale }: { t: Dictionary; locale: Locale }) {
  const home = `/${locale}`
  const product = [
    { href: `${home}#what-it-does`, label: t.nav.whatItDoes, external: false },
    { href: `${home}#install`, label: t.nav.install, external: false },
    { href: `${home}#your-data`, label: t.nav.yourData, external: false },
    { href: REPO_URL, label: t.nav.github, external: true },
  ]
  const legal = [
    { href: `${home}/privacy`, label: t.footer.privacy, external: false },
    { href: `${home}/terms`, label: t.footer.terms, external: false },
    { href: LICENSE_URL, label: t.footer.license, external: true },
  ]
  const year = new Date().getFullYear()

  return (
    <footer className="mk-footer">
      <Container>
        <div className="mk-footer__top">
          <div className="mk-footer__brand">
            <Link href={home} className="mk-wordmark">
              <BrandMark size={20} />
              Trady
            </Link>
            <p className="mk-footer__tagline">{t.footer.tagline}</p>
          </div>
          <nav className="mk-footer__col" aria-labelledby="mk-footer-product">
            <h2 id="mk-footer-product">{t.footer.product}</h2>
            <ul>
              {product.map((link) => (
                <li key={link.href}>
                  {link.external ? <a href={link.href}>{link.label}</a> : <Link href={link.href}>{link.label}</Link>}
                </li>
              ))}
            </ul>
          </nav>
          <nav className="mk-footer__col" aria-labelledby="mk-footer-legal">
            <h2 id="mk-footer-legal">{t.footer.legal}</h2>
            <ul>
              {legal.map((link) => (
                <li key={link.href}>
                  {link.external ? <a href={link.href}>{link.label}</a> : <Link href={link.href}>{link.label}</Link>}
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="mk-footer__bottom">
          <p>{t.footer.rights.replace('{year}', String(year))}</p>
          <p>{t.footer.madeIn}</p>
        </div>
      </Container>
    </footer>
  )
}
