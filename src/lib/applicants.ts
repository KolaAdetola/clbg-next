import 'server-only'
import crypto from 'node:crypto'
import { sql, hasDb } from './db'
import type { Answer, ApplicantStage, Kind } from './people'
import type { Studies } from './studies'

/*
 * Students, help requests and password reset links. These need the database: demo mode keeps
 * opportunities in a local file and lets anyone into the admin area, so it never stores people.
 * Student-facing queries never select notes or the assigned exec.
 */
const need = () => { if (!hasDb) throw new Error('Accounts need the database (DATABASE_URL).') }
const uuid = (v: unknown) => (typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v) ? v : null)
const iso = (d: any) => (d ? new Date(d).toISOString() : null)

export type StudentRow = { id: string; name: string; email: string; whatsapp: string | null; password_hash: string | null; kind: Kind | null; tracking_consent_at: string | null } & Studies
export type Applicant = Studies & {
  /** The help request's id, or the apply record's when they have not asked for help. getApplicant() accepts either. */
  id: string; request_id: string | null
  opportunity_id: string; title: string; organiser: string | null; deadline: string; opp_status: string
  student_id: string; name: string; email: string; whatsapp: string | null; kind: Kind | null; has_password: boolean; consent_at: string | null
  clicked_at: string | null; answer: Answer | null; stuck_note: string | null
  stage: ApplicantStage | null; applicant_type: string | null; team_name: string | null; idea: string | null; help: string[]
  asked_at: string | null; assigned_admin_id: string | null; assigned_email: string | null; notes: string | null; source: string | null
}

/* ---------- students ---------- */
export async function findStudentByEmail(email: string): Promise<StudentRow | null> {
  need()
  const r = await sql`select id, name, email, whatsapp, password_hash, kind, tracking_consent_at, nile_student, level, faculty, department from students where email = ${email.trim().toLowerCase()}`
  return (r[0] as StudentRow) || null
}

/** Returns null when the email is already registered. */
export async function createStudent(s: { name: string; email: string; whatsapp: string; password_hash: string }): Promise<StudentRow | null> {
  need()
  const r = await sql`insert into students (name, email, whatsapp, password_hash, consent_at, tracking_consent_at)
    values (${s.name}, ${s.email.toLowerCase()}, ${s.whatsapp}, ${s.password_hash}, now(), now())
    on conflict (email) do nothing returning id, name, email, whatsapp, password_hash, kind, tracking_consent_at, nile_student, level, faculty, department`
  return (r[0] as StudentRow) || null
}

export async function getStudent(id: string): Promise<StudentRow | null> {
  need()
  if (!uuid(id)) return null
  const r = await sql`select id, name, email, whatsapp, password_hash, kind, tracking_consent_at, nile_student, level, faculty, department from students where id = ${id}`
  return (r[0] as StudentRow) || null
}

/** The answers to the questions after sign-up, with the agreement that comes with them. Dates already set are kept. */
export async function saveWelcome(id: string, kind: Kind, s: Studies): Promise<void> {
  need()
  await sql`update students set kind = ${kind}, nile_student = ${s.nile_student}, level = ${s.level}, faculty = ${s.faculty}, department = ${s.department}, consent_at = coalesce(consent_at, now()), tracking_consent_at = coalesce(tracking_consent_at, now()) where id = ${id}`
}
/** Changing the type later, from the account page. */
export async function setKind(id: string, kind: Kind): Promise<void> { need(); await sql`update students set kind = ${kind} where id = ${id}` }
/** Changing level, faculty and department later, from the account page. */
export async function setStudies(id: string, s: Studies): Promise<void> {
  need()
  await sql`update students set nile_student = ${s.nile_student}, level = ${s.level}, faculty = ${s.faculty}, department = ${s.department} where id = ${id}`
}

/** Deletes the account and, through the foreign keys, its requests and reset links. */
export async function deleteStudent(id: string) { need(); await sql`delete from students where id = ${id}` }

/* ---------- a student's own requests ---------- */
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
export type ApplicantFilter = { opportunity?: string; stage?: string; help?: string; q?: string; type?: string; level?: string; faculty?: string; answer?: string }

/*
 * One row per person per opportunity, from the applications people opened and the help they asked for together.
 * Submitted is one fact: a request that is Submitted, Won or Not selected counts as answered "submitted".
 * Stuck people come first, then the newest.
 */
