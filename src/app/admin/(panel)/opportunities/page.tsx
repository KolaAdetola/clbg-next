import Link from 'next/link'
import { listOpportunities } from '@/lib/db'
import DeadlinePill from '@/components/DeadlinePill'
import RowActions from '@/components/RowActions'
import { fmtDate } from '@/lib/util'

export const dynamic = 'force-dynamic'

export default async function Opps() {
  const list = await listOpportunities(true)
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-[28px] font-extrabold tracking-tight">Opportunities</h1>
        <div className="flex gap-2"><Link className="btn btn-ghost" href="/admin/import">Import file</Link><Link className="btn" href="/admin/opportunities/new">+ New</Link></div></div>
      <div className="tablewrap mt-5">
        <table>
          <thead><tr><th>Title</th><th>Status</th><th>Deadline</th><th></th></tr></thead>
          <tbody>
            {list.map((o) => (
              <tr key={o.id}>
                <td className="cell-main font-semibold">{o.title}<div className="text-xs font-normal text-muted">{o.type}</div></td>
                <td className="max-lg:order-2"><div className="flex flex-wrap gap-1.5"><span className="pill">{o.status}</span>{o.status === 'published' && <DeadlinePill o={o} />}</div></td>
                <td data-label="Deadline" className="max-lg:order-1">{fmtDate(o.deadline)}</td>
                <td className="cell-actions max-lg:order-3"><RowActions id={o.id} status={o.status} title={o.title} /></td>
              </tr>
            ))}
            {!list.length && <tr><td colSpan={4} className="py-16 text-center text-muted">No opportunities yet. Create one or import a file.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  )
}
