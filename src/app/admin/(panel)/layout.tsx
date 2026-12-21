import Link from 'next/link'
import { getSession } from '@/lib/auth'
import { hasDb } from '@/lib/db'
import { redirect } from 'next/navigation'
import SideLink from '@/components/SideLink'
import ResetDemo from '@/components/ResetDemo'

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession()
  if (!s) redirect('/admin/login')
  return (
    <div className="grid min-h-[calc(100vh-69px)] md:grid-cols-[240px_1fr]">
      <aside className="flex gap-1 overflow-x-auto bg-navy p-2 text-[#c3cadb] md:sticky md:top-[69px] md:block md:h-[calc(100vh-69px)] md:self-start md:p-[22px_14px]">
        <SideLink href="/admin" exact>Deadlines</SideLink>
        <SideLink href="/admin/opportunities">Opportunities</SideLink>
        <SideLink href="/admin/import">Import from file</SideLink>
        <div className="hidden px-3 py-4 text-xs text-[#7f8aa8] md:block">Signed in as<br />{s.email}</div>
        {!hasDb && <div className="hidden px-3 md:block"><ResetDemo /></div>}
      </aside>
      <div className="min-w-0 px-4 py-6 md:px-10 md:py-9">{children}</div>
    </div>
  )
}
