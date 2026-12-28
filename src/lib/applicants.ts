import 'server-only'
import crypto from 'node:crypto'
import { sql, hasDb } from './db'
import type { Answer, ApplicantStage, Kind } from './people'

/*
 * Students, help requests and password reset links. These need the database: demo mode keeps
 * opportunities in a local file and lets anyone into the admin area, so it never stores people.
 * Student-facing queries never select notes or the assigned exec.
 */
const need = () => { if (!hasDb) throw new Error('Accounts need the database (DATABASE_URL).') }
const uuid = (v: unknown) => (typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v) ? v : null)
const iso = (d: any) => (d ? new Date(d).toISOString() : null)

export type StudentRow = { id: string; name: string; email: string; whatsapp: string | null; password_hash: string | null; kind: Kind | null; tracking_consent_at: string | null }
export type MyRequest = {
  id: string; opportunity_id: string; title: string; organiser: string | null; deadline: string; opp_status: string; external_url: string | null
  stage: ApplicantStage; applicant_type: string; team_name: string | null; idea: string | null; help: string[]; created_at: string
}
export type Applicant = MyRequest & {
  student_id: string; name: string; email: string; whatsapp: string | null; has_password: boolean; consent_at: string | null
  assigned_admin_id: string | null; assigned_email: string | null; notes: string | null; source: string; updated_at: string
}

/* ---------- students ---------- */
export async function findStudentByEmail(email: string): Promise<StudentRow | null> {
  need()
  const r = await sql`select id, name, email, whatsapp, password_hash, kind, tracking_consent_at from students where email = ${email.trim().toLowerCase()}`
  return (r[0] as StudentRow) || null
}

/** Returns null when the email is already registered. */
export async function createStudent(s: { name: string; email: string; whatsapp: string; password_hash: string }): Promise<StudentRow | null> {
  need()
  const r = await sql`insert into students (name, email, whatsapp, password_hash, consent_at, tracking_consent_at)
    values (${s.name}, ${s.email.toLowerCase()}, ${s.whatsapp}, ${s.password_hash}, now(), now())
    on conflict (email) do nothing returning id, name, email, whatsapp, password_hash, kind, tracking_consent_at`
  return (r[0] as StudentRow) || null
}

export async function getStudent(id: string): Promise<StudentRow | null> {
  need()
  if (!uuid(id)) return null
  const r = await sql`select id, name, email, whatsapp, password_hash, kind, tracking_consent_at from students where id = ${id}`
  return (r[0] as StudentRow) || null
}

/** The answer to "startup or developer?", with the agreement that comes with it. Dates already set are kept. */
export async function saveWelcome(id: string, kind: Kind): Promise<void> {
  need()
  await sql`update students set kind = ${kind}, consent_at = coalesce(consent_at, now()), tracking_consent_at = coalesce(tracking_consent_at, now()) where id = ${id}`
}
/** Changing the type later, from the account page. */
export async function setKind(id: string, kind: Kind): Promise<void> { need(); await sql`update students set kind = ${kind} where id = ${id}` }

/** Deletes the account and, through the foreign keys, its requests and reset links. */
export async function deleteStudent(id: string) { need(); await sql`delete from students where id = ${id}` }

/* ---------- a student's own requests ---------- */
const mine = (r: any): MyRequest => ({ ...r, deadline: iso(r.deadline)!, created_at: iso(r.created_at)!, help: r.help || [] })

export async function myRequests(studentId: string): Promise<MyRequest[]> {
  need()
  const rows = await sql`select r.id, r.opportunity_id, o.title, o.organiser, o.deadline, o.status as opp_status, o.external_url,
      r.stage, r.applicant_type, r.team_name, r.idea, r.help, r.created_at
    from help_requests r join opportunities o on o.id = r.opportunity_id
    where r.student_id = ${studentId} order by o.deadline asc`
  return rows.map(mine)
}

