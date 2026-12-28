'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useLayoutEffect, useRef } from 'react'
import type { HeaderStudent } from './Header'
import Bell from './Bell'
import MobileMenu from './MobileMenu'
import { Logo } from './AdminTopBar'
import { SECTIONS, SectionLink, useCurrentSection, type Section } from './SectionLink'

// Public top bar: links to the home page sections, then "Browse opportunities" (the full board at /opportunities).
// Below lg the links and the button move into the menu. Signed-in admin pages render their own shell, so this bar steps aside there.
// `deadlines` is false when nothing is open: the home page then has no Deadlines section, so the link goes too.
export default function NavBar({ email, demo, deadlines, student }: { email: string | null; demo: boolean; deadlines: boolean; student: HeaderStudent | null }) {
  const p = usePathname()
  const home = p === '/'
  const sections = SECTIONS.filter((s) => s.id !== 'deadlines' || deadlines)
  const [current, jump] = useCurrentSection(sections.map((s) => s.id), home)
  const panel = !!email && (p === '/admin' || p.startsWith('/admin/')) && p !== '/admin/login'
  if (panel) return null
  // signed out: come back to this page after signing in. There are no accounts in demo mode.
  const signIn = student || demo ? null : `/account/sign-in${p.startsWith('/account') ? '' : `?next=${encodeURIComponent(p)}`}`
  const go = (id: string) => () => { if (home) jump(id) }

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white text-navy">
      <div className="wrap flex h-[68px] items-center gap-3">
        <Link href="/" className="flex min-h-[44px] shrink-0 items-center gap-3 rounded-lg text-navy focus-visible:outline-offset-4">
          <Logo />
          <span className="font-head text-[17px] font-extrabold leading-none tracking-[-.01em]">Collective Labs
            <small className="mt-1 block font-sans text-[11px] font-medium uppercase tracking-[.14em] text-muted">Opportunities</small></span>
        </Link>
        <NavLinks sections={sections} current={current} home={home} go={go} />
        <div className="ml-auto flex items-center gap-1 lg:gap-1.5">
          {student && <Link href="/account" aria-current={p === '/account' ? 'page' : undefined}
            className={'hidden min-h-[44px] items-center rounded-lg px-3 text-[14.5px] font-medium transition-colors hover:text-navy lg:flex ' + (p === '/account' ? 'text-navy' : 'text-muted')}>My applications</Link>}
          {signIn && <Link href={signIn} className="hidden min-h-[44px] items-center rounded-lg px-3 text-[14.5px] font-medium text-muted transition-colors hover:text-navy lg:flex">Sign in</Link>}
          {student && <Bell unread={student.unread} />}
          <Link href="/opportunities" aria-current={p === '/opportunities' ? 'page' : undefined} className="btn max-lg:hidden">Browse opportunities</Link>
          <div className="lg:hidden">
            <MobileMenu panel={false} email={email} demo={demo} sections={sections} current={current} home={home} onJump={(id) => go(id)()} student={!!student} signIn={signIn} />
          </div>
        </div>
      </div>
    </header>
  )
}

// Plain text links. The link for the section in view carries a 3px gold line on the bar's bottom edge, ending in a crimson dot.
// When the section changes the line slides from the old link to the new one (none under reduced motion).
function NavLinks({ sections, current, home, go }: { sections: Section[]; current: string | null; home: boolean; go: (id: string) => () => void }) {
  const labels = useRef<Record<string, HTMLSpanElement | null>>({})
  const lines = useRef<Record<string, HTMLSpanElement | null>>({})
  const prev = useRef<string | null>(null)
  const key = sections.map((s) => s.id).join('|')

  useLayoutEffect(() => {
    const from = prev.current
    prev.current = current
    if (!from || !current || from === current) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const a = labels.current[from]?.getBoundingClientRect()
    const b = labels.current[current]?.getBoundingClientRect()
    const line = lines.current[current]
    if (!a || !b || !line) return
    line.animate(
      [{ transform: `translateX(${a.left - b.left}px)`, width: `${a.width}px` }, { transform: 'translateX(0)', width: `${b.width}px` }],
      { duration: 250, easing: 'cubic-bezier(.22,1,.36,1)' },
    )
  }, [current, key])

  return (
    <nav aria-label="Sections" className="ml-6 hidden h-full items-stretch lg:flex xl:ml-10">
      {sections.map((s) => {
        const on = current === s.id
        return (
          <SectionLink key={s.id} id={s.id} home={home} onClick={go(s.id)} aria-current={on ? 'location' : undefined}
            className={'relative flex items-center px-3 text-[14.5px] font-medium transition-colors duration-150 focus-visible:rounded-lg focus-visible:outline-offset-[-10px] xl:px-3.5 ' + (on ? 'text-navy' : 'text-muted hover:text-navy')}>
            <span ref={(el) => { labels.current[s.id] = el }} className="whitespace-nowrap">{s.label}</span>
            {on && (
              <span ref={(el) => { lines.current[s.id] = el }} aria-hidden="true"
                className="absolute -bottom-px left-3 right-3 h-[3px] bg-gold xl:left-3.5 xl:right-3.5">
                <span className="absolute -right-1 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-crimson ring-2 ring-white" />
              </span>
            )}
          </SectionLink>
        )
      })}
    </nav>
  )
}
