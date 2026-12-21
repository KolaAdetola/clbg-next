'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const ICONS: Record<string, React.ReactNode> = {
  deadlines: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  list: <><path d="M9 6.5h11M9 12h11M9 17.5h11" /><path d="M4 6.5h.01M4 12h.01M4 17.5h.01" strokeWidth="2.6" /></>,
  import: <><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5" /><path d="M4.5 15.5v2.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-2.5" /></>,
}

// variant "side": desktop sidebar link. variant "tab": phone bottom tab bar item.
export default function SideLink({ href, exact, icon, variant = 'side', children }: { href: string; exact?: boolean; icon?: string; variant?: 'side' | 'tab'; children: React.ReactNode }) {
  const p = usePathname()
  const on = exact ? p === href : p.startsWith(href)
  if (variant === 'tab') return (
    <Link href={href} aria-current={on ? 'page' : undefined}
      className={'flex h-full flex-col items-center justify-center gap-1 text-[11.5px] font-semibold tracking-wide transition-colors active:opacity-70 ' + (on ? 'text-white' : 'text-[#AEB7CD]')}>
      <span className={'grid h-7 w-14 place-items-center rounded-full transition-colors duration-200 ' + (on ? 'bg-crimson' : '')}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon && ICONS[icon]}</svg>
      </span>
      {children}
    </Link>
  )
  return (
    <Link href={href} aria-current={on ? 'page' : undefined} className={'mb-[3px] block whitespace-nowrap rounded-[10px] px-3.5 py-2.5 text-sm font-medium transition ' + (on ? 'text-white shadow-[inset_2px_0_0_#C6A15B]' : 'text-[#c3cadb] hover:bg-white/[.07] hover:text-white')}
      style={on ? { background: 'linear-gradient(90deg,rgba(139,30,63,.9),rgba(139,30,63,.55))' } : undefined}>{children}</Link>
  )
}
