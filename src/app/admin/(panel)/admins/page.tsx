import { adminPage } from '@/lib/auth'
import { adminRows } from '@/lib/admins'
import { hasDb } from '@/lib/db'
import { fmtDate } from '@/lib/util'
import PageBand from '@/components/PageBand'
import NeedsDb from '@/components/NeedsDb'
import { AddAdmin, AdminList, ChangePassword } from '@/components/AdminAccounts'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Admins | Collective Lab Opportunities' }

export default async function Admins() {
  const me = await adminPage()
  if (!hasDb) return <><PageBand title="Admins" /><div className="card p-6"><NeedsDb what="Managing admins" /></div></>
  const rows = await adminRows()
  const card = 'card p-5 md:p-6', h = 'mb-4 text-[18px] font-extrabold'
  return (
    <div className="max-w-[760px]">
      <PageBand title="Admins">
        <p className="mb-0 mt-2 max-w-[62ch] text-muted">Every admin can post and delete listings, see and download students&rsquo; details, and add or remove other admins.</p>
      </PageBand>
      <div className="space-y-4">
        <section aria-labelledby="add" className={card}><h2 id="add" className={h}>Add an admin</h2><AddAdmin /></section>
        <section aria-labelledby="who" className={card}>
          <h2 id="who" className={h}>{rows.length} admin{rows.length === 1 ? '' : 's'}</h2>
          <AdminList admins={rows.map((a) => ({ id: a.id, email: a.email, added: fmtDate(a.created_at), ready: a.ready, me: a.id === me.id }))} />
        </section>
        <section id="password" aria-labelledby="pw" className={card + ' scroll-mt-24'}><h2 id="pw" className={h}>Your password</h2><ChangePassword email={me.email} /></section>
      </div>
    </div>
  )
}
