'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { loginAction } from '@/app/actions'
import { attempt } from '@/lib/attempt'

export default function LoginForm({ demo }: { demo: boolean }) {
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [pending, start] = useTransition()
  const router = useRouter()
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    start(async () => {
      const r = await attempt(() => loginAction(email, pw))
      if (r.ok) { router.push('/admin'); router.refresh() } else setErr(r.error || 'Wrong email or password.')
    })
  }
  return (
    <form onSubmit={submit}>
      {demo ? <div className="notice notice-info">Demo mode: no password needed. Press the button to explore the admin area.</div> : (
        <>
          <div className="mb-4"><label htmlFor="login-email">Email</label><input id="login-email" type="email" inputMode="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" /></div>
          <div className="mb-5"><label htmlFor="login-pw">Password</label><input id="login-pw" type="password" required value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" enterKeyHint="go" /></div>
        </>
      )}
      {err && <div className="notice notice-err">{err}</div>}
      <button className="btn w-full" disabled={pending}>{pending ? 'Signing in...' : demo ? 'Enter demo admin' : 'Sign in'}</button>
    </form>
  )
}
