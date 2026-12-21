'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { drawFlier, FLIER_SIZES } from '@/lib/flier'
import { whatsappCaption, daysLeft } from '@/lib/util'
import type { Opportunity } from '@/lib/types'

export default function FlierStudio({ o, initialMode }: { o: Opportunity; initialMode: 'new' | 'reminder' }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState('portrait')
  const [mode, setMode] = useState<'new' | 'reminder'>(initialMode)
  const [caption, setCaption] = useState('')
  const [msg, setMsg] = useState('')
  useEffect(() => { setCaption(whatsappCaption(o, mode)) }, [o, mode])
  useEffect(() => { if (ref.current) drawFlier(ref.current, o, size, mode) }, [o, size, mode])
  const name = `${o.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-${mode}-${size}.png`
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
      <h1 className="mb-1.5 text-[28px] font-extrabold tracking-tight">Flier and message: {o.title}</h1>
      <p className="mt-0 text-xs text-muted">Deadline in {left > 0 ? `${left} day${left === 1 ? '' : 's'}` : 'the past'}.</p>
      {o.status !== 'published' && <div className="notice notice-info">This opportunity is a {o.status}. Set it to Open if you want it on the board.</div>}
      <div className="my-3 flex flex-wrap gap-2">
        <button className={'chip ' + (mode === 'new' ? 'chip-on' : '')} onClick={() => setMode('new')}>New opportunity</button>
        <button className={'chip ' + (mode === 'reminder' ? 'chip-on' : '')} onClick={() => setMode('reminder')}>Deadline reminder</button>
      </div>
      <div className="grid gap-7 lg:grid-cols-[minmax(0,440px)_1fr]">
        <div>
          <div className="mb-2.5 flex flex-wrap gap-2">
            {Object.keys(FLIER_SIZES).map((k) => <button key={k} className={'chip ' + (size === k ? 'chip-on' : '')} onClick={() => setSize(k)}>{k === 'status' ? 'Status (9:16)' : k}</button>)}
          </div>
          <canvas ref={ref} className="block w-full max-w-[440px] rounded-[14px] border border-line bg-white shadow-lift" />
        </div>
        <div>
          <label>Message (editable)</label>
          <textarea className="!min-h-[320px] text-[13px] leading-relaxed" value={caption} onChange={(e) => setCaption(e.target.value)} />
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn" onClick={share}>Share flier + message</button>
            <button className="btn btn-ghost" onClick={png}>Download flier</button>
            <button className="btn btn-ghost" onClick={copy}>Copy message</button>
            <a className="btn btn-ghost" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(caption)}`}>Message only in WhatsApp</a>
          </div>
          {msg && <div className="notice notice-ok">{msg}</div>}
          <p className="text-xs text-muted">On a phone, "Share flier + message" opens the share sheet with the flier and message together: choose WhatsApp, then the group. On a computer it downloads the flier and copies the message.</p>
        </div>
      </div>
    </>
  )
}
