'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { requestHelpAction } from '@/app/account/actions'
import { attempt } from '@/lib/attempt'
import RequestFields, { emptyRequest } from './RequestFields'

export default function HelpForm({ opportunityId }: { opportunityId: string }) {
  const [v, setV] = useState(emptyRequest)
  const [err, setErr] = useState('')
  const [pending, start] = useTransition()
  const router = useRouter()
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    start(async () => {
      const r = await attempt(() => requestHelpAction(opportunityId, v))
      if (r.ok) { router.push('/account/opportunities?view=mine&sent=1'); router.refresh() } else setErr(r.error || 'Something went wrong. Please try again.')
    })
  }
  return (
    <form onSubmit={submit}>
      <RequestFields v={v} set={setV} />
      {err && <div role="alert" className="notice notice-err">{err}</div>}
      <button className="btn btn-lg sm:w-auto" disabled={pending}>{pending ? 'Sending...' : 'Ask for help'}</button>
    </form>
  )
}
