import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { hasDb } from '@/lib/db'
import { getLiveStudent } from '@/lib/auth'
import { safeNext } from '@/lib/request-info'
import AuthCard from '@/components/AuthCard'
import NeedsDb from '@/components/NeedsDb'
import { SignUpForm } from '@/components/AccountForms'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Create an account | Collective Labs Opportunities' }

export default async function SignUp({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next)
  if (hasDb && (await getLiveStudent())) redirect(next)
  return (
    <AuthCard title="Create an account" intro="You need one to ask Collective Labs for help with an application. Applying itself never needs an account.">
      {hasDb ? <SignUpForm next={next} /> : <NeedsDb what="Creating an account" />}
    </AuthCard>
  )
}
