'use client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useState, useTransition } from 'react'
import { saveOpportunityAction } from '@/app/actions'
import { TYPES, STAGES, toDateInput, endOfDayISO } from '@/lib/util'
import type { Opportunity } from '@/lib/types'

const STATUS: [string, string][] = [['draft', 'Draft'], ['published', 'Open'], ['closed', 'Closed']]
const sec = 'mt-4 border-t border-[#1B2547] pt-4'

export default function OppForm({ initial }: { initial?: Opportunity }) {
  const r = useRouter()
  const [f, setF] = useState<any>(initial ? { ...initial, deadline: toDateInput(initial.deadline), external_url: initial.external_url || '' } : { title: '', type: 'Competition', organiser: 'CLBG', description: '', offer: '', eligibility: 'Nile University students', deadline: '', external_url: '', stages: [], status: 'draft' })
  const [sectors, setSectors] = useState((initial?.sectors || []).join(', '))
  const [err, setErr] = useState('')
  const [pending, start] = useTransition()
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value })
  const toggle = (s: string) => setF({ ...f, stages: f.stages.includes(s) ? f.stages.filter((x: string) => x !== s) : [...f.stages, s] })
  const save = () => {
    setErr('')
    if (!f.title.trim() || !f.deadline) return setErr('Title and deadline are required.')
    if (!/^https?:\/\//.test(f.external_url)) return setErr('Enter the full apply link starting with https://')
    start(async () => {
      const res = await saveOpportunityAction({ ...f, deadline: endOfDayISO(f.deadline), sectors: sectors.split(/[,;]/).map((x) => x.trim()).filter(Boolean) })
      if (res.ok) { r.push('/admin/opportunities'); r.refresh() } else setErr(res.error || 'Could not save.')
    })
  }
  return (
    // phones: a full-screen sheet (.sheet) with a sticky save bar (.sheet-foot); desktop: the dark panel
    <form noValidate onSubmit={(e) => { e.preventDefault(); save() }}
      className="dark-form sheet mx-auto max-w-[680px] rounded-[18px] border border-[#1F2A4D] bg-[#0F1830] p-5 text-[#E8EBF4] shadow-[0_30px_80px_rgba(0,0,0,.35)] sm:p-7">
      <Link href="/admin/opportunities" aria-label="Close" className="float-right -mr-2 -mt-2 grid h-11 w-11 place-items-center rounded-xl text-2xl leading-none text-[#8C97B5] transition hover:bg-white/[.06] hover:text-white">&times;</Link>
      <h2 className="m-0 text-[19px] text-white">{initial ? 'Edit opportunity' : 'Post an opportunity'}</h2>
      <p className="mb-0 mr-7 mt-1.5 text-[13px] text-[#8C97B5]">A grant, competition or programme to share with students. Add the deadline and apply link, then make a flier and message for WhatsApp.</p>

      <div className={sec}><label htmlFor="f-title">Title</label><input id="f-title" value={f.title} onChange={set('title')} placeholder="e.g. AgriTech Pitch Challenge" autoComplete="off" autoCapitalize="words" enterKeyHint="next" /></div>
      <div className={sec + ' grid gap-4 sm:grid-cols-2'}>
        <div><label htmlFor="f-org">Organiser</label><input id="f-org" value={f.organiser || ''} onChange={set('organiser')} autoComplete="organization" autoCapitalize="words" enterKeyHint="next" /></div>
        <div><label htmlFor="f-offer">What winning is worth</label><div className="hint mb-2 text-xs">A short sum or note, like "N500,000" or "programme place".</div><input id="f-offer" value={f.offer || ''} onChange={set('offer')} autoComplete="off" enterKeyHint="next" /></div>
      </div>
      <div className={sec + ' grid gap-4 sm:grid-cols-2'}>
        <div><label htmlFor="f-deadline">Deadline</label><input id="f-deadline" type="date" value={f.deadline} onChange={set('deadline')} /></div>
        <div><label htmlFor="f-type">Type</label><select id="f-type" className="min-h-[44px]" value={f.type} onChange={set('type')}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
      </div>
      <div className={sec}><label htmlFor="f-link">Link to apply or read more</label><div className="hint mb-2 text-xs">Where students go to apply, such as your Google Form. It is printed on the flier.</div><input id="f-link" type="url" inputMode="url" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" value={f.external_url} onChange={set('external_url')} placeholder="https://" /></div>
      <div className={sec}><label htmlFor="f-desc">What it is</label><textarea id="f-desc" value={f.description || ''} onChange={set('description')} placeholder="A few lines on what students are applying for." autoCapitalize="sentences" /></div>
      <div className={sec}><label htmlFor="f-elig">Who can apply</label><input id="f-elig" value={f.eligibility || ''} onChange={set('eligibility')} autoComplete="off" enterKeyHint="next" /></div>
      <div className={sec}><label htmlFor="f-sectors">Sectors</label><div className="hint mb-2 text-xs">Comma separated, shown as filters on the board. Empty means every sector.</div><input id="f-sectors" value={sectors} onChange={(e) => setSectors(e.target.value)} placeholder="AgriTech, Climate" autoComplete="off" autoCapitalize="words" enterKeyHint="done" /></div>
      <div className={sec}><label>Stages</label><div className="hint mb-2 text-xs">Leave blank to mean every stage.</div>
        <div className="flex flex-wrap gap-2">{STAGES.map((s) => <button type="button" key={s} aria-pressed={f.stages.includes(s)} className={'chip ' + (f.stages.includes(s) ? 'chip-on' : '')} onClick={() => toggle(s)}>{s}</button>)}</div></div>
      <div className={sec}><label>Status</label><div className="hint mb-2 text-xs">Students only see an opportunity once it is open.</div>
        <div className="flex flex-wrap gap-2">{STATUS.map(([v, l]) => <button type="button" key={v} aria-pressed={f.status === v} className={'chip ' + (f.status === v ? 'chip-on' : '')} onClick={() => setF({ ...f, status: v })}>{l}</button>)}</div></div>
      {err && <div className="notice !bg-[#3b1420] !text-[#ffb4c2]">{err}</div>}
      <div className="sheet-foot mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
        <Link href="/admin/opportunities" className="btn btn-ghost w-full !rounded-full !border-[#26325A] !bg-transparent !px-[22px] !text-[#C9D0E3] !shadow-none sm:w-auto">Cancel</Link>
        <button type="submit" className="btn w-full !rounded-full !px-[22px] sm:w-auto" disabled={pending}>{pending ? 'Saving...' : initial ? 'Save changes' : 'Post this opportunity'}</button>
      </div>
    </form>
  )
}
