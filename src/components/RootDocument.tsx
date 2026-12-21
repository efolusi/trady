// Imported once per root layout. This is the only Meridian stylesheet: it pulls in
// the six token files (fonts, colors, typography, spacing, effects, base).
// Individual components inject their own CSS at runtime, so nothing else needs
// importing here.
import '@efolusi/meridian/styles.css'
import '@/app/globals.css'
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
 */
const themeScript = `(function(){try{
var stored=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});
var dark=stored==='dark'||((stored===null||stored==='system')&&window.matchMedia('(prefers-color-scheme: dark)').matches);
document.documentElement.dataset.theme=dark?'dark':'light';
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
