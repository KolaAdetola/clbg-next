import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getOpportunity } from '@/lib/db'
import Countdown from '@/components/Countdown'
import DeadlinePill from '@/components/DeadlinePill'
import { fmtDateTime, isClosed } from '@/lib/util'

export const dynamic = 'force-dynamic'

export default async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const o = await getOpportunity(id)
  if (!o || o.status === 'draft') notFound()
  const closed = isClosed(o)
  const ok = /^https?:\/\//.test(o.external_url || '')
  return (
    <main>
      <section className="wrap pt-4 md:pt-6">
        <div className="card px-5 pb-10 pt-7 sm:px-8 md:px-12 md:pb-12">
          <Link href="/opportunities" className="text-sm font-medium text-muted hover:text-navy">&larr; All opportunities</Link>
          <div className="mb-3 mt-[18px] flex flex-wrap items-center gap-2.5"><span className="tag">{o.type}</span><DeadlinePill o={o} /></div>
          <h1 className="max-w-[22ch] [font-size:clamp(30px,4.6vw,46px)] font-extrabold tracking-[-.03em]">{o.title}</h1>
          {o.organiser && <p className="mt-3 text-base text-muted">by {o.organiser}</p>}
        </div>
      </section>
      <div className="wrap mt-4 grid gap-4 md:mt-6 md:grid-cols-[1.6fr_1fr] md:gap-6">
        <div className="grid content-start gap-4 md:gap-6">
          {o.description && <p className="panel m-0 whitespace-pre-wrap text-[17.5px] leading-[1.7] text-[#27304a] md:p-8">{o.description}</p>}
          <dl className="panel m-0 grid gap-5 md:p-8">
            {o.offer && <div><dt className="kicker">What winning is worth</dt><dd className="mt-1 font-head text-[22px] font-bold tracking-tight text-navy">{o.offer}</dd></div>}
            {o.eligibility && <div><dt className="kicker">Who can apply</dt><dd className="mt-1">{o.eligibility}</dd></div>}
            <div><dt className="kicker">Sectors</dt><dd className="mt-2"><Tags items={o.sectors} none="Every sector" /></dd></div>
            <div><dt className="kicker">Stages</dt><dd className="mt-2"><Tags items={o.stages} none="Every stage" /></dd></div>
            <div><dt className="kicker">Deadline</dt><dd className="mt-1">{fmtDateTime(o.deadline)}</dd></div>
          </dl>
          {/* phones: the apply panel is replaced by the sticky bar, so the help offer sits here */}
          {!closed && ok && <div className="panel md:hidden"><GetHelp id={o.id} /></div>}
        </div>
        {/* on phones an open opportunity uses the sticky apply bar below instead of this panel */}
        <aside className={'panel self-start md:sticky md:top-[92px] ' + (!closed && ok ? 'max-md:hidden' : '')}>
          {closed ? (
            <><h3 className="text-lg font-bold">Closed</h3><p className="text-muted">This one is no longer open. <Link href="/opportunities" className="text-crimson">Browse open opportunities</Link>.</p></>
          ) : (
            <>
              <span className="kicker mb-3 block">Time left to apply</span>
              <Countdown deadline={o.deadline} />
              <p className="mb-4 mt-3.5 text-sm text-muted">Applications are made on the organiser's page.</p>
              {ok ? <a className="btn btn-lg" href={o.external_url!} target="_blank" rel="noreferrer">Apply now &rarr;</a> : <p>No link has been added yet.</p>}
              <GetHelp id={o.id} />
            </>
          )}
        </aside>
      </div>
      {!closed && ok && (
        <div className="apply-bar fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 pt-3 shadow-[0_-12px_32px_-16px_rgba(11,19,43,.28)] backdrop-blur md:hidden">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1"><span className="kicker block !text-[10px]">Closes in</span><Countdown deadline={o.deadline} compact /></div>
            <a className="btn shrink-0 px-6" href={o.external_url!} target="_blank" rel="noreferrer">Apply now &rarr;</a>
          </div>
        </div>
      )}
    </main>
  )
}

// Sectors and stages as tags. They label the listing; they are not buttons.
function Tags({ items, none }: { items?: string[]; none: string }) {
  if (!items?.length) return <span>{none}</span>
  return (
    <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
      {items.map((t) => <li key={t} className="rounded-full border border-line bg-off px-3 py-1 text-[13.5px] font-medium leading-snug text-navy">{t}</li>)}
    </ul>
  )
}

// Optional: students who want support sign in and send a short request. Apply never needs an account.
function GetHelp({ id }: { id: string }) {
  return (
    <div className="mt-4 border-t border-line pt-4 max-md:mt-0 max-md:border-0 max-md:pt-0">
      <p className="mb-3 mt-0 text-sm text-muted">Want feedback on your idea, pitch deck or form before you apply?</p>
      <Link href={`/o/${id}/help`} className="btn btn-ghost btn-lg">Get help from Collective Labs</Link>
    </div>
  )
}
