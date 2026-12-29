'use client'
import Link from 'next/link'
import AccountMenu from './AccountMenu'
import MobileMenu from './MobileMenu'
import TopBar, { type SearchItem } from './TopBar'

const edit = (id: string) => `/admin/opportunities/${id}/edit`

// Admin top bar: search opens the edit page; "New opportunity" and the profile menu are on the right.
export default function AdminTopBar({ email, demo, items }: { email: string; demo: boolean; items: SearchItem[] }) {
  return (
    <TopBar home="/admin" items={items} hrefFor={edit}>
      <Link href="/admin/opportunities/new" aria-label="New opportunity"
        className="hidden min-h-[44px] items-center gap-2 rounded-[10px] bg-crimson px-4 text-sm font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-crimson-dark active:scale-[.97] md:inline-flex">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        <span className="lg:hidden">New</span><span className="hidden lg:inline">New opportunity</span>
      </Link>
      <div className="hidden md:block"><AccountMenu email={email} demo={demo} /></div>
      <div className="md:hidden"><MobileMenu panel email={email} demo={demo} /></div>
    </TopBar>
  )
}
