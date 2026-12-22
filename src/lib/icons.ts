/**
 * The Meridian glyph beside each thing the page names, by its place in the dictionary.
 *
 * The names are Meridian icon names (node_modules/@efolusi/meridian/icons/_svg.js), not copy, so
 * they live here and not in lib/i18n.ts: both languages share them. The shapes match the
 * dictionary's, which a test holds (src/components/marketing/__tests__/landing-text.test.tsx).
 */

/** One glyph per capability, per group of `makes.groups`, in order. */
export const CAPABILITY_ICONS: readonly (readonly string[])[] = [
  ['sparkles', 'pencil', 'message-square'],
  ['video', 'mic', 'smartphone', 'play', 'volume-2'],
  ['bot', 'package'],
]

/** One glyph per item of `paid.items`, in order. */
export const PAID_ICONS: readonly string[] = ['laptop', 'sliders-horizontal', 'server', 'refresh-cw']
