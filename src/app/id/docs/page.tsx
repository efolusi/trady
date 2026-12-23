import { DocsPage } from '@/components/site/DocsPage'
import { dictionaries } from '@/lib/i18n'
import { pageMetadata } from '@/lib/metadata'

const meta = dictionaries.id.meta['/docs']

export const metadata = pageMetadata({
  locale: 'id',
  path: '/docs',
  title: meta.title,
  description: meta.description,
})

export default function IndonesianDocsPage() {
  return <DocsPage locale="id" />
}
