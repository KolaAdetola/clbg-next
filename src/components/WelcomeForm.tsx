'use client'
import { useState } from 'react'
import { welcomeAction } from '@/app/account/actions'
import { CONSENT_TEXT, type Kind } from '@/lib/people'
import KindPicker from './KindPicker'
import { ConsentBox, Err, useSubmit } from './AccountForms'

// The one question after sign-up. Accounts from before apply tracking also agree to it here.
export default function WelcomeForm({ next, kind, askConsent }: { next: string; kind: Kind | null; askConsent: boolean }) {
  const [value, setValue] = useState<Kind | null>(kind)
  const [consent, setConsent] = useState(false)
  const { err, pending, run } = useSubmit()
  return (
    <form onSubmit={(e) => { e.preventDefault(); run(() => welcomeAction({ kind: value as Kind, consent, next })) }}>
      <KindPicker value={value} onChange={setValue} legend="Choose the one that fits you best" />
      <div className="mt-5">
        {askConsent && <ConsentBox id="wl-consent" checked={consent} onChange={setConsent} text={CONSENT_TEXT} />}
        <Err msg={err} />
        <button className="btn btn-lg" disabled={pending}>{pending ? 'Saving...' : 'Continue'}</button>
      </div>
    </form>
  )
}
