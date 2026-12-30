// Shared by the browser and the server: the fixed lists and checks for applicant tracking.
import type { Audience } from './types'

export const HELP = ['Idea feedback', 'Pitch deck', 'Finding teammates', 'The application form', 'Other'] as const
export const STAGES_APPLICANT = ['New', 'Helping', 'Submitted', 'Won', 'Not selected'] as const
export type ApplicantStage = (typeof STAGES_APPLICANT)[number]
export const stageTone: Record<string, string> = { New: 'pill-soon', Helping: 'pill-ok', Submitted: 'pill-ok', Won: 'pill-ok', 'Not selected': 'pill-closed' }
/** What a person says they are, asked once after sign-up. */
export const KINDS = [['startup', 'Startup'], ['developer', 'Developer']] as const
export type Kind = (typeof KINDS)[number][0]
export const isKind = (v: unknown): v is Kind => KINDS.some(([k]) => k === v)
/** Who a listing is for. It decides what people see first; everyone can still see every listing. */
export const AUDIENCES: readonly [Audience, string][] = [['startup', 'Startups'], ['developer', 'Developers'], ['both', 'Both']]
export const audienceLabel = (a: Audience) => (a === 'both' ? 'Startups and developers' : a === 'startup' ? 'Startups' : 'Developers')
/** Reads what someone typed in a sheet or sent in a form. Anything unclear is for both. */
export function parseAudience(v: unknown): Audience {
  const s = String(v ?? '').toLowerCase()
  const startup = /\bstart-?ups?\b/.test(s), developer = /\bdev(eloper)?s?\b/.test(s)
  return startup === developer ? 'both' : startup ? 'startup' : 'developer'
}
/** The answers to "How did it go?" about an application someone opened. */
export const ANSWERS = [['submitted', 'Submitted'], ['stuck', 'Stuck'], ['didnt_apply', "Didn't apply"]] as const
export type Answer = (typeof ANSWERS)[number][0]
export const answerLabel = (a: Answer | null) => ANSWERS.find(([k]) => k === a)?.[1] ?? 'No answer'
export const answerTone: Record<Answer, string> = { submitted: 'pill-ok', stuck: 'pill-urgent', didnt_apply: 'pill-closed' }
export const kindLabel = (k: Kind | null) => KINDS.find(([v]) => v === k)?.[1] ?? 'Not given'

/** The ready WhatsApp message to someone who opened an application. */
export const followUpMessage = (name: string, title: string) => `Hello ${name.trim().split(/\s+/)[0]}, this is Collective Lab. How did your application go for "${title}"?`
type Messaged = { clicked_at: string | null; stage: ApplicantStage | null; answer: Answer | null }
const asksHowItWent = (a: Messaged) => !!a.clicked_at && a.stage !== 'New' && a.stage !== 'Helping' && a.answer !== 'stuck'
/** The button that opens the message below, named after what the message says. */
export const messageLabel = (a: Messaged) => (asksHowItWent(a) ? 'Ask how it went' : 'Message about help')
/** WhatsApp link with the message that fits: about their request while they are waiting for help, otherwise "How did it go?". */
export function whatsappTo(a: Messaged & { whatsapp: string | null; name: string; title: string }): string | null {
  if (!a.whatsapp) return null
  const text = asksHowItWent(a) ? followUpMessage(a.name, a.title) : `Hello ${a.name.trim().split(/\s+/)[0]}, this is Collective Lab, about your request for help with "${a.title}".`
  return `https://wa.me/${a.whatsapp}?text=${encodeURIComponent(text)}`
}
/** First and last initials, for the circle beside a name. */
export function initials(name: string) {
  const all = name.split(/\s+/).map((w) => w.match(/\p{L}\p{M}*/u)?.[0]).filter(Boolean)
  return (all.length > 1 ? all[0]! + all.at(-1) : all[0] || '?').toUpperCase()
}
export const APPLICANT_TYPES = [['student', 'Student'], ['startup', 'Startup']] as const

export const CONSENT_TEXT = 'I agree that Collective Lab stores the details I give, including my level, faculty and department, and which applications I open from this site. Collective Lab staff can see them, and contact me by email or WhatsApp about them.'

// Nigerian numbers are often written 0803 123 4567; WhatsApp links need 2348031234567.
export function normaliseWhatsapp(input: string): string | null {
  let d = String(input || '').replace(/\D/g, '')
  if (d.startsWith('00')) d = d.slice(2)
  if (d.length === 11 && d.startsWith('0')) d = '234' + d.slice(1)
  return d.length >= 10 && d.length <= 15 ? d : null
}
export const showWhatsapp = (d?: string | null) => (d ? '+' + d : '')
export const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)
export const MIN_PASSWORD = 8
export const MIN_ADMIN_PASSWORD = 10
