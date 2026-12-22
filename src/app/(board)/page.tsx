import Link from 'next/link'
import { listOpportunities } from '@/lib/db'
import BoardClient from '@/components/BoardClient'
import Countdown from '@/components/Countdown'
import DeadlinePill from '@/components/DeadlinePill'
import HeroArt from '@/components/HeroArt'
import HowItWorks from '@/components/HowItWorks'
import { TYPES, daysLeft, fmtDate, isClosed } from '@/lib/util'
import type { Opportunity } from '@/lib/types'

export const dynamic = 'force-dynamic'

// public/hero.jpg is detected in next.config.mjs at build/dev start (like the logo):
// on Vercel, files in public/ are served from the CDN and are not on the server's disk at request time.
const HAS_HERO = !!process.env.NEXT_PUBLIC_HAS_HERO

// "Wednesday, 23 December 2026, 11:59 PM Lagos time"
function longLagos(d: string) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Lagos' })
    .formatToParts(new Date(d)).map((x) => [x.type, x.value]))
  const t = new Date(d).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Africa/Lagos' })
  return `${p.weekday}, ${p.day} ${p.month} ${p.year}, ${t} Lagos time`
}

const Arrow = () => <span aria-hidden="true" className="inline-block transition-transform duration-200 group-hover:translate-x-1">&rarr;</span>

function Featured({ o }: { o: Opportunity }) {
  return (
    <Link href={`/o/${o.id}`} className="glass-card group relative z-10 block rounded-[22px] p-6 text-white transition duration-300 hover:-translate-y-1 hover:border-white/25 active:scale-[.99]">
      <div className="flex items-start justify-between gap-3">
        <span className="pt-1 text-[11px] font-bold uppercase tracking-[.18em] text-gold">{o.type}</span>
        <DeadlinePill o={o} />
      </div>
      <h2 className="mt-4 text-[22px] font-bold leading-[1.18] tracking-[-.02em] [text-wrap:wrap] sm:text-[25px]">{o.title}</h2>
      {o.organiser && <p className="mt-2 text-sm text-[#AEB7CD]">by {o.organiser}</p>}
      {o.offer && (
        <div className="mt-5 rounded-xl border border-gold/30 bg-gold/[.08] px-4 py-3">
          <div className="text-[10px] font-bold uppercase tracking-[.16em] text-gold">What winning is worth</div>
          <div className="mt-1 text-[15px] font-semibold leading-snug">{o.offer}</div>
        </div>
      )}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-white/10 pt-4 text-sm">
        <span className="text-[#AEB7CD]">Apply by <b className="font-semibold text-white">{fmtDate(o.deadline, { month: 'short' })}</b></span>
        <span className="font-semibold text-gold">View details <Arrow /></span>
      </div>
    </Link>
  )
}

