import { describe, expect, it } from 'vitest'
import { initials, messageLabel, whatsappTo } from '@/lib/people'

describe('the initials on an applicant card', () => {
  it.each([['Ada Obi', 'AO'], ['ada', 'A'], ['  Ada  Ngozi   Obi ', 'AO'], ['Élodie Ọbásanjọ́', 'ÉỌ'], ['(Dr) Ada', 'DA'], ['Ada 🎉', 'A'], ['🎉', '?'], ['', '?']])('%j gives %s', (name, want) => expect(initials(name)).toBe(want))
})

describe('the message button on an applicant card', () => {
  const a = { whatsapp: '2348031234567', name: 'Ada Obi', title: 'Grant A', clicked_at: '2026-12-26T09:00:00Z', stage: null, answer: null }
  // the button must never promise a different message from the one it opens
  it.each([
    [{}, 'Ask how it went', 'How did your application go'],
    [{ answer: 'submitted' as const }, 'Ask how it went', 'How did your application go'],
    [{ stage: 'Won' as const }, 'Ask how it went', 'How did your application go'],
    [{ stage: 'New' as const }, 'Message about help', 'about your request for help'],
    [{ stage: 'Helping' as const, answer: 'submitted' as const }, 'Message about help', 'about your request for help'],
    [{ answer: 'stuck' as const }, 'Message about help', 'about your request for help'],
    [{ clicked_at: null, stage: 'Submitted' as const }, 'Message about help', 'about your request for help'],
  ])('%j says "%s"', (extra, label, message) => {
    expect(messageLabel({ ...a, ...extra })).toBe(label)
    expect(decodeURIComponent(whatsappTo({ ...a, ...extra })!)).toContain(message)
  })
})
