import { DownloadPage } from '@/components/site/DownloadPage'
import { dictionaries } from '@/lib/i18n'
import { pageMetadata } from '@/lib/metadata'

const meta = dictionaries.id.meta['/download']

export const metadata = pageMetadata({
  locale: 'id',
  path: '/download',
  title: meta.title,
  description: meta.description,
})

export default function IndonesianDownloadPage() {
  return <DownloadPage locale="id" />
}
