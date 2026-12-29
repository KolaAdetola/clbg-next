'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

// Shown above the bar to signed-in people who have not answered the questions after sign-up yet, on pages that do not ask first.
export default function WelcomeStrip() {
  const p = usePathname()
  if (/^\/account\/(welcome|sign-in|sign-up|reset|deleted)(\/|$)/.test(p)) return null // the pages around signing in
  return (
    <Link href={`/account/welcome?next=${encodeURIComponent(p)}`} className="flex min-h-[44px] items-center justify-center border-b border-crimson/15 bg-tint px-4 py-2 text-center text-[13px] font-semibold leading-snug text-crimson transition-colors hover:bg-[#F3E2E8]">
      <span>Your account is missing a few details. <span className="whitespace-nowrap underline underline-offset-2">Add them now</span></span>
    </Link>
  )
}
