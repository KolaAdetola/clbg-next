'use client'
import { useEffect, useState } from 'react'

// Counts down (or up) to the real figure once, on arrival. The server renders the final value.
export default function CountUp({ to, from = 0 }: { to: number; from?: number }) {
  const [n, setN] = useState(to)
  useEffect(() => {
    if (from === to || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(to); return }
    let raf = 0, start: number | undefined
    const tick = (t: number) => {
      start ??= t
      const k = Math.min(1, (t - start) / 900)
      setN(Math.round(from + (to - from) * (1 - (1 - k) ** 4)))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [to, from])
  return <>{n}</>
}
