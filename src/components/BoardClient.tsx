'use client'
import { useMemo, useState } from 'react'
import OppCard from './OppCard'
import EmptyState from './EmptyState'
import { TYPES, STAGES, isClosed } from '@/lib/util'
import type { Opportunity } from '@/lib/types'

export default function BoardClient({ list }: { list: Opportunity[] }) {
  const [type, setType] = useState('All')
  const [showClosed, setShowClosed] = useState(false)
  const [q, setQ] = useState('')
  const [sector, setSector] = useState('All')
  const [stage, setStage] = useState('All')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const sectors = useMemo(() => [...new Set(list.flatMap((o) => o.sectors || []))].sort(), [list])
  const shown = useMemo(() => list
    .filter((o) => showClosed || !isClosed(o))
    .filter((o) => type === 'All' || o.type === type)
    .filter((o) => sector === 'All' || !o.sectors?.length || o.sectors.includes(sector))
    .filter((o) => stage === 'All' || !o.stages?.length || o.stages.includes(stage))
    .filter((o) => !q || (o.title + ' ' + (o.organiser || '')).toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => Number(isClosed(a)) - Number(isClosed(b)) || +new Date(a.deadline) - +new Date(b.deadline)), [list, type, showClosed, q, sector, stage])
  const types = ['All', ...TYPES.filter((t) => list.some((o) => o.type === t))]
  const active = Number(showClosed) + Number(sector !== 'All') + Number(stage !== 'All')
  const filtered = active > 0 || type !== 'All' || q !== ''
  const clear = () => { setType('All'); setShowClosed(false); setSector('All'); setStage('All'); setQ('') }
  const pillSelect = 'min-h-[44px] !w-full !rounded-full !px-4 !py-2 md:!w-auto mouse:min-h-[36px] md:!px-3.5 md:!py-[7px] md:!text-[13.5px]'
  // Phones: search on its own row, type chips in one scrolling row, sector/stage/closed behind "Filters".
  // Desktop: one wrapping row as before.
  return (
    <main className="wrap">
      <div className="mb-6 mt-8 flex flex-col gap-3 md:mb-5 md:mt-10 md:flex-row md:flex-wrap md:items-center md:gap-2">
        <input type="search" enterKeyHint="search" aria-label="Search opportunities" autoComplete="off"
          className="min-h-[44px] !rounded-full !px-4 md:order-last md:ml-auto mouse:min-h-[36px] md:!w-auto md:min-w-[150px] md:max-w-[240px] md:flex-1 md:!px-3.5 md:!py-[7px] md:!text-[13.5px]"
          placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="no-scrollbar fade-x -mx-4 flex items-center gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
          <span className="mr-2 hidden text-xs font-bold uppercase tracking-[.16em] text-muted md:inline">Browse</span>
          {types.map((t) => <button key={t} aria-pressed={type === t} className={'chip ' + (type === t ? 'chip-on' : '')} onClick={() => setType(t)}>{t}</button>)}
        </div>
        <button type="button" aria-expanded={filtersOpen} aria-controls="board-filters" onClick={() => setFiltersOpen(!filtersOpen)}
          className="chip self-start md:hidden">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="mr-2"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
          Filters{active > 0 && <span className="ml-2 grid h-5 min-w-5 place-items-center rounded-full bg-crimson px-1.5 text-[11px] font-bold text-white">{active}</span>}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className={'ml-1.5 transition-transform duration-200 ' + (filtersOpen ? 'rotate-180' : '')}><path d="M6 9l6 6 6-6" /></svg>
        </button>
        <div id="board-filters" className={(filtersOpen ? 'grid' : 'hidden') + ' grid-cols-1 gap-2 rounded-2xl border border-line bg-white p-3 shadow-soft md:flex md:items-center md:gap-2 md:border-0 md:bg-transparent md:p-0 md:shadow-none'}>
          <button aria-pressed={showClosed} className={'chip justify-center md:justify-start ' + (showClosed ? 'chip-on' : '')} onClick={() => setShowClosed(!showClosed)}>Show closed</button>
          {sectors.length > 0 && <select aria-label="Sector" className={pillSelect} value={sector} onChange={(e) => setSector(e.target.value)}><option value="All">All sectors</option>{sectors.map((s) => <option key={s}>{s}</option>)}</select>}
          <select aria-label="Stage" className={pillSelect} value={stage} onChange={(e) => setStage(e.target.value)}><option value="All">All stages</option>{STAGES.map((s) => <option key={s}>{s}</option>)}</select>
        </div>
      </div>
      {!shown.length && (filtered
        ? <EmptyState title="Nothing matches these filters" actions={<button className="btn btn-ghost" onClick={clear}>Clear filters</button>}>Try another type or stage, or clear the filters to see everything that is open.</EmptyState>
        : <EmptyState icon="calendar" title="No open opportunities right now">New competitions, grants and programmes are posted here first. Check back soon.</EmptyState>)}
      <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr))] md:gap-[22px]">{shown.map((o, i) => <OppCard key={o.id} o={o} i={i} />)}</div>
    </main>
  )
}
