import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getOpportunity, hasDb } from '@/lib/db'
import { currentStudent, isReady } from '@/lib/auth'
import { clickFor } from '@/lib/clicks'
import { audienceLabel } from '@/lib/people'
import ApplyButton from '@/components/ApplyButton'
import Countdown from '@/components/Countdown'
import DeadlinePill from '@/components/DeadlinePill'
import { fmtDate, fmtDateTime, isClosed, savedLink } from '@/lib/util'

export const dynamic = 'force-dynamic'

export default async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const o = await getOpportunity(id)
  if (!o || o.status === 'draft') notFound()
  const closed = isClosed(o)
  const link = savedLink(o), ok = !!link
  const me = hasDb ? await currentStudent() : null
  const opened = me && (await clickFor(me.id, o.id))
  // where Apply leads before it can be recorded: sign up, the startup or developer question, or straight out in demo mode
  const next = encodeURIComponent(`/o/${o.id}`)
  const to = closed ? null : !hasDb ? link : !me ? `/account/sign-up?next=${next}` : !isReady(me) ? `/account/welcome?next=${next}` : null
  const about = !hasDb ? "Applications are made on the organiser's page."
    : !me ? 'You need a free account to apply.'
    : opened ? `You opened this application on ${fmtDate(opened.clicked_at, { year: undefined })}.`
    : "Apply now opens the organiser's page."
  // inside the dashboard the sidebar takes some of the width, so the two columns start later and tablets get the apply panel first
  const board = me ? '/account/opportunities' : '/opportunities'
  const cols = me ? 'lg:grid-cols-[1.6fr_1fr]' : 'md:grid-cols-[1.6fr_1fr]', side = me ? 'md:max-lg:order-first lg:sticky lg:top-[92px]' : 'md:sticky md:top-[92px]'
  const seen = me && 'Collective Labs can see that you opened it, not what you send.'
  return (
    <main className={me ? 'pb-6 md:pb-8' : undefined}>
      <section className="wrap pt-4 md:pt-6">
        <div className="card px-5 pb-10 pt-7 sm:px-8 md:px-12 md:pb-12">
          <Link href={board} className="-mt-2 inline-flex min-h-[44px] items-center text-sm font-medium text-muted hover:text-navy">&larr; All opportunities</Link>
          <div className="mb-3 mt-1.5 flex flex-wrap items-center gap-2.5"><span className="tag">{o.type}</span><DeadlinePill o={{ deadline: o.deadline, status: o.status }} /></div>
          <h1 className="max-w-[22ch] [font-size:clamp(30px,4.6vw,46px)] font-extrabold tracking-[-.03em]">{o.title}</h1>
          {o.organiser && <p className="mt-3 text-base text-muted">by {o.organiser}</p>}
        </div>
      </section>
      <div className={`wrap mt-4 grid gap-4 md:mt-6 ${cols} md:gap-6`}>
        <div className="grid content-start gap-4 md:gap-6">
          {o.description && <p className="panel m-0 whitespace-pre-wrap text-[17.5px] leading-[1.7] text-[#27304a] md:p-8">{o.description}</p>}
          <dl className="panel m-0 grid gap-5 md:p-8">
            {o.offer && <div><dt className="kicker">What winning is worth</dt><dd className="mt-1 font-head text-[22px] font-bold tracking-tight text-navy">{o.offer}</dd></div>}
            {o.eligibility && <div><dt className="kicker">Who can apply</dt><dd className="mt-1">{o.eligibility}</dd></div>}
            <div><dt className="kicker">For</dt><dd className="mt-1">{audienceLabel(o.audience)}</dd></div>
            <div><dt className="kicker">Sectors</dt><dd className="mt-2"><Tags items={o.sectors} none="Every sector" /></dd></div>
            <div><dt className="kicker">Stages</dt><dd className="mt-2"><Tags items={o.stages} none="Every stage" /></dd></div>
            <div><dt className="kicker">Deadline</dt><dd className="mt-1">{fmtDateTime(o.deadline)}</dd></div>
          </dl>
          {/* phones: the apply panel is replaced by the sticky bar, so the help offer sits here */}
          {!closed && ok && <div className="panel md:hidden"><ApplyNote about={about} seen={seen} opened={!!opened} /><GetHelp id={o.id} /></div>}
        </div>
        {/* on phones an open opportunity uses the sticky apply bar below instead of this panel */}
        <aside className={`panel self-start ${side} ` + (!closed && ok ? 'max-md:hidden' : '')}>
          {closed ? (
            <><h3 className="text-lg font-bold">Closed</h3><p className="text-muted">This one is no longer open. <Link href={board} className="inline-flex min-h-[44px] items-center font-semibold text-crimson">Browse open opportunities</Link></p></>
          ) : (
            <>
              <span className="kicker mb-3 block">Time left to apply</span>
              <Countdown deadline={o.deadline} />
              {ok ? <div className="mt-5"><ApplyButton id={o.id} to={to}>Apply now &rarr;</ApplyButton><ApplyNote about={about} seen={seen} opened={!!opened} /></div> : <p className="mt-4">No link has been added yet.</p>}
              <GetHelp id={o.id} />
            </>
          )}
        </aside>
      </div>
      {!closed && ok && (
        <div className="apply-bar fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 pt-3 shadow-[0_-12px_32px_-16px_rgba(11,19,43,.28)] backdrop-blur md:hidden">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1"><span className="kicker block !text-[10px]">Closes in</span><Countdown deadline={o.deadline} compact /></div>
            <ApplyButton id={o.id} to={to} className="btn shrink-0 px-6">Apply now &rarr;</ApplyButton>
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

// What Apply does for this visitor, and what Collective Labs sees of it.
function ApplyNote({ about, seen, opened }: { about: string; seen: string | null; opened: boolean }) {
  return (
    <p className="m-0 text-sm text-[#596277] md:mt-3">
      {opened ? <b className="font-semibold text-navy">{about}</b> : about}{seen && <> {seen}</>}
    </p>
  )
}

// Optional: people who want support sign in and send a short request.
function GetHelp({ id }: { id: string }) {
  return (
    <div className="mt-4 border-t border-line pt-4">
      <p className="mb-3 mt-0 text-sm text-muted">Want feedback on your idea, pitch deck or form before you apply?</p>
      <Link href={`/o/${id}/help`} className="btn btn-ghost btn-lg">Get help from Collective Labs</Link>
    </div>
  )
}
