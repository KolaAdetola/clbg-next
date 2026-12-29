import type { Metadata } from 'next'
import Link from 'next/link'
import { hasDb } from '@/lib/db'
import { checkResetToken } from '@/lib/applicants'
import AuthCard from '@/components/AuthCard'
import NeedsDb from '@/components/NeedsDb'
import { ResetForm } from '@/components/AccountForms'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Set a new password | Collective Labs Opportunities', robots: { index: false } }

export default async function Reset({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  if (!hasDb) return <AuthCard title="Set a new password"><NeedsDb what="Setting a password" /></AuthCard>
  const who = await checkResetToken(token)
  if (!who) return (
    <AuthCard title="This link has expired" intro="Reset links work once, for one hour. Message a Collective Labs exec on WhatsApp for a new one.">
      <Link href="/account/sign-in" className="btn btn-ghost">Go to sign in</Link>
    </AuthCard>
  )
  return (
    <AuthCard title="Set a new password" intro={<>For <b className="font-semibold text-navy">{who.email}</b>.</>}>
      <ResetForm token={token} />
    </AuthCard>
  )
}
