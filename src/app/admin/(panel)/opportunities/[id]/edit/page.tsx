import { notFound } from 'next/navigation'
import { adminPage } from '@/lib/auth'
import { getOpportunity } from '@/lib/db'
import OppForm from '@/components/OppForm'

export const dynamic = 'force-dynamic'

export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  await adminPage()
  const { id } = await params
  const o = await getOpportunity(id)
  if (!o) notFound()
  return <OppForm initial={o} />
}
