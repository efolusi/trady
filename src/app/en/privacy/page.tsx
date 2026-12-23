import { LegalPage } from '@/components/site/LegalPage'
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
  return <LegalPage doc={doc} locale="en" path="/privacy" />
}
