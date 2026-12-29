import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { hasDb } from '@/lib/db'
import { currentStudent, isReady } from '@/lib/auth'
import { myApplications } from '@/lib/applicants'
import { publicList } from '@/lib/board'
import { boardFilters, boardPath, labelsFor, viewOf } from '@/lib/track'
import ApplicationList from '@/components/ApplicationList'
import AuthCard from '@/components/AuthCard'
import BoardClient from '@/components/BoardClient'
import NeedsDb from '@/components/NeedsDb'
import PageBand from '@/components/PageBand'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Opportunities | Collective Labs Opportunities' }

type Param = string | string[] | undefined
const MINE = '/account/opportunities?view=mine'

// A student's own Opportunities page: Browse is the board with their status on each listing they track, My applications is that list.
export default async function MyOpportunities({ searchParams }: { searchParams: Promise<{ q?: Param; type?: Param; view?: Param; sent?: Param }> }) {
  if (!hasDb) return <AuthCard title="My applications"><NeedsDb what="My applications" /></AuthCard>
  const sp = await searchParams
  const view = viewOf(sp.view), { q, type } = boardFilters(sp)
  const me = await currentStudent()
  const here = encodeURIComponent(view === 'mine' ? MINE : boardPath(q, type))
  if (!me) redirect('/account/sign-in?next=' + here)
  if (!isReady(me)) redirect('/account/welcome?next=' + here)
  const [rows, list] = await Promise.all([myApplications(me.id), view === 'browse' ? publicList() : []])
  const tab = (on: boolean) => ({ className: 'chip gap-2 ' + (on ? 'chip-on' : ''), 'aria-current': on ? ('page' as const) : undefined })
  return (
    <>
      <PageBand title="Opportunities">
        <nav aria-label="Opportunities" className="mt-4 flex flex-wrap gap-2">
          <Link href="/account/opportunities" {...tab(view === 'browse')}>Browse</Link>
          <Link href={MINE} {...tab(view === 'mine')}>My applications
            <span className={'tnum grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-bold ' + (view === 'mine' ? 'bg-crimson/10 text-crimson' : 'bg-off text-muted')}>{rows.length}</span>
          </Link>
        </nav>
      </PageBand>
      {view === 'mine' ? (
        <>
          {sp.sent === '1' && <div role="status" className="notice notice-ok !mb-4 !mt-0">Request sent. A Collective Labs exec will contact you on WhatsApp.</div>}
          <div className="card px-5 sm:px-8"><ApplicationList rows={rows} /></div>
        </>
      ) : (
        <div className="card px-5 pb-8 pt-6 sm:px-8 md:pt-8"><BoardClient inPanel list={list} initialQ={q} initialType={type} kind={me.kind} mine={labelsFor(rows)} /></div>
      )}
    </>
  )
}
