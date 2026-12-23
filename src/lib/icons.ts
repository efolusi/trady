/**
 * The Meridian glyph beside each thing the page names, by its place in the dictionary.
 *
 * Glyphs, each imported by itself, so the page carries only these icons. They are not copy, so
 * they live here and not in lib/i18n.ts: both languages share them. The shapes match the
 * dictionary's, which a test holds (src/components/marketing/__tests__/landing-text.test.tsx).
 */
import type { IconGlyph } from '@efolusi/meridian/icons/Icon.js'
import { botGlyph } from '@efolusi/meridian/icons/bot.js'
import { laptopGlyph } from '@efolusi/meridian/icons/laptop.js'
import { messageSquareGlyph } from '@efolusi/meridian/icons/message-square.js'
import { micGlyph } from '@efolusi/meridian/icons/mic.js'
import { packageGlyph } from '@efolusi/meridian/icons/package.js'
import { pencilGlyph } from '@efolusi/meridian/icons/pencil.js'
import { playGlyph } from '@efolusi/meridian/icons/play.js'
import { refreshCwGlyph } from '@efolusi/meridian/icons/refresh-cw.js'
import { serverGlyph } from '@efolusi/meridian/icons/server.js'
import { slidersHorizontalGlyph } from '@efolusi/meridian/icons/sliders-horizontal.js'
import { smartphoneGlyph } from '@efolusi/meridian/icons/smartphone.js'
import { sparklesGlyph } from '@efolusi/meridian/icons/sparkles.js'
import { videoGlyph } from '@efolusi/meridian/icons/video.js'
import { volume2Glyph } from '@efolusi/meridian/icons/volume-2.js'

/** One glyph per capability, per group of `makes.groups`, in order. */
export const CAPABILITY_ICONS: readonly (readonly IconGlyph[])[] = [
  [sparklesGlyph, pencilGlyph, messageSquareGlyph],
  [videoGlyph, micGlyph, smartphoneGlyph, playGlyph, volume2Glyph],
  [botGlyph, packageGlyph],
]

/** One glyph per item of `paid.items`, in order. */
export const PAID_ICONS: readonly IconGlyph[] = [laptopGlyph, slidersHorizontalGlyph, serverGlyph, refreshCwGlyph]
