import { LegalDocument } from '@/components/marketing/LegalDocument'
import { LEGAL } from '@/lib/legal'
import { pageMetadata } from '@/lib/metadata'

const doc = LEGAL.id.terms

export const metadata = pageMetadata({
  locale: 'id',
  path: '/terms',
  title: doc.meta.title,
  description: doc.meta.description,
  type: 'article',
})

export default function IndonesianTermsPage() {
  return <LegalDocument doc={doc} locale="id" path="/terms" />
}
