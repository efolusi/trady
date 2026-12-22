import { LegalDocument } from '@/components/marketing/LegalDocument'
import { LEGAL } from '@/lib/legal'
import { pageMetadata } from '@/lib/metadata'

const doc = LEGAL.en.terms

export const metadata = pageMetadata({
  locale: 'en',
  path: '/terms',
  title: doc.meta.title,
  description: doc.meta.description,
  type: 'article',
})

export default function EnglishTermsPage() {
  return <LegalDocument doc={doc} locale="en" path="/terms" />
}
