import Link from 'next/link'

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-line bg-white">
      <div className="wrap flex flex-col gap-6 py-9 md:flex-row md:items-start md:justify-between">
        <div className="max-w-[40ch]">
          <div className="flex items-center gap-2.5">
            <span className="h-4 w-[3px] rounded-full bg-crimson" aria-hidden="true" />
            <b className="font-head text-[15px] font-extrabold tracking-[.06em] text-navy">CLBG</b>
            <span className="text-[13px] text-muted">Collective Labs Builders Group</span>
          </div>
          <p className="mt-2.5 text-[13px] leading-relaxed text-muted">Competitions, grants and programmes for student startups at Nile University of Nigeria.</p>
        </div>
        <nav aria-label="Footer" className="-ml-3 flex flex-wrap text-[13.5px] font-medium md:ml-0 md:-mr-3">
          <Link href="/" className="inline-flex min-h-[44px] items-center rounded-lg px-3 text-navy transition-colors hover:text-crimson">Opportunities</Link>
          <Link href="/admin" className="inline-flex min-h-[44px] items-center rounded-lg px-3 text-navy transition-colors hover:text-crimson">Exec sign in</Link>
        </nav>
      </div>
      <div className="border-t border-line">
        <div className="wrap flex flex-col gap-1 py-4 text-xs text-muted sm:flex-row sm:justify-between">
          <span>&copy; {new Date().getFullYear()} Collective Labs Builders Group</span>
          <span>Nile University of Nigeria</span>
        </div>
      </div>
    </footer>
  )
}
