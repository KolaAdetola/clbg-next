'use client'
import Link from 'next/link'
import { useState } from 'react'
import { fmtDate } from '@/lib/util'
import HowDidItGo from './HowDidItGo'

export type Question = { id: string; title: string; openedOn: string; canHelp: boolean }

// The applications Home asks about. Answering refreshes the page, and an answered one is then no longer asked for. It stays
// here until the person leaves, so they see their answer was saved and can still change it.
export default function HomeQuestions({ items }: { items: Question[] }) {
  const [first] = useState(items)
  const shown = [...first, ...items.filter((q) => !first.some((f) => f.id === q.id))]
  if (!shown.length) return null
  return (
    <section aria-labelledby="questions" className="card mb-5 px-5 pt-5 md:px-7 md:pt-6">
      <h2 id="questions" className="text-[20px] font-extrabold">Tell us how it went</h2>
      <ul className="m-0 mt-3 list-none divide-y divide-line border-t border-line p-0">
        {shown.map((q) => (
          <li key={q.id} className="py-5">
            <Link href={`/o/${q.id}`} className="inline-flex min-h-[44px] items-center font-head text-[17px] font-bold leading-snug text-navy hover:underline md:text-[19px]">{q.title}</Link>
            <p className="mb-3 mt-0 text-[14px] text-[#596277]">You opened this application on {fmtDate(q.openedOn, { year: undefined })}.</p>
            <HowDidItGo opportunityId={q.id} title={q.title} answer={null} canHelp={q.canHelp} />
          </li>
        ))}
      </ul>
    </section>
  )
}
