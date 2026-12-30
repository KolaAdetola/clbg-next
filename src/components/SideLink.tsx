'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSidebarCollapsed } from './AdminFrame'

const ICONS: Record<string, React.ReactNode> = {
  deadlines: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  list: <><path d="M9 6.5h11M9 12h11M9 17.5h11" /><path d="M4 6.5h.01M4 12h.01M4 17.5h.01" strokeWidth="2.6" /></>,
  people: <><circle cx="9" cy="8.5" r="3.2" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0" /><path d="M15.5 5.6a3 3 0 0 1 0 5.8M17.5 14.2A5.5 5.5 0 0 1 20.5 19" /></>,
  home: <path d="M3.5 10.5 12 4l8.5 6.5M6 9v10h12V9" />,
  user: <><circle cx="12" cy="8" r="3.7" /><path d="M4.8 20a7.2 7.2 0 0 1 14.4 0" /></>,
  key: <><circle cx="8" cy="15.5" r="4" /><path d="M11 12.5 19.5 4M16 7.5l3 3" /></>,
  import: <><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5" /><path d="M4.5 15.5v2.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-2.5" /></>,
}
const Glyph = ({ icon }: { icon: string }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">{ICONS[icon]}</svg>
)

// variant "side": desktop sidebar item (active: white, navy text, 3px crimson bar on the left); icon only when the sidebar is collapsed.
// variant "tab": phone bottom tab bar item.
// `also` is a second address the item stands for, e.g. a listing's page under Opportunities.
export default function SideLink({ href, exact, also, icon, variant = 'tab', children }: { href: string; exact?: boolean; also?: string; icon: string; variant?: 'side' | 'tab'; children: React.ReactNode }) {
  const p = usePathname()
  const on = (exact ? p === href : p.startsWith(href)) || (!!also && p.startsWith(also))
  const collapsed = useSidebarCollapsed()
  if (variant === 'side') return (
    <Link href={href} aria-current={on ? 'page' : undefined}
      className={'group/item relative flex min-h-[44px] items-center gap-3 border-l-[3px] text-[14.5px] transition-colors duration-150 focus-visible:outline-offset-0 ' +
        (collapsed ? 'justify-center rounded-[10px] ' : 'rounded-r-[10px] pl-3 pr-3 ') +
        (on ? 'border-crimson bg-white font-semibold text-navy' : 'border-transparent font-medium text-[#596277] hover:bg-white/60 hover:text-navy')}>
      <Glyph icon={icon} />
      <span className={collapsed ? 'sr-only' : 'whitespace-nowrap'}>{children}</span>
      {/* collapsed rail: the name appears beside the icon on hover or keyboard focus */}
      {collapsed && (
        <span aria-hidden="true" className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 hidden -translate-y-1/2 whitespace-nowrap rounded-lg border border-line bg-white px-2.5 py-1.5 text-[13px] font-semibold text-navy shadow-lift group-hover/item:block group-focus-visible/item:block">{children}</span>
      )}
    </Link>
  )
  return (
    <Link href={href} aria-current={on ? 'page' : undefined}
      className={'flex h-full flex-col items-center justify-center gap-1 text-[11.5px] font-semibold tracking-wide transition-colors active:opacity-70 ' + (on ? 'text-crimson' : 'text-muted')}>
      <span className={'grid h-7 w-14 place-items-center rounded-full transition-colors duration-200 ' + (on ? 'bg-tint' : '')}><Glyph icon={icon} /></span>
      {children}
    </Link>
  )
}
