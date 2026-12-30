'use client'
import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { addAdminAction, adminLinkAction, changePasswordAction, removeAdminAction } from '@/app/admin/(panel)/admins/actions'
import { setPasswordAction } from '@/app/admin/set-password/actions'
import { attempt } from '@/lib/attempt'
import { MIN_ADMIN_PASSWORD } from '@/lib/people'
import OneTimeLink from './OneTimeLink'

const NOTE = 'Works once, for 24 hours. Send it only to them.'
const message = (url: string, first: boolean) => `Hello, here is your link to set ${first ? 'your' : 'a new'} password for the Collective Lab admin. It works once, for 24 hours: ${url}`
const Err = ({ msg }: { msg: string }) => (msg ? <div role="alert" className="notice notice-err">{msg}</div> : null)

export function AddAdmin() {
  const [email, setEmail] = useState('')
  const [made, setMade] = useState<{ email: string; url: string } | null>(null)
  const [err, setErr] = useState('')
  const [pending, start] = useTransition()
  const add = (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setMade(null)
    start(async () => {
      const r = await attempt(() => addAdminAction(email))
      if (r.ok && r.url) { setMade({ email: r.email!, url: r.url }); setEmail('') } else setErr(r.error || 'Could not add them.')
    })
  }
  return (
    <>
      <form onSubmit={add}>
        <label htmlFor="ad-email">Email</label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input id="ad-email" type="email" inputMode="email" required maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="done" className="sm:min-w-0 sm:flex-1" />
          <button className="btn shrink-0" disabled={pending}>{pending ? 'Adding...' : 'Add admin'}</button>
        </div>
      </form>
      <Err msg={err} />
      {made && (
        <div role="status" className="mt-4">
          <p className="mb-2 mt-0 text-sm"><b className="font-semibold [overflow-wrap:anywhere]">{made.email}</b> is added. Send them this link so they can set their password.</p>
          <OneTimeLink url={made.url} text={message(made.url, true)} note={NOTE} />
        </div>
      )}
    </>
  )
}

export type AdminItem = { id: string; email: string; added: string; ready: boolean; me: boolean }
export function AdminList({ admins }: { admins: AdminItem[] }) {
  const [said, setSaid] = useState('')
  return (
    <>
      <p role="status" className={said ? 'notice notice-ok !mt-0' : 'sr-only'}>{said}</p>
      <ul role="list" className="m-0 list-none p-0">
        {admins.map((a) => <AdminItemRow key={a.id} a={a} onGone={() => setSaid(`${a.email} is no longer an admin.`)} />)}
      </ul>
    </>
  )
}

function AdminItemRow({ a, onGone }: { a: AdminItem; onGone: () => void }) {
  const [url, setUrl] = useState('')
  const [asking, setAsking] = useState(false)
  const [err, setErr] = useState('')
  const [pending, start] = useTransition()
  const ask = useRef<HTMLButtonElement>(null)
  const router = useRouter()
  const link = () => { setErr(''); setAsking(false); start(async () => {
    const r = await attempt(() => adminLinkAction(a.id))
    if (r.ok && r.url) setUrl(r.url); else setErr(r.error || 'Could not make a link.')
  }) }
  const remove = () => { setErr(''); start(async () => {
    const r = await attempt(() => removeAdminAction(a.id))
    if (r.ok) { onGone(); router.refresh() } else setErr(r.error || 'Could not remove them.')
  }) }
  return (
    <li className="border-t border-line py-4 first:border-t-0 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="flex min-w-0 flex-1 basis-[240px] items-center gap-3">
          <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-off font-head text-[13px] font-bold uppercase text-navy ring-1 ring-line">{a.email.charAt(0)}</span>
          <div className="min-w-0">
            <p className="m-0 font-semibold leading-snug [overflow-wrap:anywhere]">{a.email}</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[13px] text-muted">
              Added {a.added}{a.me ? <span className="pill">You</span> : !a.ready && <span className="pill pill-soon">No password yet</span>}
            </div>
          </div>
        </div>
        {!a.me && (
          <div className="flex w-full gap-2 sm:w-auto">
            <button type="button" className="btn btn-ghost btn-sm flex-1 sm:flex-none" onClick={link} disabled={pending} aria-label={`Get a password link for ${a.email}`}>Get password link</button>
            <button ref={ask} type="button" className="btn btn-danger btn-sm" onClick={() => { setErr(''); setUrl(''); setAsking(true) }} disabled={pending} aria-expanded={asking} aria-label={`Remove ${a.email}`}>Remove</button>
          </div>
        )}
      </div>
      {asking && (
        <div className="mt-3 rounded-[12px] border border-[#F3C5C5] bg-[#FFF8F8] p-4">
          <p className="m-0 font-semibold text-[#991B1B] [overflow-wrap:anywhere]">Remove {a.email}?</p>
          <p className="mb-4 mt-1 text-sm text-[#7f1d1d]">They are signed out straight away. Applicants assigned to them go back to nobody.</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button type="button" className="btn bg-[#991B1B] hover:bg-[#7f1d1d]" onClick={remove} disabled={pending}>{pending ? 'Removing...' : 'Remove admin'}</button>
            <button type="button" className="btn btn-ghost" autoFocus onClick={() => { setAsking(false); ask.current?.focus() }}>Keep</button>
          </div>
        </div>
      )}
      {url && <div role="status" className="mt-3"><OneTimeLink url={url} text={message(url, !a.ready)} note={a.ready ? `${NOTE} Their password now keeps working until they use it.` : NOTE} /></div>}
      <Err msg={err} />
    </li>
  )
}

