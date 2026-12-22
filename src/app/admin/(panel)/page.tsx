import Link from 'next/link'
import { listOpportunities } from '@/lib/db'
import DeadlinePill from '@/components/DeadlinePill'
import EmptyState from '@/components/EmptyState'
import Icon from '@/components/Icon'
import { isClosed, daysLeft, fmtDate } from '@/lib/util'
import type { Opportunity } from '@/lib/types'

export const dynamic = 'force-dynamic'

function Group({ title, hint, items, reminder = false }: { title: string; hint?: string; items: Opportunity[]; reminder?: boolean }) {
  if (!items.length) return null
  return (
    <section className="mb-7">
      <h3 className="mb-0.5 text-lg font-bold">{title} <span className="pill tnum ml-1">{items.length}</span></h3>
      {hint && <p className="mb-2 mt-0 text-xs text-muted">{hint}</p>}
      <div className="tablewrap mt-2"><table><tbody>
        {items.map((o) => (
          <tr key={o.id}>
            <td className="cell-main font-semibold">{o.title}<div className="text-xs font-normal text-muted">{o.type}{o.organiser ? ` | ${o.organiser}` : ''}</div></td>
            <td data-label="Deadline" className="xl:whitespace-nowrap">{fmtDate(o.deadline, { weekday: 'short' })}</td>
            <td><DeadlinePill o={o} /></td>
            <td className="cell-actions cell-icons xl:w-px"><div className="flex items-center justify-end gap-2">
              {reminder && <Link className="btn btn-sm btn-sq" href={`/admin/flier/${o.id}?mode=reminder`} title="Reminder flier" aria-label={`Reminder flier for ${o.title}`}><Icon name="bell" /></Link>}
              <Link className="btn btn-sm btn-navy btn-sq" href={`/admin/flier/${o.id}`} title="Flier" aria-label={`Flier for ${o.title}`}><Icon name="flier" /></Link>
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
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-[26px] font-extrabold md:text-[30px]">Deadlines</h1><Link className="btn" href="/admin/opportunities/new">+ New opportunity</Link></div>
      <div className="mb-7 mt-5 grid grid-cols-2 gap-3 md:gap-4 md:[grid-template-columns:repeat(auto-fit,minmax(190px,1fr))]">
        <div className={kpi + ' !border-navy !bg-navy text-white'}><b className="tnum block font-head text-[30px] font-extrabold leading-tight md:text-[38px] tracking-tight">{open.length}</b><span className="text-[13px] text-[#9aa5c2]">Open now</span></div>
        <div className={kpi}><b className="tnum block font-head text-[30px] font-extrabold leading-tight md:text-[38px] tracking-tight">{urgent.length}</b><span className="text-[13px] text-muted">Closing in 3 days or less</span></div>
        <div className={kpi}><b className="tnum block font-head text-[30px] font-extrabold leading-tight md:text-[38px] tracking-tight">{week.length}</b><span className="text-[13px] text-muted">Closing in 4 to 7 days</span></div>
        <div className={kpi}><b className="tnum block font-head text-[30px] font-extrabold leading-tight md:text-[38px] tracking-tight">{drafts.length}</b><span className="text-[13px] text-muted">Drafts, not yet shared</span></div>
      </div>
      {!list.length && <EmptyState icon="calendar" title="No opportunities yet" actions={<><Link className="btn" href="/admin/opportunities/new">Post an opportunity</Link><Link className="btn btn-ghost" href="/admin/import">Import a file</Link></>}>Post one or import a sheet. Deadlines will be grouped here so you know when to send a reminder.</EmptyState>}
      <Group title="Send a reminder now" hint="Closing within 3 days. Post a reminder flier in the WhatsApp groups." items={urgent} reminder />
      <Group title="Closing this week" items={week} reminder />
      <Group title="Later" items={later} />
      <Group title="Drafts" hint="Not visible to students until you set them to Open." items={drafts} />
      <Group title="Recently closed" items={closed} />
    </>
  )
}