export async function myRequestFor(studentId: string, opportunityId: string): Promise<{ id: string; created_at: string } | null> {
  need()
  if (!uuid(opportunityId)) return null
  const r = await sql`select id, created_at from help_requests where student_id = ${studentId} and opportunity_id = ${opportunityId}`
  return r[0] ? { id: r[0].id, created_at: iso(r[0].created_at)! } : null
}

export type RequestInput = { applicant_type: 'student' | 'startup'; team_name: string | null; idea: string; help: string[] }

/** One request per person per opportunity: returns false when one already exists. */
export async function createRequest(studentId: string, opportunityId: string, v: RequestInput, source: 'student' | 'manual' = 'student'): Promise<boolean> {
  need()
  const r = await sql`insert into help_requests (student_id, opportunity_id, applicant_type, team_name, idea, help, source)
    values (${studentId}, ${opportunityId}, ${v.applicant_type}, ${v.team_name}, ${v.idea}, ${v.help}, ${source})
    on conflict (student_id, opportunity_id) do nothing returning id`
  return r.length > 0
}

export type MyApplication = {
  opportunity_id: string; title: string; organiser: string | null; deadline: string; opp_status: string; external_url: string | null
  request_id: string | null; stage: ApplicantStage | null; help: string[]; asked_at: string | null
  clicked_at: string | null; answer: Answer | null
}

/** Everything a person opened or asked for help with, one row per opportunity. Open listings first, soonest first. */
export async function myApplications(studentId: string): Promise<MyApplication[]> {
  need()
  const rows = await sql`select o.id as opportunity_id, o.title, o.organiser, o.deadline, o.status as opp_status, o.external_url,
      r.id as request_id, r.stage, r.help, r.created_at as asked_at, c.clicked_at, c.answer
    from opportunities o
      left join help_requests r on r.opportunity_id = o.id and r.student_id = ${studentId}
      left join apply_clicks c on c.opportunity_id = o.id and c.student_id = ${studentId}
    where r.id is not null or c.id is not null
    order by (o.status = 'published' and o.deadline > now()) desc, o.deadline asc`
  return rows.map((r: any) => ({ ...r, deadline: iso(r.deadline)!, asked_at: iso(r.asked_at), clicked_at: iso(r.clicked_at), help: r.help || [] }))
}

/** A student marks their own request as submitted (only while Collective Labs has not recorded a result). Also answers "How did it go?". */
export async function markSubmitted(studentId: string, requestId: string): Promise<boolean> {
  need()
  if (!uuid(requestId)) return false
  const r = await sql`with r as (
      update help_requests set stage = 'Submitted', updated_at = now()
      where id = ${requestId} and student_id = ${studentId} and stage in ('New','Helping') returning student_id, opportunity_id
    ), c as (
      update apply_clicks c set answer = 'submitted', answered_at = now() from r where c.student_id = r.student_id and c.opportunity_id = r.opportunity_id
    ) select 1 from r`
  return r.length > 0
}

/* ---------- admins ---------- */
const full = (r: any): Applicant => ({ ...r, ...mine(r), consent_at: iso(r.consent_at), updated_at: iso(r.updated_at)!, has_password: !!r.has_password })

export type ApplicantFilter = { opportunity?: string; stage?: string; help?: string; q?: string }

export async function listApplicants(f: ApplicantFilter = {}): Promise<Applicant[]> {
  need()
  const opp = uuid(f.opportunity), stage = f.stage || null, help = f.help || null
  const q = f.q ? `%${f.q.toLowerCase().replace(/[%_\\]/g, '\\$&')}%` : null
  const rows = await sql`select r.id, r.opportunity_id, o.title, o.organiser, o.deadline, o.status as opp_status, o.external_url,
      r.stage, r.applicant_type, r.team_name, r.idea, r.help, r.created_at, r.updated_at, r.notes, r.source, r.assigned_admin_id,
      a.email as assigned_email, s.id as student_id, s.name, s.email, s.whatsapp, s.consent_at, (s.password_hash is not null) as has_password
    from help_requests r
      join opportunities o on o.id = r.opportunity_id
      join students s on s.id = r.student_id
      left join admins a on a.id = r.assigned_admin_id
    where (${opp}::uuid is null or r.opportunity_id = ${opp}::uuid)
      and (${stage}::text is null or r.stage = ${stage}::text)
      and (${help}::text is null or ${help}::text = any(r.help))
      and (${q}::text is null or lower(s.name) like ${q}::text or s.email like ${q}::text or lower(coalesce(r.team_name,'')) like ${q}::text)
    order by r.created_at desc`
  return rows.map(full)
}

