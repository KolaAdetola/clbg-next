import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url))
export default defineConfig({
  resolve: { alias: { '@': at('./src'), 'server-only': at('./tests/support/empty.mjs') } },
  test: { include: ['tests/**/*.test.ts'], globalSetup: ['tests/support/snapshot.mjs'], setupFiles: ['tests/support/setup.ts'], maxWorkers: 4, testTimeout: 15000 },
})
