import { notFound } from 'next/navigation'
import { getOpportunity } from '@/lib/db'
import FlierStudio from '@/components/FlierStudio'

export const dynamic = 'force-dynamic'

export default async function Flier({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ mode?: string }> }) {
  const { id } = await params
  const { mode } = await searchParams
  const o = await getOpportunity(id)
  if (!o) notFound()
  return <FlierStudio o={o} initialMode={mode === 'reminder' ? 'reminder' : 'new'} />
}
