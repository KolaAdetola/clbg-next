import Link from 'next/link'
import { adminPage } from '@/lib/auth'
import { listOpportunities } from '@/lib/db'
import EmptyState from '@/components/EmptyState'
import Icon from '@/components/Icon'
import PageBand from '@/components/PageBand'
import OppLine from '@/components/OppLine'
import DeadlineTimeline from '@/components/DeadlineTimeline'
import { isClosed, daysLeft, fmtDate } from '@/lib/util'
import type { Opportunity } from '@/lib/types'

export const dynamic = 'force-dynamic'

function Group({ title, hint, items, reminder = false }: { title: string; hint?: string; items: Opportunity[]; reminder?: boolean }) {
  if (!items.length) return null
  return (
    <section className="card mb-5 px-5 pt-5 md:px-7 md:pt-6">
      <h2 className="text-[20px] font-extrabold">{title} <span className="tnum font-bold text-muted">{items.length}</span></h2>
      {hint && <p className="text-[13px] text-muted">{hint}</p>}
      <ul className="mt-3 border-t border-line [&>li:last-child]:border-b-0">
        {items.map((o) => (
          <OppLine key={o.id} o={o} actions={<div className="flex gap-2">
            {reminder && <Link className="btn btn-sm" href={`/admin/flier/${o.id}?mode=reminder`} aria-label={`Reminder flier for ${o.title}`}><Icon name="bell" />Reminder flier</Link>}
            <Link className="btn btn-sm btn-ghost btn-sq" href={`/admin/flier/${o.id}`} title="Flier" aria-label={`Flier for ${o.title}`}><Icon name="flier" /></Link>
          </div>} />
        ))}
      </ul>
    </section>
  )
}

export default async function Deadlines() {
  await adminPage()
  const list = await listOpportunities(true)
  const open = list.filter((o) => o.status === 'published' && !isClosed(o))
  const drafts = list.filter((o) => o.status === 'draft')
  const closed = list.filter((o) => o.status !== 'draft' && isClosed(o)).sort((a, b) => +new Date(b.deadline) - +new Date(a.deadline)).slice(0, 8)
  const urgent = open.filter((o) => daysLeft(o.deadline) <= 3)
  const week = open.filter((o) => daysLeft(o.deadline) > 3 && daysLeft(o.deadline) <= 7)
  const later = open.filter((o) => daysLeft(o.deadline) > 7)
  const next = [...open].sort((a, b) => +new Date(a.deadline) - +new Date(b.deadline))[0]
  const nextDays = next ? Math.floor((+new Date(next.deadline) - Date.now()) / 864e5) : 0
  const nextSoon = next ? daysLeft(next.deadline) <= 3 : false
  return (
    <>
      <PageBand title="Deadlines" actions={<Link className="btn md:hidden" href="/admin/opportunities/new">+ New opportunity</Link>}>
        <p className="mb-0 mt-1 text-muted" suppressHydrationWarning>{open.length} open now. {drafts.length} {drafts.length === 1 ? 'draft' : 'drafts'} not yet shared.</p>
      </PageBand>
      {/* the next deadline, with the flier to send for it */}
      {next && (
        <div className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-4 rounded-[14px] border border-crimson/15 bg-tint p-5 md:flex-nowrap md:px-7 md:py-6" suppressHydrationWarning>
          <b className="tnum font-head text-[64px] font-extrabold leading-none tracking-tight text-crimson md:text-[76px]">{nextDays}</b>
          <p className="m-0 min-w-0 flex-1 basis-[14rem] text-[#596277]">{nextDays === 1 ? 'day' : 'days'} left for <span className="font-semibold text-navy">{next.title}</span><br />Closes {fmtDate(next.deadline, { weekday: 'long' })}</p>
          <Link className="btn w-full shrink-0 sm:w-auto" href={`/admin/flier/${next.id}${nextSoon ? '?mode=reminder' : ''}`}>
            <Icon name={nextSoon ? 'bell' : 'flier'} />{nextSoon ? 'Reminder flier' : 'Flier'}
          </Link>
        </div>
      )}
      <div>
        {!list.length && <EmptyState icon="calendar" title="No opportunities yet" actions={<><Link className="btn" href="/admin/opportunities/new">Post an opportunity</Link><Link className="btn btn-ghost" href="/admin/import">Import a file</Link></>}>Post one or import a sheet. Deadlines will be grouped here so you know when to send a reminder.</EmptyState>}
        <DeadlineTimeline items={open} />
        <Group title="Send a reminder now" hint="Closing within 3 days. Post a reminder flier in the WhatsApp groups." items={urgent} reminder />
        <Group title="Closing this week" items={week} reminder />
        <Group title="Later" items={later} />
        <Group title="Drafts" hint="Not visible to students until you set them to Open." items={drafts} />
        <Group title="Recently closed" items={closed} />
      </div>
    </>
  )
}
