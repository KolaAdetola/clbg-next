import Link from 'next/link'
import { logoutAction } from '@/app/actions'
import MobileMenu from './MobileMenu'
import PublicOnly from './PublicOnly'
import { WHATSAPP_URL } from '@/lib/community'

export default function Header({ admin, demo }: { admin: boolean; demo: boolean }) {
  const link = 'inline-flex min-h-[44px] items-center rounded-full px-3.5 text-sm font-medium text-[#c3cadb] transition hover:bg-white/10 hover:text-white'
  return (
    <>
      {demo && <div className="bg-gold px-3 py-1.5 text-center text-[12.5px] font-semibold text-[#3b2d0a]">Demo mode: sample data in a local file. Add a Neon DATABASE_URL to go live.</div>}
      {WHATSAPP_URL && (
        <PublicOnly><a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer"
          className="block bg-crimson px-3 py-2 text-center text-[12.5px] font-semibold text-white transition-colors hover:bg-crimson-dark">
          New fliers and deadline reminders are shared in the CLBG WhatsApp group. <span className="whitespace-nowrap underline-offset-2 hover:underline">Join here &rarr;</span>
        </a></PublicOnly>
      )}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-navy/[.97] text-white backdrop-blur">
        <div className="wrap flex h-[68px] items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-3 text-white">
            {process.env.NEXT_PUBLIC_HAS_LOGO
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src="/logo.png" alt="CLBG logo" className="h-[38px] w-auto max-w-[120px] object-contain" />
              : <span className="grid h-[38px] w-[38px] place-items-center rounded-[10px] font-head text-sm font-extrabold tracking-wide shadow-[inset_0_0_0_1px_rgba(255,255,255,.18),0_4px_14px_-4px_rgba(139,30,63,.7)]" style={{ background: 'linear-gradient(145deg,#A12448,#681B2D)' }}>CL</span>}
            <span className="font-head text-[17px] font-extrabold leading-none tracking-[.04em]">CLBG
              <small className="mt-1 block font-sans text-[11px] font-medium uppercase tracking-[.14em] text-gold">Opportunities</small></span>
          </Link>
          <MobileMenu admin={admin} />
          <nav className="hidden items-center md:flex">
            <Link href="/" className={link}>Opportunities</Link>
            {admin ? (
              <>
                <Link href="/admin" className={link}>Deadlines</Link>
                <form action={logoutAction}><button className={link}>Sign out</button></form>
              </>
            ) : null}
          </nav>
        </div>
      </header>
    </>
  )
}
