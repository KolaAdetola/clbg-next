'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { logoutAction, resetDemoAction } from '@/app/actions'
import { SectionLink, type Section } from './SectionLink'

// Phone navigation: a menu button that drops a full-width panel below the header.
// It floats over the page (absolute), so opening it never shifts the layout.
// On admin pages the bottom tab bar holds Deadlines, Opportunities and Import, so this menu does not repeat them. It has Admins, which has no tab.
// On public pages it holds the home page section links and Browse opportunities.
export default function MobileMenu({ panel, email, demo, sections = [], current = null, home = false, onJump, student = false, signIn = null }:
  { panel: boolean; email: string | null; demo: boolean; sections?: Section[]; current?: string | null; home?: boolean; onJump?: (id: string) => void; student?: boolean; signIn?: string | null }) {
  const [open, setOpen] = useState(false)
  const [resetting, setResetting] = useState(false)
  const pathname = usePathname()
  const router = useRouter()
  const btn = useRef<HTMLButtonElement>(null)

  useEffect(() => { setOpen(false) }, [pathname])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus() } }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const close = () => setOpen(false)
  const reset = async () => { setResetting(true); await resetDemoAction(); setResetting(false); close(); router.refresh() }
  const tap = (id: string) => () => { close(); onJump?.(id) }
  const item = (on = false) =>
    'flex min-h-[52px] w-full items-center justify-between rounded-xl px-4 text-left text-base font-semibold transition-colors active:bg-off ' +
    (on ? 'bg-tint text-crimson' : 'text-navy hover:bg-off')
  const shown = open ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-2 opacity-0'

  return (
    <>
      <button ref={btn} type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? 'Close menu' : 'Open menu'}
        className="-mr-2 grid h-11 w-11 place-items-center rounded-xl text-navy transition hover:bg-off active:scale-95">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      <div aria-hidden="true" onClick={close}
        className={`absolute inset-x-0 top-full h-[100dvh] bg-navy/20 transition-[opacity,visibility] duration-200 ${open ? 'visible opacity-100' : 'invisible opacity-0'}`} />
      <nav id="mobile-menu" aria-label={panel ? 'Account' : 'Main'}
        className={`absolute inset-x-0 top-full border-b border-line bg-white px-3 pb-4 pt-2 shadow-lift transition-[opacity,transform,visibility] duration-200 ease-out ${shown}`}>
        {panel ? (
          <>
            <Link href="/admin/opportunities/new" onClick={close} aria-current={pathname === '/admin/opportunities/new' ? 'page' : undefined}
              className="flex min-h-[52px] w-full items-center gap-2.5 rounded-xl bg-crimson px-4 text-base font-semibold text-white transition-colors active:bg-crimson-dark">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
              New opportunity
            </Link>
            <Link href="/admin/admins" onClick={close} aria-current={pathname === '/admin/admins' ? 'page' : undefined} className={item(pathname === '/admin/admins') + ' mt-1'}>Admins and your password <Chevron /></Link>
            <Link href="/" onClick={close} className={item()}>View public board <Chevron /></Link>
            <div className="mt-2 border-t border-line px-4 pb-1 pt-3">
              <div className="text-xs text-muted">Signed in as</div>
              <div className="truncate text-sm font-semibold text-navy">{email}</div>
            </div>
            {demo && <button type="button" onClick={reset} disabled={resetting} className={item() + ' disabled:opacity-60'}>{resetting ? 'Resetting...' : 'Reset demo data'}</button>}
            <form action={logoutAction}>
              <button onClick={close} className={item()}>Sign out</button>
            </form>
          </>
        ) : (
          <>
            {sections.map((s) => (
              <SectionLink key={s.id} id={s.id} home={home} onClick={tap(s.id)} className={item(current === s.id)} aria-current={current === s.id ? 'location' : undefined}>{s.label} <Chevron /></SectionLink>
            ))}
            {student && <Link href="/account" onClick={close} className={item()}>My dashboard <Chevron /></Link>}
            {signIn && <Link href={signIn} onClick={close} className={item()}>Sign in <Chevron /></Link>}
            <Link href="/opportunities" onClick={close} aria-current={pathname === '/opportunities' ? 'page' : undefined}
              className="mt-2 flex min-h-[52px] w-full items-center justify-center rounded-xl bg-crimson px-4 text-base font-semibold text-white transition-colors active:bg-crimson-dark">Browse opportunities</Link>
          </>
        )}
      </nav>
    </>
  )
}

const Chevron = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="opacity-50"><path d="M9 6l6 6-6 6" /></svg>
)
