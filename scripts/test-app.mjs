// npm run test:app: the site on http://localhost:3100 with a throwaway database in memory.
// It never reads DATABASE_URL from .env.local, and tests/support/guard.mjs refuses every real Neon host.
import http from 'node:http'
import { spawn } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import bcrypt from 'bcryptjs'
import { generateVAPIDKeys } from 'web-push'
import { startLocalNeon } from '../tests/support/neon-local.mjs'
import { TEST_URL } from '../tests/support/guard.mjs'

const DB_PORT = 54329, PORT = 3100
const db = await startLocalNeon()
const run = async (query, params = []) => {
  const r = await db.handle(JSON.stringify({ query, params }))
  if (r.status !== 200) throw new Error(r.body)
}

const day = 864e5, at = (d) => new Date(Date.now() + d * day).toISOString()
const listings = [
  // title, type, organiser, offer, days left, status, audience, days since published, sector (one long name, to test the filters)
  ['Open Grant for Student Founders', 'Grant', 'Partner foundation', 'Up to N1,000,000', 9, 'published', 'startup', 6, 'Climate and renewable energy'],
  ['Backend Developer Internship', 'Internship', 'Partner fintech company', 'N150,000 a month', 12, 'published', 'developer', 5, 'Financial services'],
  ['Campus Pitch Night', 'Competition', 'Collective Labs', 'N400,000 prize', 1.5, 'published', 'both', 4],
  ['Seed Accelerator, Cohort 3', 'Accelerator', 'Partner accelerator', 'Mentorship and cloud credits', 20, 'published', 'startup', 3, 'AgriTech'],
  ['Open Source Weekend', 'Event', 'Collective Labs', 'Two days of building with mentors', 5, 'published', 'developer', 2],
  ['Founder Office Hours', 'Other', 'Collective Labs', 'Free 30-minute sessions', 30, 'published', 'both', 1],
  ['Closed Early Grant', 'Grant', 'Partner foundation', 'N200,000', 15, 'closed', 'both', 10],
  ['Past Hackathon', 'Competition', 'Collective Labs', 'N300,000 prize pool', -3, 'published', 'both', 20],
  ['Draft Grant', 'Grant', 'Partner foundation', 'N100,000', 25, 'draft', 'both', null],
  ['Draft Hackathon for Developers', 'Competition', 'Collective Labs', 'N250,000 prize pool', 18, 'draft', 'developer', null],
  ['Draft Pitch Training for Startups with a Rather Long Name', 'Event', 'Partner accelerator', 'Two evenings with investors', 14, 'draft', 'startup', null],
]
for (const [i, [title, type, organiser, offer, left, status, audience, age, sector]] of listings.entries()) {
  await run(`insert into opportunities (title, type, organiser, offer, eligibility, description, deadline, external_url, status, audience, created_at, published_at, sectors)
    values ($1,$2,$3,$4,'Any Nile University student','A sample listing for testing.',$5,$6,$7,$8,$9,$10,array_remove(array[$11::text], null))`,
  [title, type, organiser, offer, at(left), `https://forms.gle/open${i + 1}`, status, audience, at(-(age ?? 1)), age == null ? null : at(-age), sector ?? null])
}
await run('insert into admins (email, password_hash) values ($1, $2)', ['exec@test.local', bcrypt.hashSync('test-password-1', 4)])
// An account from before the startup or developer question
await run(`insert into students (name, email, whatsapp, password_hash, consent_at) values ('Old Account', 'old@test.local', '2348031234567', $1, now())`, [bcrypt.hashSync('test-password-1', 4)])
// An account from before level, faculty and department were asked, which had opened one application
await run(`insert into students (name, email, whatsapp, password_hash, consent_at, kind, tracking_consent_at) values ('Existing Account', 'existing@test.local', '2348031234568', $1, now(), 'developer', now())`, [bcrypt.hashSync('test-password-1', 4)])
await run(`insert into apply_clicks (student_id, opportunity_id) select s.id, o.id from students s, opportunities o where s.email = 'existing@test.local' and o.title = 'Campus Pitch Night'`)

http.createServer(async (req, res) => {
  let body = ''
  for await (const c of req) body += c
  const r = await db.handle(body)
  if (r.status !== 200) console.error('SQL error:', r.body)
  res.writeHead(r.status, { 'content-type': 'application/json' }).end(r.body)
}).listen(DB_PORT, '127.0.0.1')

console.log(`Test site: http://localhost:${PORT}\nAdmin: exec@test.local, existing accounts: old@test.local and existing@test.local, password for all: test-password-1\nEverything is forgotten when you stop it (Ctrl+C).`)
const guard = pathToFileURL(fileURLToPath(new URL('../tests/support/guard.mjs', import.meta.url))).href
// Phone notifications work here too, on http://localhost, with keys made up each time
const vapid = generateVAPIDKeys()
const next = spawn(process.execPath, [fileURLToPath(new URL('../node_modules/next/dist/bin/next', import.meta.url)), 'dev', '-p', String(PORT)], {
  stdio: 'inherit',
  // values set here win over .env.local
  env: { ...process.env, DATABASE_URL: TEST_URL, AUTH_SECRET: 'test-only-secret-test-only-secret-0123', NEXT_PUBLIC_SITE_URL: `http://localhost:${PORT}`,
    VAPID_PUBLIC_KEY: vapid.publicKey, VAPID_PRIVATE_KEY: vapid.privateKey, CRON_SECRET: 'test-only-cron-secret', TEST_DB_PORT: String(DB_PORT), NODE_OPTIONS: `--import ${guard}` },
})
next.on('exit', (code) => process.exit(code ?? 0))
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => next.kill())
