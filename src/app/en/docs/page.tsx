import { DocsPage } from '@/components/site/DocsPage'
import { dictionaries } from '@/lib/i18n'
import { pageMetadata } from '@/lib/metadata'

const meta = dictionaries.en.meta['/docs']

export const metadata = pageMetadata({
  locale: 'en',
  path: '/docs',
  title: meta.title,
  description: meta.description,
})

export default function EnglishDocsPage() {
  return <DocsPage locale="en" />
}
