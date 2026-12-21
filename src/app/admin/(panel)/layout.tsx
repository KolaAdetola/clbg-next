import { getSession } from '@/lib/auth'
import { hasDb } from '@/lib/db'
import { redirect } from 'next/navigation'
import SideLink from '@/components/SideLink'
import ResetDemo from '@/components/ResetDemo'

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession()
  if (!s) redirect('/admin/login')
  return (
    <div className="md:grid md:min-h-[calc(100dvh-69px)] md:grid-cols-[240px_1fr]">
      {/* desktop sidebar */}
      <aside className="hidden bg-navy p-[22px_14px] text-[#c3cadb] md:sticky md:top-[69px] md:block md:h-[calc(100dvh-69px)] md:self-start">
        <SideLink href="/admin" exact>Deadlines</SideLink>
        <SideLink href="/admin/opportunities">Opportunities</SideLink>
        <SideLink href="/admin/import">Import from file</SideLink>
        <div className="px-3 py-4 text-xs text-[#8C97B5]">Signed in as<br />{s.email}</div>
        {!hasDb && <div className="px-3"><ResetDemo /></div>}
      </aside>
      {/* phone bottom tab bar; body gets matching bottom padding (see .tabbar in globals.css) */}
      <nav aria-label="Admin" className="tabbar fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-navy/[.97] backdrop-blur md:hidden">
        <div className="tabbar-inner grid grid-cols-3">
          <SideLink variant="tab" icon="deadlines" href="/admin" exact>Deadlines</SideLink>
          <SideLink variant="tab" icon="list" href="/admin/opportunities">Opportunities</SideLink>
          <SideLink variant="tab" icon="import" href="/admin/import">Import</SideLink>
        </div>
      </nav>
      <div className="min-w-0 px-4 py-6 md:px-10 md:py-9">{children}</div>
    </div>
  )
}
