// 92px cover strip at the top of each opportunity card: a per-type gradient, faint rings,
// a glass icon tile with a gold line icon, the type name, and (as children) the deadline pill.
const ICON: Record<string, React.ReactNode> = {
  trophy: <><path d="M8 4.5h8v5a4 4 0 0 1-8 0v-5Z" /><path d="M8 6.5H5.5a2.5 2.5 0 0 0 2.6 3.4M16 6.5h2.5a2.5 2.5 0 0 1-2.6 3.4" /><path d="M12 13.5v3M8.5 19.5h7M10 16.5h4l.5 3h-5l.5-3Z" /></>,
  dollar: <><path d="M12 3.5v17" /><path d="M16.5 7.5c-.6-1.5-2.3-2.5-4.5-2.5-2.6 0-4.3 1.3-4.3 3.2 0 4.3 9 2.4 9 7 0 2-1.9 3.3-4.7 3.3-2.3 0-4.1-1-4.8-2.8" /></>,
  trending: <><path d="M3.5 17l6-6 4 4 7-7.5" /><path d="M15 7.5h5.5V13" /></>,
  briefcase: <><rect x="3.5" y="7.5" width="17" height="12" rx="2.5" /><path d="M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5M3.5 12.5h17" /></>,
  calendar: <><rect x="4" y="5.5" width="16" height="14.5" rx="2.5" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" /></>,
  star: <path d="M12 4l2.4 5 5.4.7-4 3.8 1 5.4L12 16.3 7.2 18.9l1-5.4-4-3.8 5.4-.7L12 4Z" />,
}

const STYLE: Record<string, { from: string; to: string; icon: string }> = {
  Competition: { from: '#8B1E3F', to: '#0B132B', icon: 'trophy' },
  Grant: { from: '#7A5A1C', to: '#0B132B', icon: 'dollar' },
  Funding: { from: '#7A5A1C', to: '#0B132B', icon: 'dollar' },
  Accelerator: { from: '#1F3A7A', to: '#0B132B', icon: 'trending' },
  Incubator: { from: '#1F3A7A', to: '#0B132B', icon: 'trending' },
  Internship: { from: '#681B2D', to: '#0B132B', icon: 'briefcase' },
  Event: { from: '#8A5A2B', to: '#0B132B', icon: 'calendar' },
  Other: { from: '#1A2547', to: '#0B132B', icon: 'star' },
}

export default function TypeCover({ type, children }: { type: string; children?: React.ReactNode }) {
  const s = STYLE[type] || STYLE.Other
  return (
    <div className="relative isolate flex h-[92px] items-center gap-3 overflow-hidden px-5 sm:px-6" style={{ background: `linear-gradient(110deg, ${s.from} 0%, ${s.to} 100%)` }}>
      <svg aria-hidden="true" className="absolute -right-10 top-1/2 -z-10 h-[220px] w-[220px] -translate-y-1/2" viewBox="0 0 220 220" fill="none" stroke="#fff" strokeOpacity=".12">
        {[34, 58, 82, 106].map((r) => <circle key={r} cx="110" cy="110" r={r} />)}
      </svg>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/10 text-[#E6C98C] shadow-[inset_0_1px_0_rgba(255,255,255,.12)] backdrop-blur-sm">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICON[s.icon]}</svg>
      </span>
      <span className="min-w-0 flex-1 truncate text-[11.5px] font-bold uppercase tracking-[.18em] text-white">{type}</span>
      {children && <span className="shrink-0">{children}</span>}
    </div>
  )
}
