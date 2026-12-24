import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { hasDb } from '@/lib/db'
import { getLiveStudent } from '@/lib/auth'
import { safeNext } from '@/lib/request-info'
import AuthCard from '@/components/AuthCard'
import NeedsDb from '@/components/NeedsDb'
import { SignInForm } from '@/components/AccountForms'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Sign in | Collective Labs Opportunities' }

export default async function SignIn({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next)
  if (hasDb && (await getLiveStudent())) redirect(next)
  return (
    <AuthCard title="Sign in" intro="See the opportunities you asked Collective Labs to help with.">
      {hasDb ? <SignInForm next={next} /> : <NeedsDb what="Signing in" />}
    </AuthCard>
  )
}
