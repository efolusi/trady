'use client'

import { ErrorScreen } from '@/components/ErrorScreen'

/**
 * The boundary Next renders when a page of the Indonesian site throws. The layout
 * stays in place; only the page is swapped for this. Each language has its own,
 * because there is no layout above the two root layouts to hold a shared one.
 */
export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}): React.JSX.Element {
  return <ErrorScreen digest={error.digest} onRetry={reset} />
}
