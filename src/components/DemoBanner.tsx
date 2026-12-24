'use client'
import { usePathname } from 'next/navigation'

// Demo-mode notice. At the top of the page everywhere except signed-in admin pages, where it sits in the
// content column above the top bar instead, so the full-height sidebar starts at the top and fits the screen.
export default function DemoBanner({ email, inPanel = false }: { email?: string | null; inPanel?: boolean }) {
  const p = usePathname()
  const panel = (p === '/admin' || p.startsWith('/admin/')) && p !== '/admin/login'
  if (!inPanel && email && panel) return null
  return <div className="border-b border-line bg-off px-3 py-1.5 text-center text-[12.5px] font-semibold text-navy">Demo mode: sample data in a local file. Add a Neon DATABASE_URL to go live.</div>
}
