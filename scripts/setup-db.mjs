import { readFileSync } from 'node:fs'
import { neon } from '@neondatabase/serverless'
if (!process.env.DATABASE_URL) { console.error('Set DATABASE_URL in .env.local first.'); process.exit(1) }
const sql = neon(process.env.DATABASE_URL)
const statements = readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8').split(/;\s*\n/).map((s) => s.trim()).filter(Boolean)
// driver 0.10.x runs a plain string as sql(text); 1.x renamed that to sql.query(text)
for (const s of statements) await (sql.query ? sql.query(s) : sql(s))
console.log('Database ready.')
