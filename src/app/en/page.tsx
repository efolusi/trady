import { HomePage } from '@/components/site/HomePage'
import { dictionaries } from '@/lib/i18n'
import { pageMetadata } from '@/lib/metadata'

const meta = dictionaries.en.meta['']

export const metadata = pageMetadata({
  locale: 'en',
  path: '',
  title: meta.title,
  description: meta.description,
  absoluteTitle: true,
})

export default function EnglishLandingPage() {
  return <HomePage locale="en" />
}
