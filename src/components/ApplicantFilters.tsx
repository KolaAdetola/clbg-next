'use client'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useOptimistic, useState, useTransition } from 'react'
import { HELP, KINDS, STAGES_APPLICANT } from '@/lib/people'
import { FACULTIES, LEVELS, levelName } from '@/lib/studies'
import { useKeepMoving } from './KeepMoving'

// Name search, type, level, faculty, opportunity, stage and help filters for the Applicants list. They live in the address,
// so the CSV download and a shared link use the same filters.
export default function ApplicantFilters({ opportunities }: { opportunities: { id: string; title: string }[] }) {
  const router = useRouter()
  // what was chosen, before the list for it has arrived: the menus show it at once, and a second choice adds to the first
  const [chosen, choose] = useOptimistic(useSearchParams().toString())
  const [waiting, start] = useTransition()
  useKeepMoving(waiting)
  const sp = new URLSearchParams(chosen)
  const [q, setQ] = useState(sp.get('q') || '')
  const go = (k: string, v: string) => {
    const n = new URLSearchParams(chosen)
    if (v) n.set(k, v); else n.delete(k)
    start(() => { choose(n.toString()); router.replace('/admin/applicants' + (n.toString() ? '?' + n : ''), { scroll: false }) })
  }
  useEffect(() => { const t = setTimeout(() => { if ((sp.get('q') || '') !== q.trim()) go('q', q.trim()) }, 350); return () => clearTimeout(t) }, [q]) // eslint-disable-line react-hooks/exhaustive-deps
  const sel = 'min-h-[44px] md:!w-auto mouse:min-h-[40px]'
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
      <input type="search" aria-label="Search by name, email or team" placeholder="Search by name, email or team" value={q} onChange={(e) => setQ(e.target.value)} className="min-h-[44px] mouse:min-h-[40px] sm:col-span-2 lg:max-w-[280px]" />
      <select aria-label="Type" className={sel} value={sp.get('type') || ''} onChange={(e) => go('type', e.target.value)}>
        <option value="">Startups and developers</option>
        {KINDS.map(([k, label]) => <option key={k} value={k}>{label}s</option>)}
      </select>
      <select aria-label="Faculty" className={sel} value={sp.get('faculty') || ''} onChange={(e) => go('faculty', e.target.value)}>
        <option value="">All faculties</option>
        {Object.keys(FACULTIES).map((f) => <option key={f}>{f}</option>)}
      </select>
      <select aria-label="Level" className={sel} value={sp.get('level') || ''} onChange={(e) => go('level', e.target.value)}>
        <option value="">All levels</option>
        {LEVELS.map((l) => <option key={l} value={l}>{levelName(l)}</option>)}
      </select>
      <select aria-label="Opportunity" className={sel + ' lg:max-w-[300px]'} value={sp.get('opportunity') || ''} onChange={(e) => go('opportunity', e.target.value)}>
        <option value="">All opportunities</option>
        {opportunities.map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}
      </select>
      <select aria-label="Help stage" className={sel} value={sp.get('stage') || ''} onChange={(e) => go('stage', e.target.value)}>
        <option value="">Any help stage</option>
        {STAGES_APPLICANT.map((s) => <option key={s}>{s}</option>)}
      </select>
      <select aria-label="Help needed" className={sel} value={sp.get('help') || ''} onChange={(e) => go('help', e.target.value)}>
        <option value="">Any help needed</option>
        {HELP.map((h) => <option key={h}>{h}</option>)}
      </select>
    </div>
  )
}
