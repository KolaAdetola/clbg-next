import Link from 'next/link'
import DeadlinePill from './DeadlinePill'
import TypeCover from './TypeCover'
import { fmtDate, isClosed } from '@/lib/util'
import type { PublicOpportunity } from '@/lib/types'

export default function OppCard({ o, i = 0 }: { o: PublicOpportunity; i?: number }) {
  const closed = isClosed(o)
  return (
    <Link href={`/o/${o.id}`} style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}
      className={'group relative flex animate-rise flex-col overflow-hidden rounded-2xl border border-line bg-white text-inherit shadow-soft transition duration-300 ease-out hover:-translate-y-1 hover:border-[#d6dae5] hover:shadow-lift active:scale-[.99] ' + (closed ? 'opacity-70' : '')}>
      <TypeCover type={o.type}><DeadlinePill o={o} /></TypeCover>
      {/* crimson-to-gold underline, drawn just under the cover on hover */}
      <span aria-hidden="true" className="absolute inset-x-0 top-[92px] z-10 h-[3px] origin-left scale-x-0 bg-gradient-to-r from-crimson to-gold transition-transform duration-300 group-hover:scale-x-100" />
      <div className="flex flex-1 flex-col gap-4 p-6">
        <div>
          <h3 className="text-[19px] font-bold leading-snug sm:text-xl">{o.title}</h3>
          {o.organiser && <div className="mt-1 text-[13.5px] text-muted">by {o.organiser}</div>}
        </div>
        {o.offer && (
          <div className="rounded-[10px] border border-[#EBDDB8] px-3.5 py-2.5 text-[15px] font-semibold text-[#4a3a14]" style={{ background: 'linear-gradient(180deg,#FCF8EE,#F8F1DE)' }}>
            <span className="mb-0.5 block text-[10px] font-bold uppercase tracking-[.14em] text-[#7A5C1F]">Worth</span>{o.offer}
          </div>
        )}
        {!!o.sectors?.length && <div className="flex flex-wrap gap-1.5">{o.sectors.slice(0, 4).map((s) => <span key={s} className="pill">{s}</span>)}</div>}
        <div className="mt-auto flex items-center justify-between border-t border-line pt-4">
          <div><span className="block text-[10px] font-semibold uppercase tracking-[.14em] text-muted">Deadline</span><b className="text-sm">{fmtDate(o.deadline, { month: 'short' })}</b></div>
          <span className="text-sm font-semibold text-crimson">View details <i className="inline-block not-italic transition-transform group-hover:translate-x-1">&rarr;</i></span>
        </div>
      </div>
    </Link>
  )
}
