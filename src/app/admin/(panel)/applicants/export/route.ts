import { getAdminSession } from '@/lib/auth'
import { hasDb } from '@/lib/db'
import { listApplicants } from '@/lib/applicants'
import { answerLabel, kindLabel, showWhatsapp } from '@/lib/people'
import { fmtDate } from '@/lib/util'

export const dynamic = 'force-dynamic'

// A spreadsheet treats cells starting with = + - @ as formulas; prefix them so a name cannot run one.
const cell = (v: unknown) => {
  let s = String(v || '')
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

// CSV of the Applicants list, with the same filters as the page. Admins only (the middleware also guards /admin).
export async function GET(req: Request) {
  if (!(await getAdminSession())) return new Response('Not signed in as an admin', { status: 401 })
  if (!hasDb) return new Response('Applicant tracking needs the database', { status: 404 })
  const p = new URL(req.url).searchParams
  const rows = await listApplicants(Object.fromEntries(['opportunity', 'stage', 'help', 'q', 'type', 'level', 'faculty', 'answer'].map((k) => [k, p.get(k) || ''])))
  const head = ['Name', 'Email', 'WhatsApp', 'Nile student', 'Level', 'Faculty', 'Department', 'Type', 'Opportunity', 'Deadline', 'Opened on', 'Answer', 'Stuck on', 'Applying as', 'Team', 'Idea', 'Help needed', 'Stage', 'Assigned to', 'Private notes', 'Added by', 'Asked on']
  const lines = rows.map((r) => [r.name, r.email, showWhatsapp(r.whatsapp), r.nile_student == null ? 'Not asked yet' : r.nile_student ? 'Yes' : 'No', r.level, r.faculty, r.department, kindLabel(r.kind), r.title, fmtDate(r.deadline), r.clicked_at && fmtDate(r.clicked_at), (r.clicked_at || r.answer) && answerLabel(r.answer), r.answer === 'stuck' && r.stuck_note,
    r.applicant_type && (r.applicant_type === 'startup' ? 'Startup' : 'Student'), r.team_name, r.idea,
    r.help.join('; '), r.stage, r.assigned_email, r.notes, r.source === 'manual' ? 'Exec' : 'Self', r.asked_at && fmtDate(r.asked_at)].map(cell).join(','))
  const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' })
  return new Response('\uFEFF' + [head.join(','), ...lines].join('\r\n'), {
    headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="applicants-${day}.csv"`, 'cache-control': 'no-store' },
  })
}
