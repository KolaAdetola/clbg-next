import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { hasDb } from '@/lib/db'
import { afterSignIn, currentStudent } from '@/lib/auth'
import { safeNext } from '@/lib/request-info'
import AuthCard from '@/components/AuthCard'
import NeedsDb from '@/components/NeedsDb'
import { SignInForm } from '@/components/AccountForms'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Sign in | Collective Labs Opportunities' }

export default async function SignIn({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next)
  const me = hasDb ? await currentStudent() : null
  if (me) redirect(afterSignIn(me, next))
  return (
    <AuthCard title="Sign in" intro={/^\/o\/[^/]+$/.test(next) ? 'Sign in to apply. You will come straight back to the opportunity.' : 'See the applications you opened and the help you asked for.'}>
      {hasDb ? <SignInForm next={next} /> : <NeedsDb what="Signing in" />}
    </AuthCard>
  )
}
