import Link from 'next/link'
import { listOpportunities } from '@/lib/db'
import BoardClient from '@/components/BoardClient'
import Countdown from '@/components/Countdown'
import { daysLeft, isClosed } from '@/lib/util'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const list = await listOpportunities(false)
  const open = list.filter((o) => !isClosed(o))
  const next = open[0]
  const soon = open.filter((o) => daysLeft(o.deadline) <= 7).length
  return (
    <>
      <section className="hero-bg hero-grid relative isolate overflow-hidden pb-14 pt-11 text-white md:pb-24 md:pt-20">
        <div className="wrap grid items-center gap-10 md:grid-cols-[minmax(0,1fr)_minmax(300px,380px)] md:gap-12 lg:gap-20">
          <div className="animate-rise">
            <div className="eyebrow before:h-px before:w-8 before:bg-gold before:content-['']">CLBG Opportunities</div>
            <h1 className="mt-5 max-w-[14ch] text-[clamp(36px,6vw,62px)] font-extrabold leading-[1.02] tracking-[-.04em]">Where student builders find their next break.</h1>
            <p className="mt-5 max-w-[46ch] text-[16.5px] leading-relaxed text-[#B4BCD0] md:text-lg">Competitions, grants and programmes curated by CLBG for Nile University students. Find one, and apply before the clock runs out.</p>
            <div className="mt-9 flex">
              <div className="mr-8 border-r border-white/15 pr-8"><b className="tnum block font-head text-[40px] font-extrabold leading-none tracking-tight">{open.length}</b><span className="mt-2 block text-[13px] text-[#9AA5C2]">open now</span></div>
              <div><b className="tnum block font-head text-[40px] font-extrabold leading-none tracking-tight">{soon}</b><span className="mt-2 block text-[13px] text-[#9AA5C2]">closing within a week</span></div>
            </div>
          </div>
          {next && (
            <Link href={`/o/${next.id}`} className="glass group flex animate-rise flex-col gap-4 rounded-[22px] p-6 text-white transition duration-300 [animation-delay:120ms] hover:-translate-y-0.5 hover:border-gold/40 active:scale-[.99] md:p-7">
              <span className="eyebrow !text-[11px] before:h-px before:w-8 before:bg-gold before:content-['']">Closing next</span>
              <h2 className="text-[22px] font-bold leading-snug">{next.title}</h2>
              <Countdown deadline={next.deadline} dark />
              <span className="text-sm font-semibold text-gold">View details <i className="inline-block not-italic transition-transform group-hover:translate-x-1">&rarr;</i></span>
            </Link>
          )}
        </div>
      </section>
      <BoardClient list={list} />
    </>
  )
}
