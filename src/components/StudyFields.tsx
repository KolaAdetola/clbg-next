'use client'
import { FACULTIES, LEVELS, OTHER, isFaculty, levelName, withFaculty, type StudyForm } from '@/lib/studies'

// Level, faculty and department, or "I'm not a Nile student", which hides all three. Used after sign-up and on the account page.
export default function StudyFields({ value: v, onChange, idPrefix, disabled }: { value: StudyForm; onChange: (v: StudyForm) => void; idPrefix: string; disabled?: boolean }) {
  const id = (k: string) => `${idPrefix}-${k}`
  const departments = isFaculty(v.faculty) ? FACULTIES[v.faculty] : null
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0" disabled={disabled} aria-describedby={id('stored')}>
      <legend className="p-0 text-[13px] font-semibold">Your studies at Nile University</legend>
      <p id={id('stored')} className="m-0 mb-2.5 mt-0.5 text-[13px] text-[#596277]">We store these, and Collective Labs staff can see them.</p>
      {/* first, so ticking it closes the fields below and nothing under the finger moves */}
      <label className="!mb-0 flex min-h-[44px] cursor-pointer items-center gap-3 rounded-[10px] border border-line bg-white px-4 py-3 text-[14.5px] !font-normal leading-snug transition-colors hover:border-[#c5cbd8] has-[:checked]:border-crimson has-[:checked]:bg-tint">
        <input type="checkbox" checked={v.notNile} onChange={(e) => onChange({ ...v, notNile: e.target.checked })} className="!h-5 !min-h-0 !w-5 shrink-0 !p-0 accent-crimson" />
        I&rsquo;m not a Nile student
      </label>
      {!v.notNile && (
        <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div><label htmlFor={id('level')}>Level</label>
            <select id={id('level')} required value={v.level} onChange={(e) => onChange({ ...v, level: e.target.value })}>
              <option value="">Choose</option>
              {LEVELS.map((l) => <option key={l} value={l}>{levelName(l)}</option>)}
            </select></div>
          <div><label htmlFor={id('faculty')}>Faculty</label>
            <select id={id('faculty')} required value={v.faculty} onChange={(e) => onChange(withFaculty(v, e.target.value))}>
              <option value="">Choose</option>
              {Object.keys(FACULTIES).map((f) => <option key={f}>{f}</option>)}
            </select></div>
          <div className="sm:col-span-2"><label htmlFor={id('department')}>Department</label>
            <select id={id('department')} required disabled={!departments} value={v.department} onChange={(e) => onChange({ ...v, department: e.target.value })} className="disabled:bg-off disabled:text-muted">
              <option value="">{departments ? 'Choose' : 'Choose your faculty first'}</option>
              {departments?.map((d) => <option key={d}>{d}</option>)}
              {departments && <option>{OTHER}</option>}
            </select></div>
          {v.department === OTHER && (
            <div className="sm:col-span-2"><label htmlFor={id('other')}>Your department</label>
              <input id={id('other')} required maxLength={100} value={v.other} onChange={(e) => onChange({ ...v, other: e.target.value })} autoComplete="off" autoCapitalize="words" enterKeyHint="done" /></div>
          )}
        </div>
      )}
    </fieldset>
  )
}
