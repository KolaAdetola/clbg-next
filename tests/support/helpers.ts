import { createHash } from 'node:crypto'
import { neon } from '@neondatabase/serverless'
import { SignJWT } from 'jose'
import { TEST_URL } from './guard.mjs'

const world = () => (globalThis as any).__world as { jar: Map<string, string>; ip: string; loadSchema: () => Promise<void>; sent: Sent[]; push: null | ((endpoint: string) => unknown); after: (() => unknown)[] }
export type Sent = { endpoint: string; title: string; body: string; url: string; tag: string; options: any }
const db = neon(TEST_URL)

/** Runs one SQL statement on the test database. */
export const q = (text: string, params: any[] = []): Promise<any[]> => db(text, params) as any
export const runSchemaAgain = () => world().loadSchema()

let ip = 1
/** Empties the database, signs everyone out and moves to a new connection address, so rate limits start fresh. */
export async function resetDb() {
  await q('truncate opportunities, admins, students cascade')
  world().jar.clear()
  world().sent = []
  world().push = null
  world().after = []
  world().ip = `10.0.${Math.floor(++ip / 250)}.${ip % 250}`
}
export const jar = () => world().jar
/** Runs what the actions so far left for after their response. */
export const afterResponse = async () => { for (const fn of world().after.splice(0)) await fn() }
/** The phone messages sent since resetDb(). */
export const sent = () => world().sent
/** Makes the push service answer with an error status, for the addresses that `match`. */
export const failPush = (statusCode: number, match = '') => {
  world().push = (endpoint) => { if (endpoint.includes(match)) throw Object.assign(new Error('Received unexpected response code'), { statusCode }) }
}

const day = 864e5
export const inDays = (n: number) => new Date(Date.now() + n * day).toISOString()

async function insert(table: string, row: Record<string, any>) {
  const k = Object.keys(row)
  return (await q(`insert into ${table} (${k.join(',')}) values (${k.map((_, i) => '$' + (i + 1)).join(',')}) returning *`, Object.values(row)))[0]
}
let n = 0
export const makeOpp = (over: Record<string, any> = {}) =>
  insert('opportunities', { title: `Listing ${++n}`, type: 'Grant', deadline: inDays(10), external_url: 'https://forms.gle/open1', status: 'published', ...over })
export const STUDIES = { nile_student: true, level: '300', faculty: 'Engineering', department: 'Civil Engineering' }
/** The columns of someone who has not been asked about their studies yet. */
export const NOT_ASKED = { nile_student: null, level: null, faculty: null, department: null }
/** The same answers as the form sends them. */
export const studies = (over: Record<string, any> = {}) => ({ notNile: false, level: '300', faculty: 'Engineering', department: 'Civil Engineering', other: '', ...over })
export const makeStudent = (over: Record<string, any> = {}) =>
  insert('students', { name: 'Ada Obi', email: `person${++n}@test.local`, whatsapp: '2348031234567', consent_at: new Date().toISOString(), ...STUDIES, ...over })
export const makeAdmin = (over: Record<string, any> = {}) => insert('admins', { email: `exec${++n}@test.local`, password_hash: 'x', ...over })

/** A device with notifications on, turned on `days` from now (so -30 is a month ago). */
export const makeDevice = (student: { id: string }, name: string, days = -30) =>
  insert('push_subscriptions', { student_id: student.id, endpoint: `https://fcm.googleapis.com/${name}`, p256dh: 'B'.repeat(87), auth: 'a'.repeat(22), created_at: inDays(days) })

/** What a browser hands over when notifications are turned on. */
export const phone = (name: string) => ({ endpoint: `https://fcm.googleapis.com/fcm/send/${name}`, keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) } })

/** Puts a valid session cookie in the jar. An admin's also carries `v`, which ties it to their current password. */
export async function signInAs(role: 'student' | 'admin', row: { id: string; email: string; name?: string; password_hash?: string | null }, over: Record<string, unknown> = {}) {
  const v = role === 'admin' ? createHash('sha256').update(row.password_hash || '').digest('hex').slice(0, 16) : undefined
  const token = await new SignJWT({ sub: row.id, email: row.email, name: row.name || '', role, v, ...over }).setProtectedHeader({ alg: 'HS256' })
    .setAudience(role).setIssuedAt().setExpirationTime('7d').sign(new TextEncoder().encode(process.env.AUTH_SECRET))
  jar().set(role === 'admin' ? 'clbg_admin' : 'clbg_student', token)
  return token
}
