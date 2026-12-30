'use client'
import { useState } from 'react'

// A link an exec sends to one person, with the message around it. `to` is their WhatsApp number; without one,
// WhatsApp opens and asks who to send it to.
export default function OneTimeLink({ url, text, note, to = '' }: { url: string; text: string; note: string; to?: string | null }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="rounded-[12px] border border-line bg-off p-3.5">
      <p className="m-0 break-all text-[13px] text-navy">{url}</p>
      <p className="mb-3 mt-1 text-[12.5px] text-muted">{note}</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        {to != null && <a className="btn" href={`https://wa.me/${to}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a>}
        <button type="button" className="btn btn-ghost" onClick={async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch {} }}>{copied ? 'Copied' : 'Copy message'}</button>
      </div>
    </div>
  )
}
