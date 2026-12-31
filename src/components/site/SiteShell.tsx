/**
 * The frame of every page: the header every Efolusi product site shares (Meridian's SiteHeader: skip link, logo with
 * its word, four pages, then language, theme, GitHub and the one Download button), the page in <main>, the footer
 * (logo without box, five columns of links, the help column with the email address and the issues) and SiteScript.
 *
 * Every link to a page of the site is a plain anchor, so a change of language reloads the document and
 * re-declares its language. Up to 1080px the header folds: the bar keeps the logo and the menu button, and the menu
 * holds the links, Download and one row of language, theme and GitHub. With no JavaScript the menu button is hidden,
 * the bar keeps the language and the footer carries every page.
 */
import { SiteHeader } from '@efolusi/meridian/marketing/SiteHeader.js'
import { BrandMark } from '@/components/BrandMark'
import { REPO_URL } from '@/lib/cli-facts'
import { dictionaries, type Locale, NAV_PAGES, pageHref, type SitePath } from '@/lib/i18n'
import { breadcrumb, jsonLd } from '@/lib/search'
import { SiteScript } from './SiteScript'

/** The menu button keeps one name; aria-expanded alone says whether the menu is open, so its state is heard once. */
const MENU_NAME = { menu: 'Menu', close: 'Menu' }

const href = (locale: Locale, path: string) => (/^(https?|mailto):/.test(path) ? path : pageHref(locale, path))

export function SiteShell({
  locale,
  path,
  title,
  records = [],
  children,
}: {
  locale: Locale
  path: SitePath
  /** The page's name in the breadcrumb of an inner page; a page of the header's links takes its link name. */
  title?: string
  /** JSON-LD records of the page, beside the breadcrumb every inner page carries. */
  records?: Record<string, unknown>[]
  children: React.ReactNode
}) {
  const t = dictionaries[locale]
  const navIndex = (NAV_PAGES as readonly string[]).indexOf(path)
  const crumbName = title ?? t.nav[navIndex] ?? ''
  const ld = path === '' ? records : [breadcrumb(locale, path, crumbName), ...records]
  const other: Locale = locale === 'en' ? 'id' : 'en'
  return (
    <>
      <SiteHeader
        lang={locale}
        fold={1080}
        brand={
          <>
            <BrandMark boxed size={32} eager />
            <span>Trady</span>
          </>
        }
        brandHref={pageHref(locale, '')}
        brandLabel={t.logoHome}
        links={NAV_PAGES.map((p, i) => ({ label: t.nav[i], href: pageHref(locale, p), current: p === path }))}
        tools={{
          language: { code: other, href: pageHref(other, path) },
          github: REPO_URL,
          primary: { label: t.download, href: pageHref(locale, '/download') },
        }}
        labels={MENU_NAME}
      />
      <main id="main" tabIndex={-1}>
        {children}
        {ld.length > 0 ? (
          // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD of constant records, `<` escaped by jsonLd
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
        ) : null}
      </main>
      <footer className="site-footer">
        <div className="wrap">
          <div className="foot-top">
            <div className="foot-brand">
              <a className="logo" href={pageHref(locale, '')}>
                <BrandMark size={34} />
                <span>Trady</span>
              </a>
              <p className="t-small">{t.footer.tag}</p>
            </div>
            {t.footer.cols.map(([head, links]) => (
              <div className="foot-col" key={head}>
                <b>{head}</b>
                {links.map(([p, label]) => (
                  <a key={label} href={href(locale, p)}>
                    {label}
                  </a>
                ))}
              </div>
            ))}
          </div>
          <div className="foot-bottom">
            <span className="t-small">{t.footer.rights}</span>
            <span className="t-small">{t.footer.made}</span>
          </div>
        </div>
      </footer>
      {/* Where SiteScript says whether a command was copied; present from the start, so a screen reader hears it. */}
      <p className="visually-hidden" id="copy-status" role="status" aria-live="polite" />
      <SiteScript command={t.copy.command} copied={t.copy.done} copy={t.copy.label} failed={t.copy.failed} />
    </>
  )
}
