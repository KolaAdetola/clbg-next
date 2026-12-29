import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { hasDb } from '@/lib/db'
import { currentStudent, isReady } from '@/lib/auth'
import { freshCount, listNotifications } from '@/lib/notifications'
import AuthCard from '@/components/AuthCard'
import NeedsDb from '@/components/NeedsDb'
import NotificationList from '@/components/NotificationList'
import PageBand from '@/components/PageBand'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Notifications | Collective Labs Opportunities' }

export default async function Notifications() {
  if (!hasDb) return <AuthCard title="Notifications"><NeedsDb what="Notifications" /></AuthCard>
  const me = await currentStudent()
  if (!me) redirect('/account/sign-in?next=/account/notifications')
  if (!isReady(me)) redirect('/account/welcome?next=/account/notifications')
  await freshCount(me.id)
  const items = await listNotifications(me.id)
  return (
    <>
      <PageBand title="Notifications" />
      <div className="card px-5 sm:px-8">
        {items.length ? <NotificationList items={items} kind={me.kind} /> : (
          <div className="px-5 py-14 text-center">
            <p className="m-0 font-semibold">Nothing yet.</p>
            <p className="mx-auto mb-5 mt-1 max-w-[46ch] text-muted">New opportunities for you, deadlines within 2 days and &ldquo;How did it go?&rdquo; questions will show here.</p>
            <Link href="/account/opportunities" className="btn">Browse opportunities</Link>
          </div>
        )}
      </div>
    </>
  )
}
