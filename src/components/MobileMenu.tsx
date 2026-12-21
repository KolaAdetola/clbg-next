'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { logoutAction } from '@/app/actions'

// Phone navigation: a menu button that drops a full-width panel below the header.
// It floats over the page (absolute), so opening it never shifts the layout.
export default function MobileMenu({ admin }: { admin: boolean }) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const btn = useRef<HTMLButtonElement>(null)

  useEffect(() => { setOpen(false) }, [pathname])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus() } }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const close = () => setOpen(false)
  const on = (href: string) => (href === '/' ? pathname === '/' || pathname.startsWith('/o/') : pathname.startsWith(href))
  const item = (href: string) =>
    'flex min-h-[52px] w-full items-center justify-between rounded-xl px-4 text-left text-base font-semibold transition-colors active:bg-white/10 ' +
    (on(href) ? 'bg-white/[.07] text-white' : 'text-[#C9D0E3] hover:bg-white/[.05] hover:text-white')
  const shown = open ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-2 opacity-0'

  return (
    <div className="md:hidden">
      <button ref={btn} type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? 'Close menu' : 'Open menu'}
        className="-mr-2 grid h-11 w-11 place-items-center rounded-xl text-white transition hover:bg-white/10 active:scale-95">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      <div aria-hidden="true" onClick={close}
        className={`absolute inset-x-0 top-full h-[100dvh] bg-navy-deep/50 transition-[opacity,visibility] duration-200 ${open ? 'visible opacity-100' : 'invisible opacity-0'}`} />
      <nav id="mobile-menu" aria-label="Main"
        className={`absolute inset-x-0 top-full border-b border-white/10 bg-navy px-3 pb-4 pt-2 shadow-[0_24px_48px_-16px_rgba(0,0,0,.55)] transition-[opacity,transform,visibility] duration-200 ease-out ${shown}`}>
        <Link href="/" onClick={close} className={item('/')} aria-current={on('/') ? 'page' : undefined}>Opportunities <Chevron /></Link>
        {admin ? (
          <>
            <Link href="/admin" onClick={close} className={item('/admin')} aria-current={on('/admin') ? 'page' : undefined}>Deadlines <Chevron /></Link>
            <form action={logoutAction} className="mt-2 border-t border-white/10 pt-2">
              <button onClick={close} className={item('#')}>Sign out</button>
            </form>
          </>
        ) : <Link href="/admin" onClick={close} className={item('/admin')}>Admin <Chevron /></Link>}
      </nav>
    </div>
  )
}

const Chevron = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="opacity-50"><path d="M9 6l6 6-6 6" /></svg>
)
