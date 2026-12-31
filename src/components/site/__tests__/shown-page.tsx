import { useEffect } from 'react'
import { ComparePage } from '../ComparePage'
import { DocsPage } from '../DocsPage'
import { DownloadPage } from '../DownloadPage'
import { HomePage } from '../HomePage'
import { LegalPage } from '../LegalPage'
import { PricingPage } from '../PricingPage'
import type { Locale, SitePath } from '@/lib/i18n'
import { LEGAL } from '@/lib/legal'

/** Marks <html> once React has taken the page over, so a test acts on working controls only. */
function Ready() {
  useEffect(() => {
    document.documentElement.dataset.ready = ''
  }, [])
  return null
}

function page(locale: Locale, path: SitePath) {
  switch (path) {
    case '':
      return <HomePage locale={locale} />
    case '/pricing':
      return <PricingPage locale={locale} />
    case '/compare':
      return <ComparePage locale={locale} />
    case '/docs':
      return <DocsPage locale={locale} />
    case '/download':
      return <DownloadPage locale={locale} />
    case '/privacy':
      return <LegalPage doc={LEGAL[locale].privacy} locale={locale} path={path} />
    case '/terms':
      return <LegalPage doc={LEGAL[locale].terms} locale={locale} path={path} />
  }
}

/** A page of the site as the browser tests render it, on both sides: the markup here, the hydration in Chrome. */
export function ShownPage({ locale, path }: { locale: Locale; path: SitePath }) {
  return (
    <>
      {page(locale, path)}
      <Ready />
    </>
  )
}
