import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { getOpportunity, hasDb } from '@/lib/db'
import { getLiveStudent } from '@/lib/auth'
import { myRequestFor } from '@/lib/applicants'
import { fmtDate, isClosed } from '@/lib/util'
import NeedsDb from '@/components/NeedsDb'
import HelpForm from '@/components/HelpForm'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Get help from Collective Labs | Collective Labs Opportunities' }

// "Get help from Collective Labs": asks for an account, then a short request. Asking for help is optional.
export default async function Help({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const o = await getOpportunity(id)
  if (!o || o.status === 'draft') notFound()
  const back = <Link href={`/o/${o.id}`} className="-mt-2 inline-flex min-h-[44px] items-center text-sm font-medium text-muted hover:text-navy">&larr; {o.title}</Link>
  const shell = (body: React.ReactNode) => (
    <main className="wrap pb-10 pt-4 md:pt-6">
      <div className="card mx-auto max-w-[680px] px-5 pb-10 pt-7 sm:px-8 md:px-10">
        {back}
        <h1 className="mt-2 text-[28px] font-extrabold tracking-[-.02em] md:text-[34px]">Get help from Collective Labs</h1>
        {body}
      </div>
    </main>
  )
  if (!hasDb) return shell(<div className="mt-5"><NeedsDb what="Asking for help" /></div>)
  if (o.status !== 'published' || isClosed(o)) return shell(<p className="mt-3 text-muted">This opportunity has closed, so Collective Labs can no longer help with it.</p>)
  const s = await getLiveStudent()
  if (!s) redirect(`/account/sign-in?next=${encodeURIComponent(`/o/${o.id}/help`)}`)
  const had = await myRequestFor(s.id, o.id)
  if (had) return shell(<>
    <p className="mt-3 text-muted">You asked for help with this one on {fmtDate(had.created_at)}. A Collective Labs exec will contact you on WhatsApp.</p>
    <Link href="/account/opportunities?view=mine" className="btn mt-6">See My applications</Link>
  </>)
  return shell(<>
    <p className="mb-7 mt-3 max-w-[56ch] text-muted">Tell us about your idea and what you need for <b className="font-semibold text-navy">{o.title}</b>. A Collective Labs exec will contact you on WhatsApp. You still apply on the organiser&rsquo;s own page.</p>
    <HelpForm opportunityId={o.id} />
  </>)
}
