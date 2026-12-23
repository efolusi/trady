import { PricingPage } from '@/components/site/PricingPage'
import { dictionaries } from '@/lib/i18n'
import { pageMetadata } from '@/lib/metadata'

const meta = dictionaries.id.meta['/pricing']

export const metadata = pageMetadata({
  locale: 'id',
  path: '/pricing',
  title: meta.title,
  description: meta.description,
})

export default function IndonesianPricingPage() {
  return <PricingPage locale="id" />
}
