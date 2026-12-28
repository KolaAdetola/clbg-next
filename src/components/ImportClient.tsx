'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { importAction } from '@/app/actions'
import { audienceLabel } from '@/lib/people'
import { parseCSV, rowsToOpportunities, markdownToOpportunities, fmtDate } from '@/lib/util'

export default function ImportClient() {
  const [items, setItems] = useState<any[] | null>(null)
  const [err, setErr] = useState('')
  const [pending, start] = useTransition()
  const r = useRouter()

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErr(''); setItems(null)
    const file = e.target.files?.[0]; if (!file) return
    try {
      const name = file.name.toLowerCase()
      let list: any[]
      if (name.endsWith('.md') || name.endsWith('.txt')) list = markdownToOpportunities(await file.text())
      else if (name.endsWith('.xlsx')) { const { default: readXlsx } = await import('read-excel-file'); list = rowsToOpportunities(await readXlsx(file)) }
      else list = rowsToOpportunities(parseCSV(await file.text()))
      if (!list.length) return setErr('No opportunities found. Check that your file has a Title column (or "## Title" headings for .md).')
      setItems(list)
    } catch (x: any) { setErr('Could not read that file: ' + x.message) }
  }
  const bad = (items || []).filter((o) => !o.deadline).length
  const save = () => start(async () => {
    try {
      const res = await importAction(items!.filter((o) => o.deadline))
      if (!res.ok) return setErr(res.error || 'Could not import.')
      r.push('/admin/opportunities'); r.refresh()
    } catch (x: any) { setErr(x.message) }
  })
  return (
    <div className="max-w-[900px]">
      <h1 className="mb-1.5 text-[24px] font-extrabold tracking-tight md:text-[28px]">Import opportunities</h1>
      <p className="mt-0 text-muted">Upload an Excel (.xlsx), CSV or Markdown (.md) file. Imported items are saved as drafts so you can review before publishing.</p>
      <div className="panel">
        <label htmlFor="import-file" className="sr-only">File to import</label>
        <input id="import-file" type="file" accept=".xlsx,.csv,.md,.txt" onChange={onFile} className="min-h-[44px] cursor-pointer file:mr-3 file:min-h-[36px] file:cursor-pointer file:rounded-lg file:border file:border-solid file:border-line file:bg-white file:px-4 file:text-sm file:font-semibold file:text-navy" />
        <details className="mt-3.5"><summary className="flex min-h-[44px] cursor-pointer items-center font-semibold">File format help</summary>
          <p className="mt-2 text-xs text-muted"><b>Sheet or CSV:</b> first row is headers. Recognised: Title, Type, Organiser, Offer (or Prize), Eligibility, Deadline, Link, For (Startups, Developers or Both), Sectors, Stages, Description. Dates like 31/12/2026 are read day/month/year.</p>
          <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-[10px] border border-line bg-off p-3.5 text-[13px]">{`## Nile Founders Pitch Challenge
Type: Competition
Organiser: Collective Labs
Offer: N500,000 seed grant
Eligibility: Nile University students
Deadline: 31/01/2027
Link: https://forms.gle/xyz
For: Startups
Sectors: AgriTech, Climate
Description: Pitch your startup live to a panel of founders.`}</pre>
        </details>
      </div>
      {err && <div className="notice notice-err">{err}</div>}
      {items && (
        <>
          <h3 className="mb-2.5 mt-6 text-lg font-bold">Preview: {items.length} found</h3>
          {bad > 0 && <div className="notice notice-err">{bad} item(s) have no readable deadline and will be skipped.</div>}
          <div className="tablewrap"><table>
            <thead><tr><th>Title</th><th>Type</th><th>For</th><th>Deadline</th><th>Apply link</th><th></th></tr></thead>
            <tbody>{items.map((o, i) => (
              <tr key={i}><td className="cell-main font-semibold">{o.title}<div className="text-xs font-normal text-muted">{o.offer}</div></td><td className="max-xl:text-sm max-xl:text-muted">{o.type}</td>
                <td data-label="For">{audienceLabel(o.audience || 'both')}</td>
                <td data-label="Deadline">{o.deadline ? fmtDate(o.deadline) : <span className="text-[#991B1B]">missing</span>}</td>
                <td className="max-xl:text-sm">{o.external_url ? 'Link added' : <span className="text-[#991B1B]">no link</span>}</td>
                <td className="cell-actions xl:text-right"><button className="btn btn-sm btn-danger max-xl:w-full" onClick={() => setItems(items.filter((_, j) => j !== i))}>Remove</button></td></tr>
            ))}</tbody></table></div>
          <div className="mt-4"><button className="btn w-full sm:w-auto" disabled={pending || items.length === bad} onClick={save}>{pending ? 'Saving...' : `Save ${items.length - bad} as drafts`}</button></div>
        </>
      )}
    </div>
  )
}
