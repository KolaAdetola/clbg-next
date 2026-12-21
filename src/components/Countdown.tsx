'use client'
import { useEffect, useState } from 'react'

export default function Countdown({ deadline, dark = false, compact = false }: { deadline: string; dark?: boolean; compact?: boolean }) {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => { setNow(Date.now()); const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i) }, [])
  const ms = now === null ? 0 : Math.max(0, new Date(deadline).getTime() - now)
  const parts: [string, number][] = [['Days', Math.floor(ms / 864e5)], ['Hours', Math.floor(ms / 36e5) % 24], ['Mins', Math.floor(ms / 6e4) % 60], ['Secs', Math.floor(ms / 1e3) % 60]]
  if (compact) return (
    <span role="timer" aria-label="Time left" className="font-head text-[17px] font-extrabold tabular-nums tracking-tight">
      {now === null ? '--' : parts.map(([l, v], i) => <span key={l}>{i ? ' ' : ''}{i ? String(v).padStart(2, '0') : v}<span className="ml-px text-[12px] font-bold text-muted">{l[0].toLowerCase()}</span></span>)}
    </span>
  )
  return (
    <div className="grid grid-cols-4 gap-2" role="timer" aria-label="Time left">
      {parts.map(([l, v]) => (
        <div key={l} className={'rounded-xl border px-1 py-3 text-center ' + (dark ? 'border-white/[.12] bg-navy-deep/55' : 'border-line bg-off')}>
          <b className={'block font-head text-[26px] font-extrabold tabular-nums tracking-tight ' + (dark ? 'text-white' : '')}>{now === null ? '--' : String(v).padStart(2, '0')}</b>
          <span className={'text-[10px] font-semibold uppercase tracking-[.12em] ' + (dark ? 'text-[#8e99b5]' : 'text-muted')}>{l}</span>
        </div>
      ))}
    </div>
  )
}
