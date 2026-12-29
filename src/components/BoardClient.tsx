'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import DeadlinePill from './DeadlinePill'
import { TYPES, STAGES, isClosed, wholeDaysLeft, fmtDate } from '@/lib/util'
import { picksFor } from '@/lib/picks'
import type { Kind } from '@/lib/people'
import type { TrackLabel } from '@/lib/track'
import type { PublicOpportunity } from '@/lib/types'
import PickedForYou from './PickedForYou'

const PAGE = 9
type Mine = Record<string, TrackLabel>

// The board's contents, for the page to place in a white card. `inPanel` is the student dashboard's version: the page has its
// own title, the sidebar takes some of the width, and `mine` marks the listings this student is tracking.
export default function BoardClient({ list, initialQ = '', initialType = 'All', kind = null, mine, inPanel = false }: { list: PublicOpportunity[]; initialQ?: string; initialType?: string; kind?: Kind | null; mine?: Mine; inPanel?: boolean }) {
  const [type, setType] = useState(initialType)
  const [showClosed, setShowClosed] = useState(false)
  const [q, setQ] = useState(initialQ)
  const [sector, setSector] = useState('All')
  const [stage, setStage] = useState('All')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [limit, setLimit] = useState(PAGE)
  const tabsRef = useRef<HTMLDivElement>(null)

  // the hero search and the "Popular" / footer links arrive as ?q= and ?type=
  useEffect(() => { setQ(initialQ) }, [initialQ])
  useEffect(() => { setType(initialType) }, [initialType])
  // any filter change starts again from the first page
  useEffect(() => { setLimit(PAGE) }, [type, q, sector, stage, showClosed])

  const sectors = useMemo(() => [...new Set(list.flatMap((o) => o.sectors || []))].sort(), [list])
  const base = useMemo(() => list.filter((o) => showClosed || !isClosed(o)), [list, showClosed])
  const counts = useMemo(() => {
    const c: Record<string, number> = {}
    for (const o of base) c[o.type] = (c[o.type] || 0) + 1
    return c
  }, [base])
  // a tab per type that has items; keep the selected type visible even when it has none
  const tabs = ['All', ...TYPES.filter((t) => counts[t] || t === type)]

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return base
      .filter((o) => type === 'All' || o.type === type)
      .filter((o) => sector === 'All' || !o.sectors?.length || o.sectors.includes(sector))
      .filter((o) => stage === 'All' || !o.stages?.length || o.stages.includes(stage))
      .filter((o) => !needle || [o.title, o.organiser, o.description].join(' ').toLowerCase().includes(needle))
      .sort((a, b) => Number(isClosed(a)) - Number(isClosed(b)) || +new Date(a.deadline) - +new Date(b.deadline))
  }, [base, type, q, sector, stage])

  const active = Number(showClosed) + Number(sector !== 'All') + Number(stage !== 'All')
  const filtered = active > 0 || type !== 'All' || q.trim() !== ''
  const clear = () => { setType('All'); setShowClosed(false); setSector('All'); setStage('All'); setQ('') }
  // the picks come first on the plain board only: a search or filter shows one list, so its count stays true
  const picks = useMemo(() => (filtered ? [] : picksFor(shown, kind)), [filtered, shown, kind])
  const rest = picks.length ? shown.filter((o) => !picks.includes(o)) : shown
  const more = rest.length - limit

  // tablist keyboard support: arrows move between categories (and select), Home/End jump
  const onTabsKey = (e: React.KeyboardEvent) => {
    const i = tabs.indexOf(type)
    const j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null
    if (j === null) return
    e.preventDefault()
    const k = (j + tabs.length) % tabs.length
    setType(tabs[k])
    tabsRef.current?.querySelectorAll<HTMLElement>('[role="tab"]')[k]?.focus()
  }

  const title = showClosed ? 'All opportunities' : 'Open now'
  const pillSelect = 'min-h-[44px] !w-full !rounded-full !px-4 !py-2 md:!w-auto mouse:min-h-[40px] md:max-w-full md:!px-3.5 md:!py-2 md:!text-[13.5px]'
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        {inPanel ? <h2 className="text-[22px] font-extrabold md:text-[26px]">{title}</h2> : <h1 className="font-extrabold leading-tight tracking-[-.03em] [font-size:clamp(30px,4.6vw,52px)]">{title}</h1>}
        <p aria-live="polite" className="text-[13.5px] text-muted">
          Showing: <b className="font-semibold text-navy">{type}</b> <span aria-hidden="true">·</span> <span className="tnum">{shown.length}</span> {shown.length === 1 ? 'opportunity' : 'opportunities'}
        </p>
      </div>

      {/* phones: one scrolling row; sm and up: wraps */}
      <div ref={tabsRef} role="tablist" aria-label="Categories" onKeyDown={onTabsKey}
        className="no-scrollbar fade-x -mx-4 mt-4 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        {tabs.map((t) => {
          const on = type === t
          return (
            <button key={t} type="button" role="tab" aria-selected={on} aria-controls="board-results" tabIndex={on ? 0 : -1}
              className={'chip gap-2 ' + (on ? 'chip-on' : '')} onClick={() => setType(t)}>
              {t}
              <span className={'tnum grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-bold ' + (on ? 'bg-crimson/10 text-crimson' : 'bg-off text-muted')}>
                {t === 'All' ? base.length : counts[t] || 0}
              </span>
            </button>
          )
        })}
      </div>

      <div className="mb-6 mt-4 flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:gap-2">
        <input type="search" enterKeyHint="search" aria-label="Search by title, organiser or keyword" autoComplete="off" maxLength={80}
          className="min-h-[44px] !rounded-full !px-4 mouse:min-h-[40px] md:!w-auto md:min-w-[240px] md:max-w-[380px] md:flex-1 md:!text-[14px]"
          placeholder="Search by title, organiser or keyword" value={q} onChange={(e) => setQ(e.target.value)} />
        {/* phones: sector / stage / closed sit behind a "Filters" disclosure so the cards stay near the top */}
        <button type="button" aria-expanded={filtersOpen} aria-controls="board-filters" onClick={() => setFiltersOpen(!filtersOpen)}
          className="chip self-start md:hidden">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="mr-2"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
          Filters{active > 0 && <span className="ml-2 grid h-5 min-w-5 place-items-center rounded-full bg-crimson px-1.5 text-[11px] font-bold text-white">{active}</span>}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className={'ml-1.5 transition-transform duration-200 ' + (filtersOpen ? 'rotate-180' : '')}><path d="M6 9l6 6 6-6" /></svg>
        </button>
        <div id="board-filters" className={(filtersOpen ? 'grid' : 'hidden') + ' grid-cols-1 gap-2 rounded-[14px] border border-line bg-white p-3 md:flex md:min-w-0 md:flex-wrap md:items-center md:gap-2 md:border-0 md:bg-transparent md:p-0 md:shadow-none'}>
          {sectors.length > 0 && <select aria-label="Sector" className={pillSelect} value={sector} onChange={(e) => setSector(e.target.value)}><option value="All">All sectors</option>{sectors.map((s) => <option key={s}>{s}</option>)}</select>}
          <select aria-label="Stage" className={pillSelect} value={stage} onChange={(e) => setStage(e.target.value)}><option value="All">All stages</option>{STAGES.map((s) => <option key={s}>{s}</option>)}</select>
          <button type="button" aria-pressed={showClosed} className={'chip justify-center md:justify-start ' + (showClosed ? 'chip-on' : '')} onClick={() => setShowClosed(!showClosed)}>Show closed</button>
        </div>
      </div>

      <div id="board-results" role="tabpanel" aria-label={`${type} opportunities`}>
        {!shown.length ? (
          <div className="flex flex-col items-center gap-4 rounded-[14px] border border-dashed border-[#D3D8E3] bg-white px-6 py-14 text-center">
            <p className="max-w-[44ch] text-[15px] text-muted">No opportunities match right now. Try another category or check back soon.</p>
            {filtered && <button type="button" className="btn btn-ghost btn-sm !rounded-full" onClick={clear}>Clear filters</button>}
          </div>
        ) : (
          <>
            {kind && picks.length > 0 && (
              <PickedForYou kind={kind} headClass="mt-8 text-[22px] font-extrabold md:text-[26px]"><Rows items={picks} mine={mine} inPanel={inPanel} /></PickedForYou>
            )}
            {picks.length > 0 && rest.length > 0 && <h2 className="mb-3 mt-10 text-[22px] font-extrabold md:text-[26px]">Everything else</h2>}
            {rest.length > 0 && <Rows items={rest.slice(0, limit)} mine={mine} inPanel={inPanel} />}
          </>
        )}
        {more > 0 && (
          <div className="mt-8 flex justify-center">
            <button type="button" className="btn btn-ghost !rounded-full !px-6" onClick={() => setLimit((l) => l + PAGE)}>
              Load more opportunities <span className="tnum font-normal text-muted">({more} more)</span>
            </button>
          </div>
        )}
      </div>
    </>
  )
}

