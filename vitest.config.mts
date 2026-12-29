import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url))
export default defineConfig({
  // tsconfig keeps JSX for Next.js to compile; tests that load a page compile it here
  oxc: { jsx: { runtime: 'automatic' } },
  resolve: { alias: { '@': at('./src'), 'server-only': at('./tests/support/empty.mjs') } },
  test: { include: ['tests/**/*.test.ts'], globalSetup: ['tests/support/snapshot.mjs'], setupFiles: ['tests/support/setup.ts'], maxWorkers: 4, testTimeout: 15000 },
})
