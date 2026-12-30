import Link from 'next/link'
import { notFound } from 'next/navigation'
import { adminPage } from '@/lib/auth'
import { hasDb } from '@/lib/db'
import { getApplicant, listAdmins } from '@/lib/applicants'
import { answerLabel, answerTone, kindLabel, showWhatsapp, stageTone, whatsappTo } from '@/lib/people'
import { facultyName, levelName } from '@/lib/studies'
import { fmtDate, fmtDateTime } from '@/lib/util'
import NeedsDb from '@/components/NeedsDb'
import DeadlinePill from '@/components/DeadlinePill'
import { ApplicantEditor, ResetLink } from '@/components/ApplicantEditor'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Applicant | Collective Lab Opportunities' }

export default async function ApplicantPage({ params }: { params: Promise<{ id: string }> }) {
  await adminPage()
  if (!hasDb) return <div className="card p-6"><NeedsDb what="Applicant tracking" /></div>
  const { id } = await params
  const [a, admins] = await Promise.all([getApplicant(id), listAdmins()])
  if (!a) notFound()
  const wa = whatsappTo(a)
  const row = (k: string, v: React.ReactNode) => <div className="grid gap-x-6 gap-y-0.5 border-b border-line py-3 last:border-b-0 sm:grid-cols-[150px_1fr]"><dt className="text-[13.5px] text-[#596277]">{k}</dt><dd className="m-0 min-w-0 break-words">{v}</dd></div>
  return (
    <>
      <Link href="/admin/applicants" className="-mt-2 inline-flex min-h-[44px] items-center text-sm font-medium text-muted hover:text-navy">&larr; Applicants</Link>
      <div className="mb-5 mt-1 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[28px] font-extrabold md:text-[34px]">{a.name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-muted">{(a.clicked_at || a.answer) && <span className={'pill ' + (a.answer ? answerTone[a.answer] : '')}>{answerLabel(a.answer)}</span>}{a.stage && a.stage !== 'Submitted' && <span className={`pill ${stageTone[a.stage] || ''}`}>{a.stage}</span>} {[a.kind && kindLabel(a.kind), a.team_name].filter(Boolean).join(', ')}</p>
        </div>
        {wa && <a className="btn" href={wa} target="_blank" rel="noreferrer">Message on WhatsApp</a>}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-6">
        <div className="grid content-start gap-4 lg:gap-6">
          <section aria-labelledby="app" className="card px-5 py-6 md:px-7">
            <h2 id="app" className="text-[19px] font-bold">Application</h2>
            <dl className="m-0 mt-2">
              {row('Opportunity', <span className="flex flex-wrap items-center gap-2"><Link href={`/o/${a.opportunity_id}`} className="inline-flex min-h-[44px] items-center font-semibold text-navy underline">{a.title}</Link><DeadlinePill o={{ deadline: a.deadline, status: a.opp_status }} /></span>)}
              {row('Closes', fmtDate(a.deadline))}
              {row('Opened', a.clicked_at ? `${fmtDateTime(a.clicked_at)}. This means they went to the organiser's page, not that they sent anything.` : 'Not opened from this site')}
              {row('How did it go?', a.clicked_at || a.answer ? answerLabel(a.answer) : 'Not asked')}
              {a.answer === 'stuck' && row('Stuck on', <span className="whitespace-pre-wrap">{a.stuck_note || 'They did not say'}</span>)}
            </dl>
          </section>
          {a.request_id && <section aria-labelledby="req" className="card px-5 py-6 md:px-7">
            <h2 id="req" className="text-[19px] font-bold">Request for help</h2>
            <dl className="m-0 mt-2">
              {row('Applying as', a.applicant_type === 'startup' ? 'Startup' : 'Student')}
              {row('Team', a.team_name || 'Not given')}
              {row('Idea', <span className="whitespace-pre-wrap">{a.idea || 'Not given'}</span>)}
              {row('Help needed', a.help.length ? a.help.join(', ') : 'Not given')}
              {row('Asked on', `${fmtDateTime(a.asked_at)}${a.source === 'manual' ? ', added by an exec' : ''}`)}
            </dl>
          </section>}
          <section aria-labelledby="who" className="card px-5 py-6 md:px-7">
            <h2 id="who" className="text-[19px] font-bold">Details</h2>
            <dl className="m-0 mt-2">
              {row('Type', kindLabel(a.kind))}
              {a.nile_student ? <>
                {row('Level', a.level ? levelName(a.level) : 'Not given')}
                {row('Faculty', a.faculty ? facultyName(a.faculty) : 'Not given')}
                {row('Department', a.department || 'Not given')}
              </> : row('Studies', a.nile_student === false ? 'Not a Nile student' : 'Not given yet. They are asked at their next visit.')}
              {row('Email', <a href={`mailto:${a.email}`} className="inline-flex min-h-[44px] items-center text-navy underline">{a.email}</a>)}
              {row('WhatsApp', showWhatsapp(a.whatsapp) || 'Not given')}
              {row('Consent', a.consent_at ? `Agreed to be contacted on ${fmtDate(a.consent_at)}` : 'Added by an exec, so they have not ticked the consent box yet')}
            </dl>
          </section>
        </div>
        <div className="grid content-start gap-4 lg:gap-6">
          <section aria-labelledby="track" className="card px-5 py-6 md:px-7">
            <h2 id="track" className="mb-4 text-[19px] font-bold">Tracking</h2>
            {!a.request_id || !a.stage ? <p className="m-0 text-sm text-muted">They have not asked for help, so there is nothing to track yet. If they tell you they are stuck, a request appears here.</p> : <ApplicantEditor id={a.request_id} stage={a.stage} assigned={a.assigned_admin_id || ''} notes={a.notes || ''} admins={admins} />}
          </section>
          <section aria-labelledby="pw" className="card px-5 py-6 md:px-7">
            <h2 id="pw" className="mb-2 text-[19px] font-bold">Password</h2>
            <ResetLink id={a.id} hasPassword={a.has_password} />
          </section>
        </div>
      </div>
    </>
  )
}
