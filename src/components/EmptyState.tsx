const ICONS: Record<string, React.ReactNode> = {
  search: <><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></>,
  calendar: <><rect x="4" y="5.5" width="16" height="14.5" rx="2.5" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" /></>,
  inbox: <><path d="M4 13.5 6.5 5.5h11l2.5 8v5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-5Z" /><path d="M4 13.5h4.5l1.5 2.5h4l1.5-2.5H20" /></>,
}

// Quiet, centred empty state used by the board, admin lists and the 404 page.
export default function EmptyState({ title, children, actions, icon = 'search' }: { title: string; children?: React.ReactNode; actions?: React.ReactNode; icon?: keyof typeof ICONS }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#D3D8E3] bg-white/70 px-6 py-14 text-center">
      <span className="mb-4 grid h-12 w-12 place-items-center rounded-full bg-white text-crimson shadow-soft ring-1 ring-line">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[icon]}</svg>
      </span>
      <h2 className="text-lg font-bold">{title}</h2>
      {children && <p className="mt-1.5 max-w-[42ch] text-sm text-muted">{children}</p>}
      {actions && <div className="mt-6 flex w-full flex-col justify-center gap-2 sm:w-auto sm:flex-row">{actions}</div>}
    </div>
  )
}
