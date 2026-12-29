import Link from 'next/link'
import { currentStudent } from '@/lib/auth'
import { publicList } from '@/lib/board'
import { picksFor } from '@/lib/picks'
import { redirect } from 'next/navigation'
import PickedForYou from '@/components/PickedForYou'
import ClosingSoon from '@/components/ClosingSoon'
import TwoWeeks from '@/components/TwoWeeks'
import { ScrollTimeline, Steps, ReadyCheck, ShareBox, GuideNav } from '@/components/Landing'
import { fmtDate, isClosed, oppLink, wholeDaysLeft } from '@/lib/util'

export const dynamic = 'force-dynamic'

const KINDS: [string, string][] = [
  ['Competition', 'Put your idea or product up against others for a prize.'],
  ['Grant', 'Money for a defined piece of work.'],
  ['Funding', 'Capital or prizes to move a venture forward.'],
  ['Accelerator', 'A fixed programme to help a startup grow.'],
  ['Incubator', 'Support while an idea takes shape.'],
  ['Internship', 'Experience inside a working team.'],
]
const FAQ: [string, string][] = [
  ['Do I apply on this board?', "No. Apply now opens the organiser's own application. You need a free account first, so Collective Labs can follow up and help."],
  ['Is a listing a promise that I qualify?', "No. Check the eligibility rules on the organiser's page."],
  ['What if a deadline has changed?', "Go by the organiser's page. Always verify details there before applying."],
  ['I only have an idea. Is there anything for me?', 'The board has a stage filter that starts at Idea. What is available changes as listings open and close.'],
]
const h2 = 'font-extrabold leading-tight [font-size:clamp(26px,4vw,44px)]'
// headings inside the guide sheet are a step smaller: it reads as one document
const h2g = 'font-extrabold leading-tight tracking-[-.02em] [font-size:clamp(24px,3vw,34px)]'
// every section is a white panel on the grey page
const section = 'wrap mt-4 md:mt-6'
const panel = 'card px-5 py-10 sm:px-8 md:px-12 md:py-16'
const part = 'scroll-mt-24 px-5 py-10 sm:px-8 md:px-12 md:py-14'
const pair = 'grid gap-x-12 gap-y-8 md:grid-cols-2'

type SP = Promise<{ q?: string | string[]; type?: string | string[] }>
const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v) || ''

