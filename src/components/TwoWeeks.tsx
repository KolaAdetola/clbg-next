// The next fourteen days in Lagos time. A day on which something closes is tinted and links to it.
import Link from 'next/link'
import { TZ } from '@/lib/util'

type Item = { id: string | number; title: string; deadline: any }

const key = (t: number | Date) => new Date(t).toLocaleDateString('en-CA', { timeZone: TZ })
const part = (t: number, o: Intl.DateTimeFormatOptions) => new Date(t).toLocaleDateString('en-GB', { ...o, timeZone: TZ })

export default function TwoWeeks({ open, now }: { open: Item[]; now: number }) {
  const byDay = new Map<string, Item[]>()
  for (const o of open) {
    const k = key(new Date(o.deadline))
    byDay.set(k, [...(byDay.get(k) || []), o])
  }
  // Lagos has no daylight saving, so adding whole days keeps each cell on its own date
  const days = Array.from({ length: 14 }, (_, i) => now + i * 864e5)

  return (
    <div role="group" aria-label="Deadlines in the next two weeks"
      className="grid grid-cols-7 gap-px overflow-hidden rounded-[14px] border border-line bg-line md:grid-cols-[repeat(14,minmax(0,1fr))]">
      {days.map((t, i) => {
        const items = byDay.get(key(t)) || []
        const n = +part(t, { day: 'numeric' })
        const month = i === 0 || n === 1 ? part(t, { month: 'short' }) : ''
        const body = (
          <>
            {i === 0 && <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[2px] bg-gold" />}
            <span className="block text-[12px] text-muted">{i === 0 ? 'Today' : part(t, { weekday: 'short' })}</span>
            <span className={'tnum mt-0.5 block font-head text-[20px] font-bold leading-tight md:text-[22px] ' + (items.length ? 'text-crimson' : '')}>{n}</span>
            <span className="block h-4 text-[11px] leading-4 text-muted">
              {month && items.length ? month + ' ' : ''}
              {items.length ? (
                <span className="inline-flex gap-[3px] align-middle">
                  {items.slice(0, 3).map((o) => <span key={o.id} className="h-[6px] w-[6px] rounded-full bg-crimson" />)}
                </span>
              ) : month}
            </span>
          </>
        )
        const cell = 'relative block animate-rise px-0.5 pb-2 pt-2.5 text-center '
        const delay = { animationDelay: `${120 + i * 28}ms` }
        if (!items.length) return <div key={t} aria-hidden="true" style={delay} className={cell + 'bg-white'}>{body}</div>
        const label = `${part(t, { weekday: 'long', day: 'numeric', month: 'long' })}: ${items.map((o) => o.title).join('; ')} ${items.length === 1 ? 'closes' : 'close'}`
        return (
          <Link key={t} href={`/o/${items[0].id}`} aria-label={label} title={label} style={delay}
            className={cell + 'bg-tint transition-colors duration-150 hover:bg-[#F6E3E9] focus-visible:[outline-offset:-3px]'}>
            {body}
          </Link>
        )
      })}
    </div>
  )
}
