import type { Metadata } from 'next'
import Link from 'next/link'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { hasDb } from '@/lib/db'
import { currentStudent, isReady } from '@/lib/auth'
import { myApplications } from '@/lib/applicants'
import { publicList } from '@/lib/board'
import { LATER_COOKIE } from '@/lib/device-state'
import { deviceIsOn, pushKey } from '@/lib/push'
import { homeFor, type Lead } from '@/lib/track'
import { fmtDate, isClosed, savedLink, wholeDaysLeft } from '@/lib/util'
import ApplyButton from '@/components/ApplyButton'
import AuthCard from '@/components/AuthCard'
import HomeQuestions from '@/components/HomeQuestions'
import NeedsDb from '@/components/NeedsDb'
import NotifyCard from '@/components/NotifyCard'
import OppLine from '@/components/OppLine'
import PageBand from '@/components/PageBand'
import PickedForYou from '@/components/PickedForYou'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Home | Collective Labs Opportunities' }

// The student dashboard's first page: their next deadline, applications to ask about, then picks. Empty sections are left out.
export default async function StudentHome() {
  if (!hasDb) return <AuthCard title="Home"><NeedsDb what="Your dashboard" /></AuthCard>
  const me = await currentStudent()
  if (!me) redirect('/account/sign-in?next=/account')
  const key = isReady(me) ? pushKey() : null // asked for once we know who they are
  const [rows, list, on, jar] = await Promise.all([myApplications(me.id), publicList(), key ? deviceIsOn(me.id).catch(() => false) : false, cookies()])
  const { lead, questions, picks } = homeFor(rows, list, me.kind)
  return (
    <>
      <PageBand title={`Hello, ${me.name.trim().split(/\s+/)[0]}`} />
      {lead ? <NextDeadline lead={lead} ready={isReady(me)} /> : (
        <div className="card mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 p-5 md:px-7 md:py-6">
          <p className="m-0 max-w-[52ch] text-[#596277]"><span className="font-semibold text-navy">Nothing is due right now.</span> When you open an application, its deadline shows here.</p>
          <Link href="/account/opportunities" className="btn w-full sm:w-auto">Browse opportunities</Link>
        </div>
      )}
      <HomeQuestions items={questions.map((r) => ({ id: r.opportunity_id, title: r.title, openedOn: r.clicked_at!, canHelp: r.opp_status === 'published' && !isClosed(r) }))} />
      {key && <NotifyCard publicKey={key} on={on} kind={me.kind} place="home" later={jar.get(LATER_COOKIE)?.value ?? null} />}
      {me.kind && picks.length > 0 && (
        <div className="card mb-5 px-5 pt-5 md:px-7 md:pt-6">
          <PickedForYou kind={me.kind} headClass="text-[20px] font-extrabold">
            <ul className="m-0 mt-2 list-none border-t border-line p-0 [&>li:last-child]:border-b-0">
              {picks.map((o) => <OppLine key={o.id} o={o} stacked actions={<Link href={`/o/${o.id}`} className="btn btn-ghost" aria-label={`See details of ${o.title}`}>See details</Link>} />)}
            </ul>
          </PickedForYou>
        </div>
      )}
    </>
  )
}

// The same block execs see on Deadlines: how long is left, for what, and the next step.
function NextDeadline({ lead, ready }: { lead: Lead; ready: boolean }) {
  const mine = lead.kind === 'application' ? lead.row : null
  const { id, title, deadline } = lead.kind === 'pick' ? lead.o : { id: lead.row.opportunity_id, title: lead.row.title, deadline: lead.row.deadline }
  const days = wholeDaysLeft(deadline)
  const why = !mine ? 'You have not opened this one yet.' : mine.clicked_at ? `You opened this application on ${fmtDate(mine.clicked_at, { year: undefined })}.` : 'You asked Collective Labs for help with this one.'
  const canApply = !!mine && !!savedLink(mine)
  return (
    <section aria-label="Your next deadline" className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-4 rounded-[14px] border border-crimson/15 bg-tint p-5 md:px-7 md:py-6 lg:flex-nowrap" suppressHydrationWarning>
      <b className="tnum font-head text-[64px] font-extrabold leading-none tracking-tight text-crimson md:text-[76px]">{days < 1 ? 'Today' : days}</b>
      <p className="m-0 min-w-0 flex-1 basis-[14rem] text-[#596277]">
        {days < 1 ? 'is the last day for' : `${days === 1 ? 'day' : 'days'} left for`} <span className="font-semibold text-navy">{title}</span><br />
        Closes {fmtDate(deadline, { weekday: 'long', year: undefined })}. {why}
      </p>
      <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row lg:shrink-0">
        {canApply && <ApplyButton id={id} to={ready ? null : '/account/welcome?next=%2Faccount'} className="btn">{mine.clicked_at ? 'Open the application again' : 'Apply now'}</ApplyButton>}
        <Link href={`/o/${id}`} className={canApply ? 'btn btn-ghost' : 'btn'} aria-label={`See details of ${title}`}>See details</Link>
      </div>
    </section>
  )
}
