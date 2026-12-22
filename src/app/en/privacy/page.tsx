import { LegalDocument } from '@/components/marketing/LegalDocument'
import { LEGAL } from '@/lib/legal'
import { pageMetadata } from '@/lib/metadata'

const doc = LEGAL.en.privacy

export const metadata = pageMetadata({
  locale: 'en',
  path: '/privacy',
  title: doc.meta.title,
  description: doc.meta.description,
  type: 'article',
})

export default function EnglishPrivacyPage() {
  return <LegalDocument doc={doc} locale="en" path="/privacy" />
}
