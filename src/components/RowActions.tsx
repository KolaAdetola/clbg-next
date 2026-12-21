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
    // Phones: Flier as the full-width primary action, the rest in a 2-column grid. Desktop: one compact row, original order.
    <div className="grid grid-cols-2 gap-2 lg:flex lg:flex-wrap lg:justify-end" aria-busy={pending}>
      <Link className="btn btn-sm btn-navy col-span-2 lg:order-2" href={`/admin/flier/${id}`}>Flier</Link>
      {status === 'draft' && <button className="btn btn-sm lg:order-1" onClick={() => set('published')}>Publish</button>}
      {status === 'published' && <button className="btn btn-sm btn-ghost lg:order-1" onClick={() => set('closed')}>Close</button>}
      {status === 'closed' && <button className="btn btn-sm btn-ghost lg:order-1" onClick={() => set('published')}>Reopen</button>}
      <button className="btn btn-sm btn-ghost lg:order-3" onClick={copy}>{copied ? 'Copied' : 'Copy link'}</button>
      <Link className="btn btn-sm btn-ghost lg:order-4" href={`/admin/opportunities/${id}/edit`}>Edit</Link>
      <button className="btn btn-sm btn-danger lg:order-5" onClick={del}>Delete</button>
    </div>
  )
}
