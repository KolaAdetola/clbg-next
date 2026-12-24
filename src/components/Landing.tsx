'use client'
// The interactive parts of the home page: the scroll timeline, the steps, the checklist and the share box.
import { useEffect, useRef, useState } from 'react'

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export type Pin = { name: string; at: string }
const day = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'Africa/Lagos' })

// a dot travels from today toward each deadline as the reader scrolls.
// Phones show short unlabelled ticks (bunched deadlines would overlap); the caption under the line names each one as the dot reaches it.
export function ScrollTimeline({ pins, now }: { pins: Pin[]; now: number }) {
  const line = useRef<HTMLDivElement>(null)
  const [f, setF] = useState<number | null>(null)
  const end = now + Math.max(864e5, +new Date(pins[pins.length - 1].at) - now) * 1.15
  const pos = pins.map((p) => Math.max(0, (+new Date(p.at) - now) / (end - now)))
  const last = pos[pos.length - 1]
  useEffect(() => {
    if (calm()) return
    let raf = 0
    const draw = () => {
      raf = 0
      if (!line.current) return // a scroll during navigation away can land after the line is gone
      const r = line.current.getBoundingClientRect(), h = innerHeight
      setF(Math.min(1, Math.max(0, (h * 0.95 - r.bottom) / (h * 0.55))) * last)
    }
    const ask = () => { raf ||= requestAnimationFrame(draw) }
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); draw()
    return () => { removeEventListener('scroll', ask); removeEventListener('resize', ask); cancelAnimationFrame(raf) }
  }, [last])
  let where = ''
  if (f !== null) {
    const t = now + f * (end - now), i = pos.findIndex((a) => f < a - 0.001)
    const left = i < 0 ? 0 : Math.max(0, Math.floor((+new Date(pins[i].at) - t) / 864e5))
    where = i < 0 ? `${day(t)}: ${pins[pins.length - 1].name} closes` : `${day(t)}: ${left} ${left === 1 ? 'day' : 'days'} to the ${pins[i].name} deadline`
  }
  return (
    <>
      <div ref={line} className="relative mt-10 h-[44px] border-b-[3px] border-line sm:h-[180px]">
        {pins.map((p, i) => {
          const x = pos[i] * 100, flip = x > 55, hit = f !== null && f >= pos[i] - 0.001
          return (
            <div key={i} suppressHydrationWarning style={{ left: `${x}%`, '--h': `${[160, 110, 60][i % 3]}px` } as React.CSSProperties}
              className={'absolute bottom-0 h-7 max-w-[45%] truncate sm:h-[var(--h)] text-[13px] leading-snug ' + (flip ? '-translate-x-full pr-2 text-right ' : 'pl-2 ') + (flip ? (hit ? 'border-r-4 border-crimson text-crimson' : 'border-r-2 border-crimson') : (hit ? 'border-l-4 border-crimson text-crimson' : 'border-l-2 border-crimson'))}>
              <span className="hidden sm:block"><b className="block truncate">{p.name}</b>{day(+new Date(p.at))}</span>
            </div>
          )
        })}
        {f !== null && <>
          <span aria-hidden="true" className="absolute -bottom-[3px] left-0 h-[3px] bg-gold" style={{ width: `${f * 100}%` }} />
          <span aria-hidden="true" className="absolute -bottom-[11px] -ml-[10px] h-[19px] w-[19px] rounded-full border-[3px] border-white bg-crimson shadow-lift" style={{ left: `${f * 100}%` }} />
        </>}
      </div>
      <div className="mt-2 flex justify-between text-[13px] text-muted"><span>Today</span><span suppressHydrationWarning>{day(end)}</span></div>
      <p aria-hidden="true" className="tnum mt-4 min-h-[1.6em] font-semibold">{where}</p>
    </>
  )
}

const STEPS = [
  ['Discover', 'Filter the board by type, sector and the stage your idea is at.'],
  ['Get ready', 'Open a listing, read what it offers and note the deadline.'],
  ['Apply', "Apply on the organiser's own page. That is also where you confirm the rules."],
]
export function Steps() {
  return (
    <ol className="m-0 mt-9 grid list-none gap-7 p-0 md:grid-cols-3">
      {STEPS.map(([t, d], i) => (
        <li key={t} className={'border-t-2 border-gold pt-4 ' + ['', 'md:mt-9', 'md:mt-[72px]'][i]}><h3 className="text-xl font-extrabold">{t}</h3><p className="mt-2 text-muted">{d}</p></li>
      ))}
    </ol>
  )
}

