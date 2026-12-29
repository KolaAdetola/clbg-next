import Link from 'next/link'
import DeadlinePill from './DeadlinePill'
import { TZ } from '@/lib/util'
import type { PublicOpportunity } from '@/lib/types'

const part = (d: string, o: Intl.DateTimeFormatOptions) => new Date(d).toLocaleDateString('en-GB', { timeZone: TZ, ...o })

// The next deadlines as a dated list, read top to bottom in the order they close.
// The date leads each row, like the two-week strip in the hero; the full board with filters is at /opportunities.
export default function ClosingSoon({ items }: { items: PublicOpportunity[] }) {
  return (
    <ol className="m-0 mt-8 list-none divide-y divide-line border-y border-line p-0">
      {items.map((o) => (
        <li key={o.id}>
          <Link href={`/o/${o.id}`}
            className="group grid grid-cols-[52px_minmax(0,1fr)] items-center gap-x-4 gap-y-1 py-4 text-inherit transition-colors hover:bg-off focus-visible:outline-offset-[-2px] sm:grid-cols-[64px_minmax(0,1fr)_auto] sm:gap-x-6 sm:px-3 md:py-5">
            <span className="row-span-2 text-center sm:row-span-1" aria-hidden="true">
              <b className="tnum block font-head text-[28px] font-extrabold leading-none text-crimson md:text-[32px]">{part(o.deadline, { day: 'numeric' })}</b>
              <span className="mt-1 block text-[12.5px] font-medium text-[#596277]">{part(o.deadline, { month: 'short' })}<span className="hidden sm:inline">, {part(o.deadline, { weekday: 'short' })}</span></span>
            </span>
            <span className="min-w-0">
              <span className="block font-head text-[17px] font-bold leading-snug text-navy group-hover:underline md:text-[19px]">{o.title}</span>
              <span className="mt-0.5 block text-[14px] text-[#596277]">
                {o.type}{o.organiser ? `, by ${o.organiser}` : ''}
                {o.offer && <span className="hidden md:inline">. {o.offer}</span>}
              </span>
              <span className="sr-only">. Closes {part(o.deadline, { weekday: 'long', day: 'numeric', month: 'long' })}.</span>
            </span>
            <span className="col-start-2 sm:col-start-auto sm:justify-self-end"><DeadlinePill o={o} /></span>
          </Link>
        </li>
      ))}
    </ol>
  )
}
