// Imported once per root layout: Meridian's tokens, fonts and base layer, the stylesheets of the Meridian parts
// the pages draw with, then the site's own in the order of the approved design: its base (trady's tokens and page
// parts), design-parts.css (the design's values for those parts, and the rules Meridian lacks), the home page, and
// site.css, which holds what the build adds on top of the design.
import '@efolusi/meridian/base.css'
import '@efolusi/meridian/display/Badge.css'
import '@efolusi/meridian/data/Stat.css'
import '@efolusi/meridian/ai/Bubble.css'
import '@efolusi/meridian/ai/ToolCall.css'
import '@efolusi/meridian/marketing/Section.css'
import '@efolusi/meridian/marketing/Hero.css'
import '@efolusi/meridian/marketing/Stage.css'
import '@efolusi/meridian/marketing/FeatureCard.css'
import '@efolusi/meridian/marketing/PostCard.css'
import '@efolusi/meridian/marketing/Thread.css'
import '@efolusi/meridian/marketing/Counter.css'
import '@efolusi/meridian/marketing/Reveal.css'
import '@efolusi/meridian/marketing/SiteHeader.css'
import '@efolusi/meridian/site-header-folds/1080.css'
import '@/app/styles/base.css'
import '@/app/styles/design-parts.css'
import '@/app/styles/home.css'
import '@/app/styles/site.css'
import { themeInitScript } from '@efolusi/meridian/theme'
import type { Locale } from '@/lib/i18n'
import { dictionaries } from '@/lib/i18n'

/**
 * Applies the theme before first paint, by Meridian's theme contract (`themeInitScript`): the choice the header's
 * theme button stored, else the device's theme.
 *
 * Meridian themes off `data-theme` on the root element. Doing it in an effect
 * repaints after hydration, which is the flash every dark-mode user notices; a
 * blocking inline script is the only way to have the attribute set before the
 * browser paints. The content is a compile-time constant with no input in it.
 * It also marks the page as scripted (`js`: the controls that need JavaScript
 * show) and plays the hero's entrance (`m-enter`, then `m-go` on the frame after the first paint), here and
 * not in the page's script, so the hero never waits for a bundle that might not load.
 */
const themeScript = `document.documentElement.classList.add('js','m-enter');${themeInitScript()}
requestAnimationFrame(function(){requestAnimationFrame(function(){document.documentElement.classList.add('m-go')})});`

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
    // data-shape="pill" gives every Meridian part a visitor presses the full corners of the site's own buttons.
    <html
      lang={dictionaries[locale].htmlLang}
      data-theme="light"
      data-density="comfortable"
      data-shape="pill"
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
