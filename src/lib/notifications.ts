import 'server-only'
import { cache } from 'react'
import { hasDb, sql } from './db'
import type { Answer, ApplicantStage, Kind } from './people'

/*
 * The bell. Items are created when a signed-in person loads a page, when a listing is published and by the daily job:
 * each insert is safe to repeat, because there is one item of each kind per person per opportunity.
 * created_at is when the item became due, not when it was noticed, so the history reads in true order.
 * The phone gets its messages from here too (claimDue), so it never says anything the bell does not.
 */
export type NotificationKind = 'follow_up' | 'new_opportunity' | 'deadline'
export type Notification = {
  id: string; kind: NotificationKind; created_at: string; read_at: string | null
  opportunity_id: string; title: string; organiser: string | null; deadline: string; opp_status: string
  clicked_at: string | null; answer: Answer | null; stage: ApplicantStage | null
}
const iso = (d: any) => (d ? new Date(d).toISOString() : null)

/** For one person, or for everyone when given null. */
export async function syncNotifications(studentId: string | null): Promise<void> {
  if (!hasDb) return
  await sql.transaction([
    // "How did it go?" 3 days after they opened the application, unless they or Collective Labs already said
    sql`insert into notifications (student_id, opportunity_id, kind, created_at)
      select c.student_id, c.opportunity_id, 'follow_up', c.clicked_at + interval '3 days'
      from apply_clicks c left join help_requests r on r.student_id = c.student_id and r.opportunity_id = c.opportunity_id
      where (${studentId}::uuid is null or c.student_id = ${studentId}::uuid) and c.answer is null and c.clicked_at <= now() - interval '3 days'
        and (r.stage is null or r.stage in ('New','Helping'))
      on conflict do nothing`,
    // the deadline is within 2 days for something they opened and have not submitted; a deadline moved later reminds them again
    sql`insert into notifications (student_id, opportunity_id, kind, created_at)
      select c.student_id, c.opportunity_id, 'deadline', greatest(o.deadline - interval '2 days', c.clicked_at)
      from apply_clicks c join opportunities o on o.id = c.opportunity_id
        left join help_requests r on r.student_id = c.student_id and r.opportunity_id = c.opportunity_id
      where (${studentId}::uuid is null or c.student_id = ${studentId}::uuid) and c.answer is distinct from 'submitted' and (r.stage is null or r.stage in ('New','Helping'))
        and o.status = 'published' and o.deadline > now() and o.deadline <= now() + interval '2 days'
      on conflict (student_id, opportunity_id, kind) do update set created_at = excluded.created_at, read_at = null, pushed_at = null
        where notifications.created_at < excluded.created_at`,
    // a listing for their type, first published after they agreed to be contacted (published_at never changes on an edit)
    sql`insert into notifications (student_id, opportunity_id, kind, created_at)
      select s.id, o.id, 'new_opportunity', o.published_at
      from students s join opportunities o on o.audience in (s.kind, 'both')
      where (${studentId}::uuid is null or s.id = ${studentId}::uuid) and s.tracking_consent_at is not null and o.published_at > s.tracking_consent_at
        and o.status = 'published' and o.deadline > now()
      on conflict do nothing`,
  ])
}

/** Newest first. A listing taken back to draft has no page to open, so its items are left out. */
export async function listNotifications(studentId: string): Promise<Notification[]> {
  if (!hasDb) return []
  const rows = await sql`select n.id, n.kind, n.created_at, n.read_at, n.opportunity_id, o.title, o.organiser, o.deadline, o.status as opp_status,
      c.clicked_at, c.answer, r.stage
    from notifications n join opportunities o on o.id = n.opportunity_id
      left join apply_clicks c on c.student_id = n.student_id and c.opportunity_id = n.opportunity_id
      left join help_requests r on r.student_id = n.student_id and r.opportunity_id = n.opportunity_id
    where n.student_id = ${studentId} and o.status <> 'draft'
    order by n.created_at desc, n.kind limit 100`
  return rows.map((r: any) => ({ ...r, created_at: iso(r.created_at), read_at: iso(r.read_at), deadline: iso(r.deadline), clicked_at: iso(r.clicked_at) }))
}

// Unread items, leaving out questions and reminders that were settled somewhere else since. The bell's number and the
// phone both use exactly this, which is what keeps them in step.
const UNREAD = `from notifications n join opportunities o on o.id = n.opportunity_id
      left join apply_clicks c on c.student_id = n.student_id and c.opportunity_id = n.opportunity_id
      left join help_requests r on r.student_id = n.student_id and r.opportunity_id = n.opportunity_id
    where n.read_at is null and o.status <> 'draft'
      and (n.kind = 'new_opportunity' or (coalesce(r.stage, 'New') in ('New','Helping') and c.answer is distinct from 'submitted' and (n.kind = 'deadline' or c.answer is null)))`

export async function unreadCount(studentId: string): Promise<number> {
  if (!hasDb) return 0
  return (await sql(`select count(*)::int as n ${UNREAD} and n.student_id = $1`, [studentId]))[0].n
}

/** A bell item on its way to a phone. */
export type Due = { id: string; student_id: string; student_kind: Kind | null; kind: NotificationKind; created_at: string; opportunity_id: string; title: string; deadline: string; clicked_at: string | null }

/**
 * Hands out unread bell items to send to phones, marking them as sent in the same statement: whoever asks next, or at
 * the same moment, gets nothing. Only for people with a device turned on before the item was due, and only while there
 * is still something to do: a question can be answered after a listing closes, a deadline or a new listing cannot wait.
 */
export async function claimDue(kinds: NotificationKind[], opportunityIds: string[] | null): Promise<Due[]> {
  if (!hasDb) return []
  const rows = await sql(`update notifications x set pushed_at = now()
    from (select n.id, o.title, o.deadline, c.clicked_at, (select s.kind from students s where s.id = n.student_id) as student_kind ${UNREAD}
      and n.pushed_at is null and n.kind = any($1::text[]) and ($2::uuid[] is null or n.opportunity_id = any($2::uuid[]))
      and (n.kind = 'follow_up' or (o.status = 'published' and o.deadline > now()))
      and exists (select 1 from push_subscriptions p where p.student_id = n.student_id and p.created_at < n.created_at)) d
    where x.id = d.id and x.pushed_at is null
    returning x.id, x.student_id, d.student_kind, x.kind, x.created_at, x.opportunity_id, d.title, d.deadline, d.clicked_at`, [kinds, opportunityIds])
  return rows.map((r: any) => ({ ...r, created_at: iso(r.created_at), deadline: iso(r.deadline), clicked_at: iso(r.clicked_at) }))
}

export async function markRead(studentId: string): Promise<void> {
  if (hasDb) await sql`update notifications set read_at = now() where student_id = ${studentId} and read_at is null`
}

/** Bring the bell up to date, then count it. Once per request, shared by the top bar and the notifications page. */
export const freshCount = cache(async (studentId: string) => { await syncNotifications(studentId); return unreadCount(studentId) })