const Password = ({ id, label, value, set, fresh = false }: { id: string; label: string; value: string; set: (v: string) => void; fresh?: boolean }) => (
  <div className="mb-4">
    <label htmlFor={id}>{label}</label>
    <input id={id} type="password" required minLength={fresh ? MIN_ADMIN_PASSWORD : undefined} value={value} onChange={(e) => set(e.target.value)} autoComplete={fresh ? 'new-password' : 'current-password'} aria-describedby={fresh ? id + '-hint' : undefined} />
    {fresh && <p id={id + '-hint'} className="mb-0 mt-1.5 text-[13px] text-muted">At least {MIN_ADMIN_PASSWORD} characters.</p>}
  </div>
)

export function ChangePassword({ email }: { email: string }) {
  const [now, setNow] = useState('')
  const [next, setNext] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [pending, start] = useTransition()
  const save = (e: React.FormEvent) => {
    e.preventDefault(); setMsg(null)
    start(async () => {
      const r = await attempt(() => changePasswordAction(now, next))
      if (r.ok) { setNow(''); setNext(''); setMsg({ ok: true, text: 'Password changed. You are signed out everywhere else.' }) } else setMsg({ ok: false, text: r.error || 'Could not change it.' })
    })
  }
  return (
    <form onSubmit={save} className="max-w-[420px]">
      {/* tells password managers whose password this is */}
      <input type="email" name="username" value={email} readOnly autoComplete="username" className="hidden" tabIndex={-1} aria-hidden="true" />
      <Password id="pw-now" label="Current password" value={now} set={setNow} />
      <Password id="pw-new" label="New password" value={next} set={setNext} fresh />
      {msg && <div role={msg.ok ? 'status' : 'alert'} className={'notice ' + (msg.ok ? 'notice-ok' : 'notice-err')}>{msg.text}</div>}
      <button className="btn w-full sm:w-auto" disabled={pending}>{pending ? 'Changing...' : 'Change password'}</button>
    </form>
  )
}

// The page a password link opens. Works signed out.
export function SetPassword({ token, email }: { token: string; email: string }) {
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [pending, start] = useTransition()
  const router = useRouter()
  const save = (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    start(async () => {
      const r = await attempt(() => setPasswordAction(token, pw))
      if (r.ok) { router.push('/admin'); router.refresh() } else setErr(r.error || 'Could not set it.')
    })
  }
  return (
    <form onSubmit={save}>
      <input type="email" name="username" value={email} readOnly autoComplete="username" className="hidden" tabIndex={-1} aria-hidden="true" />
      <Password id="sp-pw" label="New password" value={pw} set={setPw} fresh />
      <Err msg={err} />
      <button className="btn w-full" disabled={pending}>{pending ? 'Saving...' : 'Set password and sign in'}</button>
    </form>
  )
}
