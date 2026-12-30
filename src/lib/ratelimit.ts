import 'server-only'

/*
 * Login rate limiting, kept in memory. Only failed attempts count.
 *  - 5 failures per IP + email in 15 minutes (guessing one exec's password)
 *  - 20 failures per IP in 15 minutes for admins, 100 for students (trying many emails from one
 *    place; looser because everyone on campus Wi-Fi can share one public IP). The two are counted
 *    apart, so students who mistype cannot lock an admin out.
 * Limits of this approach: each server instance keeps its own counts and loses them on restart.
 * On Vercel several instances can run at once and cold starts reset them, so treat this as a
 * speed bump, not a guarantee. See README for stronger options.
 */
const WINDOW_MS = 15 * 60 * 1000
const MAX_PER_PAIR = 5
const MAX_PER_IP = { admin: 20, student: 100 }
type Who = keyof typeof MAX_PER_IP

type Hit = { n: number; reset: number }
const hits = new Map<string, Hit>()

const keys = (who: Who, ip: string, email: string): [string, number][] => [[`p:${who}:${ip}|${email}`, MAX_PER_PAIR], [`i:${who}:${ip}`, MAX_PER_IP[who]]]
const live = (k: string, now: number) => { const h = hits.get(k); return h && h.reset > now ? h : null }

/** Seconds until this IP + email may try again; 0 means go ahead. */
export function retryAfter(who: Who, ip: string, email: string): number {
  const now = Date.now()
  let wait = 0
  for (const [k, max] of keys(who, ip, email)) { const h = live(k, now); if (h && h.n >= max) wait = Math.max(wait, h.reset - now) }
  return Math.ceil(wait / 1000)
}

export const tooMany = (wait: number) => `Too many failed attempts. Try again in ${Math.ceil(wait / 60)} minute${wait > 60 ? 's' : ''}.`

export function recordFailure(who: Who, ip: string, email: string) {
  const now = Date.now()
  if (hits.size > 5000) for (const [k, h] of hits) if (h.reset <= now) hits.delete(k)
  for (const [k] of keys(who, ip, email)) { const h = live(k, now); if (h) h.n++; else hits.set(k, { n: 1, reset: now + WINDOW_MS }) }
}

export function clearFailures(who: Who, ip: string, email: string) { hits.delete(`p:${who}:${ip}|${email}`) }

/*
 * General counters for student sign-up, sign-in and help requests (same in-memory limits as above).
 * take() counts one use and says whether the caller is still within `max` uses per `windowMs`.
 */
export function take(key: string, max: number, windowMs: number): boolean {
  const now = Date.now()
  if (hits.size > 5000) for (const [k, h] of hits) if (h.reset <= now) hits.delete(k)
  const h = live('g:' + key, now)
  if (!h) { hits.set('g:' + key, { n: 1, reset: now + windowMs }); return true }
  h.n++
  return h.n <= max
}
export const minutesLeft = (key: string) => { const h = live('g:' + key, Date.now()); return h ? Math.max(1, Math.ceil((h.reset - Date.now()) / 60000)) : 0 }
