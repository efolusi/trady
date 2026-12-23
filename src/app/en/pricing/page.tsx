import { PricingPage } from '@/components/site/PricingPage'
import { dictionaries } from '@/lib/i18n'
import { pageMetadata } from '@/lib/metadata'

const meta = dictionaries.en.meta['/pricing']

export const metadata = pageMetadata({
  locale: 'en',
  path: '/pricing',
  title: meta.title,
  description: meta.description,
})

export default function EnglishPricingPage() {
  return <PricingPage locale="en" />
}
