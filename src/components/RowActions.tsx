'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { setStatusAction, deleteOpportunityAction } from '@/app/actions'
import { oppLink } from '@/lib/util'

export default function RowActions({ id, status, title }: { id: string; status: string; title: string }) {
  const r = useRouter()
  const [pending, start] = useTransition()
  const [copied, setCopied] = useState(false)
  const set = (s: string) => start(async () => { await setStatusAction(id, s); r.refresh() })
  const del = () => { if (confirm(`Delete "${title}"? This cannot be undone.`)) start(async () => { await deleteOpportunityAction(id); r.refresh() }) }
  const copy = async () => { try { await navigator.clipboard.writeText(oppLink(id)); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch {} }
  return (
    <div className="flex flex-wrap justify-end gap-2" aria-busy={pending}>
      {status === 'draft' && <button className="btn btn-sm" onClick={() => set('published')}>Publish</button>}
      {status === 'published' && <button className="btn btn-sm btn-ghost" onClick={() => set('closed')}>Close</button>}
      {status === 'closed' && <button className="btn btn-sm btn-ghost" onClick={() => set('published')}>Reopen</button>}
      <Link className="btn btn-sm btn-navy" href={`/admin/flier/${id}`}>Flier</Link>
      <button className="btn btn-sm btn-ghost" onClick={copy}>{copied ? 'Copied' : 'Copy link'}</button>
      <Link className="btn btn-sm btn-ghost" href={`/admin/opportunities/${id}/edit`}>Edit</Link>
      <button className="btn btn-sm btn-danger" onClick={del}>Delete</button>
    </div>
  )
}
