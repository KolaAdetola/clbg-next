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
      <section className="hero-bg hero-grid relative isolate overflow-hidden pb-14 pt-12 text-white md:pb-20 md:pt-[72px]">
        <div className="wrap grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_minmax(300px,380px)] md:gap-12">
          <div>
            <div className="eyebrow before:h-px before:w-8 before:bg-gold before:content-['']">CLBG Opportunities</div>
            <h1 className="mt-[18px] max-w-[15ch] text-[clamp(34px,5.4vw,58px)] font-extrabold leading-[1.03] tracking-[-.035em]">Where student builders find their next break.</h1>
            <p className="mt-5 max-w-[52ch] text-[17.5px] text-[#aeb7cd]">Competitions, grants and programmes curated by CLBG for Nile University students. Find one, and apply before the clock runs out.</p>
            <div className="mt-8 flex">
              <div className="mr-8 border-r border-white/15 pr-8"><b className="block font-head text-4xl font-extrabold tracking-tight">{open.length}</b><span className="text-[13px] text-[#8e99b5]">open now</span></div>
              <div><b className="block font-head text-4xl font-extrabold tracking-tight">{soon}</b><span className="text-[13px] text-[#8e99b5]">closing within a week</span></div>
            </div>
          </div>
          {next && (
            <Link href={`/o/${next.id}`} className="flex flex-col gap-4 rounded-[20px] border border-white/15 p-6 text-white backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-gold/50" style={{ background: 'linear-gradient(160deg,rgba(255,255,255,.09),rgba(255,255,255,.03))', boxShadow: '0 30px 60px -30px rgba(0,0,0,.6)' }}>
              <span className="eyebrow !text-[11px] before:h-px before:w-8 before:bg-gold before:content-['']">Closing next</span>
              <h3 className="text-[22px] font-bold">{next.title}</h3>
              <Countdown deadline={next.deadline} dark />
              <span className="text-sm font-semibold text-gold">View details &rarr;</span>
            </Link>
          )}
        </div>
      </section>
      <BoardClient list={list} />
    </>
  )
}
