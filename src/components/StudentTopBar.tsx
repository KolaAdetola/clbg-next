'use client'
import AccountMenu from './AccountMenu'
import Bell from './Bell'
import TopBar, { type SearchItem } from './TopBar'

const listing = (id: string) => `/o/${id}`

// Student top bar: search opens the listing; the bell and, on desktop, the profile menu are on the right.
// Phones have Account in the tabs below, so they need no menu here.
export default function StudentTopBar({ email, unread, items }: { email: string; unread: number; items: SearchItem[] }) {
  return (
    <TopBar home="/account" items={items} hrefFor={listing}>
      <Bell unread={unread} />
      <div className="hidden md:block"><AccountMenu email={email} demo={false} student /></div>
    </TopBar>
  )
}
