'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { markReadAction } from '@/app/account/actions'
import type { Notification } from '@/lib/notifications'
import type { Kind } from '@/lib/people'
import { fmtDate, isClosed } from '@/lib/util'
import HowDidItGo from './HowDidItGo'

const day = (d: string) => fmtDate(d, { weekday: 'long', year: undefined })

export default function NotificationList({ items, kind }: { items: Notification[]; kind: Kind | null }) {
  const router = useRouter()
  // what was new on arrival stays marked while the page is open, although it is saved as read straight away
  const [fresh] = useState(() => new Set(items.filter((n) => !n.read_at).map((n) => n.id)))
  useEffect(() => { if (fresh.size) markReadAction().then(() => router.refresh()).catch(() => {}) }, [fresh, router])
  return (
    <ul className="m-0 mt-8 list-none divide-y divide-line border-y border-line p-0">
      {items.map((n) => {
        const open = !isClosed({ status: n.opp_status, deadline: n.deadline })
        const closes = open ? `Closes ${day(n.deadline)}.` : 'This one has closed.'
        const final = n.stage === 'Won' || n.stage === 'Not selected'
        const text = n.kind === 'new_opportunity' ? `A new opportunity for ${kind === 'developer' ? 'developers' : 'startups'}. ${closes}`
          : n.kind === 'deadline' ? (n.answer === 'submitted' ? `You submitted this one. ${closes}` : `${closes} You opened this application and have not marked it as submitted.`)
          : `You opened this application on ${day(n.clicked_at || n.created_at)}.`
        return (
          <li key={n.id} className="py-5 md:py-6">
            <div className="flex items-baseline justify-between gap-4">
              <p className="m-0 text-[13px] text-[#596277]">
                {fresh.has(n.id) && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-crimson align-[1px]"><span className="sr-only">New. </span></span>}
                {n.kind === 'follow_up' ? 'Follow-up' : n.kind === 'deadline' ? 'Deadline' : 'New opportunity'}
              </p>
              <time dateTime={n.created_at} className="shrink-0 text-[13px] text-[#596277]">{fmtDate(n.created_at, { month: 'short', year: undefined })}</time>
            </div>
            <Link href={`/o/${n.opportunity_id}`} className="inline-flex min-h-[44px] items-center font-head text-[18px] font-bold leading-snug text-navy hover:underline md:text-[20px]">{n.title}</Link>
            <p className="m-0 text-[14.5px] text-[#596277]">{text}</p>
            {n.kind === 'follow_up' && !final && <div className="mt-3"><HowDidItGo opportunityId={n.opportunity_id} title={n.title} answer={n.answer ?? (n.stage === 'Submitted' ? 'submitted' : null)} canHelp={open} /></div>}
          </li>
        )
      })}
    </ul>
  )
}
