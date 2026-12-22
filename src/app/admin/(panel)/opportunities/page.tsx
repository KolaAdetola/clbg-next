import Link from 'next/link'
import { listOpportunities } from '@/lib/db'
import DeadlinePill from '@/components/DeadlinePill'
import RowActions from '@/components/RowActions'
import EmptyState from '@/components/EmptyState'
import { fmtDate } from '@/lib/util'

export const dynamic = 'force-dynamic'

export default async function Opps() {
  const list = await listOpportunities(true)
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-[26px] font-extrabold md:text-[30px]">Opportunities</h1>
        <div className="flex gap-2"><Link className="btn btn-ghost" href="/admin/import">Import file</Link><Link className="btn" href="/admin/opportunities/new">+ New</Link></div></div>
      {!list.length ? <div className="mt-5"><EmptyState icon="inbox" title="No opportunities yet" actions={<><Link className="btn" href="/admin/opportunities/new">Post an opportunity</Link><Link className="btn btn-ghost" href="/admin/import">Import a file</Link></>}>Everything you post or import shows up here, with its flier, link and status.</EmptyState></div> : (
      <div className="tablewrap mt-5">
        <table>
          <thead><tr><th>Title</th><th>Status</th><th>Deadline</th><th className="text-right"><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {list.map((o) => (
              <tr key={o.id}>
                <td className="cell-main font-semibold">{o.title}<div className="text-xs font-normal text-muted">{o.type}</div></td>
                <td className="max-xl:order-2"><div className="flex flex-wrap gap-1.5"><span className="pill">{o.status}</span>{o.status === 'published' && <DeadlinePill o={o} />}</div></td>
                <td data-label="Deadline" className="max-xl:order-1 xl:whitespace-nowrap">{fmtDate(o.deadline)}</td>
                <td className="cell-actions cell-icons max-xl:order-3 xl:w-px"><RowActions id={o.id} status={o.status} title={o.title} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}
    </>
  )
}
