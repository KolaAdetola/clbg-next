'use client'
import { useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { answerAction, stuckAction } from '@/app/account/actions'
import { attempt } from '@/lib/attempt'
import { HELP, type Answer } from '@/lib/people'

const SAID: Record<Answer, string> = { submitted: 'You submitted this one.', stuck: 'You asked Collective Labs for help. An exec will contact you on WhatsApp.', didnt_apply: "You didn't apply for this one." }

/*
 * "How did it go?" for an application the person opened. Answered in place, on the notifications page and in
 * My applications. Stuck asks what they need and is offered only while the listing is open (`canHelp`).
 */
export default function HowDidItGo({ opportunityId, title, answer, canHelp }: { opportunityId: string; title: string; answer: Answer | null; canHelp: boolean }) {
  const [step, setStep] = useState<'said' | 'ask' | 'stuck'>(answer ? 'said' : 'ask')
  const [said, setSaid] = useState<Answer | null>(answer)
  const [help, setHelp] = useState<string[]>([])
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  const [pending, start] = useTransition()
  const router = useRouter()
  // when one step replaces another, move the keyboard focus along with it
  const box = useRef<HTMLDivElement>(null), moved = useRef(false)
  useEffect(() => { if (moved.current) { moved.current = false; box.current?.querySelector<HTMLElement>('[data-focus]')?.focus() } }, [step])
  const to = (s: typeof step) => { moved.current = true; setErr(''); setStep(s) }
  const save = (a: Answer, fn: () => Promise<{ ok: boolean; error?: string }>) => { setErr(''); start(async () => {
    const r = await attempt(fn)
    if (r.ok) { setSaid(a); to('said'); router.refresh() } else setErr(r.error || 'That did not save. Please try again.')
  }) }
  const id = 'st-' + opportunityId
  const problem = err && <div role="alert" className="notice notice-err !mb-0">{err}</div>

  if (step === 'said' && said) return (
    <div ref={box} className="flex flex-wrap items-center gap-x-3 text-[14.5px]">
      <p data-focus tabIndex={-1} role="status" className="m-0 font-semibold outline-none">{SAID[said]}</p>
      <button type="button" onClick={() => to('ask')} aria-label={`Change your answer for ${title}`} className="min-h-[44px] font-semibold text-crimson hover:underline">Change</button>
    </div>
  )
  if (step === 'stuck') return (
    <div ref={box}>
      <form onSubmit={(e) => { e.preventDefault(); save('stuck', () => stuckAction(opportunityId, { help, note })) }} className="rounded-[12px] border border-line bg-off p-4 sm:p-5">
        <fieldset className="mb-4 min-w-0 border-0 p-0">
          <legend data-focus tabIndex={-1} className="mb-2 p-0 text-[13px] font-semibold outline-none">What do you need help with?</legend>
          <div className="flex flex-wrap gap-2">
            {HELP.map((h) => (
              <label key={h} className={'chip !mb-0 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-crimson ' + (help.includes(h) ? 'chip-on' : '')}>
                <input type="checkbox" checked={help.includes(h)} onChange={() => setHelp(help.includes(h) ? help.filter((x) => x !== h) : [...help, h])} className="sr-only" />{h}
              </label>
            ))}
          </div>
        </fieldset>
        <label htmlFor={id}>Where are you stuck? <span className="font-normal text-[#596277]">(optional)</span></label>
        <textarea id={id} value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} rows={3} />
        {problem}
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn" disabled={pending}>{pending ? 'Sending...' : 'Ask for help'}</button>
          <button type="button" className="btn btn-ghost" disabled={pending} onClick={() => to('ask')}>Back</button>
        </div>
      </form>
    </div>
  )
  return (
    <div ref={box} role="group" aria-label={`How did it go with ${title}?`}>
      <p data-focus tabIndex={-1} className="mb-2.5 mt-0 text-[14.5px] font-semibold outline-none">How did it go?</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-ghost" disabled={pending} onClick={() => save('submitted', () => answerAction(opportunityId, 'submitted'))}>Submitted</button>
        {canHelp && <button type="button" className="btn btn-ghost" disabled={pending} onClick={() => to('stuck')}>Stuck (I need help)</button>}
        <button type="button" className="btn btn-ghost" disabled={pending} onClick={() => save('didnt_apply', () => answerAction(opportunityId, 'didnt_apply'))}>Didn&rsquo;t apply</button>
        {said && <button type="button" disabled={pending} onClick={() => to('said')} className="min-h-[44px] px-2 text-[14.5px] font-semibold text-[#596277] hover:text-navy">Keep my answer</button>}
      </div>
      {problem}
    </div>
  )
}
