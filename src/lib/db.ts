import 'server-only'
import { neon } from '@neondatabase/serverless'
import fs from 'node:fs'
import path from 'node:path'
import type { Opportunity, OppInput } from './types'

export const hasDb = !!process.env.DATABASE_URL
const sql = hasDb ? neon(process.env.DATABASE_URL!) : (null as any)

const norm = (r: any): Opportunity => ({
  ...r,
  deadline: new Date(r.deadline).toISOString(),
  created_at: new Date(r.created_at).toISOString(),
  sectors: r.sectors || [],
  stages: r.stages || [],
})

/* ---------- DEMO MODE: local JSON file, for trying things out without Neon ---------- */
const FILE = path.join(process.cwd(), '.data', 'demo.json')
const day = 864e5
function seed(): Opportunity[] {
  const now = Date.now()
  const mk = (id: string, title: string, type: string, organiser: string, offer: string, eligibility: string, description: string, link: string, d: number, sectors: string[], stages: string[], created: number): Opportunity => ({
    id, title, type, organiser, offer, eligibility, description, external_url: link, deadline: new Date(now + d * day).toISOString(),
    sectors, stages, status: 'published', created_at: new Date(now - created * day).toISOString(),
  })
  return [
    mk('demo-1', 'Nile Founders Pitch Challenge', 'Competition', 'CLBG x Nile University', 'N500,000 seed grant + 3 months mentorship', 'Nile University students with a startup or idea', 'A pitch competition for student startups building solutions for real Nigerian problems. Top teams pitch live to a panel of founders and investors.', 'https://forms.gle/example1', 9, ['AgriTech', 'EdTech', 'FinTech'], ['Idea', 'Prototype'], 3),
    mk('demo-2', 'Campus Startup Accelerator, Cohort 2', 'Accelerator', 'Partner accelerator', 'Mentorship, cloud credits and demo day access', 'Teams of 2 to 5 with a working prototype', 'Eight weeks of structured support for early stage student startups.', 'https://forms.gle/example2', 2, ['Climate', 'HealthTech'], ['Prototype', 'Launched'], 6),
    mk('demo-3', 'Youth Innovation Grant', 'Grant', 'Partner foundation', 'Up to N1,000,000', 'Student-led startups in Nigeria', 'A grant for student-led ventures with early traction.', 'https://forms.gle/example3', 21, [], [], 1),
    mk('demo-4', 'AI for Agriculture Hackathon', 'Competition', 'CLBG', 'N300,000 prize pool', 'All Nile students', 'A weekend build sprint on AI tools for smallholder farmers.', 'https://forms.gle/example4', -4, ['AgriTech'], [], 20),
  ]
}
function readDemo(): Opportunity[] {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')) } catch { const s = seed(); writeDemo(s); return s }
}
function writeDemo(list: Opportunity[]) { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(list, null, 2)) }
const uid = () => 'id-' + Math.random().toString(36).slice(2, 10)

/* ---------- API used by pages and server actions ---------- */
export async function listOpportunities(admin = false): Promise<Opportunity[]> {
  if (!hasDb) return readDemo().filter((o) => admin || o.status !== 'draft').sort((a, b) => +new Date(a.deadline) - +new Date(b.deadline))
  const rows = admin
    ? await sql`select * from opportunities order by deadline asc`
    : await sql`select * from opportunities where status in ('published','closed') order by deadline asc`
  return rows.map(norm)
}

export async function getOpportunity(id: string): Promise<Opportunity | null> {
  if (!hasDb) return readDemo().find((o) => o.id === id) || null
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null
  const rows = await sql`select * from opportunities where id = ${id}`
  return rows[0] ? norm(rows[0]) : null
}

export async function saveOpportunity(o: OppInput): Promise<void> {
  if (!hasDb) {
    const list = readDemo()
    if (o.id) writeDemo(list.map((x) => (x.id === o.id ? { ...x, ...o } as Opportunity : x)))
    else writeDemo([...list, { ...(o as any), id: uid(), created_at: new Date().toISOString(), sectors: o.sectors || [], stages: o.stages || [], status: o.status || 'draft', type: o.type || 'Competition' }])
    return
  }
  const v = { type: 'Competition', status: 'draft', sectors: [], stages: [], ...o }
  if (o.id) {
    await sql`update opportunities set title=${v.title}, type=${v.type}, organiser=${v.organiser ?? null}, description=${v.description ?? null},
      offer=${v.offer ?? null}, eligibility=${v.eligibility ?? null}, deadline=${v.deadline}, external_url=${v.external_url ?? null},
      sectors=${v.sectors}, stages=${v.stages}, status=${v.status} where id=${o.id}`
  } else {
    await sql`insert into opportunities (title,type,organiser,description,offer,eligibility,deadline,external_url,sectors,stages,status)
      values (${v.title},${v.type},${v.organiser ?? null},${v.description ?? null},${v.offer ?? null},${v.eligibility ?? null},${v.deadline},${v.external_url ?? null},${v.sectors},${v.stages},${v.status})`
  }
}

export async function setStatus(id: string, status: string): Promise<void> {
  if (!hasDb) return writeDemo(readDemo().map((o) => (o.id === id ? { ...o, status } as Opportunity : o)))
  await sql`update opportunities set status=${status} where id=${id}`
}

export async function deleteOpportunity(id: string): Promise<void> {
  if (!hasDb) return writeDemo(readDemo().filter((o) => o.id !== id))
  await sql`delete from opportunities where id=${id}`
}

export async function getAdminByEmail(email: string): Promise<{ email: string; password_hash: string } | null> {
  if (!hasDb) return null
  const rows = await sql`select email, password_hash from admins where email = ${email.toLowerCase()}`
  return (rows[0] as any) || null
}

export async function resetDemo() { if (!hasDb) writeDemo(seed()) }
