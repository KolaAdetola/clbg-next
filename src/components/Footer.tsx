import Link from 'next/link'
import { TYPES } from '@/lib/util'
import { WHATSAPP_URL, CONTACT_EMAIL } from '@/lib/community'

const colTitle = 'text-[11px] font-bold uppercase tracking-[.18em] text-gold'
const colLink = 'inline-flex min-h-[40px] items-center text-[14px] text-[#AEB7CD] transition-colors hover:text-white mouse:min-h-[30px]'

export default function Footer() {
  return (
    <footer className="relative mt-16 bg-navy-deep text-white">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/60 to-transparent" />
      <div className="wrap grid gap-10 py-14 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)] md:gap-12 md:py-16">
        <div className="max-w-[44ch]">
          <Link href="/" className="inline-flex items-center gap-3 text-white">
            {process.env.NEXT_PUBLIC_HAS_LOGO
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src="/logo.png" alt="" className="h-9 w-9 object-contain" />
              : <span aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-[10px] font-head text-[13px] font-extrabold tracking-wide" style={{ background: 'linear-gradient(145deg,#A12448,#681B2D)' }}>CL</span>}
            <span className="font-head text-[17px] font-extrabold tracking-[.02em]">CLBG Opportunities</span>
          </Link>
          <p className="mt-4 text-[14px] leading-relaxed text-[#AEB7CD]">Verified competitions, grants and programmes for student startups. Updated regularly so you never miss a deadline.</p>
          {(WHATSAPP_URL || CONTACT_EMAIL) && (
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              {WHATSAPP_URL && <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="btn !rounded-full">Join the WhatsApp group</a>}
              {CONTACT_EMAIL && <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Opportunity for CLBG Opportunities')}`} className="btn !rounded-full border-white/20 bg-white/[.06] text-white !shadow-none hover:border-white/35 hover:bg-white/[.12]">Submit an opportunity</a>}
            </div>
          )}
        </div>
        <nav aria-label="Opportunities by type">
          <h2 className={colTitle}>Opportunities</h2>
          <ul className="mt-4 grid grid-cols-2 gap-x-6 md:grid-cols-1">
            <li><Link href="/#opportunities" className={colLink}>All</Link></li>
            {TYPES.slice(0, 6).map((t) => <li key={t}><Link href={`/?type=${encodeURIComponent(t)}#opportunities`} className={colLink}>{t}</Link></li>)}
          </ul>
        </nav>
        <div>
          <h2 className={colTitle}>CLBG</h2>
          <ul className="mt-4">
            <li><Link href="/#how" className={colLink}>How it works</Link></li>
            <li className="flex min-h-[40px] items-center text-[14px] text-[#AEB7CD] mouse:min-h-[30px]">Collective Labs Builders Group</li>
            <li className="flex min-h-[40px] items-center text-[14px] text-[#AEB7CD] mouse:min-h-[30px]">Nile University of Nigeria</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="wrap flex flex-col gap-1.5 py-5 text-[12.5px] text-[#8E99B5] sm:flex-row sm:justify-between sm:gap-6">
          <span>&copy; {new Date().getFullYear()} Collective Labs Builders Group. All rights reserved.</span>
          <span>Always verify details on the organiser&rsquo;s page before applying.</span>
        </div>
      </div>
    </footer>
  )
}
