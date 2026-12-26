import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { LOCALES, type Locale } from '@/lib/i18n'

/**
 * Every page as a document, in both languages: what the Content-Security-Policy, a keyboard and a page without
 * JavaScript need from the served HTML.
 */
vi.mock('next/navigation', () => ({ usePathname: () => '/en' }))

const ROUTES = {
  '': { en: () => import('@/app/en/page'), id: () => import('@/app/id/page') },
  '/pricing': { en: () => import('@/app/en/pricing/page'), id: () => import('@/app/id/pricing/page') },
  '/compare': { en: () => import('@/app/en/compare/page'), id: () => import('@/app/id/compare/page') },
  '/docs': { en: () => import('@/app/en/docs/page'), id: () => import('@/app/id/docs/page') },
  '/download': { en: () => import('@/app/en/download/page'), id: () => import('@/app/id/download/page') },
  '/privacy': { en: () => import('@/app/en/privacy/page'), id: () => import('@/app/id/privacy/page') },
  '/terms': { en: () => import('@/app/en/terms/page'), id: () => import('@/app/id/terms/page') },
} as const
type Path = keyof typeof ROUTES
const PATHS = Object.keys(ROUTES) as Path[]

async function html(path: Path, locale: Locale): Promise<string> {
  const mod = await ROUTES[path][locale]()
  return renderToStaticMarkup(<mod.default />)
}

/** The text a reader sees: no tags, no script or style content, entities read back. */
function text(markup: string): string {
  return markup
    .replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replaceAll('&amp;', '&')
    .replaceAll('&#x27;', "'")
    .replaceAll('&quot;', '"')
}

describe.each(LOCALES)('every page in %s', (locale) => {
  it.each(PATHS)('has no inline style and no inline event handler: %s', async (path) => {
    // The policy sends style-src 'self' and script-src-attr 'none': a style attribute or an onclick would be refused.
    const markup = await html(path, locale)
    expect(markup).not.toMatch(/\sstyle="/)
    expect(markup).not.toMatch(/\son[a-z]+="/)
  })

  it.each(PATHS)('has one h1, and the skip link is the first thing a keyboard reaches: %s', async (path) => {
    const markup = await html(path, locale)
    expect(markup.match(/<h1[\s>]/g)).toHaveLength(1)
    const first = /<(a\s[^>]*href=|button[\s>]|input[\s>]|select[\s>]|textarea[\s>]|[a-z]+\s[^>]*tabindex="(?!-)[^"]*")[^>]*>/i.exec(markup)?.[0] ?? ''
    expect(first).toContain('class="skip-link"')
    expect(first).toContain('href="#main"')
  })

  it.each(PATHS)('uses no dash as punctuation: %s', async (path) => {
    expect(text(await html(path, locale))).not.toMatch(/[\u2013\u2014]/)
  })

  it.each(PATHS)('writes every command with plain hyphens, so a command copied by hand runs: %s', async (path) => {
    expect(await html(path, locale)).not.toMatch(/\u2011/)
  })

  it.each(PATHS)('hides nothing until a script runs: %s', async (path) => {
    // A part that waits for its entrance is marked by script only (Meridian's Reveal sets "pending" after hydration).
    expect(await html(path, locale)).not.toMatch(/data-reveal="pending"/)
  })
})

describe('the stylesheets, for a page without JavaScript', () => {
  const dir = join(process.cwd(), 'src/app/styles')
  const css = ['base.css', 'design-parts.css', 'home.css', 'site.css']
    .map((f) => readFileSync(join(dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''))
    .join('\n')

  it('hide a part only under a class or state a script sets, or where the same content shows beside it', () => {
    // .m-enter and .js come from the head script; the pending Reveal, and a counter's data-done (its final number
    // shows in place of the live one), from Meridian and SiteScript.
    // Allowed otherwise: text kept for a screen reader only, the counter's final value (its live twin shows the
    // same number), a closed phone menu, the sun glyph of the theme switch and the focus tooltip of an icon-only
    // control (its text is the control's own aria-label).
    const allowed = /^(\.m-enter|html\.js|\.js |\[data-reveal="pending"\]|\.ef-counter\[data-done\] |\.visually-hidden|\.skip-link|\.ef-counter__final|\.theme-btn \.i-sun|\.tip::after|\.copy \.i-done|\.player-play \.i-pause|\.player:has|\.karaoke span::after|\.copy\.done|\.ef-marquee__list|\.state)/
    const hiding = [...css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)]
      .filter(([, , body]) => /(^|;)\s*(opacity:0(;|$)|visibility:hidden)/.test(body ?? ''))
      .flatMap(([, selectors]) => (selectors ?? '').split(',').map((s) => s.trim()))
      // A keyframe's first frame is not a rule of the page: the animation ends on its visible frame.
      .filter((selector) => !/^(from|to|[\d.]+%)$/.test(selector))
    for (const selector of hiding) expect(selector, selector).toMatch(allowed)
  })
})
