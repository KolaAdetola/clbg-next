'use client'
import Link from 'next/link'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { signUpAction, studentSignInAction, resetPasswordAction } from '@/app/account/actions'
import { attempt } from '@/lib/attempt'
import { CONSENT_TEXT, MIN_PASSWORD } from '@/lib/people'

// Sign-in, sign-up and new-password forms for students. Each server action checks everything again.
export function useSubmit() {
  const [err, setErr] = useState('')
  const [pending, start] = useTransition()
  const router = useRouter()
  const run = (fn: () => Promise<{ ok: boolean; error?: string; next?: string }>) => {
    setErr('')
    start(async () => {
      const r = await attempt(fn)
      if (r.ok) { router.push(r.next || '/account'); router.refresh() } else setErr(r.error || 'Something went wrong. Please try again.')
    })
  }
  return { err, pending, run }
}

const field = 'mb-4'
export const Err = ({ msg }: { msg: string }) => (msg ? <div role="alert" className="notice notice-err">{msg}</div> : null)

// The whole box can be tapped, not just the tick.
export function ConsentBox({ id, checked, onChange, text }: { id: string; checked: boolean; onChange: (v: boolean) => void; text: string }) {
  return (
    <label htmlFor={id} className="mb-5 flex cursor-pointer items-start gap-3 rounded-[10px] border border-line bg-off p-3.5 text-[14px] font-normal leading-snug">
      <input id={id} type="checkbox" required checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 !h-5 !min-h-0 !w-5 shrink-0 !p-0 accent-crimson" />
      <span>{text}</span>
    </label>
  )
}
const Swap = ({ ask, href, children }: { ask: string; href: string; children: React.ReactNode }) => (
  <p className="mt-3 flex flex-wrap items-center gap-x-1.5 text-sm text-muted">{ask} <Link href={href} className="inline-flex min-h-[44px] items-center font-semibold text-crimson hover:underline">{children}</Link></p>
)

export function SignInForm({ next }: { next: string }) {
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const { err, pending, run } = useSubmit()
  return (
    <form onSubmit={(e) => { e.preventDefault(); run(() => studentSignInAction(email, pw, next)) }}>
      <div className={field}><label htmlFor="si-email">Email</label><input id="si-email" type="email" inputMode="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" /></div>
      <div className="mb-5"><label htmlFor="si-pw">Password</label><input id="si-pw" type="password" required value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" enterKeyHint="go" /></div>
      <Err msg={err} />
      <button className="btn btn-lg" disabled={pending}>{pending ? 'Signing in...' : 'Sign in'}</button>
      <Swap ask="New here?" href={`/account/sign-up?next=${encodeURIComponent(next)}`}>Create an account</Swap>
      <p className="mt-1 text-sm text-muted">Forgot your password? Message a Collective Labs exec on WhatsApp for a link to set a new one.</p>
    </form>
  )
}

export function SignUpForm({ next }: { next: string }) {
  const [f, setF] = useState({ name: '', email: '', whatsapp: '', password: '', consent: false, website: '' })
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })
  const { err, pending, run } = useSubmit()
  return (
    <form onSubmit={(e) => { e.preventDefault(); run(() => signUpAction({ ...f, next })) }}>
      <div className={field}><label htmlFor="su-name">Full name</label><input id="su-name" required value={f.name} onChange={set('name')} autoComplete="name" autoCapitalize="words" enterKeyHint="next" maxLength={100} /></div>
      <div className={field}><label htmlFor="su-email">Email</label><input id="su-email" type="email" inputMode="email" required value={f.email} onChange={set('email')} autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" /></div>
      <div className={field}><label htmlFor="su-wa">WhatsApp number</label><input id="su-wa" type="tel" inputMode="tel" required value={f.whatsapp} onChange={set('whatsapp')} autoComplete="tel" placeholder="0803 123 4567" enterKeyHint="next" /></div>
      <div className={field}><label htmlFor="su-pw">Password</label><input id="su-pw" type="password" required minLength={MIN_PASSWORD} value={f.password} onChange={set('password')} autoComplete="new-password" aria-describedby="su-pw-hint" enterKeyHint="done" />
        <p id="su-pw-hint" className="mt-1.5 text-[13px] text-muted">At least {MIN_PASSWORD} characters.</p></div>
      {/* hidden from people and screen readers; only bots fill it in */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden"><label htmlFor="su-web">Website</label><input id="su-web" tabIndex={-1} autoComplete="off" value={f.website} onChange={set('website')} /></div>
      <ConsentBox id="su-consent" checked={f.consent} onChange={(consent) => setF({ ...f, consent })} text={CONSENT_TEXT} />
      <Err msg={err} />
      <button className="btn btn-lg" disabled={pending}>{pending ? 'Creating your account...' : 'Create account'}</button>
      <Swap ask="Already have an account?" href={`/account/sign-in?next=${encodeURIComponent(next)}`}>Sign in</Swap>
    </form>
  )
}

export function ResetForm({ token }: { token: string }) {
  const [pw, setPw] = useState('')
  const { err, pending, run } = useSubmit()
  return (
    <form onSubmit={(e) => { e.preventDefault(); run(() => resetPasswordAction(token, pw)) }}>
      <div className="mb-5"><label htmlFor="rs-pw">New password</label><input id="rs-pw" type="password" required minLength={MIN_PASSWORD} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" aria-describedby="rs-hint" enterKeyHint="done" />
        <p id="rs-hint" className="mt-1.5 text-[13px] text-muted">At least {MIN_PASSWORD} characters. This link works once.</p></div>
      <Err msg={err} />
      <button className="btn btn-lg" disabled={pending}>{pending ? 'Saving...' : 'Set password and sign in'}</button>
    </form>
  )
}
