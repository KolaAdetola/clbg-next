import Link from 'next/link'
import { adminPage } from '@/lib/auth'
import { hasDb, listOpportunities } from '@/lib/db'
import PageBand from '@/components/PageBand'
import NeedsDb from '@/components/NeedsDb'
import AddApplicantForm from '@/components/AddApplicantForm'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Add a person | Collective Lab Opportunities' }

export default async function NewApplicant() {
  await adminPage()
  const opps = hasDb ? (await listOpportunities(true)).filter((o) => o.status !== 'draft').map((o) => ({ id: String(o.id), title: o.title })) : []
  return (
    <>
      <Link href="/admin/applicants" className="text-sm font-medium text-muted hover:text-navy">&larr; Applicants</Link>
      <div className="mt-3"><PageBand title="Add a person"><p className="mt-2 max-w-[60ch] text-muted">For someone who asked for help in person or on WhatsApp. They have not ticked the consent box, so only add people who agreed to be contacted.</p></PageBand></div>
      <div className="card px-5 py-6 md:px-8 md:py-8">
        {!hasDb ? <NeedsDb what="Applicant tracking" /> : !opps.length ? <p className="m-0 text-muted">Post an opportunity first.</p> : <AddApplicantForm opportunities={opps} />}
      </div>
    </>
  )
}
