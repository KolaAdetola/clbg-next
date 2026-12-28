// A real Postgres that runs in memory (PGlite), answering in the HTTP format the Neon driver expects.
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'

const schemaFile = new URL('../../db/schema.sql', import.meta.url)
/** The same splitting as scripts/setup-db.mjs. */
export const schemaStatements = () => readFileSync(schemaFile, 'utf8').split(/;\s*\n/).map((s) => s.trim()).filter(Boolean)

export async function startLocalNeon() {
  const db = await PGlite.create({ extensions: { pgcrypto } })
  // Neon sends and receives every value as text; the driver does the type conversion
  const asText = new Proxy({}, { get: () => (v) => (typeof v === 'string' ? v : String(v)), has: () => true })
  for (const k of Object.keys(db.parsers)) db.parsers[k] = (v) => v
  for (const k of Object.keys(db.serializers)) db.serializers[k] = (v) => String(v)
  const run = async (on, { query, params = [] }) => {
    const r = await on.query(query, params, { rowMode: 'array', parsers: asText, serializers: asText })
    return { command: '', rowCount: r.affectedRows ?? r.rows.length, rowAsArray: true, fields: r.fields.map((f) => ({ name: f.name, dataTypeID: f.dataTypeID })), rows: r.rows }
  }
  const loadSchema = async () => { for (const s of schemaStatements()) await db.query(s) }
  await loadSchema()
  return {
    loadSchema,
    /** Answers one driver request: { status, body }. Several queries run in one transaction, as on Neon. */
    async handle(text) {
      try {
        const { queries, ...one } = JSON.parse(text)
        const body = queries
          ? await db.transaction(async (tx) => { const results = []; for (const x of queries) results.push(await run(tx, x)); return { results } })
          : await run(db, one)
        return { status: 200, body: JSON.stringify(body) }
      } catch (e) {
        return { status: 400, body: JSON.stringify({ message: e.message, code: e.code }) }
      }
    },
  }
}
