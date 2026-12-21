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
      <section className="relative overflow-hidden bg-navy pb-14 pt-9 text-white" style={{ backgroundImage: 'radial-gradient(700px 300px at 90% -20%, rgba(139,30,63,.5), transparent 65%)' }}>
        <div className="wrap">
          <Link href="/" className="text-sm font-medium text-[#aeb7cd]">&larr; All opportunities</Link>
          <div className="mb-3 mt-[18px] flex flex-wrap items-center gap-2.5"><span className="tag !text-gold">{o.type}</span><DeadlinePill o={o} /></div>
          <h1 className="max-w-[22ch] text-[clamp(30px,4.6vw,46px)] font-extrabold tracking-[-.03em]">{o.title}</h1>
          {o.organiser && <p className="mt-3 text-base text-[#aeb7cd]">by {o.organiser}</p>}
        </div>
      </section>
      <div className="wrap relative -mt-6 mb-16 grid gap-7 md:grid-cols-[1.6fr_1fr]">
        <div>
          {o.description && <p className="mb-5 mt-11 whitespace-pre-wrap text-[17.5px] leading-[1.7] text-[#27304a]">{o.description}</p>}
          <dl className={'panel grid gap-5 ' + (o.description ? '' : 'mt-11')}>
            {o.offer && <div><dt className="kicker">What winning is worth</dt><dd className="mt-1 font-head text-[22px] font-bold tracking-tight text-[#6b4f12]">{o.offer}</dd></div>}
            {o.eligibility && <div><dt className="kicker">Who can apply</dt><dd className="mt-1">{o.eligibility}</dd></div>}
            <div><dt className="kicker">Sectors</dt><dd className="mt-1">{o.sectors?.length ? o.sectors.join(', ') : 'Every sector'}</dd></div>
            <div><dt className="kicker">Stages</dt><dd className="mt-1">{o.stages?.length ? o.stages.join(', ') : 'Every stage'}</dd></div>
            <div><dt className="kicker">Deadline</dt><dd className="mt-1">{fmtDateTime(o.deadline)}</dd></div>
          </dl>
        </div>
        {/* on phones an open opportunity uses the sticky apply bar below instead of this panel */}
        <aside className={'panel self-start md:sticky md:top-[92px] ' + (!closed && ok ? 'max-md:hidden' : '')}>
          {closed ? (
            <><h3 className="text-lg font-bold">Closed</h3><p className="text-muted">This one is no longer open. <Link href="/" className="text-crimson">Browse open opportunities</Link>.</p></>
          ) : (
            <>
              <span className="kicker mb-3 block">Time left to apply</span>
              <Countdown deadline={o.deadline} />
              <p className="mb-4 mt-3.5 text-sm text-muted">Applications are made on the organiser's page.</p>
              {ok ? <a className="btn btn-lg" href={o.external_url!} target="_blank" rel="noreferrer">Apply now &rarr;</a> : <p>No link has been added yet.</p>}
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
