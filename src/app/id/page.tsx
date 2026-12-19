import { LandingPage } from '@/components/marketing/LandingPage'
import { dictionaries } from '@/lib/i18n'
import { pageMetadata } from '@/lib/metadata'

const t = dictionaries.id

export const metadata = pageMetadata({
  locale: 'id',
  path: '',
  title: t.meta.title,
  description: t.meta.description,
  absoluteTitle: true,
})

export default function IndonesianLandingPage() {
  return <LandingPage t={t} locale="id" />
}