const CHECKS = [
  'I can say what problem I am solving in two sentences.',
  'I have read the eligibility rules.',
  'I have something to show: a sketch, prototype or product.',
  'I know who is on my team and what each person does.',
  'I have set myself a date to submit before the deadline.',
]
export function ReadyCheck() {
  const [on, setOn] = useState<boolean[]>(CHECKS.map(() => false))
  const n = on.filter(Boolean).length
  return (
    <div className="grid gap-x-12 gap-y-8 md:grid-cols-2">
      <div>
        <h2 className="font-extrabold leading-tight tracking-[-.02em] [font-size:clamp(24px,3vw,34px)]">Are you ready to apply?</h2>
        <p className="mt-3 text-muted">A quick self-check before you open an application. Each organiser sets its own requirements.</p>
        <div role="progressbar" aria-label="Checklist progress" aria-valuemin={0} aria-valuemax={5} aria-valuenow={n} className="mt-6 h-3 overflow-hidden rounded-full bg-off"><div className="h-full rounded-full bg-crimson transition-[width] duration-300" style={{ width: `${n * 20}%` }} /></div>
        <p aria-live="polite" className="mt-2">{n} of 5 done</p>
      </div>
      <div>
        {CHECKS.map((c, i) => (
          <label key={c} className="!mb-0 flex cursor-pointer gap-3.5 border-b border-line py-4 !font-normal last:border-b-0">
            <input type="checkbox" checked={on[i]} onChange={() => setOn(on.map((v, j) => (j === i ? !v : v)))} className="!h-[22px] !min-h-0 !w-[22px] shrink-0 !p-0 accent-crimson" />{c}
          </label>
        ))}
      </div>
    </div>
  )
}

export function ShareBox({ items }: { items: { id: string; title: string; message: string }[] }) {
  const [id, setId] = useState(items[0].id)
  const pick = items.find((x) => x.id === id) || items[0]
  const [msg, setMsg] = useState(pick.message)
  const [done, setDone] = useState('')
  useEffect(() => { setMsg(pick.message); setDone('') }, [pick.message])
  const copy = () => navigator.clipboard.writeText(msg).then(() => setDone('Copied. Paste it into WhatsApp.')).catch(() => setDone('Select the text above and copy it.'))
  return (
    <div>
      <label htmlFor="share-pick">Listing</label>
      <select id="share-pick" value={pick.id} onChange={(e) => setId(e.target.value)}>{items.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select>
      <label htmlFor="share-msg" className="mt-3">Message</label>
      <textarea id="share-msg" className="!min-h-[170px]" value={msg} onChange={(e) => setMsg(e.target.value)} />
      <button type="button" className="btn mt-3" onClick={copy}>Copy message</button>
      <p role="status" className="mt-2 text-sm">{done}</p>
    </div>
  )
}

// the guide's side list: marks the section being read
export function GuideNav({ items }: { items: [string, string][] }) {
  const [on, setOn] = useState(items[0][0])
  useEffect(() => {
    const els = items.map(([id]) => document.getElementById(id)).filter(Boolean) as HTMLElement[]
    const pick = () => {
      let cur = items[0][0]
      for (const el of els) if (el.getBoundingClientRect().top < innerHeight * 0.4) cur = el.id
      setOn(cur)
    }
    let raf = 0
    const ask = () => { raf ||= requestAnimationFrame(() => { raf = 0; pick() }) }
    addEventListener('scroll', ask, { passive: true }); pick()
    return () => { removeEventListener('scroll', ask); cancelAnimationFrame(raf) }
  }, [items])
  return (
    <ul className="sticky top-[84px] m-0 list-none space-y-0.5 px-6 py-10">
      {items.map(([id, t]) => (
        <li key={id}>
          <a href={`#${id}`} aria-current={on === id ? 'location' : undefined}
            className={'block rounded-[8px] px-3 py-2 text-[14px] leading-snug transition-colors duration-150 ' + (on === id ? 'bg-off font-semibold text-navy' : 'text-[#596277] hover:text-navy')}>{t}</a>
        </li>
      ))}
    </ul>
  )
}
