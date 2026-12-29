import 'server-only'
import { neon } from '@neondatabase/serverless'
import fs from 'node:fs'
import path from 'node:path'
import type { Opportunity, OppInput } from './types'
import { TZ, endOfDayISO } from './util'

export const hasDb = !!process.env.DATABASE_URL
export const sql = hasDb ? neon(process.env.DATABASE_URL!) : (null as any)

const norm = (r: any): Opportunity => ({
  ...r,
  deadline: new Date(r.deadline).toISOString(),
  created_at: new Date(r.created_at).toISOString(),
  published_at: r.published_at ? new Date(r.published_at).toISOString() : null,
  audience: r.audience || 'both',
  sectors: r.sectors || [],
  stages: r.stages || [],
})

/* ---------- DEMO MODE: local JSON file, for trying things out without Neon ---------- */
const FILE = path.join(process.cwd(), '.data', 'demo.json')
const day = 864e5
function seed(): Opportunity[] {
  const now = Date.now()
  const mk = (id: string, title: string, type: string, organiser: string, offer: string, eligibility: string, description: string, link: string, d: number, sectors: string[], stages: string[], created: number): Opportunity => ({
    // like real entries, each deadline is 23:59 Lagos time on its day
    id, title, type, organiser, offer, eligibility, description, external_url: link, deadline: endOfDayISO(new Date(now + d * day).toLocaleDateString('en-CA', { timeZone: TZ })),
    sectors, stages, status: 'published', audience: 'both', created_at: new Date(now - created * day).toISOString(), published_at: new Date(now - created * day).toISOString(),
  })
  return [
    mk('demo-1', 'Nile Founders Pitch Challenge', 'Competition', 'Collective Labs x Nile University', 'N500,000 seed grant + 3 months mentorship', 'Nile University students with a startup or idea', 'A pitch competition for student startups building solutions for real Nigerian problems. Top teams pitch live to a panel of founders and investors.', 'https://forms.gle/example1', 9, ['AgriTech', 'EdTech', 'FinTech'], ['Idea', 'Prototype'], 3),
    mk('demo-2', 'Campus Startup Accelerator, Cohort 2', 'Accelerator', 'Partner accelerator', 'Mentorship, cloud credits and demo day access', 'Teams of 2 to 5 with a working prototype', 'Eight weeks of structured support for early stage student startups.', 'https://forms.gle/example2', 2, ['Climate', 'HealthTech'], ['Prototype', 'Launched'], 6),
    mk('demo-3', 'Youth Innovation Grant', 'Grant', 'Partner foundation', 'Up to N1,000,000', 'Student-led startups in Nigeria', 'A grant for student-led ventures with early traction.', 'https://forms.gle/example3', 21, [], [], 1),
    mk('demo-4', 'AI for Agriculture Hackathon', 'Competition', 'Collective Labs', 'N300,000 prize pool', 'All Nile students', 'A weekend build sprint on AI tools for smallholder farmers.', 'https://forms.gle/example4', -4, ['AgriTech'], [], 20),
    // ten more sample listings, so the board and the landing page can be seen with a realistic amount of content
    mk('demo-5', 'Student Climate Venture Fund', 'Funding', 'Regional climate fund', 'Up to N2,500,000 in equity-free funding', 'Student founders with a working prototype', 'Funding for student ventures cutting emissions or helping communities adapt, from clean cooking to flood alerts.', 'https://forms.gle/example5', 1, ['Climate', 'Energy'], ['Prototype', 'Launched'], 4),
    mk('demo-6', 'Product Design Internship, Summer 2027', 'Internship', 'Partner fintech company', 'Paid 12-week placement, N150,000 a month', 'Final-year and penultimate-year students with a portfolio', 'Work with a product team on payments features used by small businesses. Remote-friendly, with two weeks on site in Abuja.', 'https://forms.gle/example6', 12, ['FinTech', 'Design'], [], 2),
    mk('demo-7', 'HealthTech Innovation Challenge', 'Competition', 'Partner hospital network', 'N750,000 first prize and a hospital pilot', 'Teams of up to 4, at least one Nile University student', 'Build something that shortens waiting times, tracks medicines or helps patients follow treatment. Finalists test with real clinic staff.', 'https://forms.gle/example7', 5, ['HealthTech'], ['Prototype', 'Launched'], 5),
    mk('demo-8', 'Founders Weekend: Idea to MVP', 'Event', 'Collective Labs', 'Two days of building with mentors, meals included', 'Any Nile University student, with or without a team', 'Bring an idea on Saturday morning and leave on Sunday evening with a clickable prototype and a 3-minute pitch.', 'https://forms.gle/example8', 3, [], ['Idea'], 1),
    mk('demo-9', 'Early-Stage Incubator, Spring Intake', 'Incubator', 'University innovation office', 'Desk space, legal clinic and N200,000 stipend', 'Student teams still shaping their idea', 'Six months of weekly check-ins, help registering your company and access to the campus maker space.', 'https://forms.gle/example9', 18, ['EdTech', 'AgriTech'], ['Idea', 'Prototype'], 7),
    mk('demo-10', 'Creative Economy Grant', 'Grant', 'Partner arts foundation', 'Grants of N300,000 to N800,000', 'Student-led ventures in media, music, fashion or design', 'For creative businesses ready to make their first products or grow an audience.', 'https://forms.gle/example10', 27, ['Media', 'Creative'], [], 3),
    mk('demo-11', 'Logistics Startup Pitch Night', 'Competition', 'Partner logistics company', 'N400,000 prize and a paid pilot', 'Startups already serving customers', 'Five minutes on stage, five minutes of questions. The winner runs a three-month paid pilot with the partner.', 'https://forms.gle/example11', 9, ['Logistics', 'E-commerce'], ['Launched', 'Making revenue'], 2),
    mk('demo-12', 'Fintech Builders Accelerator', 'Accelerator', 'Partner VC fund', 'USD 25,000 investment and 10 weeks of support', 'Registered startups with paying users', 'A ten-week programme ending in a demo day with investors from Lagos and Nairobi.', 'https://forms.gle/example12', 34, ['FinTech'], ['Launched', 'Making revenue'], 8),
    mk('demo-13', 'Founder Office Hours', 'Other', 'Collective Labs', 'Free 30-minute sessions with working founders', 'Any Nile University student', 'Book a session to talk through your idea, a pitch deck or an application you are writing.', 'https://forms.gle/example13', 45, [], [], 1),
    mk('demo-14', 'AgriTech Seed Grant', 'Grant', 'Partner agricultural foundation', 'Up to N1,500,000', 'Student startups working with farmers', 'Seed funding for tools that help smallholder farmers sell, store or finance their harvest.', 'https://forms.gle/example14', -10, ['AgriTech'], ['Prototype'], 30),
  ]
}
function readDemo(): Opportunity[] {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')).map((o: any) => ({ ...o, audience: o.audience || 'both', published_at: o.published_at || null })) } catch { const s = seed(); writeDemo(s); return s }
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

/*
 * Saving and publishing answer with the ids published for the first time by that very call, so each listing is announced
 * once. The old publish date is read with a lock: of two taps at the same moment, only one finds it empty.
 */
export async function saveOpportunity(o: OppInput): Promise<string | null> {
  if (!hasDb) {
    const list = readDemo()
    if (o.id) writeDemo(list.map((x) => (x.id === o.id ? { ...x, ...o, audience: o.audience || x.audience } as Opportunity : x)))
    else writeDemo([...list, { ...(o as any), id: uid(), created_at: new Date().toISOString(), sectors: o.sectors || [], stages: o.stages || [], status: o.status || 'draft', type: o.type || 'Competition', audience: o.audience || 'both', published_at: null }])
    return null
  }
  const v = { type: 'Competition', status: 'draft', sectors: [], stages: [], ...o }
  if (o.id) {
    const [r] = await sql`with old as (select id, published_at from opportunities where id=${o.id} for update)
      update opportunities o set title=${v.title}, type=${v.type}, organiser=${v.organiser ?? null}, description=${v.description ?? null},
      offer=${v.offer ?? null}, eligibility=${v.eligibility ?? null}, deadline=${v.deadline}, external_url=${v.external_url ?? null},
      sectors=${v.sectors}, stages=${v.stages}, audience=coalesce(${v.audience ?? null}, o.audience), status=${v.status},
      published_at=case when ${v.status}::text = 'published' then coalesce(o.published_at, now()) else o.published_at end
      from old where o.id=old.id returning (old.published_at is null and o.published_at is not null) as first`
    return r?.first ? o.id : null
  } else {
    const [r] = await sql`insert into opportunities (title,type,organiser,description,offer,eligibility,deadline,external_url,sectors,stages,audience,status,published_at)
      values (${v.title},${v.type},${v.organiser ?? null},${v.description ?? null},${v.offer ?? null},${v.eligibility ?? null},${v.deadline},${v.external_url ?? null},${v.sectors},${v.stages},${v.audience ?? 'both'},${v.status},case when ${v.status}::text = 'published' then now() end) returning id, published_at`
    return r.published_at ? r.id : null
  }
}

export async function setStatus(id: string, status: string): Promise<string | null> {
  if (!hasDb) { writeDemo(readDemo().map((o) => (o.id === id ? { ...o, status } as Opportunity : o))); return null }
  const [r] = await sql`with old as (select id, published_at from opportunities where id=${id} for update)
    update opportunities o set status=${status},
      published_at=case when ${status}::text = 'published' then coalesce(o.published_at, now()) else o.published_at end
    from old where o.id=old.id returning (old.published_at is null and o.published_at is not null) as first`
  return r?.first ? id : null
}

/** Publishes several drafts at once. Anything that is not a draft, or whose deadline has passed, is left as it is. */
export async function publishDrafts(ids: string[]): Promise<{ published: number; first: string[] }> {
  if (!hasDb) {
    const ready = (o: Opportunity) => ids.includes(o.id) && o.status === 'draft' && +new Date(o.deadline) > Date.now(), list = readDemo()
    writeDemo(list.map((o) => (ready(o) ? { ...o, status: 'published' } : o)))
    return { published: list.filter(ready).length, first: [] }
  }
  const known = ids.filter((id) => /^[0-9a-f-]{36}$/i.test(id))
  if (!known.length) return { published: 0, first: [] }
  const rows = await sql`with old as (select id, published_at from opportunities where id = any(${known}::uuid[]) and status='draft' and deadline > now() for update)
    update opportunities o set status='published', published_at=coalesce(o.published_at, now())
    from old where o.id=old.id and o.status='draft' returning o.id, old.published_at is null as first`
  return { published: rows.length, first: rows.filter((r: any) => r.first).map((r: any) => r.id) }
}

export async function deleteOpportunity(id: string): Promise<void> {
  if (!hasDb) return writeDemo(readDemo().filter((o) => o.id !== id))
  await sql`delete from opportunities where id=${id}`
}

export async function getAdminByEmail(email: string): Promise<{ id: string; email: string; password_hash: string } | null> {
  if (!hasDb) return null
  const rows = await sql`select id, email, password_hash from admins where email = ${email.toLowerCase()}`
  return (rows[0] as any) || null
}

export async function resetDemo() { if (!hasDb) writeDemo(seed()) }
