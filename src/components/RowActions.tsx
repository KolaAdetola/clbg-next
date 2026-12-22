'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { setStatusAction, deleteOpportunityAction } from '@/app/actions'
import { oppLink } from '@/lib/util'

const ICONS: Record<string, React.ReactNode> = {
  link: <><path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1" /><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1" /></>,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  edit: <><path d="M4 20h4L18.5 9.5a2.12 2.12 0 0 0-4-4L4 16v4Z" /><path d="M13.5 6.5l4 4" /></>,
  trash: <><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5" /><path d="M10.5 11v5M13.5 11v5" /></>,
}
const Icon = ({ name }: { name: string }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">{ICONS[name]}</svg>
)

export default function RowActions({ id, status, title }: { id: string; status: string; title: string }) {
  const r = useRouter()
  const [pending, start] = useTransition()
  const [copied, setCopied] = useState(false)
  const set = (s: string) => start(async () => { await setStatusAction(id, s); r.refresh() })
  const del = () => { if (confirm(`Delete "${title}"? This cannot be undone.`)) start(async () => { await deleteOpportunityAction(id); r.refresh() }) }
  const copy = async () => { try { await navigator.clipboard.writeText(oppLink(id)); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch {} }
  const copyLabel = copied ? 'Copied' : 'Copy link'
  return (
    // Phones and tablets: Flier full width, then a 2-column grid of labelled buttons.
    // Desktop (xl): one tidy row: status action and Flier as text, then link / edit / delete as icon buttons.
    <div className="grid grid-cols-2 gap-2 xl:flex xl:flex-nowrap xl:items-center xl:justify-end" aria-busy={pending}>
      <Link className="btn btn-sm btn-navy col-span-2 xl:order-2" href={`/admin/flier/${id}`}>Flier</Link>
      {status === 'draft' && <button className="btn btn-sm xl:order-1" onClick={() => set('published')}>Publish</button>}
      {status === 'published' && <button className="btn btn-sm btn-ghost xl:order-1" onClick={() => set('closed')}>Close</button>}
      {status === 'closed' && <button className="btn btn-sm btn-ghost xl:order-1" onClick={() => set('published')}>Reopen</button>}
      <button className="btn btn-sm btn-ghost btn-icon xl:order-3 xl:ml-2" onClick={copy} title={copyLabel} aria-label={copyLabel}>
        <Icon name={copied ? 'check' : 'link'} /><span className="btn-label">{copyLabel}</span>
      </button>
      <Link className="btn btn-sm btn-ghost btn-icon xl:order-4" href={`/admin/opportunities/${id}/edit`} title="Edit" aria-label="Edit">
        <Icon name="edit" /><span className="btn-label">Edit</span>
      </Link>
      <button className="btn btn-sm btn-danger btn-icon xl:order-5" onClick={del} title="Delete" aria-label={`Delete ${title}`}>
        <Icon name="trash" /><span className="btn-label">Delete</span>
      </button>
    </div>
  )
}
