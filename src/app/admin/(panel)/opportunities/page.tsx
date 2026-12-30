import Link from 'next/link'
import { adminPage } from '@/lib/auth'
import { listOpportunities } from '@/lib/db'
import PublishDrafts from '@/components/PublishDrafts'
import RowActions from '@/components/RowActions'
import EmptyState from '@/components/EmptyState'
import PageBand from '@/components/PageBand'
import OppLine from '@/components/OppLine'
import { pushKey } from '@/lib/push'
import { isClosed, savedLink } from '@/lib/util'

export const dynamic = 'force-dynamic'

export default async function Opps() {
  await adminPage()
  const list = await listOpportunities(true)
  const open = list.filter((o) => o.status === 'published' && !isClosed(o)).length
  const drafts = list.filter((o) => o.status === 'draft' && !isClosed(o)).map((o) => ({ id: o.id, title: o.title, audience: o.audience, deadline: o.deadline, link: !!savedLink(o) }))
  return (
    <>
      <PageBand title="Opportunities" actions={<><Link className="btn btn-ghost" href="/admin/import">Import file</Link><Link className="btn md:hidden" href="/admin/opportunities/new">+ New</Link></>}>
        <p className="mt-2 text-muted" suppressHydrationWarning>{list.length} in total, {open} open to students.</p>
      </PageBand>
      <PublishDrafts drafts={drafts} tells={!!pushKey()} />
      {!list.length ? <div><EmptyState icon="inbox" title="No opportunities yet" actions={<><Link className="btn" href="/admin/opportunities/new">Post an opportunity</Link><Link className="btn btn-ghost" href="/admin/import">Import a file</Link></>}>Everything you post or import shows up here, with its flier, link and status.</EmptyState></div> : (
        <ul className="card px-5 md:px-7 [&>li:last-child]:border-b-0">
          {list.map((o) => <OppLine key={o.id} o={o} status actions={<RowActions id={o.id} status={o.status} title={o.title} />} />)}
        </ul>
      )}
    </>
  )
}
