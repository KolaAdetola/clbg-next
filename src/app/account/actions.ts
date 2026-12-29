'use server'
import { revalidatePath } from 'next/cache'
import { hasDb, getOpportunity } from '@/lib/db'
import { afterSignIn, currentStudent, hasType, startStudentSession, signOutStudent, hashPassword, checkPassword } from '@/lib/auth'
import { retryAfter, recordFailure, clearFailures, take, minutesLeft } from '@/lib/ratelimit'
import { clientIp, safeNext } from '@/lib/request-info'
import * as people from '@/lib/applicants'
import { answerClick, stuckClick } from '@/lib/clicks'
import { markRead } from '@/lib/notifications'
import { forgetDevice, notifyStep, pushKey, saveDevice, type DeviceInput } from '@/lib/push'
import { HELP, MIN_PASSWORD, isKind, normaliseWhatsapp, validEmail, type Kind } from '@/lib/people'
import { readStudies, type StudyForm } from '@/lib/studies'
import { isClosed } from '@/lib/util'

type Result = { ok: boolean; error?: string; next?: string }
const OFF: Result = { ok: false, error: 'Accounts are not available in demo mode. They need the database.' }
const OUT: Result = { ok: false, error: 'You have been signed out. Reload the page to sign in again.' }
const str = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max)

export async function signUpAction(f: { name: string; email: string; whatsapp: string; password: string; consent: boolean; website?: string; next?: string }): Promise<Result> {
  if (!hasDb) return OFF
  // the "website" field is hidden from people; bots that fill every field are turned away
  if (f.website) return { ok: false, error: 'Something went wrong. Please try again.' }
  const name = str(f.name, 100), email = str(f.email, 200).toLowerCase(), whatsapp = normaliseWhatsapp(f.whatsapp)
  if (!name) return { ok: false, error: 'Enter your name.' }
  if (!validEmail(email)) return { ok: false, error: 'Enter a valid email address.' }
  if (!whatsapp) return { ok: false, error: 'Enter your WhatsApp number, for example 0803 123 4567.' }
  if (String(f.password || '').length < MIN_PASSWORD) return { ok: false, error: `Use a password of at least ${MIN_PASSWORD} characters.` }
  if (String(f.password).length > 200) return { ok: false, error: 'That password is too long.' }
  if (!f.consent) return { ok: false, error: 'Tick the box to agree that Collective Labs can see your details and contact you.' }
  // counted only once the form is filled in properly; a whole campus can share one connection
  const ip = await clientIp()
  if (!take('signup:' + ip, 60, 60 * 60 * 1000)) return { ok: false, error: `Too many new accounts from this connection. Try again in ${minutesLeft('signup:' + ip)} minutes.` }
  const existing = await people.findStudentByEmail(email)
  if (existing) return { ok: false, error: existing.password_hash ? 'An account with this email already exists. Sign in instead.' : 'Collective Labs has already added this email. Ask an exec for a link to set your password.' }
  const s = await people.createStudent({ name, email, whatsapp, password_hash: await hashPassword(f.password) })
  if (!s) return { ok: false, error: 'An account with this email already exists. Sign in instead.' }
  await startStudentSession(s)
  revalidatePath('/', 'layout')
  return { ok: true, next: afterSignIn(s, f.next) }
}

/** The questions after sign-up: startup or developer, and what they study. Accounts from before apply tracking also agree to it here, once. */
export async function welcomeAction(f: { kind: Kind; studies: StudyForm; consent: boolean; next?: string }): Promise<Result> {
  if (!hasDb) return OFF
  const s = await currentStudent()
  if (!s) return OUT
  if (!isKind(f.kind)) return { ok: false, error: 'Choose startup or developer.' }
  const studies = readStudies(f.studies)
  if (!studies.value) return { ok: false, error: studies.error }
  if (!s.tracking_consent_at && !f.consent) return { ok: false, error: 'Tick the box to agree before you continue.' }
  await people.saveWelcome(s.id, f.kind, studies.value)
  revalidatePath('/', 'layout')
  return { ok: true, next: await notifyStep(s.id, safeNext(f.next)) }
}

export async function setKindAction(kind: Kind): Promise<Result> {
  if (!hasDb) return OFF
  const s = await currentStudent()
  if (!s) return OUT
  if (!isKind(kind)) return { ok: false, error: 'Choose startup or developer.' }
  await people.setKind(s.id, kind)
  revalidatePath('/', 'layout')
  return { ok: true }
}

export async function setStudiesAction(f: StudyForm): Promise<Result> {
  if (!hasDb) return OFF
  const s = await currentStudent()
  if (!s) return OUT
  const studies = readStudies(f)
  if (!studies.value) return { ok: false, error: studies.error }
  await people.setStudies(s.id, studies.value)
  revalidatePath('/', 'layout')
  return { ok: true }
}

export async function studentSignInAction(email: string, password: string, next?: string): Promise<Result> {
  if (!hasDb) return OFF
  const ip = await clientIp(), key = str(email, 200).toLowerCase()
  const wait = retryAfter('student', ip, key)
  if (wait) return { ok: false, error: `Too many failed attempts. Try again in ${Math.ceil(wait / 60)} minute${wait > 60 ? 's' : ''}.` }
  const s = await people.findStudentByEmail(str(email, 200))
  const ok = await checkPassword(String(password || ''), s?.password_hash)
  if (!s || !s.password_hash || !ok) { recordFailure('student', ip, key); return { ok: false, error: 'Wrong email or password.' } }
  clearFailures('student', ip, key)
  await startStudentSession(s)
  revalidatePath('/', 'layout')
  return { ok: true, next: afterSignIn(s, next) }
}

export async function studentSignOutAction() { await signOutStudent(); revalidatePath('/', 'layout') }

