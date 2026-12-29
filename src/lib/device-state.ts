// What the "Turn on notifications" card shows. Pure rules: NotifyCard.tsx reads the browser and asks these.
import type { Kind } from './people'

export const whatYouGet = (kind: Kind | null) => `New opportunities${kind ? ` for ${kind}s` : ''}, and reminders about applications you opened.`

export type Browser = {
  ios: boolean // iPhone or iPad
  app: boolean // opened from the home screen
  push: boolean // the browser can receive messages at all
  permission: 'default' | 'granted' | 'denied' | null
  subscribed: boolean // the browser holds an address for messages
}
export type DeviceState = 'ask' | 'on' | 'blocked' | 'install' | 'old-ios' | 'none'

/** `on` is what the database says about this device and the person signed in. Both sides must agree before it counts as on. */
export function deviceState(b: Browser, on: boolean): DeviceState {
  if (!b.push || !b.permission) return b.ios ? (b.app ? 'old-ios' : 'install') : 'none'
  if (b.permission === 'denied') return 'blocked'
  return on && b.permission === 'granted' && b.subscribed ? 'on' : 'ask'
}

/** The cookie that remembers "Not now" on this device, and where it was tapped: 'browser' or 'app'. */
export const LATER_COOKIE = 'clbg_push_later'

/** An iPhone's home screen app can start with a copy of Safari's cookies, and it is the one place notifications work there. */
export const showCard = (later: string | null, app: boolean) => !later || (app && later === 'browser')
