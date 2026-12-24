'use client'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'

// Home page sections the public navbar links to, in page order.
export const SECTIONS = [
  { id: 'opportunities', label: 'Open now' },
  { id: 'deadlines', label: 'Deadlines' },
  { id: 'how', label: 'How it works' },
  { id: 'ready', label: 'Get ready' },
  { id: 'faq', label: 'FAQ' },
]
export type Section = (typeof SECTIONS)[number]

// On the home page a plain in-page link: the browser scrolls (smoothly unless reduced motion),
// honours each section's scroll-margin and keeps any ?q= in the address.
// Elsewhere, such as /o/[id], a Next link to /#id that lands on the section.
export function SectionLink({ id, home, className, onClick, children, ...rest }:
  { id: string; home: boolean; className?: string; onClick?: () => void; children: React.ReactNode } & React.AriaAttributes) {
  return home
    ? <a href={`#${id}`} className={className} onClick={onClick} {...rest}>{children}</a>
    : <Link href={`/#${id}`} className={className} onClick={onClick} {...rest}>{children}</Link>
}

// Which section is in view: the one that crosses a line 40% down the window. None in the hero or after the FAQ.
// After a click the marker goes straight to the chosen link and stays there until the scroll ends,
// rather than stepping through every section on the way.
export function useCurrentSection(ids: string[], on: boolean) {
  const [cur, setCur] = useState<string | null>(null)
  const locked = useRef(false)
  const timer = useRef(0)
  const pickRef = useRef(() => {})
  const key = ids.join('|')

  useEffect(() => {
    if (!on) { setCur(null); return }
    const pick = () => {
      if (locked.current) return
      const line = innerHeight * 0.4
      let c: string | null = null
      for (const id of key.split('|')) {
        const r = document.getElementById(id)?.getBoundingClientRect()
        // the 32px allowance bridges the gaps between panels, so the marker does not blink off
        if (r && r.top <= line && r.bottom + 32 > line) c = id
      }
      setCur(c)
    }
    pickRef.current = pick
    let raf = 0
    const ask = () => { raf ||= requestAnimationFrame(() => { raf = 0; pick() }) }
    addEventListener('scroll', ask, { passive: true })
    addEventListener('resize', ask)
    pick()
    return () => { removeEventListener('scroll', ask); removeEventListener('resize', ask); cancelAnimationFrame(raf) }
  }, [key, on])

  const jump = useCallback((id: string) => {
    setCur(id)
    locked.current = true
    clearTimeout(timer.current)
    const done = () => { clearTimeout(timer.current); removeEventListener('scrollend', done); locked.current = false; pickRef.current() }
    addEventListener('scrollend', done, { once: true })
    timer.current = window.setTimeout(done, 1500) // browsers without scrollend, or a click that needs no scroll
  }, [])

  useEffect(() => () => clearTimeout(timer.current), [])
  return [cur, jump] as const
}
