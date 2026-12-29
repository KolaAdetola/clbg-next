'use client'
import { studentSignOutAction, turnOnAction } from '@/app/account/actions'
import { attempt } from './attempt'

// What this browser itself does for phone notifications. The site keeps its own list of devices (push.ts), but that needs
// a cookie and the database. Signing out also makes the browser give up its address, which needs neither.

export const isApp = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true
export const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) // iPads say they are Macs
/** Opened from an iPhone's or iPad's home screen. A new tab there may not share the app's sign-in. */
export const isIphoneApp = () => isIos() && isApp()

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

/** Makes the browser give up its address, so nothing sent to it is shown here. Never fails, and never takes over 2 seconds. */
export async function dropAddress(): Promise<void> {
  const drop = async () => { await (await (await navigator.serviceWorker?.getRegistration())?.pushManager.getSubscription())?.unsubscribe() }
  await Promise.race([drop().catch(() => {}), new Promise((r) => setTimeout(r, 2000))])
}

export async function turnOnHere(publicKey: string): Promise<{ ok: boolean; error?: string }> {
  let address
  try { address = await getAddress(publicKey) } catch { return { ok: false, error: 'This browser could not turn on notifications. Check your connection and try again.' } }
  const r = await attempt(() => turnOnAction(address))
  if (!r.ok) await dropAddress() // the site may have saved it even though its answer was lost
  return r
}

/** Every student sign-out button uses this. */
export async function signOutHere(): Promise<void> { await Promise.all([dropAddress(), studentSignOutAction()]) }
