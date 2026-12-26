/**
 * The frame of every page: the header (logo with box, four pages, language, theme, the GitHub icon, the one Download
 * button, the phone menu), the page in <main>, the footer (logo without box, four columns of links) and SiteScript.
 *
 * Every link to a page of the site is a plain anchor, so a change of language reloads the document and
 * re-declares its language. Up to 1080px the header folds its links into the phone menu; with no
 * JavaScript the menu button is hidden and the footer carries every page.
 */
import { BrandMark } from '@/components/BrandMark'
import { REPO_URL } from '@/lib/cli-facts'
import type { GlyphName } from '@/lib/glyphs'
import { dictionaries, type Locale, NAV_PAGES, pageHref, type SitePath } from '@/lib/i18n'
import { breadcrumb, jsonLd } from '@/lib/search'
import { Glyph } from './parts'
import { SiteScript } from './SiteScript'

const NAV_ICONS: readonly GlyphName[] = ['house', 'banknote', 'list-checks', 'book-open']
const NAV = NAV_PAGES.map((path, i) => ({ path, icon: NAV_ICONS[i] ?? 'house' }))

const href = (locale: Locale, path: string) => (path.startsWith('http') ? path : pageHref(locale, path))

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
  const current = (p: string) => (p === path ? ({ 'aria-current': 'page' } as const) : {})
  return (
    <>
      <header className="site-header">
        <div className="wrap bar">
          <a className="skip-link" href="#main">
            {t.skipToContent}
          </a>
          <a className="logo" href={pageHref(locale, '')} aria-label="Trady">
            <BrandMark boxed size={32} eager />
            <span>Trady</span>
          </a>
          <nav className="nav-links" aria-label={t.mainNav}>
            {NAV_PAGES.map((p, i) => (
              <a key={p} href={pageHref(locale, p)} {...current(p)}>
                {t.nav[i]}
              </a>
            ))}
          </nav>
          <div className="head-actions">
            {/* Named by what shows first (WCAG 2.5.3, label in name): "ID", then what the link does. */}
            <a className="lang" href={pageHref(other, path)} hrefLang={other} lang={other}>
              <Glyph name="globe" className="i-16" />
              <span className="lang-short">{t.otherShort}</span>
              <span className="visually-hidden">, {t.switchTo}</span>
            </a>
            <button
              className="icon-btn theme-btn"
              type="button"
              aria-label={t.theme.toDark}
              data-to-dark={t.theme.toDark}
              data-to-light={t.theme.toLight}
            >
              <Glyph name="moon" className="i-moon" />
              <Glyph name="sun" className="i-sun" />
            </button>
            {/* The icon alone, in the theme button's box; title shows its name on hover, .tip on keyboard focus. */}
            <a className="icon-btn tip" href={REPO_URL} aria-label={t.githubSource} title={t.githubSource} data-tip={t.githubSource}>
              <Glyph name="github" />
            </a>
            <a className="btn btn-m btn-primary hide-s" href={pageHref(locale, '/download')}>
              <Glyph name="download" className="i-16" />
              {t.download}
            </a>
            <button
              className="icon-btn menu-btn"
              id="menu"
              type="button"
              aria-label={t.menu}
              aria-expanded="false"
              aria-controls="mnav"
            >
              <Glyph name="menu" />
            </button>
          </div>
        </div>
        <div className="mnav" id="mnav" hidden>
          <div className="wrap">
            <nav aria-label={t.mainNav}>
              {NAV.map(({ path: p, icon }, i) => (
                <a key={p} href={pageHref(locale, p)} {...current(p)}>
                  <Glyph name={icon} />
                  {t.nav[i]}
                </a>
              ))}
            </nav>
            <div className="mnav-actions">
              <a className="btn btn-primary" href={pageHref(locale, '/download')}>
                <Glyph name="download" className="i-18" />
                {t.download}
              </a>
              <a className="btn btn-secondary" href={REPO_URL}>
                <Glyph name="github" className="i-18" />
                {t.github}
              </a>
            </div>
          </div>
        </div>
      </header>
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
      <SiteScript copied={t.copy.done} copy={t.copy.label} failed={t.copy.failed} />
    </>
  )
}
