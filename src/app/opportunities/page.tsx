import type { Metadata } from 'next'
import { currentStudent } from '@/lib/auth'
import { publicList } from '@/lib/board'
import BoardClient from '@/components/BoardClient'
import { TYPES } from '@/lib/util'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Opportunities | Collective Labs Opportunities' }

type SP = Promise<{ q?: string | string[]; type?: string | string[] }>
const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v) || ''

// The full board: categories, search, sector and stage filters, load more.
// Footer links arrive as ?type=, and old home page searches (/?q=) are sent here.
export default async function Opportunities({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams
  const q = one(sp.q).trim().slice(0, 80)
  const wanted = one(sp.type).trim().toLowerCase()
  const type = TYPES.find((t) => t.toLowerCase() === wanted) || 'All'
  const [list, me] = await Promise.all([publicList(), currentStudent().catch(() => null)])
  return <div className="pb-4"><BoardClient list={list} initialQ={q} initialType={type} kind={me?.kind ?? null} /></div>
}
