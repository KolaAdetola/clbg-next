'use client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useState, useTransition } from 'react'
import { attempt } from '@/lib/attempt'
import FlierCanvas from './FlierCanvas'
import { saveOpportunityAction } from '@/app/actions'
import { TYPES, STAGES, toDateInput, endOfDayISO, wholeDaysLeft, cleanUrl } from '@/lib/util'
import { AUDIENCES } from '@/lib/people'
import type { Opportunity } from '@/lib/types'

const STATUS: [string, string][] = [['draft', 'Draft'], ['published', 'Open'], ['closed', 'Closed']]
const pill = (on: boolean) => 'inline-flex min-h-[44px] items-center rounded-full border px-4 font-semibold transition-colors ' + (on ? 'border-crimson/30 bg-tint text-crimson' : 'border-line bg-white hover:border-[#c5cbd8]')

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-x-6 gap-y-4 border-b border-line py-7 md:grid-cols-[150px_minmax(0,1fr)]">
      <h2 className="m-0 text-[17px] font-extrabold">{title}</h2>
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">{children}</div>
    </section>
  )
}
const Hint = ({ children }: { children: React.ReactNode }) => <p className="mb-2 mt-0 text-[13px] text-muted">{children}</p>

export default function OppForm({ initial }: { initial?: Opportunity }) {
  const r = useRouter()
  const [f, setF] = useState<any>(initial ? { ...initial, deadline: toDateInput(initial.deadline), external_url: initial.external_url || '' } : { title: '', type: 'Competition', organiser: 'Collective Labs', description: '', offer: '', eligibility: 'Nile University students', deadline: '', external_url: '', stages: [], audience: 'both', status: 'draft' })
  const [sectors, setSectors] = useState((initial?.sectors || []).join(', '))
  const [err, setErr] = useState('')
  const [bad, setBad] = useState<string[]>([])
  const [cleaned, setCleaned] = useState(false)
  const [peek, setPeek] = useState(false)
  const [pending, start] = useTransition()
  const set = (k: string) => (e: any) => { setF({ ...f, [k]: e.target.value }); setBad([]); setErr('') }
  const toggle = (s: string) => setF({ ...f, stages: f.stages.includes(s) ? f.stages.filter((x: string) => x !== s) : [...f.stages, s] })
  const clean = () => {
    const url = cleanUrl(f.external_url.trim())
    if (url !== f.external_url.trim()) { setF({ ...f, external_url: url }); setCleaned(true) }
  }
  const save = () => {
    setErr(''); setBad([])
    const fail = (ids: string[], message: string) => { setBad(ids); setErr(message); document.getElementById(ids[0])?.focus() }
    const missing = [!f.title.trim() && 'f-title', !f.deadline && 'f-deadline'].filter(Boolean) as string[]
    if (missing.length) return fail(missing, 'Title and deadline are required.')
    if (!/^https?:\/\//.test(f.external_url)) return fail(['f-link'], 'Enter the full apply link starting with https://')
    start(async () => {
      const res = await attempt(() => saveOpportunityAction({ ...f, external_url: cleanUrl(f.external_url), deadline: endOfDayISO(f.deadline), sectors: sectors.split(/[,;]/).map((x) => x.trim()).filter(Boolean) }))
      if (res.ok) { r.push('/admin/opportunities'); r.refresh() } else setErr(res.error || 'Could not save.')
    })
  }
  const invalid = (id: string) => ({ id, 'aria-invalid': bad.includes(id) || undefined, className: bad.includes(id) ? '!border-crimson' : '' })
  const days = f.deadline ? wholeDaysLeft(endOfDayISO(f.deadline)) : null
  const preview = {
    preview: true, type: f.type, title: f.title.trim() || 'Your title goes here', organiser: f.organiser, offer: f.offer || 'What students get shows up here.',
    eligibility: f.eligibility, deadline: f.deadline ? endOfDayISO(f.deadline) : '', external_url: f.external_url.trim(), id: initial?.id,
  }
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); save() }}>
      <div className="mb-5">
        <Link href="/admin/opportunities" className="-mt-2 inline-flex min-h-[44px] items-center text-muted hover:text-navy">&larr; Opportunities</Link>
        <h1 className="my-1 text-[30px] font-extrabold md:text-[42px]">{initial ? 'Edit opportunity' : 'Post an opportunity'}</h1>
        <p className="m-0 max-w-[52ch] text-muted">A grant, competition or programme for students. The flier builds itself as you type.</p>
      </div>
      <div className="grid gap-x-6 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
        <div className="card min-w-0 px-5 md:px-8 [&>section:last-child]:border-b-0">
          <Group title="The opportunity">
            <div className="sm:col-span-2"><label htmlFor="f-title">Title</label><input {...invalid('f-title')} value={f.title} onChange={set('title')} placeholder="e.g. AgriTech Pitch Challenge" autoComplete="off" autoCapitalize="words" enterKeyHint="next" /></div>
            <div><label htmlFor="f-org">Organiser</label><input id="f-org" value={f.organiser || ''} onChange={set('organiser')} autoComplete="organization" autoCapitalize="words" enterKeyHint="next" /></div>
            <div><label htmlFor="f-type">Type</label><select id="f-type" className="min-h-[44px]" value={f.type} onChange={set('type')}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
            <div className="sm:col-span-2"><label htmlFor="f-offer">What students get</label><Hint>A short sum or note, like "N500,000" or "programme place".</Hint><input id="f-offer" value={f.offer || ''} onChange={set('offer')} autoComplete="off" enterKeyHint="next" /></div>
            <div className="sm:col-span-2"><label htmlFor="f-desc">What it is</label><textarea id="f-desc" value={f.description || ''} onChange={set('description')} placeholder="A few lines on what students are applying for." autoCapitalize="sentences" /></div>
          </Group>
          <Group title="How to apply">
            <div><label htmlFor="f-deadline">Deadline</label><input {...invalid('f-deadline')} type="date" value={f.deadline} onChange={set('deadline')} />
              <p className="mb-0 mt-1.5 text-[13px] text-crimson" aria-live="polite">{days === null ? '' : days < 0 ? 'This date has passed.' : days === 0 ? 'Closes today.' : `${days} day${days === 1 ? '' : 's'} from today.`}</p></div>
            <div className="sm:col-span-2"><label htmlFor="f-link">Link to apply or read more</label><Hint>Where Apply now leads, such as a Google Form. Fliers and messages carry the listing page instead.</Hint><input {...invalid('f-link')} type="url" inputMode="url" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" value={f.external_url} onChange={(e) => { set('external_url')(e); setCleaned(false) }} onBlur={clean} placeholder="https://" />
              <p className="mb-0 mt-1.5 text-[13px] text-crimson" aria-live="polite">{cleaned ? 'Removed tracking tags from the link.' : ''}</p></div>
          </Group>
          <Group title="Who it is for">
            <div role="group" aria-label="For" className="sm:col-span-2"><span className="font-semibold">For</span><Hint>They see it first, and in their notifications when it opens. Everyone can still find it.</Hint>
              <div className="flex flex-wrap gap-2">{AUDIENCES.map(([v, l]) => <button type="button" key={v} aria-pressed={f.audience === v} className={pill(f.audience === v)} onClick={() => setF({ ...f, audience: v })}>{l}</button>)}</div></div>
            <div className="sm:col-span-2"><label htmlFor="f-elig">Who can apply</label><input id="f-elig" value={f.eligibility || ''} onChange={set('eligibility')} autoComplete="off" enterKeyHint="next" /></div>
            <div className="sm:col-span-2"><label htmlFor="f-sectors">Sectors</label><Hint>Comma separated, shown as filters on the board. Empty means every sector.</Hint><input id="f-sectors" value={sectors} onChange={(e) => setSectors(e.target.value)} placeholder="AgriTech, Climate" autoComplete="off" autoCapitalize="words" enterKeyHint="done" /></div>
            <div role="group" aria-label="Stages" className="sm:col-span-2"><span className="font-semibold">Stages</span><Hint>Leave blank to mean every stage.</Hint>
              <div className="flex flex-wrap gap-2">{STAGES.map((s) => <button type="button" key={s} aria-pressed={f.stages.includes(s)} className={pill(f.stages.includes(s))} onClick={() => toggle(s)}>{s}</button>)}</div></div>
          </Group>
          <Group title="Visibility">
            <div role="group" aria-label="Status" className="sm:col-span-2"><span className="font-semibold">Status</span><Hint>Students only see an opportunity once it is open.</Hint>
              <div className="flex flex-wrap gap-2">{STATUS.map(([v, l]) => <button type="button" key={v} aria-pressed={f.status === v} className={pill(f.status === v)} onClick={() => setF({ ...f, status: v })}>{l}</button>)}</div></div>
          </Group>
        </div>
        <aside id="flier-preview" className={(peek ? '' : 'hidden ') + 'py-7 xl:sticky xl:top-[69px] xl:block xl:py-0 xl:pt-1'}>
          <FlierCanvas o={preview} className="mx-auto block max-h-[70vh] max-w-full shadow-lift xl:max-h-[calc(100vh-170px)]" />
          <p className="text-[13px] text-muted">Live preview. You choose colour and size on the flier page.</p>
        </aside>
      </div>
      {/* sits above the phone tab bar */}
      <div className="sticky bottom-[calc(var(--tabbar)+var(--safe-b))] z-20 -mb-6 mt-6 bg-white py-3 bleed-bar md:bottom-0 md:-mb-8">
        {err && <p role="alert" className="mb-2 mt-0 font-semibold text-crimson">{err}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-ghost flex-1 sm:flex-none xl:hidden" aria-expanded={peek} aria-controls="flier-preview"
            onClick={() => { setPeek(!peek); if (!peek) setTimeout(() => document.getElementById('flier-preview')?.scrollIntoView({ block: 'center' })) }}>{peek ? 'Hide flier' : 'Preview flier'}</button>
          <Link href="/admin/opportunities" className="btn btn-ghost flex-1 sm:flex-none">Cancel</Link>
          <button type="submit" className="btn flex-1 sm:flex-none" disabled={pending}>{pending ? 'Saving...' : initial ? 'Save changes' : 'Post this opportunity'}</button>
        </div>
      </div>
    </form>
  )
}
