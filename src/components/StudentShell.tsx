import { cookies } from 'next/headers'
import { currentStudent, isReady } from '@/lib/auth'
import { publicList } from '@/lib/board'
import { freshCount } from '@/lib/notifications'
import { searchEntries } from '@/lib/track'
import AdminFrame from './AdminFrame'
import SideLink from './SideLink'
import StudentTopBar from './StudentTopBar'
import WelcomeStrip from './WelcomeStrip'

const LINKS = [
  { href: '/account', icon: 'home', label: 'Home', exact: true },
  { href: '/account/opportunities', icon: 'list', label: 'Opportunities', also: '/o/' }, // a listing belongs to Opportunities
  { href: '/account/settings', icon: 'user', label: 'Account' },
]

/*
 * The student dashboard: the exec frame around whatever page it is given. Signed-out visitors get the page alone, with the
 * public top bar and footer. While .student-frame is on the page those step aside (see .site-chrome in globals.css).
 */
export default async function StudentShell({ children }: { children: React.ReactNode }) {
  const me = await currentStudent()
  if (!me) return <>{children}</>
  const [unread, list, jar] = await Promise.all([freshCount(me.id).catch(() => 0), publicList().catch(() => []), cookies()])
  const links = (variant: 'side' | 'tab') => LINKS.map(({ label, ...l }) => <SideLink key={l.href} variant={variant} {...l}>{label}</SideLink>)
  return (
    <div className="student-frame">
      <AdminFrame home="/account" label="Dashboard" initialCollapsed={jar.get('clbg_side')?.value === 'collapsed'} nav={links('side')}>
        <div className="min-w-0 [overflow-x:clip]">
          {!isReady(me) && <WelcomeStrip />}
          <StudentTopBar email={me.email} unread={unread} items={searchEntries(list)} />
          {children}
        </div>
        <nav aria-label="Dashboard tabs" className="tabbar fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white md:hidden">
          <div className="tabbar-inner grid grid-cols-3">{links('tab')}</div>
        </nav>
      </AdminFrame>
    </div>
  )
}
