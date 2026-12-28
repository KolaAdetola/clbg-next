import Link from 'next/link'
import { Suspense } from 'react'
import { hasDb, listOpportunities } from '@/lib/db'
import { listApplicants, opportunityCounts, type Applicant } from '@/lib/applicants'
import { ANSWERS, STAGES_APPLICANT, answerLabel, answerTone, isKind, kindLabel, stageTone, whatsappTo } from '@/lib/people'
import { fmtDate } from '@/lib/util'
import PageBand from '@/components/PageBand'
import EmptyState from '@/components/EmptyState'
import NeedsDb from '@/components/NeedsDb'
import ApplicantFilters from '@/components/ApplicantFilters'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Applicants | Collective Labs Opportunities' }

type SP = Promise<Record<string, string | string[] | undefined>>
const TABS: [string, string][] = [['', 'All'], ['stuck', 'Stuck'], ['none', 'No answer'], ['submitted', 'Submitted'], ['didnt_apply', "Didn't apply"]]
const day = (d: string) => fmtDate(d, { month: 'short', year: undefined })

// Everyone who opened an application or asked Collective Labs for help, in one list, or counted per opportunity.
export default async function Applicants({ searchParams }: { searchParams: SP }) {
  if (!hasDb) return <><PageBand title="Applicants" /><div className="card p-6"><NeedsDb what="Applicant tracking" /></div></>
  const sp = await searchParams
  const one = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v) || '' }
  const byOpportunity = one('view') === 'opportunities'
  const f = {
    opportunity: one('opportunity'), help: one('help'), q: one('q').slice(0, 80), type: isKind(one('type')) ? one('type') : '',
    stage: (STAGES_APPLICANT as readonly string[]).includes(one('stage')) ? one('stage') : '',
  }
  const answer = one('answer') === 'none' || ANSWERS.some(([k]) => k === one('answer')) ? one('answer') : ''
  const qs = (extra: Record<string, string>) => { const n = new URLSearchParams({ ...f, answer, ...extra }); for (const [k, v] of [...n]) if (!v) n.delete(k); return n.toString() ? '?' + n : '' }

  const band = (
    <PageBand title="Applicants" actions={<><a className="btn btn-ghost" href={`/admin/applicants/export${byOpportunity ? '' : qs({})}`} download>Download CSV</a><Link className="btn" href="/admin/applicants/new">Add a person</Link></>}>
      <p className="mt-2 max-w-[68ch] text-muted">Everyone who opened an application or asked Collective Labs for help. Opened means they went to the organiser&rsquo;s page, not that they sent anything. They never see your notes or who is assigned.</p>
    </PageBand>
  )
  const views = (
    <nav aria-label="View" className="mb-4 flex gap-1">
      {[['/admin/applicants', 'People', !byOpportunity], ['/admin/applicants?view=opportunities', 'By opportunity', byOpportunity]].map(([href, label, on]) => (
        <Link key={String(label)} href={String(href)} aria-current={on ? 'page' : undefined} className={'inline-flex min-h-[44px] items-center rounded-[9px] px-3.5 font-semibold transition-colors ' + (on ? 'bg-tint text-crimson' : 'text-navy hover:bg-white')}>{label}</Link>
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
              className={'chip gap-2 ' + (answer === k ? 'chip-on' : '')}>{label} <span className="tnum text-[12px] opacity-70">{all.filter((a) => matches(a, k)).length}</span></Link>
          ))}
        </nav>
      </div>
      {!list.length ? <Nobody filtered={filtered} /> : (
        <div className="tablewrap"><table>
          <thead><tr><th>Person</th><th>Type</th><th>Opportunity</th><th>Opened</th><th>Answer</th><th>Help stage</th><th><span className="sr-only">Message</span></th></tr></thead>
          <tbody>{list.map((a) => {
            const wa = whatsappTo(a)
            return (
              <tr key={a.id}>
                <td className="cell-main xl:max-w-[220px]">
                  <Link href={`/admin/applicants/${a.id}`} className="inline-flex min-h-[44px] max-w-full items-center font-semibold text-navy hover:underline"><span className="truncate">{a.name}</span></Link>
                  {a.team_name && <span className="-mt-2 block truncate text-[13px] text-[#596277]">{a.team_name}</span>}
                </td>
                <td data-label="Type">{kindLabel(a.kind)}</td>
                <td className="max-xl:basis-full max-xl:font-medium xl:max-w-[260px]">{a.title}</td>
                <td data-label="Opened" className="whitespace-nowrap">{a.clicked_at ? day(a.clicked_at) : 'Not opened'}</td>
                <td data-label="Answer">{a.answer || a.clicked_at ? <span className={'pill ' + (a.answer ? answerTone[a.answer] : '')}>{answerLabel(a.answer)}</span> : 'Not asked'}</td>
                <td data-label="Help stage">{a.stage ? <span className={`pill ${stageTone[a.stage] || ''}`}>{a.stage}</span> : 'Not asked for'}{a.assigned_email && <span className="ml-2 text-[13px] text-[#596277] xl:ml-0 xl:mt-1 xl:block">{a.assigned_email.split('@')[0]}</span>}</td>
                {/* people added by hand may have no number */}
                <td className={'cell-actions xl:text-right ' + (wa ? '' : 'max-xl:hidden')}>{wa && <a className="btn btn-sm btn-ghost max-xl:w-full" href={wa} target="_blank" rel="noreferrer" aria-label={`Message ${a.name} on WhatsApp`}>WhatsApp</a>}</td>
              </tr>
            )
          })}</tbody>
        </table></div>
      )}
    </>
  )
}

function Nobody({ filtered = false }: { filtered?: boolean }) {
  return (
    <EmptyState icon="inbox" title={filtered ? 'Nobody matches these filters' : 'Nobody has opened an application yet'}
      actions={filtered ? <Link className="btn btn-ghost" href="/admin/applicants">Clear filters</Link> : <Link className="btn" href="/admin/applicants/new">Add a person</Link>}>
      {filtered ? 'Try another answer, type or opportunity.' : 'People appear here when they press Apply now or "Get help from Collective Labs" on a listing. You can also add someone by hand.'}
    </EmptyState>
  )
}