function Rows({ items, mine = {}, inPanel }: { items: PublicOpportunity[]; mine?: Mine; inPanel: boolean }) {
  return (
    <ul className="border-t border-line [&>li:last-child]:border-b-0">
      {items.map((o) => {
        const closed = isClosed(o), days = wholeDaysLeft(o.deadline), track = mine[o.id]
        return (
          <li key={o.id} className={'grid gap-x-7 gap-y-3 border-b border-line py-7 ' + (inPanel ? 'lg:grid-cols-[130px_minmax(0,1fr)_auto] lg:items-center' : 'md:grid-cols-[150px_minmax(0,1fr)_auto] md:items-center')}>
            <div suppressHydrationWarning>
              {!closed && days >= 1 ? <><b className="tnum block font-head text-[44px] font-extrabold leading-none text-crimson">{days}</b><span>{days === 1 ? 'day left' : 'days left'}</span></> : <DeadlinePill o={o} />}
            </div>
            <div className="min-w-0">
              <h3 className="text-xl font-extrabold leading-snug"><Link href={`/o/${o.id}`} className="-my-2 inline-block min-h-[44px] py-2 text-navy hover:text-crimson">{o.title}</Link></h3>
              <p className="text-muted">{o.organiser ? `${o.organiser}. ` : ''}{o.type}. Closes {fmtDate(o.deadline)}.{track && <> <span className={`pill ml-1 inline-block ${track.tone}`}><span className="sr-only">Your application: </span>{track.label}</span></>}</p>
              {o.offer && <p className="mt-1">{o.offer}</p>}
            </div>
            <Link href={`/o/${o.id}`} className="inline-flex min-h-[44px] items-center justify-self-start font-semibold text-crimson underline" aria-label={`View details for ${o.title}`}>View details</Link>
          </li>
        )
      })}
    </ul>
  )
}
