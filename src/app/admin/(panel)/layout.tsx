import { getAdminSession } from '@/lib/auth'
import { hasDb, listOpportunities } from '@/lib/db'
import { isClosed } from '@/lib/util'
import { redirect } from 'next/navigation'
import SideLink from '@/components/SideLink'
import AdminTopBar from '@/components/AdminTopBar'
import type { SearchItem } from '@/components/TopBar'
import AdminFrame from '@/components/AdminFrame'
import DemoBanner from '@/components/DemoBanner'
import { cookies } from 'next/headers'

// Admin shell. Desktop: a full-height, retractable sidebar (logo + Deadlines, Opportunities, Applicants, Import, Admins) and, to its right,
// the white top bar over the content. Phones: no sidebar; the top bar plus the bottom tab bar, with Admins in the menu.
// The content column clips sideways overflow, so full-width bars inside it (.bleed-bar) stop at the sidebar.
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const s = await getAdminSession()
  if (!s) redirect('/admin/login')
  const items: SearchItem[] = (await listOpportunities(true)).map((o) => ({
    id: String(o.id), title: o.title, organiser: o.organiser || '', type: o.type,
    state: o.status === 'draft' ? 'Draft' : isClosed(o) ? 'Closed' : 'Open',
  }))
  return (
    <AdminFrame initialCollapsed={(await cookies()).get('clbg_side')?.value === 'collapsed'} nav={<>
      <SideLink variant="side" icon="deadlines" href="/admin" exact>Deadlines</SideLink>
      <SideLink variant="side" icon="list" href="/admin/opportunities">Opportunities</SideLink>
      <SideLink variant="side" icon="people" href="/admin/applicants">Applicants</SideLink>
      <SideLink variant="side" icon="import" href="/admin/import">Import</SideLink>
      <SideLink variant="side" icon="key" href="/admin/admins">Admins</SideLink>
    </>}>
      <div className="min-w-0 [overflow-x:clip]">
        {!hasDb && <DemoBanner inPanel />}
        <AdminTopBar email={s.email} demo={!hasDb} items={items} />
        <main className="wrap min-h-[calc(100dvh-69px)] py-6 md:py-8">{children}</main>
      </div>

      {/* phone bottom tab bar; body gets matching bottom padding (see .tabbar in globals.css) */}
      <nav aria-label="Admin tabs" className="tabbar fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white md:hidden">
        <div className="tabbar-inner grid grid-cols-4">
          <SideLink icon="deadlines" href="/admin" exact>Deadlines</SideLink>
          <SideLink icon="list" href="/admin/opportunities">Opportunities</SideLink>
          <SideLink icon="people" href="/admin/applicants">Applicants</SideLink>
          <SideLink icon="import" href="/admin/import">Import</SideLink>
        </div>
      </nav>
    </AdminFrame>
  )
}
