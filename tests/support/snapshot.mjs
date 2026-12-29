// Runs once before all tests: builds the database from db/schema.sql and saves it, so each test file starts from a copy.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { startLocalNeon } from './neon-local.mjs'

export default async function setup(project) {
  const dir = mkdtempSync(join(tmpdir(), 'clbg-test-')), file = join(dir, 'db.tar')
  const db = await startLocalNeon()
  writeFileSync(file, await db.takeSnapshot())
  await db.close()
  project.provide('snapshot', file)
  return () => rmSync(dir, { recursive: true, force: true })
}