export async function getApplicant(id: string): Promise<Applicant | null> {
  need()
  if (!uuid(id)) return null
  const rows = await sql`select r.id, r.opportunity_id, o.title, o.organiser, o.deadline, o.status as opp_status, o.external_url,
      r.stage, r.applicant_type, r.team_name, r.idea, r.help, r.created_at, r.updated_at, r.notes, r.source, r.assigned_admin_id,
      a.email as assigned_email, s.id as student_id, s.name, s.email, s.whatsapp, s.consent_at, (s.password_hash is not null) as has_password
    from help_requests r join opportunities o on o.id = r.opportunity_id join students s on s.id = r.student_id
      left join admins a on a.id = r.assigned_admin_id
    where r.id = ${id}`
  return rows[0] ? full(rows[0]) : null
}

export async function updateApplicant(id: string, v: { stage: ApplicantStage; assigned_admin_id: string | null; notes: string | null }) {
  need()
  await sql`update help_requests set stage = ${v.stage}, assigned_admin_id = ${uuid(v.assigned_admin_id)}::uuid, notes = ${v.notes}, updated_at = now()
    where id = ${id}`
}

export async function listAdmins(): Promise<{ id: string; email: string }[]> {
  need()
  return (await sql`select id, email from admins order by email`) as any
}

/** An exec adds someone by hand. Reuses the account when the email is known, otherwise creates one with no password. */
export async function addManually(p: { name: string; email: string; whatsapp: string | null; opportunity_id: string } & RequestInput): Promise<'added' | 'exists'> {
  need()
  const email = p.email.toLowerCase()
  await sql`insert into students (name, email, whatsapp, added_by_admin) values (${p.name}, ${email}, ${p.whatsapp}, true) on conflict (email) do nothing`
  const s = await findStudentByEmail(email)
  return (await createRequest(s!.id, p.opportunity_id, p, 'manual')) ? 'added' : 'exists'
}

/* ---------- one-time password reset links ---------- */
const hashToken = (t: string) => crypto.createHash('sha256').update(t).digest('hex')

/** Returns the raw token; only its hash is stored. Older unused links for the same person stop working. */
export async function createResetToken(studentId: string, adminId: string | null): Promise<string> {
  need()
  const token = crypto.randomBytes(32).toString('base64url')
  await sql`update password_resets set used_at = now() where student_id = ${studentId} and used_at is null`
  await sql`insert into password_resets (student_id, token_hash, expires_at, created_by)
    values (${studentId}, ${hashToken(token)}, now() + interval '1 hour', ${uuid(adminId)}::uuid)`
  return token
}

/** Who a still-valid link belongs to, without using it up. */
export async function checkResetToken(token: string): Promise<{ name: string; email: string } | null> {
  need()
  const r = await sql`select s.name, s.email from password_resets p join students s on s.id = p.student_id
    where p.token_hash = ${hashToken(token)} and p.used_at is null and p.expires_at > now()`
  return (r[0] as any) || null
}

/** Uses the link up and sets the new password in one step. Returns the student, or null if the link is no good. */
export async function useResetToken(token: string, passwordHash: string): Promise<StudentRow | null> {
  need()
  const r = await sql`update password_resets set used_at = now()
    where token_hash = ${hashToken(token)} and used_at is null and expires_at > now() returning student_id`
  if (!r[0]) return null
  const s = await sql`update students set password_hash = ${passwordHash} where id = ${r[0].student_id}
    returning id, name, email, whatsapp, password_hash, kind, tracking_consent_at`
  return (s[0] as StudentRow) || null
}
