import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { hasDb } from '@/lib/db'
import { currentStudent, hasType } from '@/lib/auth'
import { showWhatsapp } from '@/lib/people'
import { deviceIsOn, pushKey } from '@/lib/push'
import { studiesOf } from '@/lib/studies'
import AuthCard from '@/components/AuthCard'
import NeedsDb from '@/components/NeedsDb'
import NotifyCard from '@/components/NotifyCard'
import PageBand from '@/components/PageBand'
import { KindSetting } from '@/components/KindPicker'
import StudySetting from '@/components/StudySetting'
import { SignOutButton, DeleteAccount } from '@/components/MyApplicationsClient'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Account | Collective Labs Opportunities' }

export default async function Account() {
  if (!hasDb) return <AuthCard title="Account"><NeedsDb what="Your account" /></AuthCard>
  const me = await currentStudent()
  if (!me) redirect('/account/sign-in?next=/account/settings')
  const key = hasType(me) ? pushKey() : null, on = !!key && (await deviceIsOn(me.id).catch(() => false))
  const details: [string, string][] = [['Name', me.name], ['Email', me.email], ['WhatsApp', showWhatsapp(me.whatsapp) || 'Not given']]
  return (
    <>
      <PageBand title="Account" />
      <div className="card divide-y divide-line px-5 sm:px-8">
        <dl className="m-0 grid gap-x-8 gap-y-4 py-6 md:py-8 lg:grid-cols-3">
          {details.map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-[13px] text-[#596277]">{k}</dt><dd className="m-0 font-semibold [overflow-wrap:anywhere]">{v}</dd></div>)}
        </dl>
        <div className="py-6 md:py-8"><KindSetting kind={me.kind} /></div>
        <div className="py-6 md:py-8"><StudySetting studies={studiesOf(me)} /></div>
        {key && <div className="py-6 md:py-8"><NotifyCard publicKey={key} on={on} kind={me.kind} place="account" /></div>}
        <div className="flex flex-wrap items-start gap-2 py-6 md:py-8">
          {/* md and up: this link is in the profile menu */}
          <Link href="/" className="btn btn-ghost md:hidden">View public site</Link>
          <SignOutButton /><DeleteAccount />
        </div>
      </div>
    </>
  )
}
