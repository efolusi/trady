import type { Metadata } from 'next'
import { RootDocument } from '@/components/RootDocument'
import { siteMetadata, viewport as siteViewport } from '@/lib/metadata'

/**
 * The root layout of the Indonesian site. Each language has its own, so `<html lang>`
 * is fixed by the folder and every page below it can be prerendered.
 */
export const metadata: Metadata = siteMetadata('id')
export const viewport = siteViewport

export default function IndonesianLayout({ children }: { children: React.ReactNode }) {
  return <RootDocument locale="id">{children}</RootDocument>
}
