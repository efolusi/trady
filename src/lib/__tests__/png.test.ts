import { deflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'

import { readPng } from './chrome'

/**
 * The PNG reader the browser tests sample screenshot pixels with: a hand-built 3 × 3 picture whose rows use the sub,
 * up, average and Paeth filters comes back as the literal pixels it was built from.
 */
const PIXELS = [
  [10, 20, 30], [40, 50, 60], [70, 80, 90],
  [1, 2, 3], [200, 100, 50], [9, 9, 9],
  [255, 0, 128], [3, 4, 5], [60, 61, 62],
]
const SIZE = 3

function png(filters: readonly number[], channels: 3 | 4): Buffer {
  const at = (x: number, y: number, k: number) => (x < 0 || y < 0 ? 0 : k === 3 ? 255 : (PIXELS[y * SIZE + x]?.[k] ?? 0))
  const rows = filters.flatMap((f, y) => {
    const row = [f]
    for (let x = 0; x < SIZE; x++)
      for (let k = 0; k < channels; k++) {
        const [a, b, c] = [at(x - 1, y, k), at(x, y - 1, k), at(x - 1, y - 1, k)]
        const p = a + b - c
        const paeth = Math.abs(p - a) <= Math.abs(p - b) && Math.abs(p - a) <= Math.abs(p - c) ? a : Math.abs(p - b) <= Math.abs(p - c) ? b : c
        row.push((at(x, y, k) - ([0, a, b, (a + b) >> 1, paeth][f] ?? 0) + 256) & 255)
      }
    return row
  })
  const chunk = (type: string, body: Buffer) => {
    const out = Buffer.alloc(12 + body.length)
    out.writeUInt32BE(body.length, 0)
    out.write(type, 4, 'latin1')
    body.copy(out, 8)
    return out
  }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(SIZE, 0)
  head.writeUInt32BE(SIZE, 4)
  head[8] = 8
  head[9] = channels === 4 ? 6 : 2
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(Buffer.from(rows))), chunk('IEND', Buffer.alloc(0))])
}

describe('readPng', () => {
  it.each([
    [[1, 2, 3], 3],
    [[4, 0, 2], 3],
    [[3, 4, 1], 4],
  ] as const)('reads rows filtered %j with %i channels', (filters, channels) => {
    const out = readPng(png(filters, channels))
    expect([out.width, out.height, out.channels]).toEqual([SIZE, SIZE, channels])
    const rgb = [...Array(SIZE * SIZE).keys()].map((i) => [...out.data.subarray(i * channels, i * channels + 3)])
    expect(rgb).toEqual(PIXELS)
  })
})
