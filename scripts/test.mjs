// npm test. On Windows, VS Code can open this folder as "c:\" while Node resolves packages as "C:\".
// Vitest then loads twice and finds no tests, so start it from the folder's real path.
import { spawnSync } from 'node:child_process'
import { realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const cwd = realpathSync.native(fileURLToPath(new URL('..', import.meta.url)))
const r = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', ...process.argv.slice(2)], { cwd, stdio: 'inherit' })
process.exit(r.status ?? 1)
