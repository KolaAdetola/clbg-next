import 'server-only'
import { cache } from 'react'
import { hasDb, sql } from './db'
import type { Answer, ApplicantStage } from './people'

/*
 * The bell. Items are created when a signed-in person loads a page: each insert is safe to repeat, because there
 * is one item of each kind per person per opportunity. The planned daily job can run the same function.
 * created_at is when the item became due, not when it was noticed, so the history reads in true order.
 */
export type NotificationKind = 'follow_up' | 'new_opportunity' | 'deadline'
export type Notification = {
  id: string; kind: NotificationKind; created_at: string; read_at: string | null
  opportunity_id: string; title: string; organiser: string | null; deadline: string; opp_status: string
  clicked_at: string | null; answer: Answer | null; stage: ApplicantStage | null
}
const iso = (d: any) => (d ? new Date(d).toISOString() : null)

export async function syncNotifications(studentId: string): Promise<void> {
  if (!hasDb) return
  await sql.transaction([
    // "How did it go?" 3 days after they opened the application, unless they or Collective Labs already said
    sql`insert into notifications (student_id, opportunity_id, kind, created_at)
      select c.student_id, c.opportunity_id, 'follow_up', c.clicked_at + interval '3 days'
      from apply_clicks c left join help_requests r on r.student_id = c.student_id and r.opportunity_id = c.opportunity_id
      where c.student_id = ${studentId} and c.answer is null and c.clicked_at <= now() - interval '3 days'
        and (r.stage is null or r.stage in ('New','Helping'))
      on conflict do nothing`,
    // the deadline is within 2 days for something they opened and have not submitted; a deadline moved later reminds them again
    sql`insert into notifications (student_id, opportunity_id, kind, created_at)
      select c.student_id, c.opportunity_id, 'deadline', greatest(o.deadline - interval '2 days', c.clicked_at)
      from apply_clicks c join opportunities o on o.id = c.opportunity_id
        left join help_requests r on r.student_id = c.student_id and r.opportunity_id = c.opportunity_id
      where c.student_id = ${studentId} and c.answer is distinct from 'submitted' and (r.stage is null or r.stage in ('New','Helping'))
        and o.status = 'published' and o.deadline > now() and o.deadline <= now() + interval '2 days'
      on conflict (student_id, opportunity_id, kind) do update set created_at = excluded.created_at, read_at = null
        where notifications.created_at < excluded.created_at`,
    // a listing for their type, first published after they agreed to be contacted (published_at never changes on an edit)
    sql`insert into notifications (student_id, opportunity_id, kind, created_at)
      select s.id, o.id, 'new_opportunity', o.published_at
      from students s join opportunities o on o.audience in (s.kind, 'both')
      where s.id = ${studentId} and s.tracking_consent_at is not null and o.published_at > s.tracking_consent_at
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

/** Unread items, leaving out questions and reminders that were settled somewhere else since. */
export async function unreadCount(studentId: string): Promise<number> {
  if (!hasDb) return 0
  const r = await sql`select count(*)::int as n from notifications n join opportunities o on o.id = n.opportunity_id
      left join apply_clicks c on c.student_id = n.student_id and c.opportunity_id = n.opportunity_id
      left join help_requests r on r.student_id = n.student_id and r.opportunity_id = n.opportunity_id
    where n.student_id = ${studentId} and n.read_at is null and o.status <> 'draft'
      and (n.kind = 'new_opportunity' or (coalesce(r.stage, 'New') in ('New','Helping') and c.answer is distinct from 'submitted' and (n.kind = 'deadline' or c.answer is null)))`
  return r[0].n
}

export async function markRead(studentId: string): Promise<void> {
  if (hasDb) await sql`update notifications set read_at = now() where student_id = ${studentId} and read_at is null`
}

/** Bring the bell up to date, then count it. Once per request, shared by the top bar and the notifications page. */
export const freshCount = cache(async (studentId: string) => { await syncNotifications(studentId); return unreadCount(studentId) })
