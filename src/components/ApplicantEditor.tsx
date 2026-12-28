'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { updateApplicantAction, createResetLinkAction } from '@/app/admin/(panel)/applicants/actions'
import { attempt } from '@/lib/attempt'
import { STAGES_APPLICANT } from '@/lib/people'

// Stage, assigned exec and private notes for one request. Students never see these.
export function ApplicantEditor({ id, stage, assigned, notes, admins }: { id: string; stage: string; assigned: string; notes: string; admins: { id: string; email: string }[] }) {
  // `was` is the record as this page last saw it: it goes along with every save, so nobody's newer change is overwritten
  const [was, setWas] = useState({ stage, assigned_admin_id: assigned, notes })
  const [f, setF] = useState(was)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [pending, start] = useTransition()
  const router = useRouter()
  const dirty = f.stage !== was.stage || f.assigned_admin_id !== was.assigned_admin_id || f.notes !== was.notes
  const save = () => { setMsg(null); start(async () => {
    const r = await attempt(() => updateApplicantAction(id, f, was))
    if (!r.ok || !r.saved) return setMsg({ ok: false, text: r.error || 'Could not save.' })
    const now = r.saved
    setWas(now)
    // show what came in meanwhile, but keep anything typed while it was saving
    setF((c) => ({ stage: c.stage === f.stage ? now.stage : c.stage, assigned_admin_id: c.assigned_admin_id === f.assigned_admin_id ? now.assigned_admin_id : c.assigned_admin_id, notes: c.notes === f.notes ? now.notes : c.notes }))
    setMsg({ ok: true, text: 'Saved.' }); router.refresh()
  }) }
  return (
    <form onSubmit={(e) => { e.preventDefault(); save() }}>
      <div className="mb-4"><label htmlFor="ap-stage">Stage</label>
        <select id="ap-stage" value={f.stage} onChange={(e) => setF({ ...f, stage: e.target.value })}>{STAGES_APPLICANT.map((s) => <option key={s}>{s}</option>)}</select></div>
      <div className="mb-4"><label htmlFor="ap-exec">Assigned exec</label>
        <select id="ap-exec" value={f.assigned_admin_id} onChange={(e) => setF({ ...f, assigned_admin_id: e.target.value })}>
          <option value="">Nobody yet</option>{admins.map((a) => <option key={a.id} value={a.id}>{a.email}</option>)}
        </select></div>
      <div className="mb-4"><label htmlFor="ap-notes">Private notes</label>
        <textarea id="ap-notes" rows={5} maxLength={4000} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} className="!min-h-[130px]" aria-describedby="ap-notes-hint" />
        <p id="ap-notes-hint" className="mt-1.5 text-[13px] text-muted">Only admins see these.</p></div>
      {msg && <div role="status" className={'notice ' + (msg.ok ? 'notice-ok' : 'notice-err')}>{msg.text}</div>}
      <button className="btn w-full sm:w-auto" disabled={pending || !dirty}>{pending ? 'Saving...' : 'Save changes'}</button>
    </form>
  )
}

// One-time link (1 hour) for the person to set a new password, sent on WhatsApp after the exec confirms who they are.
export function ResetLink({ id, hasPassword }: { id: string; hasPassword: boolean }) {
  const [link, setLink] = useState<{ url: string; wa: string | null; name: string } | null>(null)
  const [err, setErr] = useState('')
  const [copied, setCopied] = useState(false)
  const [pending, start] = useTransition()
  const make = () => start(async () => {
    setErr(''); const r = await attempt(() => createResetLinkAction(id))
    if (r.ok && r.url) setLink({ url: r.url, wa: r.whatsapp || null, name: r.name || '' }); else setErr(r.error || 'Could not make a link.')
  })
  const text = link ? `Hello ${link.name.split(' ')[0]}, here is your link to set a ${hasPassword ? 'new ' : ''}password for Collective Labs Opportunities. It works once, for 1 hour: ${link.url}` : ''
  return (
    <div>
      <p className="mb-3 mt-0 text-sm text-muted">{hasPassword ? 'Forgot their password?' : 'Added by hand, so they have no password yet.'} Confirm who they are on their saved WhatsApp number first.</p>
      {!link ? (
        <button type="button" className="btn btn-ghost w-full sm:w-auto" onClick={make} disabled={pending}>{pending ? 'Making link...' : hasPassword ? 'Make a password reset link' : 'Make a set-password link'}</button>
      ) : (
        <div className="rounded-[12px] border border-line bg-off p-3.5">
          <p className="m-0 break-all text-[13px] text-navy">{link.url}</p>
          <p className="mb-3 mt-1 text-[12.5px] text-muted">Works once, for 1 hour. Making a new link cancels this one.</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            {link.wa && <a className="btn" href={`https://wa.me/${link.wa}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a>}
            <button type="button" className="btn btn-ghost" onClick={async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch {} }}>{copied ? 'Copied' : 'Copy message'}</button>
          </div>
        </div>
      )}
      {err && <div role="alert" className="notice notice-err">{err}</div>}
    </div>
  )
}
