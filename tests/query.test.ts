import { describe, expect, it } from 'vitest'
import { queryKey } from '@/lib/util'

// The server's reading of an address and the browser's must agree, or a page would think its list is out of date.
describe('the same filters give the same key on the server and in the browser', () => {
  it.each([
    [{ faculty: 'Arts and Social Sciences', level: '100' }, '?level=100&faculty=Arts+and+Social+Sciences'],
    [{ faculty: 'Arts and Social Sciences' }, '?faculty=Arts%20and%20Social%20Sciences'],
    [{ q: 'é & ñ=1', answer: 'none' }, '?q=%C3%A9%20%26%20%C3%B1%3D1&answer=none'],
    [{ level: ['100', '200'], q: '' }, '?level=100&q=&level=200'], [{}, ''], [{ gone: undefined }, ''],
  ])('%j and %s', (server, browser) => expect(queryKey(server)).toBe(queryKey(new URLSearchParams(browser))))
  it('different filters differ', () => expect(queryKey({ level: '100' })).not.toBe(queryKey({ level: '200' })))
})
