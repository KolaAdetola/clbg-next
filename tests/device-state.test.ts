import { describe, expect, it } from 'vitest'
import { deviceState, showCard, type Browser } from '@/lib/device-state'

const chrome: Browser = { ios: false, app: false, push: true, permission: 'default', subscribed: false }
const iphone: Browser = { ios: true, app: false, push: false, permission: null, subscribed: false }

describe('what this device can do', () => {
  it.each<[string, Browser, boolean, string]>([
    ['a browser that has not been asked', chrome, false, 'ask'],
    ['a browser that said yes before, turned off since', { ...chrome, permission: 'granted' }, false, 'ask'],
    ['on, and the browser agrees', { ...chrome, permission: 'granted', subscribed: true }, true, 'on'],
    ['on for us, but the browser has lost its address', { ...chrome, permission: 'granted' }, true, 'ask'],
    ['on for us, but permission was reset', { ...chrome, subscribed: true }, true, 'ask'],
    ['an address left over from the last person here', { ...chrome, permission: 'granted', subscribed: true }, false, 'ask'],
    ['blocked', { ...chrome, permission: 'denied' }, false, 'blocked'],
    ['on for us, then blocked in settings', { ...chrome, permission: 'denied', subscribed: true }, true, 'blocked'],
    ['an iPhone in the browser', iphone, false, 'install'],
    ['an iPhone in the home screen app', { ...iphone, app: true, push: true, permission: 'default' }, false, 'ask'],
    ['an iPhone in the home screen app, too old', { ...iphone, app: true }, false, 'old-ios'],
    ['a browser with no notifications', { ...chrome, push: false, permission: null }, false, 'none'],
  ])('%s', (_, browser, on, state) => { expect(deviceState(browser, on)).toBe(state) })
})

describe('when Home shows the card', () => {
  it.each<[string, string | null, boolean, boolean]>([
    ['nobody said "Not now"', null, false, true],
    ['"Not now" in this browser', 'browser', false, false],
    ['"Not now" in this app', 'app', true, false],
    ['"Not now" in Safari, before the home screen app was opened', 'browser', true, true],
    ['"Not now" in the app, seen from the browser it shares cookies with', 'app', false, false],
  ])('%s', (_, said, app, shown) => { expect(showCard(said, app)).toBe(shown) })
})
