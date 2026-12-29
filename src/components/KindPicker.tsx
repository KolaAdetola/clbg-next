'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { setKindAction } from '@/app/account/actions'
import { attempt } from '@/lib/attempt'
import { KINDS, type Kind } from '@/lib/people'

const ABOUT: Record<Kind, string> = { startup: 'I have an idea, a team or a company.', developer: 'I build software and want a role, a team or an event.' }

// Startup or developer: two large radio options. The whole box is the touch target.
export default function KindPicker({ value, onChange, legend, disabled }: { value: Kind | null; onChange: (k: Kind) => void; legend: React.ReactNode; disabled?: boolean }) {
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0" disabled={disabled}>
      <legend className="mb-2 p-0 text-[13px] font-semibold">{legend}</legend>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {KINDS.map(([k, label]) => (
          <label key={k} className="!mb-0 flex cursor-pointer items-start gap-3 rounded-[10px] border border-line bg-white p-4 transition-colors hover:border-[#c5cbd8] has-[:checked]:border-crimson has-[:checked]:bg-tint">
            <input type="radio" name="kind" value={k} required checked={value === k} onChange={() => onChange(k)} className="mt-0.5 !h-5 !w-5 shrink-0 !p-0 accent-crimson" />
            <span><span className="block text-[15px] font-semibold leading-6">{label}</span><span className="block text-[13.5px] font-normal leading-snug text-[#596277]">{ABOUT[k]}</span></span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

// On the account page: saves as soon as another option is chosen.
export function KindSetting({ kind }: { kind: Kind | null }) {
  const [value, setValue] = useState(kind)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [pending, start] = useTransition()
  const router = useRouter()
  const choose = (k: Kind) => {
    const before = value
    setValue(k); setMsg(null)
    start(async () => {
      const r = await attempt(() => setKindAction(k))
      if (r.ok) { setMsg({ ok: true, text: 'Saved.' }); router.refresh() } else { setValue(before); setMsg({ ok: false, text: r.error || 'That did not save. Please try again.' }) }
    })
  }
  return (
    <div className="max-w-[560px]">
      <KindPicker value={value} onChange={choose} disabled={pending} legend="You are a" />
      <p role="status" className={'mt-2 min-h-[20px] text-[13px] ' + (msg && !msg.ok ? 'text-[#991B1B]' : 'text-[#596277]')}>{pending ? 'Saving...' : msg?.text || 'This decides which opportunities you see first.'}</p>
    </div>
  )
}
