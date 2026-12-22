'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { drawFlier, FLIER_SIZES, FLIER_THEMES } from '@/lib/flier'
import { whatsappCaption, daysLeft } from '@/lib/util'
import type { Opportunity } from '@/lib/types'

const SWATCH: Record<string, string> = { navy: 'bg-navy', crimson: 'bg-crimson', light: 'bg-off', gold: 'bg-gold' }

export default function FlierStudio({ o, initialMode }: { o: Opportunity; initialMode: 'new' | 'reminder' }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState('portrait')
  const [theme, setTheme] = useState<(typeof FLIER_THEMES)[number]['key']>('navy')
  const [mode, setMode] = useState<'new' | 'reminder'>(initialMode)
  const [caption, setCaption] = useState('')
  const [msg, setMsg] = useState('')
  useEffect(() => { setCaption(whatsappCaption(o, mode)) }, [o, mode])
  useEffect(() => { if (ref.current) drawFlier(ref.current, o, size, mode, theme) }, [o, size, mode, theme])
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
  const left = daysLeft(o.deadline)
  return (
    <>
      <p><Link href="/admin" className="text-crimson">&larr; Deadlines</Link></p>
      <h1 className="mb-1.5 text-[22px] font-extrabold leading-tight tracking-tight md:text-[28px]">Flier and message: {o.title}</h1>
      <p className="mt-0 text-xs text-muted">Deadline in {left > 0 ? `${left} day${left === 1 ? '' : 's'}` : 'the past'}.</p>
      {o.status !== 'published' && <div className="notice notice-info">This opportunity is a {o.status}. Set it to Open if you want it on the board.</div>}
      <div className="no-scrollbar fade-x -mx-4 my-3 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
        <button aria-pressed={mode === 'new'} className={'chip ' + (mode === 'new' ? 'chip-on' : '')} onClick={() => setMode('new')}>New opportunity</button>
        <button aria-pressed={mode === 'reminder'} className={'chip ' + (mode === 'reminder' ? 'chip-on' : '')} onClick={() => setMode('reminder')}>Deadline reminder</button>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,440px)_1fr] lg:gap-7">
        <div className="min-w-0">
          <div role="group" aria-label="Theme" className="no-scrollbar fade-x -mx-4 mb-2.5 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
            {FLIER_THEMES.map((t) => <button key={t.key} aria-pressed={theme === t.key} className={'chip ' + (theme === t.key ? 'chip-on' : '')} onClick={() => setTheme(t.key)}><span aria-hidden="true" className={'mr-2 h-3.5 w-3.5 rounded-full ring-1 ' + (theme === t.key ? 'ring-white/50 ' : 'ring-black/10 ') + SWATCH[t.key]} />{t.label}</button>)}
          </div>
          <div role="group" aria-label="Size" className="no-scrollbar fade-x -mx-4 mb-2.5 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
            {Object.keys(FLIER_SIZES).map((k) => <button key={k} aria-pressed={size === k} className={'chip capitalize ' + (size === k ? 'chip-on' : '')} onClick={() => setSize(k)}>{k === 'status' ? 'Status (9:16)' : k}</button>)}
          </div>
          <canvas ref={ref} className="block w-full rounded-[14px] border border-line bg-white shadow-lift md:max-w-[440px]" />
        </div>
        <div className="min-w-0">
          <label htmlFor="flier-message">Message (editable)</label>
          <textarea id="flier-message" className="!min-h-[260px] text-[13px] leading-relaxed md:!min-h-[320px]" value={caption} onChange={(e) => setCaption(e.target.value)} />
          <div className="mt-3 md:flex md:flex-wrap md:gap-2">
            {/* phones: fixed action bar above the admin tab bar; desktop: display:contents puts the buttons back in this row */}
            <div className="flier-bar fixed inset-x-0 z-30 grid grid-cols-2 gap-2 border-t border-line bg-white/95 p-3 shadow-[0_-12px_32px_-16px_rgba(11,19,43,.28)] backdrop-blur md:contents">
              <button className="btn col-span-2" onClick={share}>Share flier + message</button>
              <button className="btn btn-ghost" onClick={png}>Download flier</button>
              <button className="btn btn-ghost" onClick={copy}>Copy message</button>
            </div>
            <a className="btn btn-ghost w-full md:w-auto" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(caption)}`}>Message only in WhatsApp</a>
          </div>
          {msg && <div className="notice notice-ok">{msg}</div>}
          <p className="text-xs text-muted">On a phone, "Share flier + message" opens the share sheet with the flier and message together: choose WhatsApp, then the group. On a computer it downloads the flier and copies the message.</p>
        </div>
      </div>
    </>
  )
}
