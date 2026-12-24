import Link from 'next/link'
import { Suspense } from 'react'
import { hasDb, listOpportunities } from '@/lib/db'
import { listApplicants } from '@/lib/applicants'
import { STAGES_APPLICANT, stageTone } from '@/lib/people'
import { fmtDate } from '@/lib/util'
import PageBand from '@/components/PageBand'
import EmptyState from '@/components/EmptyState'
import NeedsDb from '@/components/NeedsDb'
import ApplicantFilters from '@/components/ApplicantFilters'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Applicants | Collective Labs Opportunities' }

type SP = Promise<{ opportunity?: string; stage?: string; help?: string; q?: string }>

// Everyone who asked Collective Labs for help, or whom an exec added by hand.
export default async function Applicants({ searchParams }: { searchParams: SP }) {
  if (!hasDb) return <><PageBand title="Applicants" /><div className="card p-6"><NeedsDb what="Applicant tracking" /></div></>
  const sp = await searchParams
  const f = { opportunity: sp.opportunity || '', help: sp.help || '', q: (sp.q || '').slice(0, 80) }
  const stage = (STAGES_APPLICANT as readonly string[]).includes(sp.stage || '') ? sp.stage! : ''
  const [all, opps] = await Promise.all([listApplicants(f), listOpportunities(true)])
  const list = stage ? all.filter((a) => a.stage === stage) : all
  const qs = (extra: Record<string, string>) => { const n = new URLSearchParams({ ...f, stage, ...extra }); for (const [k, v] of [...n]) if (!v) n.delete(k); return n.toString() ? '?' + n : '' }
  const filtered = !!(f.opportunity || f.help || f.q || stage)
  return (
    <>
      <PageBand title="Applicants" actions={<><a className="btn btn-ghost" href={`/admin/applicants/export${qs({})}`} download>Download CSV</a><Link className="btn" href="/admin/applicants/new">Add a person</Link></>}>
        <p className="mt-2 text-muted">People who asked Collective Labs for help with an application. Students never see your notes or who is assigned.</p>
      </PageBand>
      <div className="card px-5 py-5 md:px-7">
        <Suspense><ApplicantFilters opportunities={opps.map((o) => ({ id: String(o.id), title: o.title }))} /></Suspense>
        <nav aria-label="Stage" className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0">
          {['', ...STAGES_APPLICANT].map((s) => {
            const n = s ? all.filter((a) => a.stage === s).length : all.length
            return <Link key={s || 'all'} href={`/admin/applicants${qs({ stage: s })}`} aria-current={stage === s ? 'page' : undefined} scroll={false}
              className={'chip gap-2 ' + (stage === s ? 'chip-on' : '')}>{s || 'All'} <span className="tnum text-[12px] opacity-70">{n}</span></Link>
          })}
        </nav>
      </div>
      {!list.length ? (
        <div className="mt-4"><EmptyState icon="inbox" title={filtered ? 'Nobody matches these filters' : 'Nobody has asked for help yet'}
          actions={filtered ? <Link className="btn btn-ghost" href="/admin/applicants">Clear filters</Link> : <Link className="btn" href="/admin/applicants/new">Add a person</Link>}>
          {filtered ? 'Try another stage or opportunity.' : 'Students appear here when they press "Get help from Collective Labs" on a listing. You can also add someone by hand.'}
        </EmptyState></div>
      ) : (
        <ul className="card mt-4 px-5 md:px-7 [&>li:last-child]:border-b-0">
          {list.map((a) => (
            <li key={a.id} className="border-b border-line">
              <Link href={`/admin/applicants/${a.id}`} className="grid gap-x-6 gap-y-1.5 py-4 text-inherit hover:bg-off/60 focus-visible:outline-offset-[-2px] md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.3fr)_auto] md:items-center md:py-5">
                <span className="min-w-0">
                  <b className="block truncate text-[16px] text-navy">{a.name}</b>
                  <span className="block truncate text-[13.5px] text-[#596277]">{a.team_name ? `${a.team_name}, ` : ''}{a.applicant_type === 'startup' ? 'startup' : 'student'}</span>
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[14.5px] font-semibold text-navy">{a.title}</span>
                  <span className="block truncate text-[13.5px] text-[#596277]">{a.help.join(', ') || 'No help chosen'}</span>
                </span>
                <span className="flex flex-wrap items-center gap-2 md:justify-end">
                  <span className={`pill ${stageTone[a.stage] || ''}`}>{a.stage}</span>
                  <span className="text-[13px] text-[#596277]">{a.assigned_email ? a.assigned_email.split('@')[0] : 'Unassigned'}</span>
                  <span className="text-[13px] text-[#596277]">{fmtDate(a.created_at, { month: 'short', year: undefined })}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
