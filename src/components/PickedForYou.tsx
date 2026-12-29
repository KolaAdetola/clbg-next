import Link from 'next/link'
import type { Kind } from '@/lib/people'

// Heading and explanation shared by the home page and the board; the list itself is passed in.
export default function PickedForYou({ kind, headClass, children }: { kind: Kind; headClass: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby="picked">
      <h2 id="picked" className={headClass}>Picked for you</h2>
      <p className="m-0 flex flex-wrap items-center gap-x-1.5 text-muted">Chosen because you are a {kind}. <Link href="/account/settings" className="inline-flex min-h-[44px] items-center font-semibold text-crimson hover:underline">Change this</Link></p>
      {children}
    </section>
  )
}
