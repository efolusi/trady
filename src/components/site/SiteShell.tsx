/**
 * The frame of every page: the header of every Efolusi product site (skip link, logo with its word, four pages,
 * then language, theme, the GitHub icon and the one Download button, all 44px high), the page in <main>, the footer
 * (logo without box, five columns of links, the help column with the email address and the issues) and SiteScript.
 *
 * Every link to a page of the site is a plain anchor, so a change of language reloads the document and
 * re-declares its language. Up to 1080px the links fold into the phone menu; below 860px the bar keeps the logo
 * and the menu button, and the menu holds the links, Download and one row of language, theme and GitHub. With no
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

const href = (locale: Locale, path: string) => (/^(https?|mailto):/.test(path) ? path : pageHref(locale, path))

/**
 * Language, theme and GitHub: in the bar from 860px up, and in one row of the phone menu below it. Each is a 44px
 * box named in the page language, with the same name as its tooltip (title on hover, .tip on keyboard focus; the
 * language link has no title, its .tip shows on hover too). Escape hides a shown tooltip (lib/tip.ts).
 */
function Tools({ locale, path }: { locale: Locale; path: SitePath }) {
  const t = dictionaries[locale]
  const other: Locale = locale === 'en' ? 'id' : 'en'
  const otherName = dictionaries[other].languageName
  return (
    <>
      {/* The visible code first in the name (WCAG 2.5.3, label in name): "Bahasa Indonesia (ID)". */}
      <a className="lang tip" href={pageHref(other, path)} hrefLang={other} lang={other} aria-label={`${otherName} (${t.otherShort})`} data-tip={otherName}>
        <Glyph name="globe" />
        <span>{t.otherShort}</span>
      </a>
      {/* Both icons and both names are in the markup; CSS on data-theme shows the pair for the theme a press gives, so
          the first frame is right before any script of the page runs. */}
      <button className="icon-btn theme-btn tip" type="button" data-to-dark={t.theme.toDark} data-to-light={t.theme.toLight}>
        <Glyph name="moon" className="i-moon" />
        <Glyph name="sun" className="i-sun" />
        <span className="visually-hidden n-dark">{t.theme.toDark}</span>
        <span className="visually-hidden n-light">{t.theme.toLight}</span>
      </button>
      <a className="icon-btn tip" href={REPO_URL} aria-label={t.githubSource} title={t.githubSource} data-tip={t.githubSource}>
        <Glyph name="github" />
      </a>
    </>
  )
}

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
  const current = (p: string) => (p === path ? ({ 'aria-current': 'page' } as const) : {})
  return (
    <>
      <header className="site-header">
        <div className="wrap bar">
          <a className="skip-link" href="#main">
            {t.skipToContent}
          </a>
          <a className="logo" href={pageHref(locale, '')} aria-label={t.logoHome}>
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
            <Tools locale={locale} path={path} />
            <a className="btn btn-primary head-download" href={pageHref(locale, '/download')}>
              <Glyph name="download" />
              {t.download}
            </a>
            <button
              className="icon-btn menu-btn tip"
              id="menu"
              type="button"
              aria-label={t.menu.open}
              title={t.menu.open}
              data-tip={t.menu.open}
              data-open={t.menu.open}
              data-close={t.menu.close}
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
            <a className="btn btn-primary mnav-download" href={pageHref(locale, '/download')}>
              <Glyph name="download" />
              {t.download}
            </a>
            <div className="mnav-tools">
              <Tools locale={locale} path={path} />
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
