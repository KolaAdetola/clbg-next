import PageBand from '@/components/PageBand'
import { adminPage } from '@/lib/auth'
import ImportClient from '@/components/ImportClient'

export const metadata = { title: 'Import opportunities | Collective Lab Opportunities' }

export default async function Import() {
  await adminPage()
  return (
    <>
      <PageBand title="Import opportunities">
        <p className="mt-2 max-w-[68ch] text-muted">Add several at once from a file, or paste them in. They are saved as drafts, so you can check each one before publishing.</p>
      </PageBand>
      <ImportClient />
    </>
  )
}
