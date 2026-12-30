import 'server-only'
import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { hasDb, sql } from './db'
import { authSecret } from './secret'

/*
 * Admin accounts. New admins, and admins who forgot their password, get a link to set one themselves,
 * so nobody else ever knows it. Nothing about a link is stored: it is signed together with the password
 * the account has now, so it stops working once a password is set, after 24 hours, or when the person is removed.
 */
export type Admin = { id: string; email: string; password_hash: string }
export type AdminRow = { id: string; email: string; created_at: string; ready: boolean } // ready: they have set a password

const need = () => { if (!hasDb) throw new Error('Admin accounts need the database') }
const uuid = (v: unknown) => (typeof v === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v) ? v.toLowerCase() : null)

export async function getAdmin(id: unknown): Promise<Admin | null> {
  if (!hasDb || !uuid(id)) return null
  return ((await sql`select id, email, password_hash from admins where id = ${uuid(id)}`)[0] as Admin) || null
}

/** Everyone, in the order they were added. Never includes a password, not even a hashed one. */
export async function adminRows(): Promise<AdminRow[]> {
  need()
  return (await sql`select id, email, created_at, password_hash like '$2%' as ready from admins order by created_at, email`) as any
}

/** Adds someone with no password: what is stored is not a password hash, so nothing they type can match it. Null when they are already an admin. */
export async function addAdmin(email: string): Promise<Admin | null> {
  need()
  return ((await sql`insert into admins (email, password_hash) values (${email.toLowerCase()}, ${'not set ' + randomUUID()})
    on conflict (email) do nothing returning id, email, password_hash`)[0] as Admin) || null
}

/** `by` is the admin doing it. Everyone is locked first, so two admins who remove each other at the same moment cannot leave nobody. */
export async function removeAdmin(id: string, by: string): Promise<boolean> {
  need()
  if (!uuid(id) || uuid(id) === uuid(by)) return false
  return (await sql`with everyone as materialized (select id from admins order by id for update)
    delete from admins where id = ${uuid(id)} and (select count(*) from everyone where id = ${uuid(by)}) = 1 returning id`).length > 0
}

/** Saves a new password only if the account still has the one it had when this began, so a link used twice at once works once. */
export async function setAdminPassword(a: Admin, passwordHash: string): Promise<Admin | null> {
  need()
  return ((await sql`update admins set password_hash = ${passwordHash} where id = ${a.id} and password_hash = ${a.password_hash}
    returning id, email, password_hash`)[0] as Admin) || null
}

/** Goes into an admin's session, so changing the password ends every session from before. */
export const stamp = (a: { password_hash: string }) => createHash('sha256').update(a.password_hash).digest('hex').slice(0, 16)

/* ---------- links to set a password ---------- */
const DAY = 24 * 60 * 60
const sign = (a: Admin, until: string) => createHmac('sha256', authSecret()).update(`admin password|${a.id}|${until}|${a.password_hash}`).digest('hex')

/** Only digits and a to f, so no app cuts the address short: the id, when it ends (seconds), and the signature. */
export function makeLinkToken(a: Admin): string {
  const until = (Math.floor(Date.now() / 1000) + DAY).toString(16).padStart(8, '0')
  return a.id.replace(/-/g, '') + until + sign(a, until)
}

/** Whose link this is, without using it up. Null when it is not a link of ours, or no longer works. */
export async function linkOwner(token: unknown): Promise<Admin | null> {
  const m = /^([0-9a-f]{32})([0-9a-f]{8})([0-9a-f]{64})$/.exec(typeof token === 'string' ? token : '')
  if (!m || parseInt(m[2], 16) * 1000 <= Date.now()) return null
  const a = await getAdmin(m[1].replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-'))
  return a && timingSafeEqual(Buffer.from(sign(a, m[2])), Buffer.from(m[3])) ? a : null
}
