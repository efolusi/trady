import { PricingPage } from '@/components/marketing/PricingPage'
import { dictionaries } from '@/lib/i18n'
import { pageMetadata } from '@/lib/metadata'

const t = dictionaries.id

export const metadata = pageMetadata({
  locale: 'id',
  path: '/pricing',
  title: t.pricing.meta.title,
  description: t.pricing.meta.description,
})

export default function IndonesianPricingPage() {
  return <PricingPage t={t} locale="id" />
}
