import { describe, expect, it } from 'vitest'
import { flierLink, whatsappCaption } from '@/lib/util'
import { inDays } from './support/helpers'

const o = { id: '11111111-2222-4333-8444-555555555555', title: 'Open Grant', type: 'Grant', organiser: 'Partner', offer: 'N1', description: 'About', deadline: inDays(5), external_url: 'https://forms.gle/open1' }
const page = 'https://site.test/o/11111111-2222-4333-8444-555555555555'

describe('what execs share', () => {
  it.each(['new', 'reminder'])('the WhatsApp message (%s) links to the listing page, never the outside form', (mode) => {
    const text = whatsappCaption(o, mode)
    expect(text).toContain(`*Apply here:* ${page}\n`)
    expect(text).not.toContain('forms.gle')
  })
  it('the flier and its QR code link to the listing page', () => expect(flierLink(o)).toBe(page))
  it('a flier preview has no link before the listing is saved', () => expect(flierLink({ ...o, id: undefined })).toBeNull())
})