async function applicantRows(f: ApplicantFilter & { id?: string }): Promise<Applicant[]> {
  need()
  const id = f.id || null, opp = uuid(f.opportunity), stage = f.stage || null, help = f.help || null, type = f.type || null, level = f.level || null, faculty = f.faculty || null, answer = f.answer || null
  const q = f.q ? `%${f.q.toLowerCase().replace(/[%_\\]/g, '\\$&')}%` : null
  const rows = await sql`with b as (
      select coalesce(r.student_id, c.student_id) as student_id, coalesce(r.opportunity_id, c.opportunity_id) as opportunity_id,
        r.id as request_id, c.id as click_id, c.clicked_at, c.stuck_note,
        case when r.stage in ('Submitted','Won','Not selected') then 'submitted' else c.answer end as answer,
        r.stage, r.applicant_type, r.team_name, r.idea, r.help, r.created_at as asked_at, r.notes, r.source, r.assigned_admin_id
      from help_requests r full join apply_clicks c on c.student_id = r.student_id and c.opportunity_id = r.opportunity_id
    )
    select b.*, coalesce(b.request_id, b.click_id) as id, o.title, o.organiser, o.deadline, o.status as opp_status, a.email as assigned_email,
      s.name, s.email, s.whatsapp, s.kind, s.nile_student, s.level, s.faculty, s.department, s.consent_at, (s.password_hash is not null) as has_password
    from b join opportunities o on o.id = b.opportunity_id join students s on s.id = b.student_id left join admins a on a.id = b.assigned_admin_id
    where (${id}::uuid is null or b.request_id = ${id}::uuid or b.click_id = ${id}::uuid)
      and (${opp}::uuid is null or b.opportunity_id = ${opp}::uuid)
      and (${stage}::text is null or b.stage = ${stage}::text)
      and (${help}::text is null or ${help}::text = any(b.help))
      and (${type}::text is null or s.kind = ${type}::text)
      and (${level}::text is null or s.level = ${level}::text)
      and (${faculty}::text is null or s.faculty = ${faculty}::text)
      and (${answer}::text is null or b.answer = ${answer}::text or (${answer}::text = 'none' and b.answer is null and b.click_id is not null))
      and (${q}::text is null or lower(s.name) like ${q}::text or s.email like ${q}::text or lower(coalesce(b.team_name,'')) like ${q}::text)
    order by (b.answer is not distinct from 'stuck') desc, greatest(b.clicked_at, b.asked_at) desc`
  return rows.map(({ click_id, ...r }: any) => ({ ...r, deadline: iso(r.deadline)!, clicked_at: iso(r.clicked_at), asked_at: iso(r.asked_at), consent_at: iso(r.consent_at), help: r.help || [], has_password: !!r.has_password }))
}

export const listApplicants = (f: ApplicantFilter = {}) => applicantRows(f)

export async function getApplicant(id: string): Promise<Applicant | null> {
  return uuid(id) ? (await applicantRows({ id }))[0] || null : null
}

/** Per opportunity: how many opened the application, submitted it, or are stuck. Most stuck first. */
export async function opportunityCounts(): Promise<{ id: string; title: string; clicked: number; submitted: number; stuck: number }[]> {
  need()
  return (await sql`select o.id, o.title, count(c.id)::int as clicked,
      count(*) filter (where c.answer = 'submitted' or r.stage in ('Submitted','Won','Not selected'))::int as submitted,
      count(*) filter (where c.answer = 'stuck' and coalesce(r.stage, 'New') in ('New','Helping'))::int as stuck
    from help_requests r full join apply_clicks c on c.student_id = r.student_id and c.opportunity_id = r.opportunity_id
      join opportunities o on o.id = coalesce(r.opportunity_id, c.opportunity_id)
    group by o.id, o.title order by stuck desc, clicked desc, o.title`) as any
}

export type Tracking = { stage: ApplicantStage; assigned_admin_id: string | null; notes: string | null }
const settles = (s: ApplicantStage) => ['Submitted', 'Won', 'Not selected'].includes(s)

/**
 * Saves the admin's side of a request: only what the exec changed from what their page was opened with (`was`), so an
 * answer or another exec's work that came in meanwhile is kept. Returns the record as saved, or null, saving nothing,
 * when something they changed has since been changed by someone else.
 * Moving to Submitted, Won or Not selected also answers "How did it go?", which clears Stuck; moving back from one of
 * them asks the person again. Other changes leave their answer alone.
 */
export async function updateApplicant(id: string, v: Tracking, was: Tracking): Promise<Tracking | null> {
  need()
  if (!uuid(id)) return null
  const stage = v.stage !== was.stage, exec = v.assigned_admin_id !== was.assigned_admin_id, notes = v.notes !== was.notes
  const settled = settles(v.stage), from = uuid(was.assigned_admin_id), to = uuid(v.assigned_admin_id)
  const r = await sql`with r as (
      update help_requests h set updated_at = now(),
        stage = case when ${stage}::boolean then ${v.stage}::text else h.stage end,
        assigned_admin_id = case when ${exec}::boolean then ${to}::uuid else h.assigned_admin_id end,
        notes = case when ${notes}::boolean then ${v.notes}::text else h.notes end
      where h.id = ${id}
        and (not ${stage}::boolean or h.stage in (${was.stage}::text, ${v.stage}::text))
        and (not ${exec}::boolean or h.assigned_admin_id is not distinct from ${from}::uuid or h.assigned_admin_id is not distinct from ${to}::uuid)
        and (not ${notes}::boolean or h.notes is not distinct from ${was.notes}::text or h.notes is not distinct from ${v.notes}::text)
      returning h.student_id, h.opportunity_id, h.stage, h.assigned_admin_id, h.notes
    ), c as (
      update apply_clicks c set answer = case when ${settled}::boolean then 'submitted' end, answered_at = case when ${settled}::boolean then now() end
      from r where c.student_id = r.student_id and c.opportunity_id = r.opportunity_id and ${stage}::boolean
        and case when ${settled}::boolean then c.answer is distinct from 'submitted' else c.answer = 'submitted' and ${settles(was.stage)}::boolean end
    ) select stage, assigned_admin_id, notes from r`
  return (r[0] as Tracking) || null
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
    returning id, name, email, whatsapp, password_hash, kind, tracking_consent_at, nile_student, level, faculty, department`
  return (s[0] as StudentRow) || null
}
