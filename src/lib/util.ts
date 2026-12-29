import { parseAudience } from './people'

export const TYPES = ['Competition', 'Grant', 'Funding', 'Accelerator', 'Incubator', 'Internship', 'Event', 'Other']
export const STAGES = ['Idea', 'Prototype', 'Launched', 'Making revenue']
export const PUBLIC_URL = (process.env.NEXT_PUBLIC_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/$/, '')
export const TZ = 'Africa/Lagos'

export function isClosed(o: any) {
  return o.status === 'closed' || new Date(o.deadline).getTime() < Date.now()
}

export const daysLeft = (d) => Math.ceil((new Date(d).getTime() - Date.now()) / 864e5)
// whole days remaining, the same count timeLeft() shows on the dashboard and board
export const wholeDaysLeft = (d: any) => Math.floor((new Date(d).getTime() - Date.now()) / 864e5)

// drop tracking tags (utm_*, fbclid, gclid) so they are not printed on fliers
export function cleanUrl(url: string) {
  try {
    const u = new URL(url)
    const bad = [...u.searchParams.keys()].filter((k) => /^(utm_.*|fbclid|gclid)$/i.test(k))
    if (!bad.length) return url
    bad.forEach((k) => u.searchParams.delete(k))
    return u.href
  } catch { return url }
}

export function timeLeft(deadline: any) {
  const ms = new Date(deadline).getTime() - Date.now()
  if (ms <= 0) return { closed: true, label: 'Closed', level: 'closed' }
  const hours = Math.floor(ms / 36e5)
  const days = Math.floor(ms / 864e5)
  if (hours < 24) return { closed: false, label: hours <= 1 ? 'Closes within the hour' : `Closes in ${hours} hours`, level: 'urgent' }
  if (days <= 3) return { closed: false, label: `${days} day${days > 1 ? 's' : ''} left`, level: 'urgent' }
  if (days <= 7) return { closed: false, label: `${days} days left`, level: 'soon' }
  return { closed: false, label: `${days} days left`, level: 'ok' }
}

export const fmtDate = (d: any, opts: any = {}) =>
  new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ, ...opts })
export const fmtDateTime = (d: any) =>
  new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: TZ })

// yyyy-mm-dd in Lagos time, for <input type="date">
export const toDateInput = (d: any) => (d ? new Date(d).toLocaleDateString('en-CA', { timeZone: TZ }) : '')
// End of the chosen day, Lagos time (UTC+1, no DST)
export const endOfDayISO = (ymd: string) => new Date(`${ymd}T23:59:00+01:00`).toISOString()

export const oppLink = (id) => `${PUBLIC_URL}/o/${id}`

// The flier's QR code and printed address: the listing page, so everyone applies through this site.
// null while a new opportunity is being written, because it has no page yet.
export const flierLink = (o: any): string | null => (o.id ? oppLink(o.id) : null)

// The organiser's address saved on a listing, ready for a redirect; null when there is none or it is not a web address
export function savedLink(o: any): string | null {
  try { const u = new URL(o.external_url); return /^https?:$/.test(u.protocol) ? u.href : null } catch { return null }
}

export function whatsappCaption(o: any, mode: any = 'new') {
  const left = wholeDaysLeft(o.deadline)
  const head = mode === 'reminder'
    ? `*REMINDER: ${left <= 0 ? 'closes today' : left === 1 ? 'closes tomorrow' : `${left} days left`}*\n\n`
    : ''
  const lines = [head + `*${o.title.toUpperCase()}*`, '']
  lines.push(`${o.type}${o.organiser ? ` | ${o.organiser}` : ''}`, '')
  if (o.offer) lines.push(`*What winning is worth:* ${o.offer}`)
  if (o.sectors?.length) lines.push(`*Sectors:* ${o.sectors.join(', ')}`)
  if (o.eligibility) lines.push(`*Who can apply:* ${o.eligibility}`)
  lines.push(`*Deadline:* ${fmtDate(o.deadline, { weekday: 'long' })}`, '')
  if (mode !== 'reminder' && o.description) lines.push(o.description.length > 280 ? o.description.slice(0, 277) + '...' : o.description, '')
  lines.push(`*Apply here:* ${oppLink(o.id)}`, '')
  lines.push(mode === 'reminder' ? 'Do not miss it. Share with a friend who is building.' : '_Collective Labs, Nile University_')
  return lines.join('\n')
}

