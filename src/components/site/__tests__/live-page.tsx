import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { renderToString } from 'react-dom/server'

import type { Tab } from '@/lib/__tests__/chrome'
import type { Locale, SitePath } from '@/lib/i18n'
import { ShownPage } from './shown-page'

/**
 * The pages with their script running, for the tests that press the header's controls: the markup of the server, and
 * React taking it over in the browser as it does on the site. No build of the site and no server.
 */
const ROOT = process.cwd()

/** The stylesheets of the root layout, then the pricing page's own, read from their import lines so the two cannot drift. */
const SHEETS = ['src/components/RootDocument.tsx', 'src/components/site/PricingPage.tsx'].flatMap((file) =>
  [...readFileSync(join(ROOT, file), 'utf8').matchAll(/^import '([^']+\.css)'$/gm)].map(([, spec = '']) =>
    spec.startsWith('@/') ? join(ROOT, 'src', spec.slice(2)) : join(ROOT, 'node_modules', spec),
  ),
)

const CLIENT = `
  import { hydrateRoot } from 'react-dom/client'
  import { ShownPage } from '@/components/site/__tests__/shown-page'
  const app = document.getElementById('app')
  hydrateRoot(app, <ShownPage locale={app.dataset.locale} path={app.dataset.path} />)
`

type Esbuild = { build(options: Record<string, unknown>): Promise<{ outputFiles: { text: string }[] }> }

/** The one script of every page here. esbuild is the one wrangler brings: pnpm links it for wrangler, not for the site. */
export async function clientScript(): Promise<string> {
  const { build } = createRequire(createRequire(import.meta.url).resolve('wrangler'))('esbuild') as Esbuild
  const { outputFiles } = await build({
    stdin: { contents: CLIENT, resolveDir: ROOT, loader: 'tsx' },
    alias: { '@': join(ROOT, 'src') },
    bundle: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    // The page links its stylesheets itself.
    loader: { '.css': 'empty' },
    jsx: 'automatic',
    tsconfigRaw: {},
    define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' },
  })
  return outputFiles[0]?.text ?? ''
}

/** A page as one document that loads `script`, with the site's stylesheets from their files. */
export function pageHtml({ locale, path, theme, script }: { locale: Locale; path: SitePath; theme: 'light' | 'dark'; script: string }): string {
  const links = SHEETS.map((f) => `<link rel="stylesheet" href="${pathToFileURL(f).href}">`).join('')
  const markup = renderToString(<ShownPage locale={locale} path={path} />)
  // class="js": the head script's mark, without which the controls that need a script are hidden.
  return `<!doctype html><html lang="${locale}" class="js" data-theme="${theme}" data-shape="pill"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${links}</head><body><div id="app" data-locale="${locale}" data-path="${path}">${markup}</div><script src="${script}"></script></body></html>`
}

/** Waits until React has taken the page over. */
export async function live(tab: Tab): Promise<Tab> {
  for (let i = 0; i < 200; i++) {
    if (await tab.ev<boolean>(`'ready' in document.documentElement.dataset`)) return tab
    await new Promise((r) => setTimeout(r, 50))
  }
  throw new Error('React never took the page over')
}
