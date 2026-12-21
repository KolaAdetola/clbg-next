import { notFound } from 'next/navigation'
import { getOpportunity } from '@/lib/db'
import OppForm from '@/components/OppForm'

export const dynamic = 'force-dynamic'

export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const o = await getOpportunity(id)
  if (!o) notFound()
  return <OppForm initial={o} />
}
