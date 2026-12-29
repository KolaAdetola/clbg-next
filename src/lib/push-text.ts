import type { Due } from './notifications'
import { TZ, fmtDate } from './util'

export type PushMessage = { title: string; body: string; url: string; tag: string; ttl: number }

const short = (s: string, n = 80) => { const c = [...s]; return c.length > n ? c.slice(0, n - 1).join('').trimEnd() + '\u2026' : s }
const dayNumber = (d: string | Date) => Date.parse(new Date(d).toLocaleDateString('en-CA', { timeZone: TZ })) / 864e5
const longDay = (d: string) => fmtDate(d, { weekday: 'long', year: undefined })

/** One message about everything a person has due. `items` are all theirs, and never empty. */
export function messageFor(items: Due[], now = new Date()): PushMessage {
  const days = (d: string) => dayNumber(d) - dayNumber(now)
  const near = (d: string) => (days(d) <= 0 ? 'today' : days(d) === 1 ? 'tomorrow' : null)
  const closes = (i: Due) => `${short(i.title)} closes ${near(i.deadline) || 'on ' + fmtDate(i.deadline, { weekday: 'long', day: undefined, month: undefined, year: undefined })}`
  // held by the push service for a phone that is off: 2 days at most, and not past a deadline it is about
  const ends = items.filter((i) => i.kind !== 'follow_up').map((i) => (Date.parse(i.deadline) - +now) / 1000)
  const ttl = Math.max(60, Math.round(Math.min(2 * 86400, ...ends)))
  const [one] = items

  if (items.every((i) => i.kind === 'new_opportunity')) {
    const who = one.student_kind === 'developer' ? 'developers' : 'startups'
    if (items.length === 1) return { title: short(one.title), body: `A new opportunity for ${who}. Closes ${near(one.deadline) || longDay(one.deadline)}.`, url: `/o/${one.opportunity_id}`, tag: `new-${one.opportunity_id}`, ttl }
    const [a, b] = items.map((i) => short(i.title))
    return { title: `${items.length} new opportunities for ${who}`, body: items.length === 2 ? `${a} and ${b}.` : `${a}, ${b} and ${items.length - 2} more.`, url: '/account/opportunities', tag: `new-${one.opportunity_id}-and-more`, ttl }
  }

  // one line per application: its deadline if it has one, otherwise the question
  const deadlines = items.filter((i) => i.kind === 'deadline').sort((a, b) => Date.parse(a.deadline) - Date.parse(b.deadline))
  const due = [...deadlines, ...items.filter((i) => i.kind === 'follow_up' && !deadlines.some((d) => d.opportunity_id === i.opportunity_id))]
  const [first] = due
  if (due.length === 1) {
    return first.kind === 'deadline'
      ? { title: closes(first), body: 'You opened this application and have not marked it as submitted.', url: `/o/${first.opportunity_id}`, tag: `deadline-${first.opportunity_id}`, ttl }
      : { title: 'How did it go?', body: `You opened ${short(first.title)} on ${longDay(first.clicked_at || first.created_at)}.`, url: '/account/notifications', tag: `question-${first.opportunity_id}`, ttl }
  }
  const said = due.slice(0, 2).map((i) => (i.kind === 'deadline' ? closes(i) + '.' : `How did ${short(i.title)} go?`))
  if (due.length > 2) said.push(`And ${due.length - 2} more.`)
  return { title: `${due.length} applications need a look`, body: said.join(' '), url: '/account/notifications', tag: `daily-${dayNumber(now)}`, ttl }
}
