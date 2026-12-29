import DeadlinePill from './DeadlinePill'
import { isClosed, timeLeft, fmtDate } from '@/lib/util'
import type { PublicOpportunity } from '@/lib/types'

// One opportunity as a ruled line: days left, what it is, what you can do with it.
// `stacked` keeps the actions under the text until lg, for actions too wide to sit beside it on a tablet.
export default function OppLine({ o, status = false, stacked = false, actions }: { o: PublicOpportunity; status?: boolean; stacked?: boolean; actions: React.ReactNode }) {
  const closed = isClosed(o)
  const days = Math.floor((new Date(o.deadline).getTime() - Date.now()) / 864e5)
  return (
    <li className={'grid grid-cols-[72px_1fr] items-center gap-x-4 gap-y-3 border-b border-line py-5 ' + (stacked ? 'lg:grid-cols-[120px_1fr_auto] lg:gap-x-7' : 'md:grid-cols-[120px_1fr_auto] md:gap-x-7')}>
      <div suppressHydrationWarning>
        {!closed && days >= 1 ? (
          <>
            <b className={'tnum block font-head text-[36px] font-extrabold leading-none tracking-tight md:text-[46px] ' + (timeLeft(o.deadline).level === 'ok' ? 'text-crimson' : 'text-[#991B1B]')}>{days}</b>
            <span className="text-[13px] text-muted">{days === 1 ? 'day left' : 'days left'}</span>
          </>
        ) : <DeadlinePill o={o} />}
      </div>
      <div className="min-w-0">
        <h3 className="text-[17px] font-bold md:text-[19px]">{o.title}</h3>
        <p className="text-[13px] text-muted">{o.type}{o.organiser ? ` | ${o.organiser}` : ''}</p>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">Closes {fmtDate(o.deadline, { weekday: 'short' })}{status && <span className="pill">{o.status}</span>}</p>
      </div>
      <div className={'col-span-2 flex justify-end ' + (stacked ? 'lg:col-span-1' : 'md:col-span-1')}>{actions}</div>
    </li>
  )
}
