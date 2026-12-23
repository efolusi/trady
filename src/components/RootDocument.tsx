// Imported once per root layout: Meridian's tokens, fonts and base layer, then the site's
// stylesheets in the order of the approved design: its base (trady's tokens and page parts),
// the Meridian 2.18.0 parts it draws with (meridian-parts.css), the home page, and site.css,
// which holds what the build adds on top of the design.
import '@efolusi/meridian/base.css'
import '@/app/styles/base.css'
import '@/app/styles/meridian-parts.css'
import '@/app/styles/home.css'
import '@/app/styles/site.css'
import type { Locale } from '@/lib/i18n'
import { dictionaries } from '@/lib/i18n'
import { THEME_STORAGE_KEY } from '@/lib/theme'

/**
 * Applies the stored or preferred theme before first paint.
 *
 * Meridian themes off `data-theme` on the root element. Doing it in an effect
 * repaints after hydration, which is the flash every dark-mode user notices; a
 * blocking inline script is the only way to have the attribute set before the
 * browser paints. The content is a compile-time constant with no input in it.
 * It also marks the page as scripted (`js`: the controls that need JavaScript
 * show) and arms the hero's entrance (`m-enter`; SiteScript starts it).
 */
const themeScript = `(function(){var r=document.documentElement;r.classList.add('js','m-enter');try{
var stored=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});
var dark=stored==='dark'||(stored!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);
r.dataset.theme=dark?'dark':'light';
}catch(e){}})()`

/**
 * The document both languages share. Each language has its own root layout
 * (src/app/en/layout.tsx, src/app/id/layout.tsx) that passes its own `locale`,
 * so `<html lang>` is fixed by the folder and every page below it can be
 * prerendered: nothing here reads the request.
 */
export function RootDocument({
  locale,
  children,
}: {
  locale: Locale
  children: React.ReactNode
}) {
  return (
    // suppressHydrationWarning because the script below rewrites data-theme
    // before React hydrates, so the server's guess and the live DOM legitimately
    // differ on exactly this attribute. data-page-transition="off" keeps out the
    // fade Meridian's stylesheet gives every change of page: the site never faded.
    <html
      lang={dictionaries[locale].htmlLang}
      data-theme="light"
      data-density="comfortable"
      data-page-transition="off"
      suppressHydrationWarning
    >
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: a blocking inline script is the
            only way to set the theme before first paint, and the content is a compile-time
            constant with no interpolated input. */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
