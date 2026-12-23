import { CARDS, cardResponse } from '@/lib/og-card'

/**
 * The share picture of every page, one per page and language (`/og/en.png`, `/og/id-pricing.png`, ...). Static: each
 * is rendered once at build time, and an address that names no page answers 404.
 */
export const dynamic = 'force-static'
export const dynamicParams = false

export function generateStaticParams() {
  return CARDS.map(({ file }) => ({ card: file }))
}

export async function GET(_request: Request, { params }: { params: Promise<{ card: string }> }) {
  const { card } = await params
  const found = CARDS.find(({ file }) => file === card)
  if (!found) return new Response('Not found', { status: 404 })
  return cardResponse(found.locale, found.path)
}
