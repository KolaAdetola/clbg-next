import './globals.css'
import type { Metadata, Viewport } from 'next'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import PublicOnly from '@/components/PublicOnly'
import { currentStudent, getAdminSession, isReady } from '@/lib/auth'
import { hasDb } from '@/lib/db'
import { freshCount } from '@/lib/notifications'
import { publicList } from '@/lib/board'
import { isClosed } from '@/lib/util'

export const metadata: Metadata = {
  title: 'Collective Lab Opportunities',
  description: 'Competitions, grants and programmes for student startups at Nile University, curated by Collective Lab.',
  // the name under the icon, and a full screen window, on iPhones
  appleWebApp: { capable: true, title: 'Collective Lab', statusBarStyle: 'default' },
}

// viewportFit 'cover' lets env(safe-area-inset-*) report the iPhone home-indicator area for the bottom bars
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#FFFFFF', viewportFit: 'cover' }

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getAdminSession().catch(() => null)
  const me = await currentStudent().catch(() => null)
  const unread = me ? await freshCount(me.id).catch(() => 0) : 0
  // The navbar hides its Deadlines link when nothing is open (the home page then has no Deadlines section).
  let deadlines = true
  try { deadlines = (await publicList()).some((o) => !isClosed(o)) } catch {}
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Manrope:wght@600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>
        <div className="site-chrome"><Header email={session?.email ?? null} demo={!hasDb} deadlines={deadlines} student={me ? { ready: isReady(me), unread } : null} /></div>
        {children}
        <div className="site-chrome"><PublicOnly><Footer student={!!me} /></PublicOnly></div>
      </body>
    </html>
  )
}
