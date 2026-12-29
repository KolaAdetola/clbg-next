'use client'
import { useState } from 'react'
import { welcomeAction } from '@/app/account/actions'
import { CONSENT_TEXT, type Kind } from '@/lib/people'
import { studyForm, type Studies } from '@/lib/studies'
import KindPicker from './KindPicker'
import StudyFields from './StudyFields'
import { ConsentBox, Err, useSubmit } from './AccountForms'

// The questions after sign-up, once. Accounts from before apply tracking also agree to it here.
export default function WelcomeForm({ next, kind, studies, askConsent }: { next: string; kind: Kind | null; studies: Studies; askConsent: boolean }) {
  const [value, setValue] = useState<Kind | null>(kind)
  const [study, setStudy] = useState(() => studyForm(studies))
  const [consent, setConsent] = useState(false)
  const { err, pending, run } = useSubmit()
  return (
    <form onSubmit={(e) => { e.preventDefault(); run(() => welcomeAction({ kind: value as Kind, studies: study, consent, next })) }}>
      <KindPicker value={value} onChange={setValue} legend="Are you a startup or a developer?" />
      <div className="mt-6"><StudyFields idPrefix="wl" value={study} onChange={setStudy} /></div>
      <div className="mt-6">
        {askConsent && <ConsentBox id="wl-consent" checked={consent} onChange={setConsent} text={CONSENT_TEXT} />}
        <Err msg={err} />
        <button className="btn btn-lg" disabled={pending}>{pending ? 'Saving...' : 'Continue'}</button>
      </div>
    </form>
  )
}