/* ---------- CSV ---------- */
export function parseCSV(text: any) {
  const rows = []
  let row = [], cur = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++ }
      else if (c === '"') q = false
      else cur += c
    } else if (c === '"') q = true
    else if (c === ',') { row.push(cur); cur = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(cur); cur = ''
      if (row.some((x) => x.trim() !== '')) rows.push(row)
      row = []
    } else cur += c
  }
  row.push(cur)
  if (row.some((x) => x.trim() !== '')) rows.push(row)
  return rows
}

export function toCSV(rows: any) {
  const esc = (v) => {
    const s = v == null ? '' : String(v)
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return rows.map((r) => r.map(esc).join(',')).join('\n')
}

/* ---------- Import mapping (sheet rows or markdown blocks -> opportunities) ---------- */
const ALIASES = {
  title: ['title', 'name', 'opportunity', 'opportunity name', 'competition'],
  type: ['type', 'category', 'kind'],
  organiser: ['organiser', 'organizer', 'organisation', 'organization', 'host', 'company', 'by'],
  offer: ['offer', 'prize', 'prizes', 'reward', 'benefit', 'benefits', 'funding', 'what is on offer', 'whats on offer', "what's on offer"],
  eligibility: ['eligibility', 'who can apply', 'requirements', 'eligible'],
  deadline: ['deadline', 'closing date', 'close date', 'due date', 'date', 'closes'],
  external_url: ['link', 'url', 'apply link', 'application link', 'apply', 'website'],
  sectors: ['sectors', 'sector', 'industry', 'industries'],
  stages: ['stages', 'stage'],
  audience: ['for', 'audience', 'who it is for'],
  description: ['description', 'details', 'about', 'summary'],
}
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim()
export const keyFor = (h) => { const n = norm(h); return Object.keys(ALIASES).find((k) => ALIASES[k].includes(n)) }

// Every imported deadline becomes 23:59 Lagos time on its calendar date, whatever the browser's time zone.
// Returns an ISO string, or null if the value is not a real date.
export function parseDeadline(v: any): string | null {
  if (v == null || v === '') return null
  // Excel date cells arrive as Dates at midnight UTC, so read the UTC calendar date
  if (v instanceof Date) return isNaN(v.getTime()) ? null : lagosEnd(v.getUTCFullYear(), v.getUTCMonth() + 1, v.getUTCDate())
  const s = String(v).trim().toLowerCase().replace(TIME, '').replace(/(\d)(?:st|nd|rd|th)\b/, '$1')
  let m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4}|\d{2})$/) // dd/mm/yyyy (Nigerian format)
  if (m) return lagosEnd(year(m[3]), +m[2], +m[1])
  m = s.match(/^(\d{4})[\/.-](\d{1,2})[\/.-](\d{1,2})$/) // yyyy-mm-dd
  if (m) return lagosEnd(+m[1], +m[2], +m[3])
  m = s.match(/^(?:[a-z]+,? )?(\d{1,2})[ -](?:of )?([a-z]{3,9})[ ,-]+(\d{4}|\d{2})$/) // 31 January 2027, 31-Jan-27
  if (m) return lagosEnd(year(m[3]), monthOf(m[2]), +m[1])
  m = s.match(/^(?:[a-z]+,? )?([a-z]{3,9}) (\d{1,2})[ ,]+(\d{4})$/) // January 31, 2027
  // anything else, such as "31 January" with no year or "Rolling", is left for a person to read: new Date() would guess
  return m ? lagosEnd(+m[3], monthOf(m[1]), +m[2]) : null
}
// a time written after a date is dropped, because every deadline is the end of its day
const TIME = /(?:,? (?:at )?|t)\d{1,2}(?::\d{2}(?::\d{2}(?:\.\d+)?)?(?: ?[ap]m)?| ?[ap]m)(?:z|[+-]\d{2}:?\d{2}| \(?[a-z]{2,4}\)?)?$/
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
const monthOf = (s: string) => MONTHS.findIndex((m) => m.startsWith(s)) + 1 // 0 is not a month, so lagosEnd refuses it
const year = (s: string) => (s.length === 2 ? 2000 + +s : +s)
function lagosEnd(y: number, mo: number, d: number) {
  const t = new Date(Date.UTC(y, mo - 1, d))
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d) return null // e.g. 31/02/2027
  return endOfDayISO(`${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`)
}

