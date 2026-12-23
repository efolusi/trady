import { HomePage } from '@/components/site/HomePage'
import { dictionaries } from '@/lib/i18n'
import { pageMetadata } from '@/lib/metadata'

const meta = dictionaries.id.meta['']

export const metadata = pageMetadata({
  locale: 'id',
  path: '',
  title: meta.title,
  description: meta.description,
  absoluteTitle: true,
})

export default function IndonesianLandingPage() {
  return <HomePage locale="id" />
}
