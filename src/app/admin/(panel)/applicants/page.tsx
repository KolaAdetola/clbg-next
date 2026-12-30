import Link from 'next/link'
import { Suspense } from 'react'
import { adminPage } from '@/lib/auth'
import { hasDb, listOpportunities } from '@/lib/db'
import { listApplicants, opportunityCounts, type Applicant } from '@/lib/applicants'
import { ANSWERS, STAGES_APPLICANT, answerLabel, answerTone, initials, isKind, kindLabel, messageLabel, stageTone, whatsappTo } from '@/lib/people'
import { isFaculty, isLevel, studyLines } from '@/lib/studies'
import { fmtDate, queryKey } from '@/lib/util'
import PageBand from '@/components/PageBand'
import EmptyState from '@/components/EmptyState'
import NeedsDb from '@/components/NeedsDb'
import ApplicantFilters from '@/components/ApplicantFilters'
import { LinkMoving, PageMoving } from '@/components/KeepMoving'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Applicants | Collective Lab Opportunities' }

type SP = Promise<Record<string, string | string[] | undefined>>
const TABS: [string, string][] = [['', 'All'], ['stuck', 'Stuck'], ['none', 'No answer'], ['submitted', 'Submitted'], ['didnt_apply', "Didn't apply"]]
const day = (d: string) => fmtDate(d, { month: 'short', year: undefined })

// Everyone who opened an application or asked Collective Lab for help, in one list, or counted per opportunity.
export default async function Applicants({ searchParams }: { searchParams: SP }) {
  await adminPage()
  if (!hasDb) return <><PageBand title="Applicants" /><div className="card p-6"><NeedsDb what="Applicant tracking" /></div></>
  const sp = await searchParams
  const one = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v) || '' }
  const byOpportunity = one('view') === 'opportunities'
  const f = {
    opportunity: one('opportunity'), help: one('help'), q: one('q').slice(0, 80), type: isKind(one('type')) ? one('type') : '',
    level: isLevel(one('level')) ? one('level') : '', faculty: isFaculty(one('faculty')) ? one('faculty') : '',
    stage: (STAGES_APPLICANT as readonly string[]).includes(one('stage')) ? one('stage') : '',
  }
  const answer = one('answer') === 'none' || ANSWERS.some(([k]) => k === one('answer')) ? one('answer') : ''
  const qs = (extra: Record<string, string>) => { const n = new URLSearchParams({ ...f, answer, ...extra }); for (const [k, v] of [...n]) if (!v) n.delete(k); return n.toString() ? '?' + n : '' }

  const band = (
    <PageBand title="Applicants" actions={<><a className="btn btn-ghost" href={`/admin/applicants/export${byOpportunity ? '' : qs({})}`} download>Download CSV</a><Link className="btn" href="/admin/applicants/new">Add a person</Link></>}>
      <p className="mt-2 max-w-[68ch] text-muted">Everyone who opened an application or asked Collective Lab for help. Opened means they went to the organiser&rsquo;s page, not that they sent anything. They never see your notes or who is assigned.</p>
    </PageBand>
  )
  const views = (
    <nav aria-label="View" className="mb-4 flex gap-1">
      <PageMoving shown={queryKey(sp)} />
      {[['/admin/applicants', 'People', !byOpportunity], ['/admin/applicants?view=opportunities', 'By opportunity', byOpportunity]].map(([href, label, on]) => (
        <Link key={String(label)} href={String(href)} aria-current={on ? 'page' : undefined} className={'inline-flex min-h-[44px] items-center rounded-[9px] px-3.5 font-semibold transition-colors ' + (on ? 'bg-tint text-crimson' : 'text-navy hover:bg-white')}>{label}<LinkMoving /></Link>
      ))}
    </nav>
  )

  if (byOpportunity) {
    const counts = await opportunityCounts()
    return <>{band}{views}{!counts.length ? <Nobody /> : (
      <div className="tablewrap"><table>
        <thead><tr><th>Opportunity</th><th>Opened</th><th>Submitted</th><th>Stuck</th></tr></thead>
        <tbody>{counts.map((c) => (
          <tr key={c.id}>
            <td className="cell-main"><Link href={`/admin/applicants?opportunity=${c.id}`} className="inline-flex min-h-[44px] items-center font-semibold text-navy hover:underline">{c.title}</Link></td>
            <td data-label="Opened" className="tnum">{c.clicked}</td>
            <td data-label="Submitted" className="tnum">{c.submitted}</td>
            <td data-label="Stuck" className="tnum">{c.stuck ? <Link href={`/admin/applicants?opportunity=${c.id}&answer=stuck`} className="inline-flex min-h-[44px] items-center" aria-label={`${c.stuck} stuck on ${c.title}`}><span className="pill pill-urgent">{c.stuck}</span></Link> : 0}</td>
          </tr>
        ))}</tbody>
      </table></div>
    )}</>
  }

  const [all, opps] = await Promise.all([listApplicants(f), listOpportunities(true)])
  const matches = (a: Applicant, k: string) => !k || (k === 'none' ? !!a.clicked_at && !a.answer : a.answer === k)
  const list = all.filter((a) => matches(a, answer))
  const filtered = !!(answer || Object.values(f).some(Boolean))
  return (
    <>
      {band}{views}
      <div className="card mb-4 px-5 py-5 md:px-7">
        <Suspense><ApplicantFilters opportunities={opps.filter((o) => o.status !== 'draft').map((o) => ({ id: String(o.id), title: o.title }))} /></Suspense>
        <nav aria-label="Answer to How did it go?" className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0">
          {TABS.map(([k, label]) => (
            <Link key={k || 'all'} href={`/admin/applicants${qs({ answer: k })}`} aria-current={answer === k ? 'page' : undefined} scroll={false}
              className={'chip gap-2 ' + (answer === k ? 'chip-on' : '')}>{label} <span className="tnum text-[12px] opacity-70">{all.filter((a) => matches(a, k)).length}</span><LinkMoving /></Link>
          ))}
        </nav>
      </div>
      {!list.length ? <Nobody filtered={filtered} /> : (
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,330px),1fr))] gap-3 p-0">{list.map((a) => <ApplicantCard key={a.id} a={a} />)}</ul>
      )}
    </>
  )
}

