import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

/**
 * `<html lang>` per language, and nothing read from the request.
 *
 * The bug this pins: one root layout wrapped both languages and hardcoded
 * `lang="en"`, so every page under /id went out as English: a screen reader
 * pronounced Indonesian copy with English phonetics, and search engines
 * indexed it as English. Each language now has its own root layout, so the
 * attribute is fixed by the folder. Asserted on the SERVER markup on purpose:
 * patching the attribute after hydration would leave the first response, which
 * is what a crawler reads, still wrong.
 */

// The layouts import the app's stylesheets; nothing here renders them.
vi.mock('@efolusi/meridian/base.css', () => ({}))
vi.mock('@/app/globals.css', () => ({}))
vi.mock('next/navigation', () => ({ usePathname: () => '/zz' }))
vi.mock('@/components/BrandMark', () => ({ BrandMark: () => null }))

const { default: EnglishLayout, metadata: enMetadata } = await import('../en/layout')
const { default: IndonesianLayout, metadata: idMetadata } = await import('../id/layout')
const { default: GlobalNotFound } = await import('../global-not-found')
const { default: GlobalError } = await import('../global-error')

function langOf(markup: string): string | undefined {
  return /<html[^>]*\slang="([^"]*)"/.exec(markup)?.[1]
}

describe('root layouts', () => {
  it('declare Indonesian for the Indonesian site', () => {
    expect(langOf(renderToStaticMarkup(<IndonesianLayout>{null}</IndonesianLayout>))).toBe('id')
  })

  it('declare English for the English site', () => {
    expect(langOf(renderToStaticMarkup(<EnglishLayout>{null}</EnglishLayout>))).toBe('en')
  })

  it('do not need the request: they are plain functions of their language', () => {
    expect(EnglishLayout.length).toBeLessThanOrEqual(1)
    // A server component that read headers would be async and return a promise.
    expect(renderToStaticMarkup(<EnglishLayout>{null}</EnglishLayout>)).toContain('<body>')
  })

  it('carry the theme script before first paint, with no nonce to mint', () => {
    const html = renderToStaticMarkup(<EnglishLayout>{null}</EnglishLayout>)
    expect(html).toContain("<head><script>document.documentElement.classList.add('js','m-enter');(function(){")
    // The choice the header's theme button stores, under the names every Efolusi site shares.
    expect(html).toContain("localStorage.getItem('efolusi-theme')")
    expect(html).toContain('efolusi_theme=(dark|light)')
    expect(html).not.toContain('nonce')
  })

  it('turn off the page fade the Meridian stylesheet adds to every change of page', () => {
    // Meridian's base sheet has `@view-transition { navigation: auto }`; the site never faded.
    for (const html of [
      renderToStaticMarkup(<EnglishLayout>{null}</EnglishLayout>),
      renderToStaticMarkup(<IndonesianLayout>{null}</IndonesianLayout>),
      renderToStaticMarkup(<GlobalNotFound />),
    ]) {
      expect(html).toMatch(/<html[^>]*\sdata-page-transition="off"/)
    }
  })

  it('set the pill shape of Meridian on every document, the error page too', () => {
    for (const html of [
      renderToStaticMarkup(<EnglishLayout>{null}</EnglishLayout>),
      renderToStaticMarkup(<IndonesianLayout>{null}</IndonesianLayout>),
      renderToStaticMarkup(<GlobalNotFound />),
      renderToStaticMarkup(<GlobalError error={new Error('x')} reset={() => {}} />),
    ]) {
      expect(html).toMatch(/<html[^>]*\sdata-shape="pill"/)
    }
  })

  it('keep the base address and the title suffix of each language', () => {
    for (const metadata of [enMetadata, idMetadata]) {
      expect(String(metadata.metadataBase)).toBe('https://trady.efolusi.com/')
      expect(metadata.title).toEqual({ default: 'Trady', template: '%s · Trady' })
    }
  })

  it('give the 404 a whole English document of its own, with no index', () => {
    const html = renderToStaticMarkup(<GlobalNotFound />)
    expect(langOf(html)).toBe('en')
    expect(html).toContain('<main id="main"')
    expect(html).toContain('This page does not exist.')
    expect(html).toContain('lang="id"')
    expect(html).toContain('Halaman ini tidak ada.')
  })
})
