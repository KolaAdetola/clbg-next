import Link from 'next/link'

export default function NotFound() {
  return (
    <main>
      <section className="wrap pt-4 md:pt-6">
        <div className="card animate-rise px-5 py-20 text-center md:py-28"><div className="mx-auto max-w-[640px]">
          <div className="eyebrow justify-center before:h-px before:w-8 before:bg-gold before:content-[''] after:h-px after:w-8 after:bg-gold after:content-['']">Error 404</div>
          <h1 className="mx-auto mt-5 max-w-[16ch] [font-size:clamp(32px,5.5vw,48px)] font-extrabold">This page could not be found.</h1>
          <p className="mx-auto mt-4 max-w-[44ch] text-[16.5px] text-muted">The link may be old, or the opportunity may have been taken down. Open opportunities are all on the board.</p>
          <div className="mt-8 flex flex-col justify-center gap-2.5 sm:flex-row">
            <Link href="/opportunities" className="btn btn-lg sm:w-auto">Browse opportunities</Link>
          </div>
        </div></div>
      </section>
    </main>
  )
}