function ApplicantCard({ a }: { a: Applicant }) {
  const wa = whatsappTo(a)
  return (
    <li className="card flex min-w-0 flex-col p-4">
      <div className="flex items-center justify-between gap-3">
        <Link href={`/admin/applicants/${a.id}`} className="group flex min-h-[44px] min-w-0 items-center gap-3 rounded-[10px]">
          <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-off font-head text-[13px] font-bold text-navy ring-1 ring-line">{initials(a.name)}</span>
          <span className="min-w-0 leading-snug">
            <span className="line-clamp-2 font-semibold text-navy [overflow-wrap:anywhere] group-hover:underline">{a.name}</span>
            <span className="mt-0.5 flex text-[13px] text-[#596277]">
              {a.team_name && <><span className="truncate">{a.team_name}</span><span className="shrink-0 whitespace-pre"> · </span></>}
              <span className="shrink-0">{a.kind ? kindLabel(a.kind) : 'Type not given'}</span>
            </span>
          </span>
        </Link>
        <span className={'pill shrink-0 ' + (a.answer ? answerTone[a.answer] : '')}>{a.answer || a.clicked_at ? answerLabel(a.answer) : 'Not asked'}</span>
      </div>
      {/* under the name, past the 40px circle and its gap */}
      <div className="mt-1.5 grid gap-0.5 pl-[52px] text-[13px] leading-snug text-[#596277] [overflow-wrap:anywhere]">
        {studyLines(a).map((l) => <p key={l} className="m-0 line-clamp-2">{l}</p>)}
        <p className="m-0 text-navy">{a.email}</p>
      </div>
      <div className="mt-3 flex flex-1 flex-col border-t border-line pt-3 text-[13px] text-[#596277]">
        <p className="m-0 line-clamp-2 text-[14.5px] font-medium leading-snug text-navy [overflow-wrap:anywhere]">{a.title}</p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-1.5">
          <div className="min-w-0">
            <p className="m-0">{a.clicked_at ? `Clicked Apply ${day(a.clicked_at)}` : 'Has not clicked Apply'}</p>
            {a.stage && (
              <p className="m-0 mt-1.5 flex items-center gap-2">
                <span className={`pill shrink-0 ${stageTone[a.stage] || ''}`}><span className="sr-only">Help stage: </span>{a.stage}</span>
                {a.assigned_email && <span className="truncate"><span className="sr-only">Assigned to </span>{a.assigned_email.split('@')[0]}</span>}
              </p>
            )}
          </div>
          {/* people added by hand may have no number */}
          {wa ? <a className="btn btn-sm btn-ghost shrink-0" href={wa} target="_blank" rel="noreferrer" aria-label={`${messageLabel(a)}: message ${a.name} on WhatsApp`}>{messageLabel(a)}</a>
            : <span className="shrink-0">No WhatsApp number</span>}
        </div>
      </div>
    </li>
  )
}

function Nobody({ filtered = false }: { filtered?: boolean }) {
  return (
    <EmptyState icon="inbox" title={filtered ? 'Nobody matches these filters' : 'Nobody has opened an application yet'}
      actions={filtered ? <Link className="btn btn-ghost" href="/admin/applicants">Clear filters</Link> : <Link className="btn" href="/admin/applicants/new">Add a person</Link>}>
      {filtered ? 'Change or clear a filter to see more people.' : 'People appear here when they press Apply now or "Get help from Collective Lab" on a listing. You can also add someone by hand.'}
    </EmptyState>
  )
}
