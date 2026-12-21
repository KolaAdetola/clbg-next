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
    <div className="dark-form mx-auto max-w-[680px] rounded-[18px] border border-[#1F2A4D] bg-[#0F1830] p-7 text-[#E8EBF4] shadow-[0_30px_80px_rgba(0,0,0,.35)]">
      <Link href="/admin/opportunities" aria-label="Close" className="float-right text-2xl leading-none text-[#8C97B5] hover:text-white">&times;</Link>
      <h2 className="m-0 text-[19px] text-white">{initial ? 'Edit opportunity' : 'Post an opportunity'}</h2>
      <p className="mb-0 mr-7 mt-1.5 text-[13px] text-[#8C97B5]">A grant, competition or programme to share with students. Add the deadline and apply link, then make a flier and message for WhatsApp.</p>

      <div className={sec}><label>Title</label><input value={f.title} onChange={set('title')} placeholder="e.g. AgriTech Pitch Challenge" /></div>
      <div className={sec + ' grid gap-4 sm:grid-cols-2'}>
        <div><label>Organiser</label><input value={f.organiser || ''} onChange={set('organiser')} /></div>
        <div><label>What winning is worth</label><div className="hint mb-2 text-xs">A short sum or note, like "N500,000" or "programme place".</div><input value={f.offer || ''} onChange={set('offer')} /></div>
      </div>
      <div className={sec + ' grid gap-4 sm:grid-cols-2'}>
        <div><label>Deadline</label><input type="date" value={f.deadline} onChange={set('deadline')} /></div>
        <div><label>Type</label><select value={f.type} onChange={set('type')}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
      </div>
      <div className={sec}><label>Link to apply or read more</label><div className="hint mb-2 text-xs">Where students go to apply, such as your Google Form. It is printed on the flier.</div><input value={f.external_url} onChange={set('external_url')} placeholder="https://" /></div>
      <div className={sec}><label>What it is</label><textarea value={f.description || ''} onChange={set('description')} placeholder="A few lines on what students are applying for." /></div>
      <div className={sec}><label>Who can apply</label><input value={f.eligibility || ''} onChange={set('eligibility')} /></div>
      <div className={sec}><label>Sectors</label><div className="hint mb-2 text-xs">Comma separated, shown as filters on the board. Empty means every sector.</div><input value={sectors} onChange={(e) => setSectors(e.target.value)} placeholder="AgriTech, Climate" /></div>
      <div className={sec}><label>Stages</label><div className="hint mb-2 text-xs">Leave blank to mean every stage.</div>
        <div className="flex flex-wrap gap-2">{STAGES.map((s) => <button type="button" key={s} className={'chip ' + (f.stages.includes(s) ? 'chip-on' : '')} onClick={() => toggle(s)}>{s}</button>)}</div></div>
      <div className={sec}><label>Status</label><div className="hint mb-2 text-xs">Students only see an opportunity once it is open.</div>
        <div className="flex flex-wrap gap-2">{STATUS.map(([v, l]) => <button type="button" key={v} className={'chip ' + (f.status === v ? 'chip-on' : '')} onClick={() => setF({ ...f, status: v })}>{l}</button>)}</div></div>
      {err && <div className="notice !bg-[#3b1420] !text-[#ffb4c2]">{err}</div>}
      <div className="mt-6 flex justify-end gap-2.5">
        <Link href="/admin/opportunities" className="btn btn-ghost !rounded-full !border-[#26325A] !bg-transparent !px-[22px] !text-[#C9D0E3] !shadow-none">Cancel</Link>
        <button className="btn !rounded-full !px-[22px]" onClick={save} disabled={pending}>{pending ? 'Saving...' : initial ? 'Save changes' : 'Post this opportunity'}</button>
      </div>
    </div>
  )
}
