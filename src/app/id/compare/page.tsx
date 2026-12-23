import { ComparePage } from '@/components/site/ComparePage'
import { dictionaries } from '@/lib/i18n'
import { pageMetadata } from '@/lib/metadata'

const meta = dictionaries.id.meta['/compare']

export const metadata = pageMetadata({
  locale: 'id',
  path: '/compare',
  title: meta.title,
  description: meta.description,
})

export default function IndonesianComparePage() {
  return <ComparePage locale="id" />
}
