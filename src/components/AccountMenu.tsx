'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { signOutHere } from '@/lib/this-device'
import { logoutAction, resetDemoAction } from '@/app/actions'

// Desktop account menu: who is signed in, the public board, demo reset and sign out. Admins can change their password, and students get their Account page.
// A disclosure (button + panel): Escape or a click outside closes it, arrow keys move between items.
export default function AccountMenu({ email, demo, student = false }: { email: string; demo: boolean; student?: boolean }) {
  const [open, setOpen] = useState(false)
  const [resetting, setResetting] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const btn = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => { setOpen(false) }, [pathname])
  useEffect(() => {
    if (!open) return
    panel.current?.querySelector<HTMLElement>('[data-item]')?.focus({ preventScroll: true })
    const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus() } }
    document.addEventListener('pointerdown', out)
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', key) }
  }, [open])

  const move = (e: React.KeyboardEvent) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
    const els = Array.from(panel.current?.querySelectorAll<HTMLElement>('[data-item]') ?? [])
    const i = els.indexOf(document.activeElement as HTMLElement)
    const n = e.key === 'Home' ? 0 : e.key === 'End' ? els.length - 1 : (i + (e.key === 'ArrowDown' ? 1 : -1) + els.length) % els.length
    e.preventDefault(); els[n]?.focus()
  }
  const reset = async () => { setResetting(true); await resetDemoAction(); setResetting(false); setOpen(false); router.refresh() }
  const leave = async () => { await signOutHere(); router.push('/'); router.refresh() }
  const item = 'menu-item text-navy hover:bg-off focus-visible:bg-off focus-visible:outline-none'

  return (
    <div ref={box} className="relative"
      onBlur={(e) => { if (!box.current?.contains(e.relatedTarget as Node)) setOpen(false) }}>
      <button ref={btn} type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="account-menu" aria-label={`Account menu, signed in as ${email}`}
        className="flex h-11 items-center gap-1.5 rounded-full pl-1 pr-2 text-muted transition-colors duration-150 hover:bg-off hover:text-navy aria-expanded:bg-off aria-expanded:text-navy">
        <span aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-full bg-off font-head text-sm font-bold uppercase text-navy ring-1 ring-line">{email.charAt(0)}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
          className={'transition-transform duration-200 ' + (open ? 'rotate-180' : '')}><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {open && (
        <div ref={panel} id="account-menu" onKeyDown={move}
          className="menu-pop absolute right-0 top-[calc(100%+12px)] z-50 w-[272px] rounded-xl border border-line bg-white p-1.5 text-navy shadow-lift">
          <div className="px-3 pb-2.5 pt-2">
            <div className="text-xs text-muted">Signed in as</div>
            <div className="truncate text-sm font-semibold" title={email}>{email}</div>
          </div>
          <div className="mx-1.5 mb-1.5 border-t border-line" />
          {!student && !demo && <Link data-item href="/admin/admins#password" className={item}><MenuIcon d="M12 15.5a4 4 0 1 1-8 0 4 4 0 0 1 8 0M11 12.5 19.5 4M16 7.5l3 3" />Change password</Link>}
          {student && <Link data-item href="/account/settings" className={item}><MenuIcon d="M15.7 8a3.7 3.7 0 1 1-7.4 0 3.7 3.7 0 0 1 7.4 0M4.8 20a7.2 7.2 0 0 1 14.4 0" />Account</Link>}
          <Link data-item href="/" className={item}>
            <MenuIcon d="M3.5 10.5 12 4l8.5 6.5M6 9v10h12V9" />{student ? 'View public site' : 'View public board'}
          </Link>
          {demo && (
            <button data-item type="button" onClick={reset} disabled={resetting} className={item + ' disabled:opacity-60'}>
              <MenuIcon d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" />{resetting ? 'Resetting...' : 'Reset demo data'}
            </button>
          )}
          <div className="mx-1.5 my-1.5 border-t border-line" />
          <form action={student ? leave : logoutAction}>
            <button data-item className={item}><MenuIcon d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10" />Sign out</button>
          </form>
        </div>
      )}
    </div>
  )
}

const MenuIcon = ({ d }: { d: string }) => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-muted"><path d={d} /></svg>
)
