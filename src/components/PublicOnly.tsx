'use client'
import { usePathname } from 'next/navigation'

// Renders its children everywhere except the admin area (/admin and /admin/*), e.g. the public footer.
export default function PublicOnly({ children }: { children: React.ReactNode }) {
  const p = usePathname()
  return p === '/admin' || p.startsWith('/admin/') ? null : <>{children}</>
}
