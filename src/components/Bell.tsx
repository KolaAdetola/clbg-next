'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

// Opens the notifications page. The number is what was unread when the page loaded; it goes once they are being read.
export default function Bell({ unread }: { unread: number }) {
  const here = usePathname() === '/account/notifications'
  const n = here ? 0 : unread
  return (
    <Link href="/account/notifications" aria-current={here ? 'page' : undefined} aria-label={n ? `Notifications, ${n} unread` : 'Notifications'} title="Notifications"
      className={'relative grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-colors hover:bg-off hover:text-navy ' + (here ? 'text-navy' : 'text-muted')}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9.5a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4s2-1.5 2-6.5M10 19.5a2.2 2.2 0 0 0 4 0" /></svg>
      {n > 0 && <span aria-hidden="true" className="tnum absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-crimson px-1 text-[11px] font-bold leading-none text-white ring-2 ring-white">{n > 9 ? '9+' : n}</span>}
    </Link>
  )
}
