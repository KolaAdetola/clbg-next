'use client'
import { useMemo, useState } from 'react'
import OppCard from './OppCard'
import { TYPES, STAGES, isClosed } from '@/lib/util'
import type { Opportunity } from '@/lib/types'

export default function BoardClient({ list }: { list: Opportunity[] }) {
  const [type, setType] = useState('All')
  const [showClosed, setShowClosed] = useState(false)
  const [q, setQ] = useState('')
  const [sector, setSector] = useState('All')
  const [stage, setStage] = useState('All')
  const sectors = useMemo(() => [...new Set(list.flatMap((o) => o.sectors || []))].sort(), [list])
  const shown = useMemo(() => list
    .filter((o) => showClosed || !isClosed(o))
    .filter((o) => type === 'All' || o.type === type)
    .filter((o) => sector === 'All' || !o.sectors?.length || o.sectors.includes(sector))
    .filter((o) => stage === 'All' || !o.stages?.length || o.stages.includes(stage))
    .filter((o) => !q || (o.title + ' ' + (o.organiser || '')).toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => Number(isClosed(a)) - Number(isClosed(b)) || +new Date(a.deadline) - +new Date(b.deadline)), [list, type, showClosed, q, sector, stage])
  const types = ['All', ...TYPES.filter((t) => list.some((o) => o.type === t))]
  return (
    <main className="wrap">
      <div className="mb-5 mt-10 flex flex-wrap items-center gap-2">
        <span className="mr-2 text-xs font-bold uppercase tracking-[.16em] text-muted">Browse</span>
        {types.map((t) => <button key={t} className={'chip ' + (type === t ? 'chip-on' : '')} onClick={() => setType(t)}>{t}</button>)}
        <button className={'chip ' + (showClosed ? 'chip-on' : '')} onClick={() => setShowClosed(!showClosed)}>Show closed</button>
        {sectors.length > 0 && <select className="!w-auto !rounded-full !px-3.5 !py-[7px] !text-[13.5px]" value={sector} onChange={(e) => setSector(e.target.value)}><option value="All">All sectors</option>{sectors.map((s) => <option key={s}>{s}</option>)}</select>}
        <select className="!w-auto !rounded-full !px-3.5 !py-[7px] !text-[13.5px]" value={stage} onChange={(e) => setStage(e.target.value)}><option value="All">All stages</option>{STAGES.map((s) => <option key={s}>{s}</option>)}</select>
        <input className="!w-auto min-w-[150px] max-w-[240px] flex-1 !rounded-full !px-3.5 !py-[7px] !text-[13.5px] md:ml-auto" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {!shown.length && <div className="py-16 text-center text-muted">No opportunities match right now. Check back soon.</div>}
      <div className="grid gap-[22px] [grid-template-columns:repeat(auto-fill,minmax(330px,1fr))]">{shown.map((o, i) => <OppCard key={o.id} o={o} i={i} />)}</div>
    </main>
  )
}
