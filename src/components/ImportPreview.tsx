'use client'
import { useEffect, useId, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { importAction } from '@/app/actions'
import { attempt } from '@/lib/attempt'
import { IMPORT_LIMIT, type Found } from '@/lib/import'
import { audienceLabel } from '@/lib/people'
import { fmtDate } from '@/lib/util'

/** The rows an import found, with what is wrong with each, before anything is saved. */
export default function ImportPreview({ found, onRemove }: { found: Found; onRemove: (i: number) => void }) {
  const [err, setErr] = useState('')
  const [pending, start] = useTransition()
  const head = useRef<HTMLHeadingElement>(null)
  const r = useRouter()
  const id = useId() // each tab can have a preview on the page
  // on a phone the preview starts below the screen, so bring its first rows into view
  useEffect(() => { head.current?.scrollIntoView({ block: 'nearest' }) }, [])

  const ready = found.rows.filter((x) => !x.problem)
  const batch = ready.slice(0, IMPORT_LIMIT)
  const skipped = found.rows.length - ready.length
  const save = () => start(async () => {
    setErr('')
    const res = await attempt(() => importAction(batch.map((x) => x.o)))
    if (!res.ok) return setErr(res.error || 'Could not import.')
    r.push('/admin/opportunities'); r.refresh()
  })

  return (
    <section aria-labelledby={id} className="mt-6">
      <h2 id={id} ref={head} className="scroll-mb-[260px] text-lg font-bold">Preview</h2>
      <p role="status" className="mb-3 mt-1 text-sm text-muted">
        Read from {found.kind === 'markdown' ? 'Markdown' : 'a sheet'}: {ready.length} ready to save{skipped ? `, ${skipped} with a problem that will be skipped` : ''}.
      </p>
      {ready.length > IMPORT_LIMIT && <p className="notice notice-err">Only {IMPORT_LIMIT} can be saved at a time. The last {ready.length - IMPORT_LIMIT} will not be saved, so import them separately.</p>}
      {found.ignored.length > 0 && <p className="notice notice-info break-words">Columns not used: {found.ignored.join(', ')}.</p>}
      <div className="tablewrap"><table>
        <thead><tr><th>Opportunity</th><th>Type</th><th>For</th><th>Deadline</th><th>Check</th><th><span className="sr-only">Remove</span></th></tr></thead>
        <tbody>{found.rows.map(({ o, problem, notes }, i) => (
          <tr key={i}>
            <td className="cell-main [overflow-wrap:anywhere] xl:max-w-[380px]">
              <span className={'font-semibold ' + (o.title ? '' : 'text-[#991B1B]')}>{o.title || 'No title'}</span>
              {o.offer && <span className="block text-[13px] text-muted">{o.offer}</span>}
              {o.description && <span className="mt-1 line-clamp-2 text-[13px] text-muted">{o.description}</span>}
            </td>
            <td data-label="Type">{o.type}</td>
            <td data-label="For">{audienceLabel(o.audience || 'both')}</td>
            <td data-label="Deadline" className="xl:whitespace-nowrap">{o.deadline ? fmtDate(o.deadline) : 'None'}</td>
            <td className="max-xl:basis-[calc(100%-7rem)] xl:max-w-[240px]">
              {problem ? <><span className="pill pill-urgent">Skipped</span><span className="mt-1.5 block text-[13px] text-[#991B1B] [overflow-wrap:anywhere]">{problem}</span></> : <span className="pill pill-ok">Ready</span>}
              {!problem && notes.map((n) => <span key={n} className="mt-1.5 block text-[13px] text-[#92400E] [overflow-wrap:anywhere]">{n}</span>)}
            </td>
            <td className="cell-actions cell-icons xl:text-right"><button type="button" className="btn btn-sm btn-danger" aria-label={`Remove ${o.title || 'the row with no title'}`} onClick={() => onRemove(i)}>Remove</button></td>
          </tr>
        ))}</tbody>
      </table></div>
      {err && <div role="alert" className="notice notice-err">{err}</div>}
      <button type="button" className="btn mt-4 max-sm:w-full" disabled={pending || !batch.length} onClick={save}>
        {pending ? 'Saving...' : batch.length === 1 ? 'Save 1 as a draft' : `Save ${batch.length} as drafts`}
      </button>
    </section>
  )
}
