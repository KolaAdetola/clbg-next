'use client'
import { APPLICANT_TYPES, HELP } from '@/lib/people'

export type RequestValue = { applicant_type: string; team_name: string; idea: string; help: string[] }
export const emptyRequest: RequestValue = { applicant_type: 'student', team_name: '', idea: '', help: [] }

// The questions a help request asks, shared by the student form and the admin "Add a person" form.
export default function RequestFields({ v, set, idPrefix = 'rq' }: { v: RequestValue; set: (v: RequestValue) => void; idPrefix?: string }) {
  const toggle = (h: string) => set({ ...v, help: v.help.includes(h) ? v.help.filter((x) => x !== h) : [...v.help, h] })
  return (
    <>
      <fieldset className="mb-5 border-0 p-0">
        <legend className="mb-2 text-[13px] font-semibold">Applying as</legend>
        <div className="flex flex-wrap gap-2">
          {APPLICANT_TYPES.map(([k, label]) => (
            <label key={k} className={'chip !mb-0 gap-2 font-medium has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-crimson ' + (v.applicant_type === k ? 'chip-on' : '')}>
              <input type="radio" name={`${idPrefix}-type`} value={k} checked={v.applicant_type === k} onChange={() => set({ ...v, applicant_type: k })} className="sr-only" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mb-5"><label htmlFor={`${idPrefix}-team`}>Team or startup name <span className="font-normal text-muted">(optional)</span></label>
        <input id={`${idPrefix}-team`} value={v.team_name} onChange={(e) => set({ ...v, team_name: e.target.value })} maxLength={120} autoCapitalize="words" /></div>
      <div className="mb-5"><label htmlFor={`${idPrefix}-idea`}>Your idea</label>
        <textarea id={`${idPrefix}-idea`} value={v.idea} onChange={(e) => set({ ...v, idea: e.target.value })} maxLength={2000} rows={4} className="!min-h-[120px]"
          placeholder="What problem are you solving, and for whom?" aria-describedby={`${idPrefix}-idea-hint`} />
        <p id={`${idPrefix}-idea-hint`} className="mt-1.5 text-[13px] text-muted">A sentence or two is enough.</p></div>
      <fieldset className="mb-5 border-0 p-0">
        <legend className="mb-2 text-[13px] font-semibold">What do you need help with?</legend>
        <div className="flex flex-wrap gap-2">
          {HELP.map((h) => (
            <label key={h} className={'chip !mb-0 gap-2 font-medium has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-crimson ' + (v.help.includes(h) ? 'chip-on' : '')}>
              <input type="checkbox" checked={v.help.includes(h)} onChange={() => toggle(h)} className="sr-only" />
              {h}
            </label>
          ))}
        </div>
      </fieldset>
    </>
  )
}
