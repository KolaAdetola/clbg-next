import 'server-only'
import { isReady } from './auth'
import type { StudentRow } from './applicants'
import { getOpportunity, hasDb, sql } from './db'
import type { Answer } from './people'
import { isClosed, savedLink } from './util'

/*
 * Apply records: who opened which application, and when. A record means they opened it, not that they
 * submitted it. One per person per opportunity: tapping Apply again keeps the first date.
 */
const uuid = (v: unknown) => typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v)

/** The listing decides for itself: closed, draft and past ones are never recorded, nor is an account that has gone. */
export async function recordClick(studentId: string, opportunityId: string): Promise<void> {
  if (!hasDb || !uuid(studentId) || !uuid(opportunityId)) return
  await sql`insert into apply_clicks (student_id, opportunity_id)
    select s.id, o.id from students s, opportunities o
    where s.id = ${studentId} and o.id = ${opportunityId} and o.status = 'published' and o.deadline > now()
    on conflict (student_id, opportunity_id) do nothing`
}

export async function clickFor(studentId: string, opportunityId: string): Promise<{ clicked_at: string; answer: Answer | null } | null> {
  if (!hasDb || !uuid(studentId) || !uuid(opportunityId)) return null
  const r = await sql`select clicked_at, answer from apply_clicks where student_id = ${studentId} and opportunity_id = ${opportunityId}`
  return r[0] ? { clicked_at: new Date(r[0].clicked_at).toISOString(), answer: r[0].answer } : null
}

/**
 * Where a tap on Apply leads, recording it when it opens the organiser's page. The answer is always one of
 * our own pages or the link saved on the listing: nothing from the request is ever followed.
 */
export async function applyTarget(opportunityId: string, s: StudentRow | null): Promise<string> {
  const listing = `/o/${encodeURIComponent(opportunityId)}`
  const o = await getOpportunity(opportunityId)
  const link = o && savedLink(o)
  if (!o || !link || o.status !== 'published' || isClosed(o)) return listing
  if (!hasDb) return link // demo mode has no accounts
  if (!s) return `/account/sign-up?next=${encodeURIComponent(listing)}`
  if (!isReady(s)) return `/account/welcome?next=${encodeURIComponent(listing)}`
  await recordClick(s.id, o.id)
  return link
}

/*
 * "How did it go?" Submitted is one fact kept in step in three places: this answer, the help request and, through it,
 * the admin record. Taking Submitted back reopens the request. Once Collective Labs has recorded a result (Won or
 * Not selected) the answer is final. Each change below is a single statement, so it happens completely or not at all.
 * Both return false when this person never opened the application or the answer is final.
 */
export async function answerClick(studentId: string, opportunityId: string, answer: 'submitted' | 'didnt_apply'): Promise<boolean> {
  if (!hasDb || !uuid(opportunityId)) return false
  const r = await sql`with c as (
      update apply_clicks set answer = ${answer}, answered_at = now()
      where student_id = ${studentId} and opportunity_id = ${opportunityId} and not exists (
        select 1 from help_requests r where r.student_id = apply_clicks.student_id and r.opportunity_id = apply_clicks.opportunity_id and r.stage in ('Won','Not selected'))
      returning student_id, opportunity_id
    ), req as (
      update help_requests r set updated_at = now(),
        stage = case when ${answer}::text = 'submitted' then 'Submitted' when r.assigned_admin_id is null then 'New' else 'Helping' end
      from c where r.student_id = c.student_id and r.opportunity_id = c.opportunity_id
        and r.stage = any(case when ${answer}::text = 'submitted' then array['New','Helping'] else array['Submitted'] end)
    ) select 1 from c`
  return r.length > 0
}

/** Stuck: saves the note and creates a help request, or adds to the one they already have. Only while the listing is open. */
export async function stuckClick(studentId: string, opportunityId: string, help: string[], note: string | null): Promise<boolean> {
  if (!hasDb || !uuid(opportunityId)) return false
  const r = await sql`with c as (
      update apply_clicks set answer = 'stuck', answered_at = now(), stuck_note = ${note}
      from opportunities o
      where o.id = apply_clicks.opportunity_id and o.status = 'published' and o.deadline > now()
        and apply_clicks.student_id = ${studentId} and apply_clicks.opportunity_id = ${opportunityId} and not exists (
          select 1 from help_requests r where r.student_id = apply_clicks.student_id and r.opportunity_id = apply_clicks.opportunity_id and r.stage in ('Won','Not selected'))
      returning apply_clicks.student_id, apply_clicks.opportunity_id
    ), req as (
      insert into help_requests as h (student_id, opportunity_id, applicant_type, help)
      select c.student_id, c.opportunity_id, case when s.kind = 'startup' then 'startup' else 'student' end, ${help}::text[]
      from c join students s on s.id = c.student_id
      on conflict (student_id, opportunity_id) do update set updated_at = now(),
        help = h.help || array(select x from unnest(excluded.help) x where x <> all(h.help)),
        stage = case when h.stage <> 'Submitted' then h.stage when h.assigned_admin_id is null then 'New' else 'Helping' end
    ) select 1 from c`
  return r.length > 0
}
