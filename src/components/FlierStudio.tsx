'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import FlierCanvas from './FlierCanvas'
import { FLIER_THEMES } from '@/lib/flier'
import { whatsappCaption, wholeDaysLeft, isClosed } from '@/lib/util'
import type { Opportunity } from '@/lib/types'

const SWATCH: Record<string, string> = { navy: 'bg-navy', crimson: 'bg-crimson', light: 'bg-white', gold: 'bg-gold' }
const SIZES = [['portrait', 'Portrait'], ['square', 'Square'], ['status', 'Status 9:16']]
const seg = (on: boolean) => 'inline-flex min-h-[44px] items-center rounded-[9px] px-3 font-semibold transition-colors ' + (on ? 'bg-tint text-crimson' : 'hover:bg-off')

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line py-3">
      <span className="w-16 font-semibold">{label}</span>
      <div className="flex flex-wrap gap-1">{children}</div>
    </div>
  )
}

export default function FlierStudio({ o, initialMode }: { o: Opportunity; initialMode: 'new' | 'reminder' }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState('portrait')
  const [theme, setTheme] = useState<(typeof FLIER_THEMES)[number]['key']>('navy')
  const [mode, setMode] = useState<'new' | 'reminder'>(initialMode)
  const [caption, setCaption] = useState('')
  const [msg, setMsg] = useState('')
  useEffect(() => { setCaption(whatsappCaption(o, mode)) }, [o, mode])
  const name = `${o.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-${mode}-${theme}-${size}.png`
  const blob = () => new Promise<Blob>((res) => ref.current!.toBlob((b) => res(b!), 'image/png'))
  const png = async () => { const b = await blob(); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click() }
  const copy = async () => { try { await navigator.clipboard.writeText(caption); setMsg('Message copied. Paste it under the flier in WhatsApp.') } catch { setMsg('Select the message text and copy it manually.') } }
  const share = async () => {
    const file = new File([await blob()], name, { type: 'image/png' })
    if ((navigator as any).canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], text: caption }); return } catch (e: any) { if (e.name === 'AbortError') return }
    }
    await png(); await copy()
    setMsg('Your device cannot attach both at once, so the flier was downloaded and the message copied. In WhatsApp, send the image and paste the message as its caption.')
  }
  const left = wholeDaysLeft(o.deadline)
  const closed = isClosed(o)
  return (
    <>
      <div className="mb-5">
        <Link href="/admin" className="-mt-2 inline-flex min-h-[44px] items-center text-muted hover:text-navy">&larr; Deadlines</Link>
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
          <h1 className="max-w-[19ch] text-[28px] font-extrabold leading-tight md:text-[40px]">{o.title}</h1>
          <p className="m-0 text-muted">
            {closed ? 'Closed to applications' : left === 0 ? 'Closes today' : <><b className="mr-3 font-head text-[64px] leading-none text-crimson md:text-[72px]">{left}</b>{left === 1 ? 'day' : 'days'} left to apply</>}
          </p>
        </div>
      </div>
      {o.status !== 'published' && <div className="notice notice-info">This opportunity is a {o.status}. Set it to Open if you want it on the board.</div>}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] lg:items-start lg:gap-10">
        <div className="min-w-0 lg:sticky lg:top-[85px]">
          <FlierCanvas ref={ref} o={o} size={size} mode={mode} theme={theme} className="mx-auto block max-h-[70vh] max-w-full shadow-lift lg:max-h-[calc(100vh-110px)]" />
        </div>
        <div className="card min-w-0 p-5 md:p-6">
          <div className="-mt-3">
            <Row label="Send">
              {([['new', 'New opportunity'], ['reminder', 'Deadline reminder']] as const).map(([v, l]) => <button key={v} aria-pressed={mode === v} className={seg(mode === v)} onClick={() => setMode(v)}>{l}</button>)}
            </Row>
            <Row label="Colour">
              {FLIER_THEMES.map((t) => <button key={t.key} aria-pressed={theme === t.key} className={seg(theme === t.key)} onClick={() => setTheme(t.key)}><span aria-hidden="true" className={'mr-2 h-3 w-3 rounded-full ring-1 ring-black/20 ' + SWATCH[t.key]} />{t.label}</button>)}
            </Row>
            <Row label="Size">
              {SIZES.map(([v, l]) => <button key={v} aria-pressed={size === v} className={seg(size === v)} onClick={() => setSize(v)}>{l}</button>)}
            </Row>
          </div>
          <label htmlFor="flier-message" className="mt-6 block font-head text-xl font-extrabold">Message</label>
          <textarea id="flier-message" className="!min-h-[290px] leading-relaxed" value={caption} onChange={(e) => setCaption(e.target.value)} />
          {/* phones: fixed action bar above the admin tab bar; desktop: an ordinary grid */}
          <div className="flier-bar fixed inset-x-0 z-30 grid grid-cols-2 gap-2 border-t border-line bg-white/95 p-3 backdrop-blur md:static md:mt-3 md:border-0 md:bg-transparent md:p-0">
            <button className="btn col-span-2" onClick={share}>Share flier + message</button>
            <button className="btn btn-ghost" onClick={png}>Download flier</button>
            <button className="btn btn-ghost" onClick={copy}>Copy message</button>
          </div>
          <a className="btn btn-ghost mt-2 w-full" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(caption)}`}>Message only in WhatsApp</a>
          {msg && <div className="notice notice-ok" role="status">{msg}</div>}
          <p className="text-xs text-muted">On a phone, "Share flier + message" opens the share sheet with both: choose WhatsApp, then the group. On a computer it downloads the flier and copies the message.</p>
        </div>
      </div>
    </>
  )
}
