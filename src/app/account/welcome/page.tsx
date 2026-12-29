import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { hasDb } from '@/lib/db'
import { currentStudent, isReady } from '@/lib/auth'
import { safeNext } from '@/lib/request-info'
import AuthCard from '@/components/AuthCard'
import NeedsDb from '@/components/NeedsDb'
import WelcomeForm from '@/components/WelcomeForm'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Startup or developer? | Collective Labs Opportunities' }

export default async function Welcome({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next)
  const title = 'Are you a startup or a developer?'
  if (!hasDb) return <AuthCard title={title} intro="This decides which opportunities you see first."><NeedsDb what="Your account" /></AuthCard>
  const me = await currentStudent()
  if (!me) redirect(`/account/sign-in?next=${encodeURIComponent(next)}`)
  if (isReady(me)) redirect(next)
  return (
    <AuthCard title={title} intro={<>We use this to show the opportunities that fit you first. You can change this in your account.{next.startsWith('/o/') && ' Next, you go straight back to the opportunity.'}</>}>
      <WelcomeForm next={next} kind={me.kind} askConsent={!me.tracking_consent_at} />
    </AuthCard>
  )
}
