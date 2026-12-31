import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

/**
 * The checks that read the built site in the system's Chrome (src/__tests__/browser/). They need `pnpm build` first
 * and start the built site themselves, so they are apart from `pnpm test`; CI runs them after its build.
 */
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    include: ['src/__tests__/browser/**/*.e2e.ts'],
    testTimeout: 60_000,
    hookTimeout: 90_000,
    // How many of the concurrent page checks run at once: a hosted runner has four cores.
    maxConcurrency: 4,
  },
})
