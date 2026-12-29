'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { markSubmittedAction, deleteAccountAction } from '@/app/account/actions'
import { signOutHere } from '@/lib/this-device'
import { attempt } from '@/lib/attempt'

export function MarkSubmitted({ id }: { id: string }) {
  const [pending, start] = useTransition()
  const [err, setErr] = useState('')
  const router = useRouter()
  return (
    <>
      <button type="button" className="btn btn-ghost" disabled={pending}
        onClick={() => start(async () => { const r = await attempt(() => markSubmittedAction(id)); setErr(r.ok ? '' : r.error || ''); if (r.ok) router.refresh() })}>
        {pending ? 'Saving...' : 'I have submitted it'}
      </button>
      {err && <span role="alert" className="text-sm text-[#991B1B]">{err}</span>}
    </>
  )
}

export function SignOutButton() {
  const [pending, start] = useTransition()
  const router = useRouter()
  return <button type="button" className="btn btn-ghost" disabled={pending} onClick={() => start(async () => { await signOutHere(); router.push('/'); router.refresh() })}>{pending ? 'Signing out...' : 'Sign out'}</button>
}

// Deleting asks for the password, then removes the account and every request and apply record with it.
export function DeleteAccount() {
  const [open, setOpen] = useState(false)
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [pending, start] = useTransition()
  const router = useRouter()
  if (!open) return <button type="button" className="btn btn-danger" onClick={() => setOpen(true)} aria-expanded={false} aria-controls="delete-account">Delete my account</button>
  return (
    <form id="delete-account" className="mt-2 w-full rounded-[12px] border border-[#F3C5C5] bg-[#FFF8F8] p-4 sm:p-5"
      onSubmit={(e) => { e.preventDefault(); setErr(''); start(async () => { const r = await attempt(() => deleteAccountAction(pw)); if (r.ok) { router.push(r.next || '/'); router.refresh() } else setErr(r.error || '') }) }}>
      <p className="m-0 font-semibold text-[#991B1B]">Delete your account, requests and apply records?</p>
      <p className="mb-4 mt-1 text-sm text-[#7f1d1d]">Collective Labs will no longer see your details. This cannot be undone.</p>
      <label htmlFor="del-pw">Your password</label>
      <input id="del-pw" type="password" required value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" className="mb-3" />
      {err && <div role="alert" className="notice notice-err">{err}</div>}
      <div className="flex flex-col gap-2 sm:flex-row">
        <button className="btn bg-[#991B1B] hover:bg-[#7f1d1d]" disabled={pending}>{pending ? 'Deleting...' : 'Delete my account'}</button>
        <button type="button" className="btn btn-ghost" onClick={() => { setOpen(false); setPw(''); setErr('') }}>Keep my account</button>
      </div>
    </form>
  )
}
