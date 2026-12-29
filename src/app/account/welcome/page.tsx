import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { hasDb } from '@/lib/db'
import { currentStudent, isReady } from '@/lib/auth'
import { safeNext } from '@/lib/request-info'
import { studiesOf } from '@/lib/studies'
import AuthCard from '@/components/AuthCard'
import NeedsDb from '@/components/NeedsDb'
import WelcomeForm from '@/components/WelcomeForm'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'About you | Collective Labs Opportunities' }

export default async function Welcome({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next)
  const title = 'About you'
  if (!hasDb) return <AuthCard title={title} intro="A few questions, asked once."><NeedsDb what="Your account" /></AuthCard>
  const me = await currentStudent()
  if (!me) redirect(`/account/sign-in?next=${encodeURIComponent(next)}`)
  if (isReady(me)) redirect(next)
  return (
    <AuthCard title={title} intro={<>A few questions, asked once. You can change your answers in your account.{next.startsWith('/o/') && ' Then you go back to the opportunity.'}</>}>
      <WelcomeForm next={next} kind={me.kind} studies={studiesOf(me)} askConsent={!me.tracking_consent_at} />
    </AuthCard>
  )
}
