'use client'
import { useRouter } from 'next/navigation'
import { useRef, useState, useTransition } from 'react'
import { publishDraftsAction } from '@/app/actions'
import { attempt } from '@/lib/attempt'
import { audienceLabel } from '@/lib/people'
import type { Audience } from '@/lib/types'
import { fmtDate } from '@/lib/util'

export type Draft = { id: string; title: string; audience: Audience; deadline: string; link: boolean }

// After an import: publish the drafts in one go, so students hear about them once. Opens in place, above the list.
// Drafts with no apply link start unticked, because nobody could apply to them.
export default function PublishDrafts({ drafts, tells }: { drafts: Draft[]; tells: boolean }) {
  const [open, setOpen] = useState(false)
  const [off, setOff] = useState<string[]>([])
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [pending, start] = useTransition()
  const opener = useRef<HTMLButtonElement>(null)
  const router = useRouter()
  const chosen = drafts.filter((d) => !off.includes(d.id))
  const show = () => { setOff(drafts.filter((d) => !d.link).map((d) => d.id)); setMsg(null); setOpen(true) }
  const hide = () => { setOpen(false); requestAnimationFrame(() => opener.current?.focus()) }
  const publish = () => start(async () => {
    setMsg(null)
    const r = await attempt(() => publishDraftsAction(chosen.map((d) => d.id)))
    if (!r.ok) return setMsg({ ok: false, text: r.error || 'That did not go through. Please try again.' })
    const n = ('n' in r && r.n) || chosen.length
    setMsg({ ok: true, text: `${n} ${n === 1 ? 'opportunity is' : 'opportunities are'} now open to students.` }); setOpen(false); router.refresh()
  })
  // one draft has its own Publish in the list; the confirmation stays after the last ones have gone
  if (drafts.length < 2 && !msg) return null
  return (
    <section aria-label="Drafts" className="card mb-5 px-5 py-4 md:px-7">
      {drafts.length > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <p className="m-0 text-[#596277]"><span className="font-semibold text-navy">{drafts.length} drafts</span> are not visible to students yet.</p>
          {!open && <button ref={opener} type="button" className="btn btn-ghost w-full sm:w-auto" aria-expanded={false} onClick={show}>Publish drafts</button>}
        </div>
      )}
      {open && (
        <form onSubmit={(e) => { e.preventDefault(); publish() }} onKeyDown={(e) => { if (e.key === 'Escape' && !pending) hide() }}>
          <fieldset className="m-0 mt-3 min-w-0 border-0 p-0" disabled={pending}>
            <legend className="sr-only">Choose the drafts to publish</legend>
            <ul className="m-0 list-none divide-y divide-line border-y border-line p-0">
              {drafts.map((d, i) => (
                <li key={d.id}>
                  <label className="!mb-0 flex min-h-[44px] cursor-pointer items-start gap-3 py-3 font-normal">
                    <input type="checkbox" autoFocus={i === 0} checked={!off.includes(d.id)} className="mt-0.5 !h-5 !min-h-0 !w-5 shrink-0 !p-0 accent-crimson"
                      onChange={(e) => setOff(e.target.checked ? off.filter((x) => x !== d.id) : [...off, d.id])} />
                    <span className="min-w-0">
                      <span className="block text-[15px] font-semibold leading-6 [overflow-wrap:anywhere]">{d.title}</span>
                      <span className="block text-[13.5px] leading-snug text-[#596277]">For {audienceLabel(d.audience).toLowerCase()}. Closes {fmtDate(d.deadline, { weekday: 'long' })}.</span>
                      {!d.link && <span className="block text-[13.5px] leading-snug text-[#991B1B]">No apply link yet.</span>}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
          {tells && <p className="mb-0 mt-3 text-[13.5px] text-[#596277]">Each student with phone notifications gets one message about the new ones that fit them.</p>}
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <button className="btn" disabled={pending || !chosen.length}>{pending ? 'Publishing...' : chosen.length ? `Publish ${chosen.length}` : 'Choose at least one'}</button>
            <button type="button" className="btn btn-ghost" disabled={pending} onClick={hide}>Cancel</button>
          </div>
        </form>
      )}
      <div role="status">{msg?.ok && <p className={'m-0 font-medium text-[#166534] ' + (drafts.length > 1 ? 'mt-3' : '')}>{msg.text}</p>}</div>
      {msg && !msg.ok && <div role="alert" className="notice notice-err mb-0">{msg.text}</div>}
    </section>
  )
}