export async function requestHelpAction(opportunityId: string, f: { applicant_type: string; team_name: string; idea: string; help: string[] }): Promise<Result> {
  if (!hasDb) return OFF
  const s = await currentStudent()
  if (!s) return OUT
  const o = await getOpportunity(opportunityId)
  if (!o || o.status !== 'published' || isClosed(o)) return { ok: false, error: 'This opportunity is no longer open.' }
  if (!take('help:' + s.id, 10, 60 * 60 * 1000)) return { ok: false, error: 'You have sent a lot of requests. Try again in an hour.' }
  const idea = str(f.idea, 2000)
  const help = (f.help || []).filter((h) => (HELP as readonly string[]).includes(h))
  if (!idea) return { ok: false, error: 'Tell us about your idea in a sentence or two.' }
  if (!help.length) return { ok: false, error: 'Choose at least one thing you need help with.' }
  const made = await people.createRequest(s.id, o.id, { applicant_type: f.applicant_type === 'startup' ? 'startup' : 'student', team_name: str(f.team_name, 120) || null, idea, help })
  if (!made) return { ok: false, error: 'You have already asked for help with this one. See My applications.' }
  revalidatePath('/account', 'layout'); revalidatePath('/admin', 'layout')
  return { ok: true, next: '/account' }
}

export async function markSubmittedAction(requestId: string): Promise<Result> {
  const s = await currentStudent()
  if (!s) return OUT
  const ok = await people.markSubmitted(s.id, requestId)
  revalidatePath('/account', 'layout'); revalidatePath('/admin', 'layout')
  return ok ? { ok } : { ok, error: 'This one can no longer be changed.' }
}

const FINAL: Result = { ok: false, error: 'This one can no longer be changed.' }

/** "How did it go?" for an application this person opened. */
export async function answerAction(opportunityId: string, answer: 'submitted' | 'didnt_apply'): Promise<Result> {
  if (!hasDb) return OFF
  const s = await currentStudent()
  if (!s) return OUT
  if (!['submitted', 'didnt_apply'].includes(answer)) return { ok: false, error: 'Choose one of the answers.' }
  if (!(await answerClick(s.id, opportunityId, answer))) return FINAL
  revalidatePath('/account', 'layout'); revalidatePath('/admin', 'layout')
  return { ok: true }
}

/** "Stuck (I need help)": says what they need, which becomes a help request. */
export async function stuckAction(opportunityId: string, f: { help: string[]; note: string }): Promise<Result> {
  if (!hasDb) return OFF
  const s = await currentStudent()
  if (!s) return OUT
  const help = HELP.filter((h) => (f.help || []).includes(h))
  if (!help.length) return { ok: false, error: 'Choose at least one thing you need help with.' }
  const o = await getOpportunity(opportunityId)
  if (!o || o.status !== 'published' || isClosed(o)) return { ok: false, error: 'This opportunity has closed, so Collective Labs can no longer help with it.' }
  if (!take('help:' + s.id, 10, 60 * 60 * 1000)) return { ok: false, error: 'You have sent a lot of requests. Try again in an hour.' }
  if (!(await stuckClick(s.id, o.id, help, str(f.note, 2000) || null))) return FINAL
  revalidatePath('/account', 'layout'); revalidatePath('/admin', 'layout')
  return { ok: true }
}

export async function markReadAction(): Promise<void> {
  if (!hasDb) return
  const s = await currentStudent()
  if (s) await markRead(s.id)
}

/** "Turn on notifications": called with the address this browser was given, after the person said yes to the browser's question. */
export async function turnOnAction(d: DeviceInput): Promise<Result> {
  if (!pushKey()) return { ok: false, error: 'Phone notifications are not available right now.' }
  const s = await currentStudent()
  if (!s) return OUT
  // new listings go to one type or the other, so without an answer they would never arrive
  if (!hasType(s)) return { ok: false, error: 'First tell us whether you are a startup or a developer.' }
  if (!take('push:' + s.id, 20, 60 * 60 * 1000)) return { ok: false, error: 'You have turned this on and off a lot. Try again in an hour.' }
  if (!(await saveDevice(s.id, d))) return { ok: false, error: 'This browser gave an address we cannot use. Try Chrome, Edge, Firefox or Safari.' }
  revalidatePath('/account', 'layout')
  return { ok: true }
}

export async function turnOffAction(): Promise<Result> {
  if (!hasDb) return OFF
  const s = await currentStudent()
  await forgetDevice() // also when the session has ended: they asked for it to stop
  revalidatePath('/account', 'layout')
  return s ? { ok: true } : OUT
}

export async function deleteAccountAction(password: string): Promise<Result> {
  const s = await currentStudent()
  if (!s) return OUT
  const row = await people.getStudent(s.id)
  if (!row || !(await checkPassword(String(password || ''), row.password_hash))) return { ok: false, error: 'That password is not right.' }
  await people.deleteStudent(s.id)
  await signOutStudent()
  revalidatePath('/', 'layout')
  return { ok: true, next: '/account/deleted' }
}

export async function resetPasswordAction(token: string, password: string): Promise<Result> {
  if (!hasDb) return OFF
  const ip = await clientIp()
  if (!take('reset:' + ip, 10, 15 * 60 * 1000)) return { ok: false, error: 'Too many attempts. Try again in a few minutes.' }
  if (String(password || '').length < MIN_PASSWORD) return { ok: false, error: `Use a password of at least ${MIN_PASSWORD} characters.` }
  const s = await people.useResetToken(String(token || ''), await hashPassword(password))
  if (!s) return { ok: false, error: 'This link has expired or was already used. Ask a Collective Labs exec for a new one.' }
  await startStudentSession(s)
  revalidatePath('/', 'layout')
  return { ok: true, next: afterSignIn(s) }
}
