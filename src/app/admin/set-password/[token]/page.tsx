import type { Metadata } from 'next'
import Link from 'next/link'
import { linkOwner } from '@/lib/admins'
import { SetPassword } from '@/components/AdminAccounts'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Set your password | Collective Lab Opportunities', robots: { index: false } }

// Opening the link does not use it up, because WhatsApp opens links itself to show a preview.
export default async function SetPasswordPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const who = await linkOwner(token)
  return (
    <main className="wrap">
      <div className="panel mx-auto my-8 max-w-[420px] sm:my-20">
        <h1 className="mb-1.5 text-2xl font-extrabold">{who ? 'Set your password' : 'This link has expired'}</h1>
        {who ? <>
          <p className="mb-5 mt-0 text-muted [overflow-wrap:anywhere]">For the Collective Lab admin, as <b className="font-semibold text-navy">{who.email}</b>.</p>
          <SetPassword token={token} email={who.email} />
        </> : <>
          <p className="mb-5 mt-0 text-muted">Password links work once, for 24 hours. Ask another admin for a new one.</p>
          <Link href="/admin/login" className="btn btn-ghost w-full">Go to admin sign-in</Link>
        </>}
      </div>
    </main>
  )
}
