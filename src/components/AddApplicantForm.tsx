'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { addApplicantAction } from '@/app/admin/(panel)/applicants/actions'
import { attempt } from '@/lib/attempt'
import RequestFields, { emptyRequest } from './RequestFields'

// An exec adds someone by hand, for example after a chat at an event. They get an account with no password;
// the exec can send them a set-password link from their record.
export default function AddApplicantForm({ opportunities }: { opportunities: { id: string; title: string }[] }) {
  const [p, setP] = useState({ name: '', email: '', whatsapp: '', opportunity_id: opportunities[0]?.id || '' })
  const [v, setV] = useState(emptyRequest)
  const [err, setErr] = useState('')
  const [pending, start] = useTransition()
  const router = useRouter()
  const set = (k: keyof typeof p) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setP({ ...p, [k]: e.target.value })
  return (
    <form onSubmit={(e) => { e.preventDefault(); setErr(''); start(async () => { const r = await attempt(() => addApplicantAction({ ...p, ...v })); if (r.ok) { router.push('/admin/applicants'); router.refresh() } else setErr(r.error || 'Could not add them.') }) }}>
      <div className="grid gap-x-5 sm:grid-cols-2">
        <div className="mb-5"><label htmlFor="ad-name">Name</label><input id="ad-name" required value={p.name} onChange={set('name')} maxLength={100} autoCapitalize="words" autoComplete="off" /></div>
        <div className="mb-5"><label htmlFor="ad-email">Email</label><input id="ad-email" type="email" inputMode="email" required value={p.email} onChange={set('email')} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off" /></div>
        <div className="mb-5"><label htmlFor="ad-wa">WhatsApp number <span className="font-normal text-muted">(optional)</span></label><input id="ad-wa" type="tel" inputMode="tel" value={p.whatsapp} onChange={set('whatsapp')} placeholder="0803 123 4567" autoComplete="off" /></div>
        <div className="mb-5"><label htmlFor="ad-opp">Opportunity</label>
          <select id="ad-opp" required value={p.opportunity_id} onChange={set('opportunity_id')}>{opportunities.map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}</select></div>
      </div>
      <RequestFields v={v} set={setV} idPrefix="ad" />
      {err && <div role="alert" className="notice notice-err">{err}</div>}
      <button className="btn w-full sm:w-auto" disabled={pending}>{pending ? 'Adding...' : 'Add to Applicants'}</button>
    </form>
  )
}
