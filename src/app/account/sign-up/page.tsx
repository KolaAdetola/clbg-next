import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { hasDb } from '@/lib/db'
import { afterSignIn, currentStudent } from '@/lib/auth'
import { safeNext } from '@/lib/request-info'
import AuthCard from '@/components/AuthCard'
import NeedsDb from '@/components/NeedsDb'
import { SignUpForm } from '@/components/AccountForms'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Create an account | Collective Labs Opportunities' }

export default async function SignUp({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next)
  const me = hasDb ? await currentStudent() : null
  if (me) redirect(afterSignIn(me, next))
  return (
    <AuthCard title="Create an account" intro={next.startsWith('/o/')
      ? `You need a free account to ${next.endsWith('/help') ? 'ask for help' : 'apply'}. You will come straight back to the opportunity.`
      : 'Applying and asking Collective Labs for help need a free account. Browsing never does.'}>
      {hasDb ? <SignUpForm next={next} /> : <NeedsDb what="Creating an account" />}
    </AuthCard>
  )
}
