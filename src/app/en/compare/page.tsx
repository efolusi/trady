import { ComparePage } from '@/components/site/ComparePage'
import { dictionaries } from '@/lib/i18n'
import { pageMetadata } from '@/lib/metadata'

const meta = dictionaries.en.meta['/compare']

export const metadata = pageMetadata({
  locale: 'en',
  path: '/compare',
  title: meta.title,
  description: meta.description,
})

export default function EnglishComparePage() {
  return <ComparePage locale="en" />
}
