import { LegalDocument } from '@/components/marketing/LegalDocument'
import { dictionaries } from '@/lib/i18n'
import { pageMetadata } from '@/lib/metadata'

const t = dictionaries.id

/** The text describes a hosted service that is not available; the description says so. */
export const metadata = pageMetadata({
  locale: 'id',
  path: '/terms',
  title: t.legal.terms.metaTitle,
  description: t.legal.retiredShort,
  type: 'article',
})

export default function IndonesianTermsPage() {
  return <LegalDocument doc={t.legal.terms} locale="id" />
}
