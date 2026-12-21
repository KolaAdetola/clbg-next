import Link from 'next/link'
import { listOpportunities } from '@/lib/db'
import DeadlinePill from '@/components/DeadlinePill'
import { isClosed, daysLeft, fmtDate } from '@/lib/util'
import type { Opportunity } from '@/lib/types'

export const dynamic = 'force-dynamic'

function Group({ title, hint, items, reminder = false }: { title: string; hint?: string; items: Opportunity[]; reminder?: boolean }) {
  if (!items.length) return null
  return (
    <section className="mb-7">
      <h3 className="mb-0.5 text-lg font-bold">{title} <span className="pill ml-1">{items.length}</span></h3>
      {hint && <p className="mb-2 mt-0 text-xs text-muted">{hint}</p>}
      <div className="tablewrap mt-2"><table><tbody>
        {items.map((o) => (
          <tr key={o.id}>
            <td className="cell-main font-semibold">{o.title}<div className="text-xs font-normal text-muted">{o.type}{o.organiser ? ` | ${o.organiser}` : ''}</div></td>
            <td data-label="Deadline">{fmtDate(o.deadline, { weekday: 'short' })}</td>
            <td><DeadlinePill o={o} /></td>
            <td className="cell-actions"><div className="grid grid-cols-2 gap-2 lg:flex lg:flex-wrap lg:justify-end [&>*:only-child]:col-span-2">
              {reminder && <Link className="btn btn-sm" href={`/admin/flier/${o.id}?mode=reminder`}>Reminder flier</Link>}
              <Link className="btn btn-sm btn-navy" href={`/admin/flier/${o.id}`}>Flier</Link>
            </div></td>
          </tr>
        ))}
      </tbody></table></div>
    </section>
  )
}

export default async function Deadlines() {
  const list = await listOpportunities(true)
  const open = list.filter((o) => o.status === 'published' && !isClosed(o))
  const drafts = list.filter((o) => o.status === 'draft')
  const closed = list.filter((o) => o.status !== 'draft' && isClosed(o)).sort((a, b) => +new Date(b.deadline) - +new Date(a.deadline)).slice(0, 8)
  const urgent = open.filter((o) => daysLeft(o.deadline) <= 3)
  const week = open.filter((o) => daysLeft(o.deadline) > 3 && daysLeft(o.deadline) <= 7)
  const later = open.filter((o) => daysLeft(o.deadline) > 7)
  const kpi = 'rounded-2xl border border-line bg-white p-4 shadow-soft md:p-5'
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-[28px] font-extrabold tracking-tight">Deadlines</h1><Link className="btn" href="/admin/opportunities/new">+ New opportunity</Link></div>
      <div className="mb-7 mt-5 grid grid-cols-2 gap-3 md:gap-4 md:[grid-template-columns:repeat(auto-fit,minmax(190px,1fr))]">
        <div className={kpi + ' !border-navy !bg-navy text-white'}><b className="block font-head text-[30px] font-extrabold leading-tight md:text-[38px] tracking-tight">{open.length}</b><span className="text-[13px] text-[#9aa5c2]">Open now</span></div>
        <div className={kpi}><b className="block font-head text-[30px] font-extrabold leading-tight md:text-[38px] tracking-tight">{urgent.length}</b><span className="text-[13px] text-muted">Closing in 3 days or less</span></div>
        <div className={kpi}><b className="block font-head text-[30px] font-extrabold leading-tight md:text-[38px] tracking-tight">{week.length}</b><span className="text-[13px] text-muted">Closing in 4 to 7 days</span></div>
        <div className={kpi}><b className="block font-head text-[30px] font-extrabold leading-tight md:text-[38px] tracking-tight">{drafts.length}</b><span className="text-[13px] text-muted">Drafts, not yet shared</span></div>
      </div>
      {!list.length && <div className="py-16 text-center text-muted">No opportunities yet. Create one or import a file.</div>}
      <Group title="Send a reminder now" hint="Closing within 3 days. Post a reminder flier in the WhatsApp groups." items={urgent} reminder />
      <Group title="Closing this week" items={week} reminder />
      <Group title="Later" items={later} />
      <Group title="Drafts" hint="Not visible to students until you set them to Open." items={drafts} />
      <Group title="Recently closed" items={closed} />
    </>
  )
}
