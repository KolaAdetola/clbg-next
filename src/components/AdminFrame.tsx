'use client'
import Link from 'next/link'
import { createContext, useContext, useState } from 'react'
import { Logo } from './TopBar'

// Desktop frame for the exec and student dashboards, with a retractable sidebar: 232px with labels, or a 72px icon rail.
// The choice is kept in a cookie so the server renders the same width on the next visit (no jump on load).
const Collapsed = createContext(false)
export const useSidebarCollapsed = () => useContext(Collapsed)

export default function AdminFrame({ initialCollapsed, nav, children, home = '/admin', label = 'Admin' }: { initialCollapsed: boolean; nav: React.ReactNode; children: React.ReactNode; home?: string; label?: string }) {
  const [collapsed, setCollapsed] = useState(initialCollapsed)
  const toggle = () => {
    const next = !collapsed
    setCollapsed(next)
    document.cookie = `clbg_side=${next ? 'collapsed' : 'open'}; path=/; max-age=31536000; samesite=lax`
  }
  return (
    <Collapsed.Provider value={collapsed}>
      <div className="md:grid md:transition-[grid-template-columns] md:duration-200 md:ease-out"
        style={{ gridTemplateColumns: `${collapsed ? 72 : 232}px minmax(0,1fr)` }}>
        <aside id="sidebar" className="sticky top-0 z-40 hidden h-[100dvh] flex-col self-start border-r border-line bg-side md:flex">
          <Link href={home} aria-label={collapsed ? 'Collective Labs Opportunities' : undefined}
            className={'flex h-[68px] shrink-0 items-center gap-3 overflow-hidden text-navy ' + (collapsed ? 'justify-center px-0' : 'px-5')}>
            <Logo />
            {!collapsed && (
              <span className="whitespace-nowrap font-head text-[17px] font-extrabold leading-none tracking-[-.01em]">Collective Labs
                <small className="mt-1 block font-sans text-[11px] font-medium uppercase tracking-[.14em] text-muted">Opportunities</small></span>
            )}
          </Link>
          <nav aria-label={label} className={'flex flex-col gap-1 py-4 ' + (collapsed ? 'px-2' : 'pr-3')}>{nav}</nav>
          <button type="button" onClick={toggle} aria-expanded={!collapsed} aria-controls="sidebar"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : undefined}
            className={'mb-4 mt-auto flex min-h-[44px] items-center gap-3 rounded-[10px] text-[14px] font-medium text-[#596277] transition-colors hover:bg-white/60 hover:text-navy ' + (collapsed ? 'mx-2 justify-center' : 'mx-3 px-3')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
              className={'shrink-0 transition-transform duration-200 ' + (collapsed ? 'rotate-180' : '')}>
              <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" /><path d="M9 4.5v15M15.5 10l-2 2 2 2" />
            </svg>
            {!collapsed && <span>Collapse</span>}
          </button>
        </aside>
        {children}
      </div>
    </Collapsed.Provider>
  )
}
