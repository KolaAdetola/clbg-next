import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { currentStudent } from '@/lib/auth'
import { publicList } from '@/lib/board'
import { boardFilters, boardPath } from '@/lib/track'
import BoardClient from '@/components/BoardClient'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Opportunities | Collective Labs Opportunities' }

type SP = Promise<{ q?: string | string[]; type?: string | string[] }>

// The public board: categories, search, sector and stage filters, load more. Signed-in students have their own, in the dashboard.
// Footer links arrive as ?type=, and old home page searches (/?q=) are sent here.
export default async function Opportunities({ searchParams }: { searchParams: SP }) {
  const { q, type } = boardFilters(await searchParams)
  const [list, me] = await Promise.all([publicList(), currentStudent().catch(() => null)])
  if (me) redirect(boardPath(q, type))
  return (
    <div className="pb-4">
      <main className="wrap mt-4 md:mt-6">
        <div className="card px-5 pb-8 pt-10 sm:px-8 md:px-12 md:pb-12 md:pt-14"><BoardClient list={list} initialQ={q} initialType={type} /></div>
      </main>
    </div>
  )
}