function Peek({ o, className }: { o: Opportunity; className: string }) {
  return (
    <div aria-hidden="true" className={`glass-card absolute hidden rounded-2xl px-5 py-4 opacity-60 lg:block ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <span className="pt-1 text-[10px] font-bold uppercase tracking-[.18em] text-gold">{o.type}</span>
        <DeadlinePill o={o} />
      </div>
      <div className="mt-2 truncate text-base font-semibold text-white/90">{o.title}</div>
    </div>
  )
}

type SP = Promise<{ q?: string | string[]; type?: string | string[] }>
const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v) || ''

export default async function Home({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams
  const q = one(sp.q).trim().slice(0, 80)
  const wanted = one(sp.type).trim().toLowerCase()
  const type = TYPES.find((t) => t.toLowerCase() === wanted) || 'All'
  const list = await listOpportunities(false)
  const open = list.filter((o) => !isClosed(o)).sort((a, b) => +new Date(a.deadline) - +new Date(b.deadline))
  const [next, second, third] = open
  const week = open.filter((o) => daysLeft(o.deadline) <= 7).length
  const types = new Set(open.map((o) => o.type)).size
  const popular = [...new Set(open.map((o) => o.type))].sort().slice(0, 4)
  const stats: [number, string][] = [[open.length, 'Open now'], [week, 'Closing this week'], [types, types === 1 ? 'Type of call' : 'Types of call']]

  return (
    <>
      <section className={`relative isolate overflow-hidden bg-navy-deep pt-10 text-white sm:pt-16 lg:pt-24 ${next ? 'pb-40 lg:pb-[140px]' : 'pb-16 lg:pb-24'}`}>
        {HAS_HERO && (
          <div aria-hidden="true" className="absolute inset-0 -z-20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/hero.jpg" alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-0" style={{ background: 'linear-gradient(100deg,#060B18 12%,rgba(11,19,43,.6))' }} />
          </div>
        )}
        <HeroArt />
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/60 to-transparent" />

        <div className="wrap grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(380px,445px)] lg:gap-16">
          <div>
            <div className="inline-flex animate-rise items-center gap-2.5 rounded-full border border-white/15 bg-white/[.06] py-1.5 pl-1.5 pr-4 text-[13px] backdrop-blur-md">
              <span className="grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full bg-crimson font-head text-[9px] font-extrabold tracking-wide">CL</span>
              <span className="font-semibold text-white/90">Collective Labs Builders Group</span>
              <span aria-hidden="true" className="hidden h-3.5 w-px bg-white/20 sm:block" />
              <span className="hidden text-[#AEB7CD] sm:inline">Nile University of Nigeria</span>
            </div>

            <h1 className="mt-6 max-w-[8.4em] animate-rise [text-wrap:wrap] font-extrabold leading-[1.02] tracking-[-.04em] [animation-delay:60ms] [font-size:clamp(40px,5.8vw,70px)]">
              Where student builders find their{' '}
              <span className="box-decoration-clone bg-gradient-to-r from-white to-[#E6C98C] bg-clip-text text-transparent">next break.</span>
            </h1>

            <p className="mt-6 max-w-[52ch] animate-rise text-[17px] leading-[1.7] text-[#AEB7CD] [animation-delay:120ms] md:text-lg">
              Competitions, grants and programmes curated by CLBG for Nile University students. Find the right one, check the deadline and apply before the clock runs out.
            </p>

            {/* plain GET form: works without JavaScript and lands on /?q=...#opportunities */}
            <form action="/#opportunities" method="get" role="search" aria-label="Search opportunities"
              className="hero-search mt-8 flex max-w-[540px] animate-rise items-center gap-2 rounded-full border border-white/20 bg-white/[.08] py-1.5 pl-4 pr-1.5 backdrop-blur-md transition-colors duration-200 [animation-delay:180ms] focus-within:border-gold/80 sm:pl-5">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="shrink-0 text-[#9AA5C2]"><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></svg>
              <label htmlFor="hero-q" className="sr-only">Search opportunities</label>
              <input id="hero-q" name="q" type="search" enterKeyHint="search" maxLength={80} autoComplete="off" defaultValue={q}
                placeholder="Search grants, competitions, accelerators..." className="min-h-[44px] min-w-0 flex-1" />
              <button type="submit" className="btn !min-h-[46px] shrink-0 !rounded-full !px-5 sm:!px-7">Search</button>
            </form>
            <div className="mt-4 flex animate-rise flex-wrap items-center gap-x-2 gap-y-2 text-[13px] [animation-delay:210ms]">
              {popular.length > 0 && <span className="mr-1 text-[#9AA5C2]">Popular:</span>}
              {popular.map((t) => (
                <Link key={t} href={`/?type=${encodeURIComponent(t)}#opportunities`} className="hero-chip">{t}</Link>
              ))}
              <a href="#how" className="hero-chip !border-transparent !bg-transparent !px-2 font-semibold !text-gold hover:!text-[#E6C98C]">How it works</a>
            </div>

            <dl className="mt-11 flex animate-rise [animation-delay:240ms]">
              {stats.map(([n, label], i) => (
                <div key={label} className={`flex flex-col-reverse ${i ? 'border-l border-white/15 pl-5 sm:pl-8' : ''} ${i < stats.length - 1 ? 'pr-5 sm:pr-8' : ''}`}>
                  <dt className="mt-2 text-[13px] text-[#9AA5C2]">{label}</dt>
                  <dd className="tnum font-head text-[34px] font-extrabold leading-none tracking-tight sm:text-[40px]">{n}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative animate-rise [animation-delay:160ms] lg:my-24">
            {next ? (
              <>
                {second && <Peek o={second} className="-top-[92px] left-14 -right-5 rotate-[3.5deg]" />}
                {third && <Peek o={third} className="-bottom-[98px] -left-5 right-20 -rotate-3" />}
                <Featured o={next} />
              </>
            ) : (
              <div className="glass-card rounded-[22px] p-7 text-white">
                <span className="text-[11px] font-bold uppercase tracking-[.18em] text-gold">Nothing open right now</span>
                <h2 className="mt-4 text-[22px] font-bold leading-snug tracking-[-.02em]">New opportunities are posted here first.</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#AEB7CD]">Check back soon, or watch the CLBG WhatsApp groups for the next flier.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {next && (
        <div className="wrap relative z-10 -mt-24 lg:-mt-[72px]">
          <div className="grid gap-5 rounded-2xl border border-line bg-white p-5 shadow-[0_30px_60px_-28px_rgba(11,19,43,.35),0_2px_6px_rgba(11,19,43,.04)] sm:p-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:gap-8">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.16em] text-crimson">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-crimson/60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-crimson" />
                </span>
                Closing next
              </p>
              <h2 className="mt-2 truncate text-xl font-bold tracking-[-.02em]" title={next.title}>{next.title}</h2>
              <p className="mt-1 text-[13.5px] text-muted">{longLagos(next.deadline)}</p>
            </div>
            <Countdown deadline={next.deadline} bar />
            <Link href={`/o/${next.id}`} className="btn group w-full !rounded-xl md:col-span-2 lg:col-span-1 lg:w-auto">View details <Arrow /></Link>
          </div>
        </div>
      )}

      <div id="opportunities" className="scroll-mt-20">
        <BoardClient list={list} initialQ={q} initialType={type} />
      </div>
      <HowItWorks />
    </>
  )
}
