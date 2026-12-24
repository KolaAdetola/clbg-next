'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useId, useRef, useState } from 'react'
import AccountMenu from './AccountMenu'
import MobileMenu from './MobileMenu'

export type SearchItem = { id: string; title: string; organiser: string; type: string; state: 'Open' | 'Draft' | 'Closed' }

// Admin top bar, to the right of the sidebar: search in the middle, "New opportunity" and the profile menu on the right.
// Phones: logo, a search button that opens a full-width field, and the menu button.
export default function AdminTopBar({ email, demo, items }: { email: string; demo: boolean; items: SearchItem[] }) {
  const [phoneSearch, setPhoneSearch] = useState(false)
  const desk = useRef<HTMLInputElement>(null)
  const pathname = usePathname()
  useEffect(() => { setPhoneSearch(false) }, [pathname])

  // "/" focuses the search from anywhere except a text field
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return
      const t = e.target as HTMLElement
      if (t.closest('input, textarea, select, [contenteditable="true"]')) return
      e.preventDefault()
      if (window.matchMedia('(min-width: 768px)').matches) desk.current?.focus()
      else setPhoneSearch(true)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white">
      <div className="flex h-[68px] items-center gap-3 px-4 sm:px-6 md:grid md:grid-cols-[1fr_minmax(0,440px)_1fr]">
        <Link href="/admin" className="flex min-h-[44px] items-center gap-3 text-navy md:hidden">
          <Logo />
          <span className="font-head text-[17px] font-extrabold leading-none tracking-[-.01em]">Collective Labs
            <small className="mt-1 block font-sans text-[11px] font-medium uppercase tracking-[.14em] text-muted">Opportunities</small></span>
        </Link>
        <div aria-hidden="true" className="hidden md:block" />
        <div className="hidden md:block"><Search items={items} inputRef={desk} /></div>

        <div className="ml-auto flex items-center gap-1 md:gap-2 md:justify-self-end">
          <button type="button" onClick={() => setPhoneSearch(true)} aria-label="Search opportunities" aria-expanded={phoneSearch}
            className="grid h-11 w-11 place-items-center rounded-xl text-navy transition hover:bg-off active:scale-95 md:hidden">
            <SearchGlyph size={21} />
          </button>
          <Link href="/admin/opportunities/new" aria-label="New opportunity"
            className="hidden min-h-[44px] items-center gap-2 rounded-[10px] bg-crimson px-4 text-sm font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-crimson-dark active:scale-[.97] md:inline-flex">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
            <span className="lg:hidden">New</span><span className="hidden lg:inline">New opportunity</span>
          </Link>
          <div className="hidden md:block"><AccountMenu email={email} demo={demo} /></div>
          <div className="md:hidden"><MobileMenu panel email={email} demo={demo} /></div>
        </div>
      </div>

      {phoneSearch && (
        <div className="absolute inset-0 z-10 flex items-center gap-2 bg-white px-4 md:hidden">
          <div className="min-w-0 flex-1"><Search items={items} autoFocus onClose={() => setPhoneSearch(false)} /></div>
          <button type="button" onClick={() => setPhoneSearch(false)} className="min-h-[44px] shrink-0 rounded-xl px-2 text-sm font-semibold text-crimson">Cancel</button>
        </div>
      )}
    </header>
  )
}

// Live search over title, organiser and type. A combobox: arrows move, Enter or a click opens the edit page, Escape closes.
function Search({ items, inputRef, autoFocus, onClose }: { items: SearchItem[]; inputRef?: React.RefObject<HTMLInputElement | null>; autoFocus?: boolean; onClose?: () => void }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const own = useRef<HTMLInputElement>(null)
  const input = inputRef ?? own
  const box = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const id = useId()

  const term = q.trim().toLowerCase()
  const results = term ? items.filter((o) => [o.title, o.organiser, o.type].some((s) => s.toLowerCase().includes(term))).slice(0, 8) : []
  const shown = open && term.length > 0
  useEffect(() => { setActive(0) }, [term])
  useEffect(() => { if (autoFocus) input.current?.focus() }, [autoFocus, input])

  const go = (o?: SearchItem) => {
    if (!o) return
    setOpen(false); setQ(''); input.current?.blur(); onClose?.()
    router.push(`/admin/opportunities/${o.id}/edit`)
  }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!results.length) return
      e.preventDefault(); setOpen(true)
      setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length)
    } else if (e.key === 'Enter') {
      e.preventDefault(); go(results[active])
    } else if (e.key === 'Escape') {
      e.preventDefault(); setOpen(false); input.current?.blur(); onClose?.()
    }
  }

  return (
    <div ref={box} className="relative"
      onBlur={(e) => { if (!box.current?.contains(e.relatedTarget as Node)) setOpen(false) }}>
      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"><SearchGlyph size={18} /></span>
      <input ref={input} type="search" value={q} placeholder="Search opportunities" autoComplete="off" spellCheck={false} enterKeyHint="go"
        role="combobox" aria-label="Search opportunities" aria-autocomplete="list" aria-expanded={shown} aria-controls={`${id}-list`}
        aria-activedescendant={shown && results[active] ? `${id}-${active}` : undefined}
        onChange={(e) => { setQ(e.target.value); setOpen(true) }} onFocus={() => setOpen(true)} onKeyDown={onKey}
        className="min-h-[44px] !rounded-full !border-line !bg-off !pl-10 !pr-11 mouse:min-h-[40px] mouse:!text-[14px]" />
      {!q && <kbd aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-line bg-white px-1.5 font-sans text-[11px] font-semibold leading-5 text-muted md:block">/</kbd>}
      {shown && (
        <ul id={`${id}-list`} role="listbox" aria-label="Matching opportunities"
          className="menu-pop absolute inset-x-0 top-[calc(100%+8px)] z-50 max-h-[min(60vh,420px)] overflow-y-auto rounded-[14px] border border-line bg-white p-1.5 shadow-lift">
          {results.length ? results.map((o, i) => (
            <li key={o.id} id={`${id}-${i}`} role="option" aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setActive(i)} onClick={() => go(o)}
              className={'flex min-h-[48px] cursor-pointer items-center gap-3 rounded-lg px-3 py-2 ' + (i === active ? 'bg-off' : '')}>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-navy">{o.title}</span>
                <span className="block truncate text-xs text-muted">{o.type}{o.organiser ? ` · ${o.organiser}` : ''}</span>
              </span>
              <span className={'pill shrink-0 ' + (o.state === 'Open' ? 'pill-ok' : o.state === 'Closed' ? 'pill-closed' : '')}>{o.state}</span>
            </li>
          )) : <li role="option" aria-selected={false} aria-disabled="true" className="px-3 py-3 text-sm text-muted">No opportunities match &ldquo;{q.trim()}&rdquo;.</li>}
        </ul>
      )}
    </div>
  )
}

const SearchGlyph = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></svg>
)

export const Logo = () => process.env.NEXT_PUBLIC_HAS_LOGO
  // eslint-disable-next-line @next/next/no-img-element
  ? <img src="/logo.png" alt="Collective Labs logo" className="h-[38px] w-auto max-w-[120px] object-contain" />
  : <span className="grid h-[38px] w-[38px] place-items-center rounded-[10px] bg-crimson font-head text-sm font-extrabold tracking-wide text-white">CL</span>
