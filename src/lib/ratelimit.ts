import 'server-only'

/*
 * Login rate limiting, kept in memory. Only failed attempts count.
 *  - 5 failures per IP + email in 15 minutes (guessing one exec's password)
 *  - 20 failures per IP in 15 minutes (trying many emails from one place; looser because
 *    everyone on campus Wi-Fi can share one public IP)
 * Limits of this approach: each server instance keeps its own counts and loses them on restart.
 * On Vercel several instances can run at once and cold starts reset them, so treat this as a
 * speed bump, not a guarantee. See README for stronger options.
 */
const WINDOW_MS = 15 * 60 * 1000
const MAX_PER_PAIR = 5
const MAX_PER_IP = 20

type Hit = { n: number; reset: number }
const hits = new Map<string, Hit>()

const keys = (ip: string, email: string): [string, number][] => [[`p:${ip}|${email}`, MAX_PER_PAIR], [`i:${ip}`, MAX_PER_IP]]
const live = (k: string, now: number) => { const h = hits.get(k); return h && h.reset > now ? h : null }

/** Seconds until this IP + email may try again; 0 means go ahead. */
export function retryAfter(ip: string, email: string): number {
  const now = Date.now()
  let wait = 0
  for (const [k, max] of keys(ip, email)) { const h = live(k, now); if (h && h.n >= max) wait = Math.max(wait, h.reset - now) }
  return Math.ceil(wait / 1000)
}

export function recordFailure(ip: string, email: string) {
  const now = Date.now()
  if (hits.size > 5000) for (const [k, h] of hits) if (h.reset <= now) hits.delete(k)
  for (const [k] of keys(ip, email)) { const h = live(k, now); if (h) h.n++; else hits.set(k, { n: 1, reset: now + WINDOW_MS }) }
}

export function clearFailures(ip: string, email: string) { hits.delete(`p:${ip}|${email}`) }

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
