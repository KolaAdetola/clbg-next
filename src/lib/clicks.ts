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