function build(obj: any) {
  const o: any = { type: 'Competition', status: 'draft' }
  for (const [h, v] of Object.entries(obj)) {
    const k = keyFor(h)
    if (!k || v == null || String(v).trim() === '') continue
    if (k === 'deadline') { o.deadline = parseDeadline(v); if (!o.deadline) o.deadline_text = String(v).trim() }
    else if (k === 'audience') o.audience = parseAudience(v)
    else if (k === 'type') o.type = TYPES.find((t) => t.toLowerCase() === String(v).trim().toLowerCase()) || 'Other'
    else if (k === 'sectors') o.sectors = String(v).split(/[,;]/).map((x) => x.trim()).filter(Boolean)
    else if (k === 'stages') o.stages = String(v).split(/[,;]/).map((x) => STAGES.find((s) => s.toLowerCase() === x.trim().toLowerCase())).filter(Boolean)
    else if (k === 'external_url') { const u = String(v).trim(); o.external_url = /^https?:\/\//i.test(u) ? u : 'https://' + u.replace(/^\/+/, '') }
    else o[k] = String(v).trim()
  }
  return o
}

// Rows without a title are kept, so the preview can say why they are skipped.
export function rowsToOpportunities(rows: any) {
  if (!rows.length) return []
  const head = rows[0].map((h) => String(h ?? ''))
  return rows.slice(1).filter((r) => r.some((c) => String(c ?? '').trim())).map((r) => build(Object.fromEntries(head.map((h, i) => [h, r[i]]))))
}

// Markdown format: each opportunity is a "## Title" block followed by "Key: value" lines.
export function markdownToOpportunities(md: any) {
  const blocks = md.replace(/\r\n?/g, '\n').split(/^\s*##[ \t]+/m).slice(1)
  return blocks.map((b) => {
    const [first, ...rest] = b.split('\n')
    const obj = { title: first.trim() }
    let last = null
    for (const line of rest) {
      const m = line.match(/^\s*[-*]?\s*\**([A-Za-z' ]+?)\**\s*:\**\s*(.*)$/)
      if (m && keyFor(m[1])) { last = m[1]; obj[last] = m[2].trim() }
      else if (last && line.trim()) obj[last] += ' ' + line.trim()
    }
    return build(obj)
  })
}

export function download(filename: any, text: any, mime: any = 'text/csv') {
  const url = URL.createObjectURL(new Blob([text], { type: mime }))
  const a = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** What comes after "?" in an address, in one fixed order, from the browser's reading of it or a page's searchParams. */
export function queryKey(p: URLSearchParams | Record<string, string | string[] | undefined>): string {
  const all = new URLSearchParams(p instanceof URLSearchParams ? p : Object.entries(p).flatMap(([k, v]) => (v === undefined ? [] : [v].flat().map((x) => [k, x]))))
  all.sort()
  return all.toString()
}
