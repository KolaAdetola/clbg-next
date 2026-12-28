import Link from 'next/link'
import { fmtDate } from '@/lib/util'
import type { PublicOpportunity } from '@/lib/types'

const SPAN = 30 // days shown
const SOON = 3, WEEK = 7 // the same cut-offs as the "Send a reminder now" and "Closing this week" groups

// The next 30 days as a runway. The reminder window (3 days or less) and the rest of the week are shaded,
// with short gold ticks on the axis at day 3 and day 7 (they never cross a label). Each deadline is a marker that opens its flier.
// The gold line sweeping out to the nearest deadline is the page's one animation (off under reduced motion).
export default function DeadlineTimeline({ items }: { items: PublicOpportunity[] }) {
  const now = Date.now()
  const days = (o: PublicOpportunity) => (+new Date(o.deadline) - now) / 864e5
  const all = [...items].sort((a, b) => +new Date(a.deadline) - +new Date(b.deadline))
  if (!all.length) return null
  const shown = all.filter((o) => days(o) <= SPAN)
  const beyond = all.length - shown.length
  const at = (o: PublicOpportunity) => Math.min(100, Math.max(0, (days(o) / SPAN) * 100))
  const count = (lo: number, hi: number) => all.filter((o) => days(o) > lo && days(o) <= hi).length
  const pct = (d: number) => `${(d / SPAN) * 100}%`
  const zones: [string, number, string][] = [
    ['Closing in 3 days or less', count(-1, SOON), 'bg-tint ring-crimson/25'],
    ['Closing in 4 to 7 days', count(SOON, WEEK), 'bg-off ring-line'],
    ['Later', count(WEEK, Infinity), 'bg-white ring-line'],
  ]
  return (
    <section aria-labelledby="runway-title" className="card mb-5 px-5 pb-5 pt-5 md:px-7 md:pb-6 md:pt-6" suppressHydrationWarning>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="runway-title" className="text-[20px] font-extrabold">Next 30 days</h2>
        {beyond > 0 && <p className="m-0 text-[13px] text-muted">{beyond} more {beyond === 1 ? 'closes' : 'close'} after {fmtDate(now + SPAN * 864e5, { month: 'short', year: undefined })}</p>}
      </div>

      <div className="relative mt-5 h-[156px]">
        <div aria-hidden="true" className="absolute inset-y-0 left-0 bg-tint" style={{ width: pct(SOON) }} />
        <div aria-hidden="true" className="absolute inset-y-0 bg-off" style={{ left: pct(SOON), width: pct(WEEK - SOON) }} />
        <div aria-hidden="true" className="absolute bottom-0 h-4 border-l border-gold" style={{ left: pct(SOON) }} />
        <div aria-hidden="true" className="absolute bottom-0 h-4 border-l border-gold" style={{ left: pct(WEEK) }} />
        <ol className="absolute inset-0 m-0 list-none border-b-[3px] border-line p-0">
          {shown.slice(0, 8).map((o, i) => {
            const x = at(o), flip = x > 55
            return (
              <li key={o.id} className={'absolute bottom-0 max-w-[44%] text-xs leading-snug ' + (flip ? '-translate-x-full border-r-2 pr-2 text-right' : 'border-l-2 pl-2') + ' border-crimson'}
                style={{ left: `${x}%`, height: [136, 92, 48][i % 3] }}>
                <Link href={`/admin/flier/${o.id}${days(o) <= SOON ? '?mode=reminder' : ''}`} aria-label={`Flier for ${o.title}, closes ${fmtDate(o.deadline)}`}
                  className="block min-h-[44px] truncate rounded-sm text-navy hover:text-crimson">
                  <b className="block truncate">{o.organiser || o.title}</b>{fmtDate(o.deadline, { month: 'short', year: undefined })}
                </Link>
              </li>
            )
          })}
          <li aria-hidden="true" className="tl-sweep absolute -bottom-[3px] left-0 h-[3px] bg-gold" style={{ width: `${at(all[0])}%` }} />
          <li aria-hidden="true" className="tl-dot absolute -bottom-[11px] -ml-[10px] h-[19px] w-[19px] rounded-full border-[3px] border-white bg-crimson shadow-lift" style={{ left: `${at(all[0])}%` }} />
        </ol>
      </div>
      <div aria-hidden="true" className="relative mt-3 h-5 text-[12.5px] text-muted">
        <span className="absolute left-0">Today</span>
        <span className="absolute -translate-x-1/2 max-sm:hidden" style={{ left: pct(WEEK) }}>{fmtDate(now + WEEK * 864e5, { month: 'short', year: undefined })}</span>
        <span className="absolute right-0">{fmtDate(now + SPAN * 864e5, { month: 'short', year: undefined })}</span>
      </div>

      <dl className="m-0 mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-4 text-[13.5px]">
        {zones.map(([label, n, sw]) => (
          <div key={label} className="flex items-center gap-2">
            <span aria-hidden="true" className={'h-3 w-5 rounded-[3px] ring-1 ring-inset ' + sw} />
            <dt className="text-muted">{label}</dt>
            <dd className={'tnum m-0 font-bold ' + (label.includes('3 days') && n ? 'text-crimson' : 'text-navy')}>{n}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
