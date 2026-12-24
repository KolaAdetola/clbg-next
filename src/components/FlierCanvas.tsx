'use client'
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import { drawFlier } from '@/lib/flier'

// Draws off screen first, so a slow earlier draw can never overwrite a newer one.
const FlierCanvas = forwardRef<HTMLCanvasElement, { o: any; size?: string; mode?: string; theme?: any; className?: string }>(
  function FlierCanvas({ o, size = 'portrait', mode = 'new', theme = 'navy', className }, out) {
    const ref = useRef<HTMLCanvasElement>(null)
    useImperativeHandle(out, () => ref.current!)
    const key = JSON.stringify(o)
    useEffect(() => {
      let stale = false
      const work = document.createElement('canvas')
      drawFlier(work, JSON.parse(key), size, mode, theme).then(() => {
        const c = ref.current
        if (stale || !c) return
        c.width = work.width; c.height = work.height
        c.getContext('2d')!.drawImage(work, 0, 0)
      })
      return () => { stale = true }
    }, [key, size, mode, theme])
    return <canvas ref={ref} role="img" aria-label="Flier preview" className={className} />
  })
export default FlierCanvas
