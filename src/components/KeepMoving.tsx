'use client'
import { useEffect, useState } from 'react'
import { useLinkStatus } from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { queryKey } from '@/lib/util'

/*
 * For a page whose content depends on what comes after "?" in its address, such as a filtered list. Next.js 15.5 has two
 * faults when only that part changes. React can miss the signal that the new content is ready, and shows the old content
 * until something else on the page changes. And after two quick changes, the address can be the second one while the
 * content is still for the first. Try removing this file after an upgrade.
 */

/** Against the first fault: while new content is due, change something, which makes React look again. For 15 seconds at most. */
export function useKeepMoving(due: boolean) {
  const [, look] = useState(0)
  useEffect(() => {
    if (!due) return
    const every = setInterval(() => look((n) => n + 1), 120), stop = setTimeout(() => clearInterval(every), 15000)
    return () => { clearInterval(every); clearTimeout(stop) }
  }, [due])
}

/** Inside a Link to the same page: until the address changes. */
export function LinkMoving() {
  useKeepMoving(useLinkStatus().pending)
  return null
}

/** On the page: `shown` is the queryKey its content was made for. While that is not the address in the browser, get it again. */
export function PageMoving({ shown }: { shown: string }) {
  const router = useRouter()
  const wrong = queryKey(useSearchParams()) !== shown
  useKeepMoving(wrong)
  useEffect(() => {
    if (!wrong) return
    const first = setTimeout(() => router.refresh(), 500), again = setInterval(() => router.refresh(), 4000), stop = setTimeout(() => clearInterval(again), 15000)
    return () => { clearTimeout(first); clearInterval(again); clearTimeout(stop) }
  }, [wrong, router])
  return null
}
