import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { hasDb } from '@/lib/db'
import { currentStudent } from '@/lib/auth'
import { freshCount, listNotifications } from '@/lib/notifications'
import AuthCard from '@/components/AuthCard'
import NeedsDb from '@/components/NeedsDb'
import NotificationList from '@/components/NotificationList'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Notifications | Collective Labs Opportunities' }

export default async function Notifications() {
  if (!hasDb) return <AuthCard title="Notifications"><NeedsDb what="Notifications" /></AuthCard>
  const me = await currentStudent()
  if (!me) redirect('/account/sign-in?next=/account/notifications')
  await freshCount(me.id)
  const items = await listNotifications(me.id)
  return (
    <main className="wrap pb-10 pt-4 md:pt-6">
      <div className="card px-5 pb-8 pt-8 sm:px-8 md:px-12 md:pb-12 md:pt-12">
        <h1 className="font-extrabold tracking-[-.03em] [font-size:clamp(30px,4.6vw,46px)]">Notifications</h1>
        {items.length ? <NotificationList items={items} kind={me.kind} /> : (
          <div className="mt-8 rounded-[14px] border border-dashed border-line px-5 py-10 text-center">
            <p className="m-0 font-semibold">Nothing yet.</p>
            <p className="mx-auto mb-5 mt-1 max-w-[46ch] text-muted">New opportunities for you, deadlines within 2 days and &ldquo;How did it go?&rdquo; questions will show here.</p>
            <Link href="/opportunities" className="btn">Browse opportunities</Link>
          </div>
        )}
      </div>
    </main>
  )
}
