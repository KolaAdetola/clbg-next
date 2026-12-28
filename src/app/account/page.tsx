import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { hasDb } from '@/lib/db'
import { currentStudent, isReady } from '@/lib/auth'
import { myApplications } from '@/lib/applicants'
import { showWhatsapp } from '@/lib/people'
import { fmtDate, isClosed, savedLink } from '@/lib/util'
import DeadlinePill from '@/components/DeadlinePill'
import ApplyButton from '@/components/ApplyButton'
import AuthCard from '@/components/AuthCard'
import HowDidItGo from '@/components/HowDidItGo'
import NeedsDb from '@/components/NeedsDb'
import { KindSetting } from '@/components/KindPicker'
import { MarkSubmitted, SignOutButton, DeleteAccount } from '@/components/MyApplicationsClient'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'My applications | Collective Labs Opportunities' }

// What a student sees of each stage. Collective Labs' private notes and the assigned exec are never shown.
const STAGE: Record<string, [string, string]> = {
  New: ['Sent to Collective Labs', 'pill-soon'],
  Helping: ['Collective Labs is helping', 'pill-ok'],
  Submitted: ['Submitted', 'pill-ok'],
  Won: ['Won', 'pill-ok'],
  'Not selected': ['Not selected', 'pill-closed'],
}

export default async function MyApplications({ searchParams }: { searchParams: Promise<{ sent?: string }> }) {
  if (!hasDb) return <AuthCard title="My applications"><NeedsDb what="My applications" /></AuthCard>
  const me = await currentStudent()
  if (!me) redirect('/account/sign-in?next=/account')
  const list = await myApplications(me.id)
  const sent = (await searchParams).sent === '1'
  return (
    <main className="wrap pb-10 pt-4 md:pt-6">
      <div className="card px-5 pb-8 pt-8 sm:px-8 md:px-12 md:pb-12 md:pt-12">
        <h1 className="font-extrabold tracking-[-.03em] [font-size:clamp(30px,4.6vw,46px)]">My applications</h1>
        <p className="mt-2 text-muted">Applications you opened and ones you asked Collective Labs to help with. Open ones come first.</p>
        {sent && <div role="status" className="notice notice-ok !mt-5">Request sent. A Collective Labs exec will contact you on WhatsApp.</div>}
        {!list.length ? (
          <div className="mt-8 rounded-[14px] border border-dashed border-line px-5 py-10 text-center">
            <p className="m-0 font-semibold">Nothing here yet.</p>
            <p className="mx-auto mb-5 mt-1 max-w-[44ch] text-muted">When you tap Apply now on an opportunity, or ask Collective Labs for help with one, it shows here.</p>
            <Link href="/opportunities" className="btn">Browse opportunities</Link>
          </div>
        ) : (
          <ul className="m-0 mt-8 list-none divide-y divide-line border-y border-line p-0">
            {list.map((r) => {
              const closed = isClosed({ deadline: r.deadline, status: r.opp_status } as any)
              const [label, tone] = r.stage ? STAGE[r.stage] : r.answer === 'submitted' ? STAGE.Submitted : r.answer === 'didnt_apply' ? ["Didn't apply", 'pill-closed'] : ['Opened', '']
              const waiting = r.stage === 'New' || r.stage === 'Helping', final = r.stage === 'Won' || r.stage === 'Not selected'
              const dates = [r.clicked_at && `Opened on ${fmtDate(r.clicked_at)}.`, r.asked_at && `Asked for help on ${fmtDate(r.asked_at)}.`].filter(Boolean).join(' ')
              return (
                <li key={r.opportunity_id} className="py-5 md:py-6">
                  <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 sm:flex-nowrap">
                    <div className="min-w-0">
                      <Link href={`/o/${r.opportunity_id}`} className="inline-flex min-h-[44px] items-center font-head text-[18px] font-bold leading-snug text-navy hover:underline md:text-[20px]">{r.title}</Link>
                      <p className="m-0 text-[14px] text-[#596277]">{r.organiser ? `${r.organiser}. ` : ''}{!closed ? `Closes ${fmtDate(r.deadline)}` : new Date(r.deadline) < new Date() ? `Closed ${fmtDate(r.deadline)}` : 'Closed early'}. {dates}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:pt-2.5"><span className={`pill ${tone}`}>{label}</span><DeadlinePill o={{ deadline: r.deadline, status: r.opp_status }} /></div>
                  </div>
                  {r.request_id && <p className="mb-0 mt-2 text-[14px]"><span className="text-[#596277]">Help with:</span> {r.help.join(', ') || 'Not given'}</p>}
                  {r.clicked_at && !final && <div className="mt-3"><HowDidItGo opportunityId={r.opportunity_id} title={r.title} answer={r.answer ?? (r.stage === 'Submitted' ? 'submitted' : null)} canHelp={!closed} /></div>}
                  {((!r.clicked_at && waiting) || (!closed && savedLink(r))) && (
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {!closed && savedLink(r) && <ApplyButton id={r.opportunity_id} to={isReady(me) ? null : '/account/welcome?next=/account'} className={r.clicked_at ? 'btn btn-ghost' : 'btn'}>{r.clicked_at ? 'Open the application again' : 'Apply now'}</ApplyButton>}
                      {!r.clicked_at && waiting && <MarkSubmitted id={r.request_id!} />}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <section aria-labelledby="acct" className="card mt-4 px-5 py-8 sm:px-8 md:mt-6 md:px-12">
        <h2 id="acct" className="text-[22px] font-extrabold">Your account</h2>
        <dl className="m-0 mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-3">
          <div><dt className="text-[13px] text-[#596277]">Name</dt><dd className="m-0 font-semibold">{me.name}</dd></div>
          <div className="min-w-0"><dt className="text-[13px] text-[#596277]">Email</dt><dd className="m-0 truncate font-semibold">{me.email}</dd></div>
          <div><dt className="text-[13px] text-[#596277]">WhatsApp</dt><dd className="m-0 font-semibold">{showWhatsapp(me.whatsapp) || 'Not given'}</dd></div>
        </dl>
        <div className="mt-6"><KindSetting kind={me.kind} /></div>
        <div className="mt-4 flex flex-wrap items-start gap-2"><SignOutButton /><DeleteAccount /></div>
      </section>
    </main>
  )
}
