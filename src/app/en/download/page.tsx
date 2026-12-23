import { DownloadPage } from '@/components/site/DownloadPage'
import { dictionaries } from '@/lib/i18n'
import { pageMetadata } from '@/lib/metadata'

const meta = dictionaries.en.meta['/download']

export const metadata = pageMetadata({
  locale: 'en',
  path: '/download',
  title: meta.title,
  description: meta.description,
})

export default function EnglishDownloadPage() {
  return <DownloadPage locale="en" />
}
