import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { currentStudent, isReady } from '@/lib/auth'
import { whatYouGet } from '@/lib/device-state'
import { deviceIsOn, pushKey } from '@/lib/push'
import { safeNext } from '@/lib/request-info'
import AuthCard from '@/components/AuthCard'
import NotifyCard from '@/components/NotifyCard'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Turn on notifications | Collective Labs Opportunities' }

// The last step of signing up, once. Anyone with nothing to do here goes straight on to the page they came from.
export default async function Notify({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next), key = pushKey()
  if (!key) redirect(next)
  const me = await currentStudent()
  if (!me) redirect(`/account/sign-in?next=${encodeURIComponent(next)}`)
  if (!isReady(me)) redirect(`/account/welcome?next=${encodeURIComponent(next)}`)
  if (await deviceIsOn(me.id).catch(() => true)) redirect(next)
  return (
    <AuthCard title="Get told when it matters" intro={`${whatYouGet(me.kind)}${next.startsWith('/o/') ? ' Next, you go straight back to the opportunity.' : ''}`}>
      <NotifyCard publicKey={key} on={false} kind={me.kind} place="step" next={next} />
    </AuthCard>
  )
}
