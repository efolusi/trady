import { LegalPage } from '@/components/site/LegalPage'
import { LEGAL } from '@/lib/legal'
import { pageMetadata } from '@/lib/metadata'

const doc = LEGAL.id.privacy

export const metadata = pageMetadata({
  locale: 'id',
  path: '/privacy',
  title: doc.meta.title,
  description: doc.meta.description,
  type: 'article',
})

export default function IndonesianPrivacyPage() {
  return <LegalPage doc={doc} locale="id" path="/privacy" />
}
