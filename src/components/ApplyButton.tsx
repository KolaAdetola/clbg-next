'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { isIphoneApp } from '@/lib/this-device'

/*
 * Signed in, Apply is a small form that posts to /o/[id]/apply and opens in a new tab: phones block tabs opened
 * from script, but not this. In an iPhone's home screen app it opens in place, because a new tab there may not be
 * signed in. `to` replaces it with a plain link: sign up first, or straight out in demo mode.
 */
export default function ApplyButton({ id, to, className = 'btn btn-lg', children }: { id: string; to?: string | null; className?: string; children: React.ReactNode }) {
  const router = useRouter()
  const opened = useRef(false)
  const [target, setTarget] = useState('_blank')
  useEffect(() => { if (isIphoneApp()) setTarget('_self') }, [])
  // back from the organiser's page: show that the application was opened
  useEffect(() => {
    const back = () => { if (opened.current && document.visibilityState === 'visible') { opened.current = false; router.refresh() } }
    document.addEventListener('visibilitychange', back)
    window.addEventListener('focus', back)
    return () => { document.removeEventListener('visibilitychange', back); window.removeEventListener('focus', back) }
  }, [router])

  if (to?.startsWith('/')) return <Link href={to} className={className}>{children}</Link>
  if (to) return <a href={to} target="_blank" rel="noreferrer" className={className}>{children}</a>
  return (
    <form method="post" action={`/o/${id}/apply`} target={target} rel="noreferrer" onSubmit={() => { opened.current = true }} className="contents">
      <button className={className}>{children}</button>
    </form>
  )
}
