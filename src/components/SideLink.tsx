'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export default function SideLink({ href, exact, children }: { href: string; exact?: boolean; children: React.ReactNode }) {
  const p = usePathname()
  const on = exact ? p === href : p.startsWith(href)
  return (
    <Link href={href} className={'mb-[3px] block whitespace-nowrap rounded-[10px] px-3.5 py-2.5 text-sm font-medium transition ' + (on ? 'text-white shadow-[inset_2px_0_0_#C6A15B]' : 'text-[#c3cadb] hover:bg-white/[.07] hover:text-white')}
      style={on ? { background: 'linear-gradient(90deg,rgba(139,30,63,.9),rgba(139,30,63,.55))' } : undefined}>{children}</Link>
  )
}
