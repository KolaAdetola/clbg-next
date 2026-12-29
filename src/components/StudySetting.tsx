'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { setStudiesAction } from '@/app/account/actions'
import { attempt } from '@/lib/attempt'
import { studyForm, type Studies } from '@/lib/studies'
import StudyFields from './StudyFields'

// On the account page. The three answers belong together, so they are saved with a button.
export default function StudySetting({ studies }: { studies: Studies }) {
  const [v, setV] = useState(() => studyForm(studies))
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [pending, start] = useTransition()
  const router = useRouter()
  const save = () => {
    setMsg(null)
    start(async () => {
      const r = await attempt(() => setStudiesAction(v))
      setMsg(r.ok ? { ok: true, text: 'Saved.' } : { ok: false, text: r.error || 'That did not save. Please try again.' })
      if (r.ok) router.refresh()
    })
  }
  return (
    <form className="max-w-[560px]" onSubmit={(e) => { e.preventDefault(); save() }}>
      <StudyFields idPrefix="ac" value={v} onChange={(n) => { setV(n); setMsg(null) }} disabled={pending} />
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button className="btn btn-ghost" disabled={pending}>{pending ? 'Saving...' : 'Save studies'}</button>
        <p role="status" className={'m-0 text-[13px] ' + (msg && !msg.ok ? 'text-[#991B1B]' : 'text-[#596277]')}>{msg?.text}</p>
      </div>
    </form>
  )
}
