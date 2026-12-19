import { cardResponse } from '@/lib/og-card'

/** The Indonesian social card. Static: rendered once at build time. */
export const dynamic = 'force-static'

export function GET() {
  return cardResponse('id')
}
