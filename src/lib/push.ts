import 'server-only'
import { cookies } from 'next/headers'
import { sendNotification } from 'web-push'
import { hasDb, sql } from './db'
import { claimDue, syncNotifications, type Due } from './notifications'
import { messageFor } from './push-text'

/*
 * Phone notifications. A device is one browser on one phone or computer: the address its push service gave it, and who
 * turned notifications on there. The row's id is also kept in a cookie on that device, so signing out can stop it from
 * the server, whatever the page is doing. The cookie outlives a session (7 days): people keep getting messages until
 * they sign out, turn them off, or someone else signs in there.
 */
export const PUSH_COOKIE = 'clbg_push'
export type DeviceInput = { endpoint: string; keys: { p256dh: string; auth: string } }
const cookieOpts = { httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 400 }
const uuid = (v: unknown) => (typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v) ? v : null)
const thisDevice = async () => uuid((await cookies()).get(PUSH_COOKIE)?.value)

/** The public key browsers need, or null while phone notifications are not set up. */
export const pushKey = (): string | null => (hasDb && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_PUBLIC_KEY) || null

// The server posts to this address later, so only the browsers' own push services are accepted
const SERVICES = ['googleapis.com', 'google.com', 'push.services.mozilla.com', 'push.apple.com', 'notify.windows.com']
function acceptable(d: DeviceInput): boolean {
  const { endpoint, keys } = d || {}
  if (typeof endpoint !== 'string' || endpoint.length > 1000) return false
  if (!/^[\w-]{87}=?$/.test(keys?.p256dh || '') || !/^[\w-]{22}(==)?$/.test(keys?.auth || '')) return false
  try {
    const u = new URL(endpoint)
    return u.protocol === 'https:' && !u.port && !u.username && SERVICES.some((s) => u.hostname === s || u.hostname.endsWith('.' + s))
  } catch { return false }
}

/** Turns this device on for one person. A device that was someone else's becomes theirs, from now. */
export async function saveDevice(studentId: string, d: DeviceInput): Promise<boolean> {
  if (!hasDb || !acceptable(d)) return false
  const old = await thisDevice()
  const [row] = await sql`insert into push_subscriptions as p (student_id, endpoint, p256dh, auth)
    values (${studentId}, ${d.endpoint}, ${d.keys.p256dh}, ${d.keys.auth})
    on conflict (endpoint) do update set student_id = excluded.student_id, p256dh = excluded.p256dh, auth = excluded.auth,
      created_at = case when p.student_id = excluded.student_id then p.created_at else now() end
    returning id`
  // a browser has one address at a time, so a new one replaces the last
  if (old && old !== row.id) await sql`delete from push_subscriptions where id = ${old}`
  ;(await cookies()).set(PUSH_COOKIE, row.id, cookieOpts)
  return true
}

export async function deviceIsOn(studentId: string): Promise<boolean> {
  const id = await thisDevice()
  return !!(hasDb && id) && (await sql`select 1 from push_subscriptions where id = ${id} and student_id = ${studentId}`).length > 0
}

/** Where people go after the startup or developer question: once past "Turn on notifications", then on to `next`. */
export async function notifyStep(studentId: string, next: string): Promise<string> {
  // if the devices cannot be read, the step is left out: signing up must never stop here
  const skip = !pushKey() || (await deviceIsOn(studentId).catch(() => true))
  return skip ? next : `/account/notify?next=${encodeURIComponent(next)}`
}

/** Stops messages to this device: when turned off, and on every way of signing out. */
export async function forgetDevice(): Promise<void> {
  const id = await thisDevice()
  if (hasDb && id) await sql`delete from push_subscriptions where id = ${id}`
  ;(await cookies()).delete(PUSH_COOKIE)
}

/** On signing in: a device that belongs to someone else stops, so their messages never reach the next person. */
export async function claimDevice(studentId: string): Promise<void> {
  const id = await thisDevice()
  if (!hasDb || !id) return
  const gone = await sql`delete from push_subscriptions where id = ${id} and student_id <> ${studentId} returning id`
  const jar = await cookies()
  if (gone.length) jar.delete(PUSH_COOKIE); else jar.set(PUSH_COOKIE, id, cookieOpts)
}

/* ---------- sending ---------- */
export type Sent = { people: number; sent: number; failed: number; removed: number }

/**
 * Sends items already handed out by claimDue(): one message to each device, about everything that came due after it was
 * turned on. A device the push service says is gone (404 or 410) is removed. Any other failure is logged and not
 * retried, because the bell still has the item. Never throws.
 */
export async function sendAll(items: Due[]): Promise<Sent> {
  const total: Sent = { people: new Set(items.map((i) => i.student_id)).size, sent: 0, failed: 0, removed: 0 }
  if (!items.length || !pushKey()) return { ...total, people: 0 }
  try {
    const site = process.env.NEXT_PUBLIC_SITE_URL || ''
    // the push services ask who is sending; Apple refuses anything that is not a real address
    const vapidDetails = { subject: site.startsWith('https://') ? site : 'https://example.com', publicKey: process.env.VAPID_PUBLIC_KEY!, privateKey: process.env.VAPID_PRIVATE_KEY! }
    const queue: any[] = await sql`select id, student_id, endpoint, p256dh, auth, created_at from push_subscriptions where student_id = any(${[...new Set(items.map((i) => i.student_id))]}::uuid[])`
    const gone: string[] = []
    const work = async () => {
      for (let d = queue.pop(); d; d = queue.pop()) {
        const mine = items.filter((i) => i.student_id === d.student_id && new Date(i.created_at) > new Date(d.created_at))
        if (!mine.length) continue
        try {
          const { ttl, ...message } = messageFor(mine)
          await sendNotification({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, JSON.stringify(message), { TTL: ttl, timeout: 10000, vapidDetails })
          total.sent++
        } catch (e: any) {
          if (e?.statusCode === 404 || e?.statusCode === 410) { gone.push(d.id); total.removed++; continue }
          total.failed++
          console.error('Phone message not sent:', new URL(d.endpoint).hostname, e?.statusCode || '', e?.message)
        }
      }
    }
    await Promise.all(Array.from({ length: 20 }, work))
    if (gone.length) await sql`delete from push_subscriptions where id = any(${gone}::uuid[])`
  } catch (e: any) { console.error('Phone messages stopped:', e?.message) }
  return total
}

const NONE: Sent = { people: 0, sent: 0, failed: 0, removed: 0 }

/** Tells the people they are for about listings published just now: one message each, however many there are. */
export async function announce(ids: string[]): Promise<Sent> {
  if (!pushKey() || !ids.length) return NONE
  await syncNotifications(null)
  return sendAll(await claimDue(['new_opportunity'], ids))
}

/** The daily job: "How did it go?" and deadlines within 2 days, for everyone. New listings are sent when published. */
export async function sendDue(): Promise<Sent> {
  if (!pushKey()) return NONE
  await syncNotifications(null)
  return sendAll(await claimDue(['follow_up', 'deadline'], null))
}