export default async function Home({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams
  // searches and category links used to live on the home page: send them to the board
  if (one(sp.q) || one(sp.type)) {
    const to = new URLSearchParams()
    if (one(sp.q)) to.set('q', one(sp.q).slice(0, 80))
    if (one(sp.type)) to.set('type', one(sp.type))
    redirect('/opportunities?' + to.toString())
  }
  const [list, me] = await Promise.all([publicList(), currentStudent().catch(() => null)])
  const picks = picksFor(list, me?.kind)
  const open = list.filter((o) => !isClosed(o)).sort((a, b) => +new Date(a.deadline) - +new Date(b.deadline))
  const next = open[0]
  const days = next ? wholeDaysLeft(next.deadline) : 0
  const now = Date.now()
  const pins = open.slice(0, 5).map((o) => ({ name: o.organiser || o.title, at: new Date(o.deadline).toISOString() }))
  const share = open.map((o) => ({
    id: String(o.id), title: o.title,
    message: [`${o.title}${o.organiser ? ` (${o.organiser})` : ''}`, o.offer, `Closes ${fmtDate(o.deadline)}.`, `Details: ${oppLink(o.id)}`, "Confirm the rules on the organiser's page before applying."].filter(Boolean).join('\n'),
  }))
  const guide: [string, string][] = [
    ['kinds', 'More than pitch competitions'], ['how', 'Discover, get ready, apply'], ['ready', 'Are you ready to apply?'],
    ...(share.length ? [['share', 'Send it to your co-founder'] as [string, string]] : []), ['faq', 'Before you ask'],
  ]

  return (
    <>
      <section className="wrap pt-4 md:pt-6">
        <div className="card px-5 pb-5 pt-10 sm:px-8 sm:pb-8 md:px-12 md:pb-12 md:pt-16">
          <div className="lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-end lg:gap-14">
            <h1 className="max-w-[12ch] animate-rise font-extrabold leading-[1.02] tracking-[-.035em] [font-size:clamp(40px,8vw,96px)]">Find it before it closes</h1>
            <div className="lg:pb-2">
              <p className="mt-6 max-w-[56ch] text-[17px] text-muted md:text-lg lg:mt-0">Competitions, funding and fellowships for student startups at Nile University of Nigeria, from Collective Labs.</p>
              <Link href="/opportunities" className="btn mt-7">Browse opportunities</Link>
            </div>
          </div>
          <div className="mt-10 md:mt-14"><TwoWeeks open={open} now={now} /></div>
          <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1 rounded-[14px] border border-crimson/15 bg-tint px-5 py-5 md:px-8" suppressHydrationWarning>
            {next ? (
              <>
                <b className="tnum font-head font-extrabold leading-none text-crimson [font-size:clamp(44px,7vw,72px)]">{days < 1 ? 'Today' : days}</b>
                <p className="m-0">{days < 1 ? 'is the last day to apply for' : `${days === 1 ? 'day' : 'days'} left to apply for`} <Link href={`/o/${next.id}`} className="font-semibold text-navy underline">{next.title}</Link></p>
              </>
            ) : <p className="m-0">Nothing is open right now. New opportunities are posted here first.</p>}
          </div>
        </div>
      </section>

      {me?.kind && picks.length > 0 && (
        <div className={section}>
          <div className={panel}><PickedForYou kind={me.kind} headClass={h2 + ' mb-1.5'}><ClosingSoon items={picks} /></PickedForYou></div>
        </div>
      )}

      <section id="opportunities" className={section + ' scroll-mt-20'}>
        <div className={panel}>
          <h2 className={h2}>Open now</h2>
          <p className="mt-3 max-w-[52ch] text-muted">{open.length ? 'The next deadlines, in the order they close.' : 'Nothing is open right now. New opportunities are posted here first.'}</p>
          {open.length > 0 && <ClosingSoon items={open.slice(0, 4)} />}
          {open.length > 4 && (
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link href="/opportunities" className="btn">See more opportunities</Link>
              <span className="text-[14px] text-[#596277]">{open.length - 4} more open, with search and filters</span>
            </div>
          )}
        </div>
      </section>

      {pins.length > 0 && (
        <section id="deadlines" className={section + ' scroll-mt-20'}>
          <div className={panel}>
            <h2 className={h2}>See how close each deadline is</h2>
            <p className="mt-3 text-muted">Scroll to move from today toward each closing date.</p>
            <ScrollTimeline pins={pins} now={Date.now()} />
          </div>
        </section>
      )}

      <section className={section} aria-label="Guide">
        <div className="card lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
          <nav aria-label="Guide sections" className="hidden border-r border-line lg:block">
            <GuideNav items={guide} />
          </nav>
          <div className="min-w-0 divide-y divide-line">
            <section id="kinds" className={part + ' ' + pair}>
              <div><h2 className={h2g}>More than pitch competitions</h2><p className="mt-3 text-muted">The board sorts opportunities by type, so you can look for what your idea needs now.</p></div>
              <dl className="m-0">
                {KINDS.map(([k, d]) => <div key={k} className="grid gap-x-4 border-b border-line py-3.5 last:border-b-0 sm:grid-cols-[130px_1fr]"><dt className="font-semibold">{k}</dt><dd className="m-0">{d}</dd></div>)}
              </dl>
            </section>
            <section id="how" className={part}><h2 className={h2g}>Discover, get ready, apply</h2><Steps /></section>
            <section id="ready" className={part}><ReadyCheck /></section>
            {share.length > 0 && (
              <section id="share" className={part + ' ' + pair}>
                <div><h2 className={h2g}>Send it to your co-founder</h2><p className="mt-3 text-muted">Pick a listing, copy the message and paste it into WhatsApp.</p></div>
                <ShareBox items={share} />
              </section>
            )}
            <section id="faq" className={part + ' ' + pair}>
              <h2 className={h2g}>Before you ask</h2>
              <div>{FAQ.map(([question, a]) => <details key={question} className="border-b border-line py-1.5 last:border-b-0"><summary className="cursor-pointer py-2.5 font-semibold">{question}</summary><p className="mb-3 mt-0 text-muted">{a}</p></details>)}</div>
            </section>
          </div>
        </div>
      </section>

      <section className={section}>
        <div className={panel}>
          <h2 className={h2}>Your next break may already be listed</h2>
          <p className="mb-7 mt-3 max-w-[50ch] text-muted">Check the board, pick one and start your application early.</p>
          <Link href="/opportunities" className="btn">Browse opportunities</Link>
        </div>
      </section>
    </>
  )
}
