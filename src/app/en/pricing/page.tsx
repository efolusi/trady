import { PricingPage } from '@/components/marketing/PricingPage'
import { dictionaries } from '@/lib/i18n'
import { pageMetadata } from '@/lib/metadata'

const t = dictionaries.en

export const metadata = pageMetadata({
  locale: 'en',
  path: '/pricing',
  title: t.pricing.meta.title,
  description: t.pricing.meta.description,
})

export default function EnglishPricingPage() {
  return <PricingPage t={t} locale="en" />
}
