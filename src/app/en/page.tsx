import { LandingPage } from '@/components/marketing/LandingPage'
import { dictionaries } from '@/lib/i18n'
import { pageMetadata } from '@/lib/metadata'

const t = dictionaries.en

export const metadata = pageMetadata({
  locale: 'en',
  path: '',
  title: t.meta.title,
  description: t.meta.description,
  absoluteTitle: true,
})

export default function EnglishLandingPage() {
  return <LandingPage t={t} locale="en" />
}
