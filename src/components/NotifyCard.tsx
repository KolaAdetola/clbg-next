'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState, useTransition } from 'react'
import { turnOffAction, turnOnAction } from '@/app/account/actions'
import { attempt } from '@/lib/attempt'
import { LATER_COOKIE, deviceState, showCard, whatYouGet, type Browser, type DeviceState } from '@/lib/device-state'
import type { Kind } from '@/lib/people'
import { Err } from './AccountForms'
import Icon from './Icon'

type Props = {
  publicKey: string
  on: boolean // this device is on for this person, as far as the database knows
  kind: Kind | null
  place: 'step' | 'home' | 'account'
  next?: string // step: the page to go on to
  later?: string | null // home: where "Not now" was tapped, if it was
}

const isApp = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true
const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) // iPads say they are Macs

async function readBrowser(): Promise<Browser> {
  const b: Browser = { ios: isIos(), app: isApp(), push: false, permission: null, subscribed: false }
  if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) return b
  try {
    const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()
    return { ...b, push: true, permission: Notification.permission, subscribed: !!sub }
  } catch { return b } // some private windows refuse
}

/** Installs the service worker, only now that the person has said yes, and asks the browser for this device's address. */
async function getAddress(publicKey: string) {
  await navigator.serviceWorker.register('/sw.js')
  const { pushManager } = await navigator.serviceWorker.ready
  const applicationServerKey = Uint8Array.from(atob(publicKey.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
  const subscribe = () => pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })
  const sub = await subscribe().catch(async (e) => {
    const old = await pushManager.getSubscription() // one made with an older key stands in the way
    if (!old) throw e
    await old.unsubscribe()
    return subscribe()
  })
  const { endpoint, keys } = sub.toJSON()
  return { endpoint: endpoint!, keys: { p256dh: keys!.p256dh, auth: keys!.auth } }
}

const rememberLater = () => { document.cookie = `${LATER_COOKIE}=${isApp() ? 'app' : 'browser'}; path=/; max-age=31536000; samesite=lax${location.protocol === 'https:' ? '; secure' : ''}` }

// "Turn on notifications", in three places: after sign-up, on Home until it is on or put off, and always in Account.
// The browser's own question appears only after a tap on the button.
export default function NotifyCard({ publicKey, on, kind, place, next = '/account', later = null }: Props) {
  const [state, setState] = useState<DeviceState | null>(null) // null until the browser has been read
  const [mode, setMode] = useState<'hidden' | 'shown' | 'put off' | 'just on'>(on || later ? 'hidden' : 'shown')
  const [msg, setMsg] = useState('')
  const [closed, setClosed] = useState(false) // the browser's question was closed without an answer
  const [pending, start] = useTransition()
  const router = useRouter()

  const read = useCallback(async () => {
    const b = await readBrowser(), s = deviceState(b, on)
    setState(s)
    setMode((m) => (m === 'put off' || m === 'just on' ? m : s !== 'on' && s !== 'none' && showCard(later, b.app) ? 'shown' : 'hidden'))
    if (place === 'step' && (s === 'on' || s === 'none')) router.replace(next)
  }, [on, later, place, next, router])
  useEffect(() => {
    read()
    // back from the phone's settings, where it may have been allowed or blocked
    const back = () => { if (document.visibilityState === 'visible') read() }
    document.addEventListener('visibilitychange', back)
    return () => document.removeEventListener('visibilitychange', back)
  }, [read])

  const turnOn = () => {
    setMsg(''); setClosed(false)
    start(async () => {
      const answer = await Notification.requestPermission() // first, because phones only allow it straight after a tap
      if (answer === 'denied') { setState('blocked'); return }
      if (answer !== 'granted') { setClosed(true); return }
      let address
      try { address = await getAddress(publicKey) } catch { setMsg('This browser could not turn on notifications. Check your connection and try again.'); return }
      const r = await attempt(() => turnOnAction(address))
      if (!r.ok) { setMsg(r.error || 'Notifications are still off. Please try again.'); return }
      if (place === 'step') { router.replace(next); router.refresh(); return }
      setMode('just on'); setState('on')
    })
  }
  const turnOff = () => {
    setMsg('')
    start(async () => {
      const r = await attempt(turnOffAction)
      if (!r.ok) { setMsg(r.error || 'Notifications are still on. Please try again.'); return }
      rememberLater() // they have decided, so Home does not ask again
      setState('ask')
      await navigator.serviceWorker.getRegistration().then((reg) => reg?.pushManager.getSubscription()).then((s) => s?.unsubscribe()).catch(() => {})
    })
  }

  const note = 'm-0 max-w-[60ch] text-[14.5px] leading-relaxed text-[#596277]'
  const button = (
    <button type="button" className={place === 'step' ? 'btn btn-lg' : place === 'home' ? 'btn btn-ghost w-full sm:w-auto' : 'btn w-full sm:w-auto'} disabled={pending} onClick={turnOn}>
      <Icon name="bell" />{pending ? 'Turning on...' : 'Turn on notifications'}
    </button>
  )
  const help = state === 'install' ? <InstallSteps /> : state === 'blocked' ? <p className={note}>{howToAllow()}</p>
    : state === 'old-ios' ? <p className={note}>Notifications need iOS 16.4 or later. Update in Settings, General, Software Update, then come back here.</p> : null
  const say = state !== 'ask' ? '' : pending ? 'Choose Allow when your browser asks.' : closed ? 'Notifications are still off. Tap the button again and choose Allow when your browser asks.' : ''
  const status = <p role="status" className={say ? 'm-0 mt-2 text-[13px] text-[#596277]' : 'sr-only'}>{say}</p>

  if (place === 'step') {
    return (
      <div>
        {help ?? <div className={state ? '' : 'invisible'}>{button}{status}</div>}
        {msg && <Err msg={msg} />}
        {help
          ? <Link href={next} replace className="btn btn-lg mt-6">Continue</Link>
          : <Link href={next} replace onClick={rememberLater} className="mt-2 flex min-h-[44px] items-center justify-center text-[14.5px] font-semibold text-[#596277] hover:text-navy hover:underline">Not now</Link>}
        {!help && <p className="m-0 mt-2 text-center text-[13px] text-[#596277]">You can turn this on later in Account.</p>}
      </div>
    )
  }

  if (place === 'account') {
    return (
      <div>
        <h2 className="mb-1 font-sans text-[13px] font-semibold tracking-normal">Notifications on this device</h2>
        {state === 'none'
          ? <p className={note}>This browser cannot show notifications. To get them, open this site in Chrome, Edge, Firefox or Safari.</p>
          : <p className={note}>{state === 'on' ? <><span className="font-semibold text-navy">On.</span> {whatYouGet(kind)} They stop when you turn this off or sign out.</> : whatYouGet(kind)}</p>}
        {help ? <div className="mt-4 max-w-[480px]">{help}</div> : state !== 'none' && (
          <div className={'mt-4 ' + (state ? '' : 'invisible')}>
            {state === 'on' ? <button type="button" className="btn btn-ghost w-full sm:w-auto" disabled={pending} onClick={turnOff}>{pending ? 'Turning off...' : 'Turn off'}</button> : button}
            {status}
          </div>
        )}
        {msg && <Err msg={msg} />}
      </div>
    )
  }

  if (mode === 'hidden') return null
  if (mode === 'put off' || mode === 'just on') {
    return (
      <p role="status" className="card mb-5 flex flex-wrap items-center gap-x-1.5 px-5 py-2 text-[14.5px] text-[#596277] md:px-7">
        {mode === 'just on' ? <><span className="font-semibold text-navy">Notifications are on for this device.</span> You can turn them off in</> : 'You can turn notifications on later in'}
        <Link href="/account/settings" className="inline-flex min-h-[44px] items-center font-semibold text-crimson hover:underline">Account</Link>
      </p>
    )
  }
  return (
    <section aria-labelledby="notify" className="card mb-5 p-5 md:px-7 md:py-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h2 id="notify" className="text-[20px] font-extrabold">Get told when it matters</h2>
          <p className={note + ' mt-1'}>{whatYouGet(kind)}</p>
        </div>
        {!help && <div className={'flex w-full flex-col gap-1 sm:w-auto sm:flex-row sm:items-center sm:gap-2 ' + (state ? '' : 'invisible')}>{button}<NotNow onClick={() => { rememberLater(); setMode('put off') }} /></div>}
      </div>
      {help && <div className="mt-4 max-w-[480px]">{help}<div className="-ml-4 mt-2"><NotNow onClick={() => { rememberLater(); setMode('put off') }} /></div></div>}
      {status}
      {msg && <Err msg={msg} />}
    </section>
  )
}

