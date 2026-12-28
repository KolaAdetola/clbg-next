'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useLayoutEffect, useRef, useState, useTransition } from 'react'
import { setStatusAction, deleteOpportunityAction } from '@/app/actions'
import { oppLink } from '@/lib/util'
import Icon from './Icon'

type Item = { label: string; icon: string; onSelect: () => void; danger?: boolean }

// "⋯" menu. Fixed-positioned so the table's scroll container cannot clip it; flips above the button
// when there is no room below (e.g. over the phone tab bar) and follows it on scroll. Closes on Escape, Tab or an outside tap.
function MoreMenu({ items, title }: { items: Item[]; title: string }) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null)
  const btn = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)

  // place the menu under the button (or above it when there is no room below); re-run on scroll/resize so it follows the button
  const place = () => {
    if (!btn.current || !menu.current) return
    const b = btn.current.getBoundingClientRect()
    const h = menu.current.offsetHeight
    const tabbar = window.matchMedia('(max-width: 767.98px)').matches ? 80 : 0
    const below = window.innerHeight - tabbar - b.bottom
    setPos({ top: below >= h + 8 ? b.bottom + 6 : Math.max(8, b.top - h - 6), right: Math.max(8, window.innerWidth - b.right) })
  }
  useLayoutEffect(() => { if (open) place() }, [open])
  const placed = open && pos !== null
  useEffect(() => { if (placed) menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true }) }, [placed])

  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    const onDown = (e: PointerEvent) => { if (!menu.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) close() }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key === 'Tab') { close(); if (e.key === 'Escape') btn.current?.focus() } }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
    }
  }, [open])

  const onMenuKey = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const els = Array.from(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])
    const i = els.indexOf(document.activeElement as HTMLElement)
    els[(i + (e.key === 'ArrowDown' ? 1 : -1) + els.length) % els.length]?.focus()
  }

  return (
    <>
      <button ref={btn} type="button" className="btn btn-sm btn-ghost btn-sq" aria-haspopup="menu" aria-expanded={open}
        aria-label={`More actions for ${title}`} title="More" onClick={() => { setPos(null); setOpen((v) => !v) }}>
        <Icon name="more" />
      </button>
      {open && (
        <div ref={menu} role="menu" aria-label={`More actions for ${title}`} onKeyDown={onMenuKey}
          className="menu-pop fixed z-50 min-w-[176px] rounded-xl border border-line bg-white p-1.5 shadow-lift"
          style={pos ? { top: pos.top, right: pos.right } : { top: 0, right: 0, visibility: 'hidden' }}>
          {items.map((it) => (
            <button key={it.label} type="button" role="menuitem" onClick={() => { setOpen(false); it.onSelect() }}
              className={`menu-item ${it.danger ? 'text-[#991B1B] hover:bg-[#FEF2F2] focus-visible:bg-[#FEF2F2]' : 'text-navy hover:bg-off focus-visible:bg-off'}`}>
              <Icon name={it.icon} size={16} />{it.label}
            </button>
          ))}
        </div>
      )}
    </>
  )
}

export default function RowActions({ id, status, title }: { id: string; status: string; title: string }) {
  const r = useRouter()
  const [pending, start] = useTransition()
  const [copied, setCopied] = useState(false)
  const set = (s: string) => start(async () => { await setStatusAction(id, s); r.refresh() })
  const del = () => { if (confirm(`Delete "${title}"? Any help requests and apply records for it are deleted too. This cannot be undone.`)) start(async () => { await deleteOpportunityAction(id); r.refresh() }) }
  const copy = async () => { try { await navigator.clipboard.writeText(oppLink(id)); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch {} }
  const copyLabel = copied ? 'Link copied' : 'Copy link'

  // Three icon buttons are always shown; anything past three goes in the "⋯" menu.
  const more: Item[] = [
    status === 'draft' ? { label: 'Publish', icon: 'publish', onSelect: () => set('published') }
      : status === 'published' ? { label: 'Close', icon: 'close', onSelect: () => set('closed') }
      : { label: 'Reopen', icon: 'reopen', onSelect: () => set('published') },
    { label: 'Delete', icon: 'trash', onSelect: del, danger: true },
  ]

  return (
    <div className="flex items-center justify-end gap-2" aria-busy={pending}>
      <Link className="btn btn-sm btn-ghost btn-sq" href={`/admin/flier/${id}`} title="Flier" aria-label={`Flier for ${title}`}><Icon name="flier" /></Link>
      <button type="button" className="btn btn-sm btn-ghost btn-sq" onClick={copy} title={copyLabel} aria-label={copyLabel}><Icon name={copied ? 'check' : 'link'} /></button>
      <Link className="btn btn-sm btn-ghost btn-sq" href={`/admin/opportunities/${id}/edit`} title="Edit" aria-label={`Edit ${title}`}><Icon name="edit" /></Link>
      <MoreMenu items={more} title={title} />
      <span className="sr-only" aria-live="polite">{copied ? 'Link copied' : ''}</span>
    </div>
  )
}
