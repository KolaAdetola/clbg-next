// Shared by the browser and the server: the fixed lists and checks for applicant tracking.

export const HELP = ['Idea feedback', 'Pitch deck', 'Finding teammates', 'The application form', 'Other'] as const
export const STAGES_APPLICANT = ['New', 'Helping', 'Submitted', 'Won', 'Not selected'] as const
export type ApplicantStage = (typeof STAGES_APPLICANT)[number]
export const stageTone: Record<string, string> = { New: 'pill-soon', Helping: 'pill-ok', Submitted: 'pill-ok', Won: 'pill-ok', 'Not selected': 'pill-closed' }
/** What a person says they are, asked once after sign-up. */
export const KINDS = [['startup', 'Startup'], ['developer', 'Developer']] as const
export type Kind = (typeof KINDS)[number][0]
export const isKind = (v: unknown): v is Kind => KINDS.some(([k]) => k === v)
/** The answers to "How did it go?" about an application someone opened. */
export const ANSWERS = [['submitted', 'Submitted'], ['stuck', 'Stuck'], ['didnt_apply', "Didn't apply"]] as const
export type Answer = (typeof ANSWERS)[number][0]
export const APPLICANT_TYPES = [['student', 'Student'], ['startup', 'Startup']] as const

export const CONSENT_TEXT = 'I agree that Collective Labs admins can see the details I give here and which applications I open from this site, and contact me by email or WhatsApp about them.'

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