const NotNow = ({ onClick }: { onClick: () => void }) => <button type="button" onClick={onClick} className="min-h-[44px] rounded-[10px] px-4 text-sm font-semibold text-[#596277] hover:bg-off hover:text-navy">Not now</button>

function howToAllow() {
  if (isIos()) return 'Notifications are blocked. To allow them, open your Settings, then Notifications, then Collective Labs, and turn on Allow Notifications.'
  if (isApp()) return 'Notifications are blocked. To allow them, open the settings for this app on your device, then Notifications, and choose Allow.'
  return 'Notifications are blocked for this site. To allow them, tap the icon beside the web address, open the site settings or permissions, set Notifications to Allow, then reload this page.'
}

// iPhones and iPads only send notifications to sites that were added to the home screen.
function InstallSteps() {
  const row = 'flex items-center gap-3.5 border-t border-line py-3', n = 'tnum w-3 shrink-0 font-head text-[15px] font-bold text-crimson', text = 'min-w-0 flex-1 text-[14.5px] leading-snug'
  return (
    <div>
      <p className="m-0 mb-3 text-[14.5px] text-[#596277]">On {/iPhone|iPod/.test(navigator.userAgent) ? 'iPhone' : 'iPad'}, add this site to your home screen first.</p>
      <ol role="list" className="m-0 list-none border-b border-line p-0">
        <li className={row}><span aria-hidden="true" className={n}>1</span><span className={text}>Tap <b className="font-semibold">Share</b>. If you cannot see it, tap the three dots first.</span><Icon name="share" size={24} /></li>
        <li className={row}><span aria-hidden="true" className={n}>2</span><span className={text}>Tap <b className="font-semibold">Add to Home Screen</b>, then Add.</span><Icon name="addbox" size={24} /></li>
        <li className={row}><span aria-hidden="true" className={n}>3</span><span className={text}>Open <b className="font-semibold">Collective Labs</b> from your home screen. Sign in if it asks, then turn on notifications there.</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt="" width={24} height={24} className="h-6 w-6 shrink-0 rounded-[5px] border border-line" /></li>
      </ol>
    </div>
  )
}
